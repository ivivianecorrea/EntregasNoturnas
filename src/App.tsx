import { useCallback, useEffect, useRef, useState } from 'react';
import { AchievementsModal } from './components/AchievementsModal';
import { AuthModal } from './components/AuthModal';
import { CabinStationModal } from './components/CabinStationModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { RetroOverlayModal } from './components/RetroOverlayModal';
import { SoundSettingsModal } from './components/SoundSettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { TitleSettingsModal } from './components/TitleSettingsModal';
import { TouchControls } from './components/TouchControls';
import { TownDialogueModal } from './components/TownDialogueModal';
import {
  ACCOUNT_ACHIEVEMENTS_CACHE_PREFIX,
  BADGE_DEFINITIONS,
  createInitialAchievementState,
  GUEST_ACHIEVEMENTS_KEY,
  loadLocalAchievementsBackup,
  saveLocalAchievementsBackup,
  type AchievementAccountState,
} from './game/achievements';
import {
  createEmptyIngredients,
  createEmptyPackedBoxes,
  createEmptyPotions,
  createEmptySeeds,
  createOrdersForDay,
} from './game/alchemy';
import {
  loadCloudAchievements,
  loadCloudGameSave,
  saveCloudAchievements,
  saveCloudGameSave,
  signOutFirebaseAccount,
  subscribeAuthAccount,
  type AuthAccountSummary,
} from './game/cloudSave';
import { VesperaEngine } from './game/engine';
import { createInitialGardenBeds } from './game/garden';
import { detectInitialControlMode } from './game/inputMode';
import {
  ACCOUNT_CACHE_KEY_PREFIX,
  GUEST_SAVE_KEY,
  loadLocalProgressBackup,
  saveLocalProgressBackup,
  type SerializableGameProgress,
} from './game/saveData';
import { START_HOUR } from './game/timeCycle';
import {
  createInitialConsumables,
  createInitialUpgrades,
  MAX_CABIN_OIL_CHARGES,
  MAX_OIL_FLASKS,
} from './game/townCatalog';
import type { HudSnapshot } from './game/types';
import { createInactiveWakeCutsceneHud } from './game/wakeCutscene';

