import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import rawAppletConfig from '../firebase-applet-config.json';

/**
 * ============================================================================
 * CONFIGURACAO DO FIREBASE (FACIL DE PREENCHER OU SOBRESCREVER)
 * ----------------------------------------------------------------------------
 * Por padrao, o jogo carrega as chaves provisionadas de `firebase-applet-config.json`.
 * Se desejar usar outro projeto Firebase manualmente, edite `firebase-applet-config.json`
 * ou preencha as variaveis VITE_FIREBASE_* no arquivo `.env` / painel de ambiente.
 * ============================================================================
 */
const env = (typeof import.meta !== 'undefined' && import.meta.env
  ? import.meta.env
  : {}) as Record<string, string | undefined>;

export const FIREBASE_CONFIG = {
  apiKey: env.VITE_FIREBASE_API_KEY || rawAppletConfig.apiKey || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || rawAppletConfig.authDomain || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID || rawAppletConfig.projectId || '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || rawAppletConfig.storageBucket || '',
  messagingSenderId:
    env.VITE_FIREBASE_MESSAGING_SENDER_ID || rawAppletConfig.messagingSenderId || '',
  appId: env.VITE_FIREBASE_APP_ID || rawAppletConfig.appId || '',
  firestoreDatabaseId:
    env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || rawAppletConfig.firestoreDatabaseId || '',
};

export function isFirebaseConfigured(config = FIREBASE_CONFIG): boolean {
  return Boolean(
    config.apiKey &&
      config.authDomain &&
      config.projectId &&
      config.appId &&
      !config.projectId.includes('remixed-project-id') &&
      !config.apiKey.includes('YOUR_')
  );
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let connectionCheckPromise: Promise<boolean> | null = null;

export const firebaseEnabled = isFirebaseConfigured(FIREBASE_CONFIG);

if (firebaseEnabled) {
  try {
    appInstance = initializeApp(FIREBASE_CONFIG);
    dbInstance = FIREBASE_CONFIG.firestoreDatabaseId
      ? getFirestore(appInstance, FIREBASE_CONFIG.firestoreDatabaseId)
      : getFirestore(appInstance);
    authInstance = getAuth(appInstance);
  } catch (err) {
    console.warn('Falha ao inicializar Firebase; fallback para modo convidado local.', err);
    appInstance = null;
    authInstance = null;
    dbInstance = null;
  }
}

export const firebaseApp = appInstance;
export const auth = authInstance;
export const db = dbInstance;

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid ?? null,
      email: auth?.currentUser?.email ?? null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId ?? null,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  if (!db) return false;
  if (connectionCheckPromise) return connectionCheckPromise;

  connectionCheckPromise = (async () => {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      return true;
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error('Please check your Firebase configuration (client is offline).');
        return false;
      }
      // Permission denied on default-deny test doc confirms server reachability
      return true;
    }
  })();

  return connectionCheckPromise;
}

if (typeof window !== 'undefined' && db) {
  void testConnection();
}
