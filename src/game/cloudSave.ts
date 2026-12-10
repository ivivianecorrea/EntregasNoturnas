import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  firebaseEnabled,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  ACCOUNT_ACHIEVEMENTS_CACHE_PREFIX,
  buildFirestoreAchievementsPayload,
  loadLocalAchievementsBackup,
  sanitizeAchievementState,
  saveLocalAchievementsBackup,
  type AchievementAccountState,
} from './achievements';
import {
  ACCOUNT_CACHE_KEY_PREFIX,
  buildFirestoreSavePayload,
  loadLocalProgressBackup,
  sanitizeSerializableProgress,
  saveLocalProgressBackup,
  type SerializableGameProgress,
} from './saveData';

export interface AuthAccountSummary {
  uid: string;
  displayName: string;
  email: string | null;
  providerId: string;
}

const SAVE_SLOT_ID = 'main';
const ACHIEVEMENTS_DOC_ID = 'main';
const knownProfileExists = new Set<string>();
const knownSaveExists = new Set<string>();
const knownAchievementsExists = new Set<string>();

function sanitizeDisplayName(raw: string | null | undefined, email?: string | null): string {
  const trimmed = (raw ?? '').trim();
  if (trimmed.length >= 1) {
    return trimmed.slice(0, 64);
  }
  if (email && email.includes('@')) {
    const prefix = email.split('@')[0].trim();
    if (prefix.length >= 1) return prefix.slice(0, 64);
  }
  return 'Mensageiro';
}

export function toAccountSummary(user: User | null): AuthAccountSummary | null {
  if (!user) return null;
  return {
    uid: user.uid,
    displayName: sanitizeDisplayName(user.displayName, user.email),
    email: user.email ?? null,
    providerId: user.providerData[0]?.providerId ?? 'password',
  };
}

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou palavra-passe inválidos.';
    case 'auth/email-already-in-use':
      return 'Este e-mail já está registado. Tente iniciar sessão.';
    case 'auth/weak-password':
      return 'A palavra-passe precisa de pelo menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'Informe um endereço de e-mail válido.';
    case 'auth/operation-not-allowed':
      return 'Este método de login ainda não está ativado no painel do Firebase Authentication.';
    case 'auth/popup-closed-by-user':
      return 'A janela de login com Google foi fechada antes de concluir.';
    case 'auth/popup-blocked':
      return 'O navegador bloqueou a janela pop-up. Permita pop-ups para continuar.';
    case 'auth/unauthorized-domain':
      return 'Este domínio precisa de estar autorizado em Authentication -> Settings no painel Firebase.';
    case 'auth/network-request-failed':
      return 'Sem ligação à rede. Você pode jogar como convidado entretanto.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde um instante e tente novamente.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'Não foi possível autenticar. Verifique a configuração do Firebase.';
  }
}

export function subscribeAuthAccount(
  callback: (account: AuthAccountSummary | null, rawUser: User | null) => void
): Unsubscribe {
  if (!firebaseEnabled || !auth) {
    callback(null, null);
    return () => {};
  }
  return onAuthStateChanged(auth, (user) => {
    callback(toAccountSummary(user), user);
  });
}