const INITIAL_HUD: HudSnapshot = {
  mode: 'title',
  outcome: 'none',
  activeStation: 'none',
  activeBedId: null,
  activeOrderBoardOrderId: null,
  activeDialogue: null,
  activeOverlay: 'none',
  day: 1,
  hourFloat: START_HOUR,
  clockText: '13:30',
  phase: 'Tarde',
  health: 100,
  maxHealth: 100,
  stamina: 100,
  maxStamina: 100,
  lanternOil: 100,
  maxLanternOil: 100,
  lanternMode: 'off',
  lanternEmber: false,
  oilFlasks: 2,
  potionsCarried: 1,
  maxPotions: 4,
  maxIngredients: 18,
  maxOilFlasks: MAX_OIL_FLASKS,
  barkCoins: 35,
  upgrades: createInitialUpgrades(),
  consumables: createInitialConsumables(),
  sprintBoostTimer: 0,
  ingredients: createEmptyIngredients(),
  seeds: createEmptySeeds(),
  craftedPotions: createEmptyPotions(),
  shelfPotions: createEmptyPotions(),
  packedBoxes: createEmptyPackedBoxes(),
  activeParcelTownId: null,
  hasWateringCan: false,
  hasBestiaryKit: false,
  hasRaincoat: false,
  wearingRaincoat: false,
  hasCold: false,
  pendingCold: false,
  rainExposure: 0,
  coldImmunityTimer: 0,
  nearCampfire: false,
  sneezeAnimActive: false,
  sneezeAnimId: 0,
  gardenBeds: createInitialGardenBeds(),
  leftHandItem: 'none',
  equippedPotionId: null,
  equippedIngredientId: null,
  holdingEmptyFlask: false,
  holdingWateringCan: false,
  holdingBestiary: false,
  polaroidViewfinderActive: false,
  polaroidZoom: 1,
  polaroidMinZoom: 1,
  polaroidMaxZoom: 2.2,
  polaroidFlashAlpha: 0,
  polaroidDeveloping: false,
  bestiaryBookPhase: 'closed',
  bestiaryBookSpread: 0,
  bestiaryBookTotalSpreads: 41,
  bestiaryDiscoveredCount: 0,
  bestiaryTotalCount: 40,
  bestiaryDiscoveredIds: [],
  bestiaryPageBounds: null,
  bestiaryFlipping: false,
  bestiaryCurrentPhotoDataUrl: null,
  bestiaryAlertText: null,
  backpackOpen: false,
  backpackEmpty: true,
  backpackHoveredItem: null,
  cauldronIngredients: [],
  cauldronState: 'empty',
  cauldronReadyPotionId: null,
  packingBenchPotionId: null,
  cabinOilCharges: MAX_CABIN_OIL_CHARGES,
  maxCabinOilCharges: MAX_CABIN_OIL_CHARGES,
  carryingPurchasedOilBarrel: false,
  isCarryingBox: false,
  isMounted: false,
  isRidingDragonfly: false,
  isPointerLocked: false,
  isBeingDragged: false,
  dragIntensity: 0,
  struggleProgress: 0,
  dragMonsterName: null,
  nightEscalation: 0,
  weatherState: 'clear',
  rainIntensity: 0,
  soakedIntensity: 0,
  inCrossroadsFog: false,
  onSafeShortcut: false,
  playerX: 0,
  playerZ: 0,
  playerYaw: Math.PI,
  dragonflyX: 0,
  dragonflyZ: 14,
  dragonflyYaw: 0,
  altitude: 0,
  completedDeliveriesCount: 0,
  currentDeliveryNumber: 1,
  tutorialCompleted: false,
  tutorialReturnedToCabin: false,
  tutorialRewardGranted: false,
  activeContractOrderId: null,
  activeContractOrderIds: [],
  carriedParcels: [],
  activeHandParcelOrderId: null,
  deliveries: createOrdersForDay(1, 1),
  faunaMarkers: [],
  activePrompt: null,
  toastMessage: null,
  healAnimActive: false,
  healAnimId: 0,
  settings: {
    headBobEnabled: true,
    ps1JitterEnabled: true,
    muted: false,
    masterVolume: 1,
    sfxVolume: 1,
    ambienceVolume: 1,
    voicesVolume: 1,
    difficulty: 'normal',
    inputModePreference: 'auto',
  },
  activeControlMode: detectInitialControlMode(),
  score: 0,
  bestScore: 0,
  achievements: createInitialAchievementState(),
  recentBadgeUnlock: null,
  wakeCutscene: createInactiveWakeCutsceneHud(),
  jumpscare: {
    active: false,
    seq: 0,
    progress: 0,
    phraseCount: 0,
  },
};

interface PendingCloudSave {
  uid: string;
  displayName: string;
  progress: SerializableGameProgress;
  hash: string;
}

interface PendingAchievementsSave {
  uid: string;
  displayName: string;
  state: AchievementAccountState;
  hash: string;
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VesperaEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [authReady, setAuthReady] = useState(false);
  const [account, setAccount] = useState<AuthAccountSummary | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [titleSettingsOpen, setTitleSettingsOpen] = useState(false);
  const [soundSettingsOpen, setSoundSettingsOpen] = useState(false);
  const [achievementsModalOpen, setAchievementsModalOpen] = useState(false);
  const [savedProgress, setSavedProgress] = useState<SerializableGameProgress | null>(null);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  const accountRef = useRef<AuthAccountSummary | null>(null);
  const hudModeRef = useRef<HudSnapshot['mode']>('title');
  const pendingCloudSaveRef = useRef<PendingCloudSave | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const lastSavedHashRef = useRef<string>('');
  const pendingAchievementsSaveRef = useRef<PendingAchievementsSave | null>(null);
  const achievementsTimerRef = useRef<number | null>(null);
  const lastSavedAchievementsHashRef = useRef<string>('');

  hudModeRef.current = hud.mode;

  const flushPendingCloudSave = useCallback(async () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const pending = pendingCloudSaveRef.current;
    if (!pending) return;
    pendingCloudSaveRef.current = null;
    lastSavedHashRef.current = pending.hash;
    try {
      await saveCloudGameSave(pending.uid, pending.displayName, pending.progress);
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  }, []);

