import { useEffect, useRef, useState } from 'react';
import { CabinStationModal } from './components/CabinStationModal';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { RetroOverlayModal } from './components/RetroOverlayModal';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { TownDialogueModal } from './components/TownDialogueModal';
import {
  createEmptyIngredients,
  createEmptyPackedBoxes,
  createEmptyPotions,
  createEmptySeeds,
  createOrdersForDay,
} from './game/alchemy';
import { VesperaEngine } from './game/engine';
import { createInitialGardenBeds } from './game/garden';
import { detectInitialControlMode } from './game/inputMode';
import { START_HOUR } from './game/timeCycle';
import {
  createInitialConsumables,
  createInitialUpgrades,
  MAX_CABIN_OIL_CHARGES,
  MAX_OIL_FLASKS,
} from './game/townCatalog';
import type { HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  mode: 'title',
  outcome: 'none',
  activeStation: 'none',
  activeBedId: null,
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
  lanternMode: 'strong',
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
  hasRaincoat: false,
  wearingRaincoat: false,
  gardenBeds: createInitialGardenBeds(),
  leftHandItem: 'none',
  equippedPotionId: null,
  equippedIngredientId: null,
  holdingEmptyFlask: false,
  holdingWateringCan: false,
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
  altitude: 0,
  completedDeliveriesCount: 0,
  currentDeliveryNumber: 1,
  tutorialCompleted: false,
  tutorialReturnedToCabin: false,
  tutorialRewardGranted: false,
  activeContractOrderId: null,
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
    difficulty: 'normal',
    inputModePreference: 'auto',
  },
  activeControlMode: detectInitialControlMode(),
  score: 0,
  bestScore: 0,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VesperaEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const engine = new VesperaEngine(
      mount,
      (snap) => {
        setHud(snap);
      },
      autostart
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  return (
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
          inputModePreference={hud.settings.inputModePreference}
          activeControlMode={hud.activeControlMode}
          onChangeDifficulty={(difficulty) => engineRef.current?.setDifficulty(difficulty)}
          onChangeInputMode={(pref) => engineRef.current?.setInputModePreference(pref)}
          onStart={() => engineRef.current?.startNewGame()}
        />
      )}

      {hud.mode === 'playing' && (
        <>
          <GameHud
            hud={hud}
            onTogglePause={() => engineRef.current?.togglePause()}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onToggleHeadBob={() => engineRef.current?.toggleHeadBob()}
            onToggleOverlay={(overlay) => engineRef.current?.toggleOverlay(overlay)}
            onToggleWateringCan={() => engineRef.current?.equipLeftHand('watering_can')}
            onToggleCarryBox={() => engineRef.current?.equipLeftHand('parcel_box')}
            onUseHealingPotion={() => engineRef.current?.useHealingPotion()}
            onToggleLanternMode={() => engineRef.current?.toggleLanternMode()}
            onUseOilFlask={() => engineRef.current?.useOilFlask()}
            onUseSoundFlask={() => engineRef.current?.useSoundFlask()}
            onUseFairySweet={() => engineRef.current?.useFairySweet()}
            onUseSprintTonic={() => engineRef.current?.useSprintTonic()}
            onToggleRaincoat={() => engineRef.current?.toggleRaincoat()}
            onRequestLock={() => engineRef.current?.requestPointerLock()}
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
            onToggleRaincoat={() => engineRef.current?.toggleRaincoat()}
          />
        </>
      )}

      {hud.mode === 'playing' && hud.activeOverlay !== 'none' && (
        <RetroOverlayModal
          hud={hud}
          onClose={() => engineRef.current?.closeOverlay()}
          onSwitchOverlay={(overlay) => engineRef.current?.toggleOverlay(overlay)}
          onToggleCarryBox={() => engineRef.current?.equipLeftHand('parcel_box')}
        />
      )}

      {hud.mode === 'playing' && hud.activeStation !== 'none' && (
        <CabinStationModal
          hud={hud}
          onClose={() => engineRef.current?.closeStationModal()}
          onSelectOrder={(orderId) => engineRef.current?.selectActiveOrder(orderId)}
          onAbandonOrder={() => engineRef.current?.abandonActiveOrder()}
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
    </main>
  );
}