export async function ensureUserProfile(
  user: User,
  explicitDisplayName?: string
): Promise<void> {
  if (!db) return;
  const profilePath = `users/${user.uid}`;
  const profileRef = doc(db, 'users', user.uid);
  const displayName = sanitizeDisplayName(
    explicitDisplayName ?? user.displayName,
    user.email
  );

  try {
    const snap = await getDoc(profileRef);
    if (!snap.exists()) {
      await setDoc(profileRef, {
        uid: user.uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (explicitDisplayName && snap.data()?.displayName !== displayName) {
      await updateDoc(profileRef, {
        displayName,
        updatedAt: serverTimestamp(),
      });
    }
    knownProfileExists.add(user.uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

export async function signInWithGoogleAccount(): Promise<AuthAccountSummary> {
  if (!auth) {
    throw new Error('Firebase Authentication não configurado.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  await ensureUserProfile(cred.user);
  return toAccountSummary(cred.user)!;
}

export async function signInWithEmailAccount(
  email: string,
  password: string
): Promise<AuthAccountSummary> {
  if (!auth) {
    throw new Error('Firebase Authentication não configurado.');
  }
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  await ensureUserProfile(cred.user);
  return toAccountSummary(cred.user)!;
}

export async function registerWithEmailAccount(
  email: string,
  password: string,
  displayName?: string
): Promise<AuthAccountSummary> {
  if (!auth) {
    throw new Error('Firebase Authentication não configurado.');
  }
  const cleanName = sanitizeDisplayName(displayName, email);
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  try {
    await updateProfile(cred.user, { displayName: cleanName });
  } catch {
    // non-fatal if profile displayName update fails
  }
  await ensureUserProfile(cred.user, cleanName);
  return {
    uid: cred.user.uid,
    displayName: cleanName,
    email: cred.user.email ?? email.trim(),
    providerId: 'password',
  };
}

export async function signOutFirebaseAccount(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export async function loadCloudGameSave(
  uid: string
): Promise<SerializableGameProgress | null> {
  const cacheKey = `${ACCOUNT_CACHE_KEY_PREFIX}${uid}`;
  if (!db) {
    return loadLocalProgressBackup(cacheKey);
  }

  const profileRef = doc(db, 'users', uid);
  const savePath = `users/${uid}/saves/${SAVE_SLOT_ID}`;
  const saveRef = doc(db, 'users', uid, 'saves', SAVE_SLOT_ID);

  try {
    const profileSnap = await getDoc(profileRef);
    if (!profileSnap.exists()) {
      knownProfileExists.delete(uid);
      knownSaveExists.delete(uid);
      return loadLocalProgressBackup(cacheKey);
    }
    knownProfileExists.add(uid);

    const saveSnap = await getDoc(saveRef);
    if (!saveSnap.exists()) {
      knownSaveExists.delete(uid);
      return loadLocalProgressBackup(cacheKey);
    }
    knownSaveExists.add(uid);
    const data = saveSnap.data() as Record<string, unknown>;
    const sanitized = sanitizeSerializableProgress(data.snapshot);
    if (sanitized) {
      if (typeof data.bestScore === 'number' && Number.isFinite(data.bestScore)) {
        sanitized.bestScore = Math.max(sanitized.bestScore, data.bestScore);
      }
      saveLocalProgressBackup(cacheKey, sanitized);
      return sanitized;
    }
    return null;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('client is offline') || msg.includes('unavailable')) {
      return loadLocalProgressBackup(cacheKey);
    }
    handleFirestoreError(error, OperationType.GET, savePath);
  }
}

export async function saveCloudGameSave(
  uid: string,
  displayName: string,
  progress: SerializableGameProgress
): Promise<void> {
  const payload = buildFirestoreSavePayload(uid, progress);
  const cacheKey = `${ACCOUNT_CACHE_KEY_PREFIX}${uid}`;
  saveLocalProgressBackup(cacheKey, payload.snapshot);

  if (!db) return;

  const profileRef = doc(db, 'users', uid);
  const savePath = `users/${uid}/saves/${SAVE_SLOT_ID}`;
  const saveRef = doc(db, 'users', uid, 'saves', SAVE_SLOT_ID);
  const cleanName = sanitizeDisplayName(displayName);

  try {
    let profileExists = knownProfileExists.has(uid);
    let saveExists = knownSaveExists.has(uid);

    if (!profileExists) {
      const profileSnap = await getDoc(profileRef);
      profileExists = profileSnap.exists();
      if (profileExists) knownProfileExists.add(uid);
    }

    if (profileExists && !saveExists) {
      const saveSnap = await getDoc(saveRef);
      saveExists = saveSnap.exists();
      if (saveExists) knownSaveExists.add(uid);
    }

    if (!profileExists || !saveExists) {
      const batch = writeBatch(db);
      if (!profileExists) {
        batch.set(profileRef, {
          uid,
          displayName: cleanName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(saveRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      knownProfileExists.add(uid);
      knownSaveExists.add(uid);
      return;
    }

    await updateDoc(saveRef, {
      day: payload.day,
      score: payload.score,
      bestScore: payload.bestScore,
      barkCoins: payload.barkCoins,
      completedDeliveriesCount: payload.completedDeliveriesCount,
      hasCold: payload.hasCold,
      hasRaincoat: payload.hasRaincoat,
      wearingRaincoat: payload.wearingRaincoat,
      snapshot: payload.snapshot,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, savePath);
  }
}

export async function loadCloudAchievements(
  uid: string
): Promise<AchievementAccountState | null> {
  const cacheKey = `${ACCOUNT_ACHIEVEMENTS_CACHE_PREFIX}${uid}`;
  if (!db) {
    return loadLocalAchievementsBackup(cacheKey);
  }

  const profileRef = doc(db, 'users', uid);
  const achPath = `users/${uid}/achievements/${ACHIEVEMENTS_DOC_ID}`;
  const achRef = doc(db, 'users', uid, 'achievements', ACHIEVEMENTS_DOC_ID);

  try {
    const profileSnap = await getDoc(profileRef);
    if (!profileSnap.exists()) {
      knownProfileExists.delete(uid);
      knownAchievementsExists.delete(uid);
      return loadLocalAchievementsBackup(cacheKey);
    }
    knownProfileExists.add(uid);

    const achSnap = await getDoc(achRef);
    if (!achSnap.exists()) {
      knownAchievementsExists.delete(uid);
      return loadLocalAchievementsBackup(cacheKey);
    }
    knownAchievementsExists.add(uid);
    const data = achSnap.data() as Record<string, unknown>;
    const sanitized = sanitizeAchievementState({
      unlockedIds: data.unlockedIds,
      unlockedAt: data.unlockedAt,
      stats: data.stats,
    });
    saveLocalAchievementsBackup(cacheKey, sanitized);
    return sanitized;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('client is offline') || msg.includes('unavailable')) {
      return loadLocalAchievementsBackup(cacheKey);
    }
    handleFirestoreError(error, OperationType.GET, achPath);
  }
}

export async function saveCloudAchievements(
  uid: string,
  displayName: string,
  state: AchievementAccountState
): Promise<void> {
  const payload = buildFirestoreAchievementsPayload(uid, state);
  const cleanState: AchievementAccountState = {
    unlockedIds: payload.unlockedIds,
    unlockedAt: payload.unlockedAt,
    stats: payload.stats,
  };
  const cacheKey = `${ACCOUNT_ACHIEVEMENTS_CACHE_PREFIX}${uid}`;
  saveLocalAchievementsBackup(cacheKey, cleanState);

  if (!db) return;

  const profileRef = doc(db, 'users', uid);
  const achPath = `users/${uid}/achievements/${ACHIEVEMENTS_DOC_ID}`;
  const achRef = doc(db, 'users', uid, 'achievements', ACHIEVEMENTS_DOC_ID);
  const cleanName = sanitizeDisplayName(displayName);

  try {
    let profileExists = knownProfileExists.has(uid);
    let achExists = knownAchievementsExists.has(uid);

    if (!profileExists) {
      const profileSnap = await getDoc(profileRef);
      profileExists = profileSnap.exists();
      if (profileExists) knownProfileExists.add(uid);
    }

    if (profileExists && !achExists) {
      const achSnap = await getDoc(achRef);
      achExists = achSnap.exists();
      if (achExists) knownAchievementsExists.add(uid);
    }

    if (!profileExists || !achExists) {
      const batch = writeBatch(db);
      if (!profileExists) {
        batch.set(profileRef, {
          uid,
          displayName: cleanName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(achRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      knownProfileExists.add(uid);
      knownAchievementsExists.add(uid);
      return;
    }

    await updateDoc(achRef, {
      unlockedCount: payload.unlockedCount,
      unlockedIds: payload.unlockedIds,
      unlockedAt: payload.unlockedAt,
      stats: payload.stats,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, achPath);
  }
}