  const flushPendingAchievementsSave = useCallback(async () => {
    if (achievementsTimerRef.current !== null) {
      window.clearTimeout(achievementsTimerRef.current);
      achievementsTimerRef.current = null;
    }
    const pending = pendingAchievementsSaveRef.current;
    if (!pending) return;
    pendingAchievementsSaveRef.current = null;
    lastSavedAchievementsHashRef.current = pending.hash;
    try {
      await saveCloudAchievements(pending.uid, pending.displayName, pending.state);
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  }, []);

  useEffect(() => {
    if (hud.mode !== 'title') {
      setTitleSettingsOpen(false);
      setAuthModalOpen(false);
    }
  }, [hud.mode]);

  useEffect(() => {
    if (hud.mode === 'gameover' || hud.mode === 'playing') {
      setSoundSettingsOpen(false);
    }
  }, [hud.mode]);

  useEffect(() => {
    engineRef.current?.setUiModalBlocked(
      authModalOpen || achievementsModalOpen || titleSettingsOpen || soundSettingsOpen
    );
  }, [authModalOpen, achievementsModalOpen, titleSettingsOpen, soundSettingsOpen]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const engine = new VesperaEngine(
      mount,
      (snap) => {
        hudModeRef.current = snap.mode;
        setHud(snap);
      },
      autostart
    );
    engineRef.current = engine;

    engine.setProgressPersistHandler((progress, immediate) => {
      const hash = JSON.stringify(progress);
      if (hash === lastSavedHashRef.current) return;

      const acc = accountRef.current;
      if (!acc) {
        lastSavedHashRef.current = hash;
        saveLocalProgressBackup(GUEST_SAVE_KEY, progress);
        setSavedProgress(progress);
        return;
      }

      saveLocalProgressBackup(`${ACCOUNT_CACHE_KEY_PREFIX}${acc.uid}`, progress);
      setSavedProgress(progress);
      pendingCloudSaveRef.current = {
        uid: acc.uid,
        displayName: acc.displayName,
        progress,
        hash,
      };

      if (immediate) {
        void flushPendingCloudSave();
        return;
      }

      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null;
        void flushPendingCloudSave();
      }, 2500);
    });

    engine.setAchievementsPersistHandler((state, immediate) => {
      const hash = JSON.stringify(state);
      if (hash === lastSavedAchievementsHashRef.current) return;

      const acc = accountRef.current;
      if (!acc) {
        lastSavedAchievementsHashRef.current = hash;
        saveLocalAchievementsBackup(GUEST_ACHIEVEMENTS_KEY, state);
        return;
      }

      saveLocalAchievementsBackup(`${ACCOUNT_ACHIEVEMENTS_CACHE_PREFIX}${acc.uid}`, state);
      pendingAchievementsSaveRef.current = {
        uid: acc.uid,
        displayName: acc.displayName,
        state,
        hash,
      };

      if (immediate) {
        void flushPendingAchievementsSave();
        return;
      }

      if (achievementsTimerRef.current !== null) {
        window.clearTimeout(achievementsTimerRef.current);
      }
      achievementsTimerRef.current = window.setTimeout(() => {
        achievementsTimerRef.current = null;
        void flushPendingAchievementsSave();
      }, 1500);
    });

    const handleBeforeUnload = () => {
      void flushPendingCloudSave();
      void flushPendingAchievementsSave();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      void flushPendingCloudSave();
      void flushPendingAchievementsSave();
      engine.setProgressPersistHandler(null);
      engine.setAchievementsPersistHandler(null);
      engine.dispose();
      engineRef.current = null;
    };
  }, [flushPendingCloudSave, flushPendingAchievementsSave]);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeAuthAccount((nextAccount) => {
      accountRef.current = nextAccount;
      setAccount(nextAccount);

      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      pendingCloudSaveRef.current = null;
      lastSavedHashRef.current = '';

      if (achievementsTimerRef.current !== null) {
        window.clearTimeout(achievementsTimerRef.current);
        achievementsTimerRef.current = null;
      }
      pendingAchievementsSaveRef.current = null;
      lastSavedAchievementsHashRef.current = '';

      if (!nextAccount) {
        const guest = loadLocalProgressBackup(GUEST_SAVE_KEY);
        const guestAchievements = loadLocalAchievementsBackup(GUEST_ACHIEVEMENTS_KEY);
        if (!active) return;
        setSavedProgress(guest);
        if (guest && hudModeRef.current === 'title') {
          lastSavedHashRef.current = JSON.stringify(guest);
          engineRef.current?.applySavedProgress(guest, { enterGame: false });
        }
        const resolvedGuestAchievements = guestAchievements ?? createInitialAchievementState();
        lastSavedAchievementsHashRef.current = JSON.stringify(resolvedGuestAchievements);
        engineRef.current?.applyAchievementsState(resolvedGuestAchievements);
        setAuthReady(true);
        return;
      }

      void (async () => {
        try {
          const [cloudSave, cloudAchievements] = await Promise.all([
            loadCloudGameSave(nextAccount.uid),
            loadCloudAchievements(nextAccount.uid),
          ]);
          if (!active) return;

          const engine = engineRef.current;
          if (cloudSave) {
            lastSavedHashRef.current = JSON.stringify(cloudSave);
            setSavedProgress(cloudSave);
            if (engine) {
              const enterGame = hudModeRef.current !== 'title';
              engine.applySavedProgress(cloudSave, { enterGame });
            }
          } else if (engine && hudModeRef.current !== 'title') {
            const current = engine.exportAccountProgress();
            const hash = JSON.stringify(current);
            lastSavedHashRef.current = hash;
            setSavedProgress(current);
            await saveCloudGameSave(nextAccount.uid, nextAccount.displayName, current);
          } else {
            setSavedProgress(null);
          }

          if (cloudAchievements) {
            lastSavedAchievementsHashRef.current = JSON.stringify(cloudAchievements);
            saveLocalAchievementsBackup(
              `${ACCOUNT_ACHIEVEMENTS_CACHE_PREFIX}${nextAccount.uid}`,
              cloudAchievements
            );
            engine?.applyAchievementsState(cloudAchievements);
          } else if (engine && hudModeRef.current !== 'title') {
            const currentAch = engine.exportAchievementsState();
            lastSavedAchievementsHashRef.current = JSON.stringify(currentAch);
            saveLocalAchievementsBackup(
              `${ACCOUNT_ACHIEVEMENTS_CACHE_PREFIX}${nextAccount.uid}`,
              currentAch
            );
            await saveCloudAchievements(nextAccount.uid, nextAccount.displayName, currentAch);
          } else {
            const emptyAch = createInitialAchievementState();
            lastSavedAchievementsHashRef.current = JSON.stringify(emptyAch);
            engine?.applyAchievementsState(emptyAch);
          }

          if (active) {
            setAuthReady(true);
          }
        } catch (err) {
          if (active) {
            setAsyncError(err instanceof Error ? err : new Error(String(err)));
            setAuthReady(true);
          }
        }
      })();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (asyncError) {
    throw asyncError;
  }

  const handleOpenAuthModal = useCallback(() => {
    if (hudModeRef.current !== 'title') return;
    setAuthModalOpen(true);
  }, []);

  const handleOpenAchievements = useCallback(() => {
    if (hudModeRef.current === 'playing') {
      engineRef.current?.togglePause();
    }
    setAchievementsModalOpen(true);
  }, []);

  const handleLogout = useCallback(() => {
    void (async () => {
      if (hudModeRef.current !== 'title') {
        engineRef.current?.returnToTitle();
      }
      await Promise.all([flushPendingCloudSave(), flushPendingAchievementsSave()]);
      await signOutFirebaseAccount();
    })();
  }, [flushPendingCloudSave, flushPendingAchievementsSave]);

  const handleContinueSaved = useCallback(() => {
    if (!savedProgress) return;
    lastSavedHashRef.current = JSON.stringify(savedProgress);
    engineRef.current?.applySavedProgress(savedProgress, { enterGame: true });
  }, [savedProgress]);

  return (
    <ErrorBoundary>
      <main className="relative h-screen w-screen overflow-hidden bg-[#120b06]">
        <div
          ref={canvasMountRef}
          className="absolute inset-0 h-full w-full"
          aria-label="Mundo 3D de Entregas Noturnas"
        />

        <div
          className="ps1-scanlines pointer-events-none fixed inset-0 z-[5] opacity-20"
          aria-hidden="true"
        />

        {hud.mode === 'title' && (
          <TitleScreen
            bestScore={hud.bestScore}
            difficulty={hud.settings.difficulty}
            activeControlMode={hud.activeControlMode}
            authReady={authReady}
            account={account}
            savedRunDay={savedProgress ? savedProgress.day : null}
            onChangeDifficulty={(difficulty) => engineRef.current?.setDifficulty(difficulty)}
            onContinueSaved={savedProgress ? handleContinueSaved : undefined}
            onStart={() => engineRef.current?.startNewGame()}
            onOpenSettings={() => setTitleSettingsOpen(true)}
            onOpenAuth={handleOpenAuthModal}
            onLogout={handleLogout}
          />
        )}

        {hud.mode === 'playing' && (
          <>
            <GameHud
              hud={hud}
              onOpenAchievements={handleOpenAchievements}
              onTogglePause={() => engineRef.current?.togglePause()}
              onToggleMute={() => engineRef.current?.toggleMute()}
              onToggleHeadBob={() => engineRef.current?.toggleHeadBob()}
              onToggleOverlay={(overlay) => engineRef.current?.toggleOverlay(overlay)}
              onToggleWateringCan={() => engineRef.current?.equipLeftHand('watering_can')}
              onToggleCarryBox={() => engineRef.current?.equipLeftHand('parcel_box')}
              onUseOilFlask={() => engineRef.current?.useOilFlask()}
              onUseSoundFlask={() => engineRef.current?.useSoundFlask()}
              onUseFairySweet={() => engineRef.current?.useFairySweet()}
              onUseSprintTonic={() => engineRef.current?.useSprintTonic()}
              onUseHotTea={() => engineRef.current?.useHotTea()}
              onUseWarmElixir={() => engineRef.current?.useWarmElixir()}
              onUnequipRaincoat={() => engineRef.current?.unequipRaincoat()}
              onTogglePolaroid={() => engineRef.current?.togglePolaroidViewfinder()}
              onShootPolaroid={() => engineRef.current?.capturePolaroidPhoto()}
              onAdjustPolaroidZoom={(deltaSteps) => engineRef.current?.adjustPolaroidZoom(deltaSteps)}
              onToggleBestiary={() => engineRef.current?.toggleBestiaryInHand()}
              onBestiaryPrevPage={() => engineRef.current?.stepBestiaryPage(-1)}
              onBestiaryNextPage={() => engineRef.current?.stepBestiaryPage(1)}
              onBestiaryIndex={() => engineRef.current?.jumpBestiaryToSpread(0)}
              onBestiaryJumpToSpread={(spread) => engineRef.current?.jumpBestiaryToSpread(spread)}
              onBestiaryCloseBook={() => engineRef.current?.closeBestiaryBook(false)}
              onRequestLock={() => engineRef.current?.requestPointerLock()}
              onSkipWakeCutscene={() => engineRef.current?.skipWakeCutscene()}
            />
            <TouchControls
              hud={hud}
              onMoveChange={(strafe, forward, sprint) =>
                engineRef.current?.setTouchMovement(strafe, forward, sprint)
              }
              onPrimaryAction={() => engineRef.current?.triggerTouchPrimaryAction()}
              onSecondaryAction={() => engineRef.current?.triggerTouchSecondaryAction()}
              onJumpChange={(held) => engineRef.current?.setTouchJumpHeld(held)}
              onDescendChange={(held) => engineRef.current?.setTouchDescendHeld(held)}
              onToggleLantern={() => engineRef.current?.toggleLanternMode()}
              onUseHotTea={() => engineRef.current?.useHotTea()}
              onUseWarmElixir={() => engineRef.current?.useWarmElixir()}
              onUnequipRaincoat={() => engineRef.current?.unequipRaincoat()}
              onTogglePolaroid={() => engineRef.current?.togglePolaroidViewfinder()}
              onShootPolaroid={() => engineRef.current?.capturePolaroidPhoto()}
              onAdjustPolaroidZoom={(deltaSteps) => engineRef.current?.adjustPolaroidZoom(deltaSteps)}
              onToggleBestiary={() => engineRef.current?.toggleBestiaryInHand()}
              onBestiaryPrevPage={() => engineRef.current?.stepBestiaryPage(-1)}
              onBestiaryNextPage={() => engineRef.current?.stepBestiaryPage(1)}
              onBestiaryIndex={() => engineRef.current?.jumpBestiaryToSpread(0)}
              onBestiaryCloseBook={() => engineRef.current?.closeBestiaryBook(false)}
            />
          </>
        )}

        {hud.mode === 'playing' && (
          <RetroOverlayModal
            hud={hud}
            onClose={() => engineRef.current?.closeOverlay()}
            onToggleCarryBox={() => engineRef.current?.equipLeftHand('parcel_box')}
          />
        )}

        {hud.mode === 'playing' && (
          <CabinStationModal
            hud={hud}
            onClose={() => engineRef.current?.closeStationModal()}
            onSelectOrder={(orderId) => engineRef.current?.selectActiveOrder(orderId)}
            onAbandonOrder={(orderId) => engineRef.current?.abandonActiveOrder(orderId)}
            onPlantSeed={(seedId) => engineRef.current?.plantSeedInActiveBed(seedId)}
          />
        )}

        {hud.mode === 'playing' && hud.activeDialogue !== null && (
          <TownDialogueModal
            hud={hud}
            onClose={() => engineRef.current?.closeDialogueModal()}
            onBuyOffer={(shopId, offerId) => engineRef.current?.buyShopOffer(shopId, offerId)}
            onConfirmDelivery={() => engineRef.current?.confirmRecipientDelivery()}
          />
        )}

        {(hud.mode === 'paused' || hud.mode === 'gameover') && (
          <GameModals
            hud={hud}
            onOpenAchievements={handleOpenAchievements}
            onOpenSoundSettings={() => setSoundSettingsOpen(true)}
            onResume={() => engineRef.current?.resumeGame()}
            onRestartDay={() => engineRef.current?.restartCurrentDay()}
            onNextDay={() => engineRef.current?.startNextDay()}
            onReturnTitle={() => engineRef.current?.returnToTitle()}
            onToggleHeadBob={() => engineRef.current?.toggleHeadBob()}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onTogglePs1Jitter={() => engineRef.current?.togglePs1Jitter()}
            onCycleInputMode={() => engineRef.current?.cycleInputModePreference()}
          />
        )}

        <TitleSettingsModal
          open={hud.mode === 'title' && titleSettingsOpen}
          disabledEscape={achievementsModalOpen || soundSettingsOpen}
          inputModePreference={hud.settings.inputModePreference}
          activeControlMode={hud.activeControlMode}
          muted={hud.settings.muted}
          masterVolume={hud.settings.masterVolume}
          unlockedAchievementCount={hud.achievements.unlockedIds.length}
          totalAchievementCount={BADGE_DEFINITIONS.length}
          onChangeInputMode={(pref) => engineRef.current?.setInputModePreference(pref)}
          onOpenSoundSettings={() => setSoundSettingsOpen(true)}
          onOpenAchievements={handleOpenAchievements}
          onClose={() => setTitleSettingsOpen(false)}
        />

        <SoundSettingsModal
          open={soundSettingsOpen}
          muted={hud.settings.muted}
          volumes={{
            masterVolume: hud.settings.masterVolume,
            sfxVolume: hud.settings.sfxVolume,
            ambienceVolume: hud.settings.ambienceVolume,
            voicesVolume: hud.settings.voicesVolume,
          }}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onChangeVolume={(key, val) => {
            const cat =
              key === 'masterVolume'
                ? 'master'
                : key === 'sfxVolume'
                ? 'sfx'
                : key === 'ambienceVolume'
                ? 'ambience'
                : 'voices';
            engineRef.current?.setVolumeSettings({ [key]: val }, cat);
          }}
          onReset={() => engineRef.current?.resetVolumeSettings()}
          onClose={() => setSoundSettingsOpen(false)}
        />

        <AchievementsModal
          open={achievementsModalOpen}
          achievements={hud.achievements}
          account={account}
          onClose={() => setAchievementsModalOpen(false)}
        />

        <AuthModal
          open={hud.mode === 'title' && authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onAuthenticated={(acc) => {
            accountRef.current = acc;
            setAccount(acc);
          }}
          onPlayAsGuest={() => setAuthModalOpen(false)}
        />
      </main>
    </ErrorBoundary>
  );
}

