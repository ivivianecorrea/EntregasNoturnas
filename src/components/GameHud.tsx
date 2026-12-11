import React, { useEffect, useRef, useState } from 'react';
import {
  formatDayDeliveriesHudLine,
  getDeliveryHudStatus,
  getFirstDeliveryTutorialStep,
  INGREDIENT_NAMES,
  POTION_NAMES,
  shouldShowContractHudBlock,
  shouldShowNightRiskHudBlock,
} from '../game/alchemy';
import { getCameraZoomBounds } from '../game/bestiary';
import { adaptControlPromptText } from '../game/inputMode';
import type { HudSnapshot } from '../game/types';
import { BestiaryBookOverlay } from './BestiaryBookOverlay';
import { PixelBadgeIcon, PixelTrophyIcon } from './PixelBadgeIcon';
import { PixelCelestialIcon } from './PixelCelestialIcon';
import { PixelRaincoatIcon } from './PixelRaincoatIcon';
import { PixelShopItemIcon } from './PixelShopItemIcon';

interface GameHudProps {
  hud: HudSnapshot;
  onOpenAchievements: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleHeadBob: () => void;
  onToggleOverlay: (overlay: 'list' | 'map' | 'backpack') => void;
  onToggleWateringCan: () => void;
  onToggleCarryBox: () => void;
  onUseOilFlask: () => void;
  onUseSoundFlask: () => void;
  onUseFairySweet: () => void;
  onUseSprintTonic: () => void;
  onUseHotTea: () => void;
  onUseWarmElixir: () => void;
  onUnequipRaincoat: () => void;
  onTogglePolaroid: () => void;
  onShootPolaroid: () => void;
  onAdjustPolaroidZoom: (deltaSteps: number) => void;
  onToggleBestiary: () => void;
  onBestiaryPrevPage: () => void;
  onBestiaryNextPage: () => void;
  onBestiaryIndex: () => void;
  onBestiaryJumpToSpread: (spread: number) => void;
  onBestiaryCloseBook: () => void;
  onRequestLock: () => void;
  onSkipWakeCutscene: () => void;
}

type StatBarTone = 'health' | 'stamina' | 'oil';

const BAR_PALETTE: Record<
  StatBarTone,
  {
    trackClass: string;
    fill: string;
    highlight: string;
  }
> = {
  health: {
    trackClass: 'bg-black/65',
    fill: '#ffffff',
    highlight: '#ffffff',
  },
  stamina: {
    trackClass: 'bg-black/65',
    fill: '#ffffff',
    highlight: '#ffffff',
  },
  oil: {
    trackClass: 'bg-black/65',
    fill: '#ffffff',
    highlight: '#ffffff',
  },
};

const PixelStatBar: React.FC<{
  label: string;
  percent: number;
  tone: StatBarTone;
  widthClass: string;
}> = ({ label, percent, tone, widthClass }) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const fillUnits = clamped <= 0 ? 0 : Math.max(2, (clamped / 100) * 120);
  const palette = BAR_PALETTE[tone];

  return (
    <div className={widthClass}>
      <div className="ps1-hud-text mb-1 text-base leading-none">
        <span>{label}</span>
      </div>
      <div
        className={`h-5 w-full border-2 border-white p-[2px] shadow-[2px_2px_0px_#000000] sm:h-6 ${palette.trackClass}`}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamped)}
      >
        <svg
          viewBox="0 0 120 12"
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
          className="block h-full w-full"
          aria-hidden="true"
        >
          {fillUnits > 0 && (
            <>
              <rect x="0" y="0" width={fillUnits} height="12" fill={palette.fill} />
              <rect x="0" y="0" width={fillUnits} height="3" fill={palette.highlight} />
            </>
          )}
        </svg>
      </div>
    </div>
  );
};

const PixelHealingFlaskFpp: React.FC = () => (
  <div
    className="pointer-events-none fixed bottom-28 left-6 z-20 sm:bottom-32 sm:left-8"
    aria-hidden="true"
  >
    <div className="ps1-heal-flask relative h-28 w-28 sm:h-32 sm:w-32">
      {/* Subtle red pixel healing particles */}
      <span className="ps1-heal-spark-1 absolute left-9 top-3 h-1.5 w-1.5 bg-[#ff4d5a] shadow-[1px_1px_0px_#000000]" />
      <span className="ps1-heal-spark-2 absolute left-14 top-5 h-2 w-2 bg-[#ff99a2] shadow-[1px_1px_0px_#000000]" />
      <span className="ps1-heal-spark-3 absolute left-16 top-8 h-1.5 w-1.5 bg-[#d92332] shadow-[1px_1px_0px_#000000]" />
      <span className="ps1-heal-spark-1 absolute left-11 top-10 h-1.5 w-1.5 bg-[#ff4d5a] shadow-[1px_1px_0px_#000000]" />

      <svg
        viewBox="0 0 24 24"
        shapeRendering="crispEdges"
        className="block h-full w-full drop-shadow-[3px_3px_0px_#000000] [image-rendering:pixelated]"
      >
        {/* Cork stopper (pops free as the bottle tilts) */}
        <g className="ps1-heal-cork">
          <rect x="9" y="1" width="6" height="1" fill="#140708" />
          <rect x="9" y="2" width="1" height="3" fill="#140708" />
          <rect x="14" y="2" width="1" height="3" fill="#140708" />
          <rect x="10" y="2" width="4" height="3" fill="#8c5a2b" />
          <rect x="10" y="2" width="2" height="2" fill="#b87e46" />
          <rect x="12" y="3" width="2" height="2" fill="#5c3718" />
        </g>

        {/* Rustic bottle outline */}
        <rect x="8" y="5" width="8" height="1" fill="#140708" />
        <rect x="8" y="6" width="1" height="2" fill="#140708" />
        <rect x="15" y="6" width="1" height="2" fill="#140708" />
        <rect x="9" y="8" width="1" height="2" fill="#140708" />
        <rect x="14" y="8" width="1" height="2" fill="#140708" />
        <rect x="6" y="10" width="3" height="1" fill="#140708" />
        <rect x="15" y="10" width="3" height="1" fill="#140708" />
        <rect x="5" y="11" width="1" height="2" fill="#140708" />
        <rect x="18" y="11" width="1" height="2" fill="#140708" />
        <rect x="4" y="13" width="1" height="6" fill="#140708" />
        <rect x="19" y="13" width="1" height="6" fill="#140708" />
        <rect x="5" y="19" width="1" height="2" fill="#140708" />
        <rect x="18" y="19" width="1" height="2" fill="#140708" />
        <rect x="6" y="21" width="12" height="1" fill="#140708" />

        {/* Rustic glass neck & upper air pocket */}
        <rect x="9" y="6" width="6" height="2" fill="#c9ded9" />
        <rect x="10" y="6" width="2" height="2" fill="#eaf7f4" />
        <rect x="10" y="8" width="4" height="2" fill="#9cb5af" />
        <rect x="10" y="8" width="1" height="2" fill="#dff2ee" />
        <rect x="6" y="11" width="12" height="2" fill="#b4cec8" />
        <rect x="5" y="13" width="14" height="1" fill="#9cb5af" />

        {/* Glowing crimson/red healing liquid inside rustic glass */}
        <rect x="5" y="14" width="14" height="5" fill="#d92332" />
        <rect x="6" y="19" width="12" height="2" fill="#8f111d" />
        <rect x="6" y="14" width="11" height="2" fill="#ff4d5a" />
        <rect x="6" y="18" width="12" height="1" fill="#a81422" />
        <rect x="15" y="15" width="3" height="4" fill="#8f111d" />

        {/* Glass reflections & bright specular glint */}
        <rect x="6" y="12" width="2" height="5" fill="#ffd6da" opacity="0.85" />
        <rect x="7" y="11" width="2" height="1" fill="#ffffff" />
        <rect x="6" y="13" width="1" height="4" fill="#ffffff" />
        <rect x="17" y="12" width="1" height="6" fill="#7c9690" />
      </svg>
    </div>
  </div>
);

const PixelPauseIcon: React.FC = () => (
  <svg
    width={24}
    height={24}
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className="block drop-shadow-[2px_2px_0px_#000000]"
    aria-hidden="true"
  >
    {/* Dark pixel outline */}
    <rect x="3" y="2" width="4" height="12" fill="#000000" />
    <rect x="9" y="2" width="4" height="12" fill="#000000" />
    {/* Crisp white pixel pause bars */}
    <rect x="4" y="3" width="2" height="10" fill="#ffffff" />
    <rect x="10" y="3" width="2" height="10" fill="#ffffff" />
  </svg>
);

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  onOpenAchievements,
  onTogglePause,
  onToggleOverlay,
  onToggleWateringCan,
  onToggleCarryBox,
  onUseOilFlask,
  onUseSoundFlask,
  onUseFairySweet,
  onUseSprintTonic,
  onUseHotTea,
  onUseWarmElixir,
  onUnequipRaincoat,
  onTogglePolaroid,
  onShootPolaroid,
  onAdjustPolaroidZoom,
  onToggleBestiary,
  onBestiaryPrevPage,
  onBestiaryNextPage,
  onBestiaryIndex,
  onBestiaryJumpToSpread,
  onBestiaryCloseBook,
  onRequestLock,
  onSkipWakeCutscene,
}) => {
  const totalPackedBoxes = Object.values(hud.packedBoxes).reduce((a, b) => a + b, 0);
  const totalLoosePotions = (Object.values(hud.craftedPotions) as number[]).reduce(
    (a, b) => a + b,
    0
  );
  const activeContractIds =
    hud.activeContractOrderIds && hud.activeContractOrderIds.length > 0
      ? hud.activeContractOrderIds
      : hud.activeContractOrderId
      ? [hud.activeContractOrderId]
      : [];
  const activeContracts = activeContractIds
    .map((id) => hud.deliveries.find((d) => d.id === id && !d.delivered) ?? null)
    .filter((d): d is NonNullable<typeof d> => d !== null);
  const maxContracts = hud.upgrades.dragonflyDualCargo ? 2 : 1;
  const deliveryHud = getDeliveryHudStatus(hud);
  const tutorialStep = getFirstDeliveryTutorialStep(hud);
  const [tutorialCollapsed, setTutorialCollapsed] = useState(false);
  const handParcel =
    (hud.carriedParcels ?? []).find((p) => p.slot === 'hand') ??
    (hud.carriedParcels ?? [])[0] ??
    null;
  const rackParcel = (hud.carriedParcels ?? []).find((p) => p.slot === 'rack') ?? null;
  const activeParcelOrder = handParcel
    ? hud.deliveries.find((d) => d.id === handParcel.orderId) ?? null
    : hud.activeParcelTownId
    ? hud.deliveries.find((d) => d.townId === hud.activeParcelTownId) ?? null
    : null;
  const isTouch = hud.activeControlMode === 'touch';
  const keyTag = (tag: string) => (isTouch ? '' : `${tag} `);
  const modalOpen =
    hud.activeStation !== 'none' ||
    hud.activeDialogue !== null ||
    hud.activeOverlay !== 'none' ||
    hud.backpackOpen;

  const healthPct = Math.max(0, Math.min(100, (hud.health / Math.max(1, hud.maxHealth)) * 100));
  const [displayedHealthPct, setDisplayedHealthPct] = useState(healthPct);
  const displayedHealthRef = useRef(healthPct);

  useEffect(() => {
    const startPct = displayedHealthRef.current;
    if (healthPct <= startPct) {
      displayedHealthRef.current = healthPct;
      setDisplayedHealthPct(healthPct);
      return;
    }

    let rafId = 0;
    const durationMs = 460;
    const startTime = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startPct + (healthPct - startPct) * eased;
      displayedHealthRef.current = next;
      setDisplayedHealthPct(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [healthPct]);

  const staminaPct = Math.max(0, Math.min(100, (hud.stamina / Math.max(1, hud.maxStamina)) * 100));
  const oilRatio = Math.max(0, Math.min(1, hud.lanternOil / Math.max(1, hud.maxLanternOil)));
  const oilPct = Math.round(oilRatio * 100);

  if (hud.wakeCutscene.active) {
    const {
      phase,
      eyelidOpen,
      wakeLightBoost,
      fadeInAlpha,
      breathingOffset,
    } = hud.wakeCutscene;
    const steppedOpen = Math.round(Math.max(0, Math.min(1, eyelidOpen)) * 20) / 20;
    const isSleeping = phase === 'sleeping';
    const shutterHeightPct = isSleeping
      ? 50
      : Math.round((1 - steppedOpen) * 50 * 10) / 10;
    const closedMaskOpacity = isSleeping
      ? Math.round((0.88 - breathingOffset * 0.1) * 100) / 100
      : Math.round((1 - steppedOpen) * 0.78 * 100) / 100;
    const glowOpacity =
      Math.round(Math.max(0, Math.min(1, wakeLightBoost)) * 0.36 * 100) / 100;
    const veilOpacity =
      Math.round(Math.max(0, Math.min(1, fadeInAlpha)) * 100) / 100;

    return (
      <div
        className="pointer-events-auto fixed inset-0 z-20 flex cursor-pointer flex-col justify-between select-none"
        role="button"
        tabIndex={0}
        aria-label="Pular cena inicial"
        onClick={(e) => {
          e.stopPropagation();
          onSkipWakeCutscene();
        }}
        onKeyDown={(e) => {
          if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
            e.preventDefault();
            onSkipWakeCutscene();
          }
        }}
      >
        {/* Top & bottom first-person PS1 pixel-art eyelid shutters */}
        <div
          className="pointer-events-none fixed inset-x-0 top-0 z-20 border-b-2 border-[#2a170b] bg-[#0b0603]"
          style={{ height: `${shutterHeightPct}%` }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none fixed inset-x-0 bottom-0 z-20 border-t-2 border-[#2a170b] bg-[#0b0603]"
          style={{ height: `${shutterHeightPct}%` }}
          aria-hidden="true"
        />

        {/* Subtle closed-eyelid / blink shadow + calm breathing glow while sleeping */}
        {closedMaskOpacity > 0.01 && (
          <div
            className="pointer-events-none fixed inset-0 z-10"
            style={{
              opacity: closedMaskOpacity,
              background: isSleeping
                ? 'radial-gradient(ellipse at center, rgba(46, 26, 12, 0.92) 0%, rgba(11, 6, 3, 0.98) 72%)'
                : '#0b0603',
            }}
            aria-hidden="true"
          />
        )}

        {/* Warm daylight entering as the player blinks twice and wakes up */}
        {glowOpacity > 0.01 && (
          <div
            className="pointer-events-none fixed inset-0 z-10"
            style={{
              opacity: glowOpacity,
              background:
                'radial-gradient(ellipse at center, rgba(255, 224, 148, 0.72) 0%, rgba(255, 184, 88, 0.24) 55%, rgba(18, 11, 6, 0) 85%)',
            }}
            aria-hidden="true"
          />
        )}

        {/* Initial fade-in from title screen */}
        {veilOpacity > 0.01 && (
          <div
            className="pointer-events-none fixed inset-0 z-30 bg-[#0b0603]"
            style={{ opacity: veilOpacity }}
            aria-hidden="true"
          />
        )}

        <div />

        {/* Unobtrusive pixel-art skip prompt */}
        <div className="relative z-30 mb-6 flex justify-center px-4 sm:mb-8">
          <span className="ps1-hud-text text-sm font-bold tracking-wide text-white/95 sm:text-base">
            {isTouch ? 'Toque na tela para pular' : '[Espaço / E] Pular'}
          </span>
        </div>
      </div>
    );
  }

  if (hud.jumpscare.active) {
    const phraseSlots = [
      'left-[8%] top-[12%] -rotate-6 text-2xl sm:text-3xl text-white',
      'right-[9%] top-[15%] rotate-6 text-2xl sm:text-4xl text-[#ffd0d6]',
      'left-[12%] bottom-[16%] rotate-3 text-3xl sm:text-4xl text-white',
      'right-[10%] bottom-[14%] -rotate-3 text-2xl sm:text-3xl text-[#ff8f9b]',
      'left-[24%] top-[7%] rotate-2 text-xl sm:text-2xl text-white',
      'right-[22%] bottom-[9%] -rotate-6 text-2xl sm:text-3xl text-[#ffd0d6]',
      'left-[4%] top-[44%] -rotate-12 text-2xl sm:text-3xl text-[#ff8f9b]',
      'right-[4%] top-[48%] rotate-12 text-2xl sm:text-3xl text-white',
      'left-[18%] top-[28%] rotate-3 text-xl sm:text-2xl text-[#ffd0d6]',
      'right-[17%] top-[30%] -rotate-6 text-xl sm:text-2xl text-white',
      'left-[16%] bottom-[32%] -rotate-3 text-2xl sm:text-3xl text-white',
      'right-[18%] bottom-[30%] rotate-6 text-2xl sm:text-3xl text-[#ff8f9b]',
      'left-[36%] top-[6%] -rotate-2 text-2xl sm:text-3xl text-white',
      'left-[34%] bottom-[7%] rotate-3 text-2xl sm:text-4xl text-[#ffd0d6]',
      'left-[5%] top-[23%] rotate-6 text-lg sm:text-2xl text-white',
      'right-[6%] top-[67%] -rotate-6 text-xl sm:text-3xl text-[#ff8f9b]',
      'left-[6%] bottom-[26%] rotate-12 text-lg sm:text-2xl text-[#ffd0d6]',
      'right-[6%] top-[26%] -rotate-12 text-lg sm:text-2xl text-white',
      'left-[29%] top-[19%] rotate-1 text-xl sm:text-3xl text-[#ff8f9b]',
      'right-[28%] top-[21%] -rotate-2 text-xl sm:text-3xl text-white',
      'left-[28%] bottom-[22%] -rotate-3 text-xl sm:text-2xl text-[#ffd0d6]',
      'right-[28%] bottom-[21%] rotate-2 text-xl sm:text-3xl text-white',
      'left-[44%] top-[14%] rotate-3 text-2xl sm:text-3xl text-[#ff8f9b]',
      'left-[40%] bottom-[16%] -rotate-3 text-2xl sm:text-3xl text-white',
      'left-[12%] top-[58%] -rotate-6 text-xl sm:text-2xl text-[#ffd0d6]',
      'right-[14%] top-[58%] rotate-6 text-xl sm:text-2xl text-white',
      'left-[39%] top-[80%] rotate-2 text-2xl sm:text-4xl text-[#ff8f9b]',
      'left-[38%] top-[3%] -rotate-3 text-2xl sm:text-4xl text-white',
    ];
    const visiblePhrases = phraseSlots.slice(0, Math.max(1, hud.jumpscare.phraseCount));

    return (
      <div
        className="ps1-jumpscare-backdrop pointer-events-auto fixed inset-0 z-50 flex items-center justify-center overflow-hidden select-none"
        role="alert"
        aria-live="assertive"
      >
        <div className="ps1-jumpscare-face relative z-10 h-64 w-64 sm:h-88 sm:w-88">
          <svg
            viewBox="0 0 32 32"
            shapeRendering="crispEdges"
            className="block h-full w-full drop-shadow-[0_0_24px_rgba(255,20,38,0.6)]"
            aria-hidden="true"
          >
            {/* Pale cracked skull/mask */}
            <rect x="6" y="2" width="20" height="28" fill="#170b10" />
            <rect x="4" y="5" width="24" height="22" fill="#170b10" />
            <rect x="7" y="3" width="18" height="25" fill="#d6cdc4" />
            <rect x="5" y="6" width="22" height="19" fill="#c7bdb3" />
            <rect x="9" y="5" width="14" height="8" fill="#e6ddd4" />

            {/* Fracture lines */}
            <rect x="15" y="3" width="1" height="5" fill="#3a232b" />
            <rect x="16" y="7" width="2" height="1" fill="#3a232b" />
            <rect x="8" y="8" width="3" height="1" fill="#4f323b" />
            <rect x="21" y="9" width="3" height="1" fill="#4f323b" />

            {/* Deep hollow eye sockets & glowing crimson pinprick pupils */}
            <rect x="7" y="10" width="7" height="6" fill="#090306" />
            <rect x="18" y="10" width="7" height="6" fill="#090306" />
            <rect x="10" y="12" width="2" height="2" fill="#ff1e2d" />
            <rect x="20" y="12" width="2" height="2" fill="#ff1e2d" />
            <rect x="10" y="12" width="1" height="1" fill="#ffffff" />
            <rect x="20" y="12" width="1" height="1" fill="#ffffff" />

            {/* Dark weeping tear streaks */}
            <rect x="9" y="16" width="2" height="10" fill="#1b070e" />
            <rect x="11" y="16" width="1" height="7" fill="#3b0c1b" />
            <rect x="21" y="16" width="2" height="10" fill="#1b070e" />
            <rect x="20" y="16" width="1" height="7" fill="#3b0c1b" />

            {/* Gaping howling jaw with jagged bone teeth */}
            <rect x="10" y="19" width="12" height="9" fill="#070204" />
            <rect x="11" y="19" width="2" height="2" fill="#e8dfd6" />
            <rect x="15" y="19" width="2" height="2" fill="#e8dfd6" />
            <rect x="19" y="19" width="2" height="2" fill="#e8dfd6" />
            <rect x="12" y="26" width="2" height="2" fill="#d6cdc4" />
            <rect x="16" y="26" width="2" height="2" fill="#d6cdc4" />
            <rect x="20" y="26" width="1" height="2" fill="#d6cdc4" />
          </svg>
        </div>

        {visiblePhrases.map((slotClass, idx) => (
          <span
            key={idx}
            className={`pointer-events-none fixed z-20 font-['Silkscreen',monospace] font-bold tracking-tight ${
              idx % 2 === 0 ? 'ps1-jumpscare-phrase-a' : 'ps1-jumpscare-phrase-b'
            } ${slotClass}`}
          >
            fica comigo :(
          </span>
        ))}
      </div>
    );
  }

  const lensDef = getCameraZoomBounds(
    hud.upgrades.cameraLensLevel,
    hud.upgrades.cameraWideAngleLevel
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
      {hud.polaroidFlashAlpha > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 z-40 bg-[#fffef5]"
          style={{ opacity: hud.polaroidFlashAlpha }}
          aria-hidden="true"
        />
      )}
      {hud.polaroidViewfinderActive && !modalOpen && (
        <div
          className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between p-4 sm:p-8"
          aria-label="Visor da Câmera Polaroid"
        >
          {/* Vintage dark aperture veil + framed Polaroid viewfinder window */}
          <div className="pointer-events-none fixed inset-0 bg-black/30" aria-hidden="true" />
          <div className="relative z-10 mt-14 flex flex-wrap items-center justify-center gap-3 text-xs font-bold uppercase tracking-wider text-white sm:text-sm">
            <span className="ps1-hud-text border border-white/75 bg-black/60 px-2.5 py-1">
              {lensDef.name}
            </span>
            <span className="ps1-hud-text border border-white/75 bg-black/60 px-2.5 py-1">
              ZOOM x{hud.polaroidZoom.toFixed(1)} ({hud.polaroidMinZoom.toFixed(1)}x–{hud.polaroidMaxZoom.toFixed(1)}x)
            </span>
          </div>

          {/* Center framing rectangle + '+' reticle */}
          <div
            className="pointer-events-none relative z-10 flex h-[56vh] w-[min(78vw,66vh)] items-center justify-center border-2 border-white/80 shadow-[0_0_0_200vmax_rgba(8,6,4,0.36)]"
            aria-hidden="true"
          >
            {/* Corner ticks */}
            <span className="absolute -left-1 -top-1 h-5 w-5 border-l-4 border-t-4 border-white" />
            <span className="absolute -right-1 -top-1 h-5 w-5 border-r-4 border-t-4 border-white" />
            <span className="absolute -bottom-1 -left-1 h-5 w-5 border-b-4 border-l-4 border-white" />
            <span className="absolute -bottom-1 -right-1 h-5 w-5 border-b-4 border-r-4 border-white" />

            {/* '+' Center Reticle */}
            <div className="relative flex items-center justify-center">
              <span className="h-0.5 w-6 bg-white shadow-[1px_1px_0px_#000000]" />
              <span className="absolute h-6 w-0.5 bg-white shadow-[1px_1px_0px_#000000]" />
            </div>
          </div>

          {/* Zoom & shutter controls bar */}
          <div className="pointer-events-auto relative z-10 mb-20 flex flex-wrap items-center justify-center gap-2 sm:mb-16">
            <button
              type="button"
              tabIndex={-1}
              disabled={hud.polaroidZoom <= hud.polaroidMinZoom + 0.01}
              onClick={(e) => {
                e.currentTarget.blur();
                onAdjustPolaroidZoom(-1);
              }}
              className="ps1-hud-btn cursor-pointer border-2 border-white/85 bg-black/60 px-2.5 py-1 text-sm font-bold text-white disabled:opacity-45"
            >
              - Zoom
            </button>
            <button
              type="button"
              tabIndex={-1}
              disabled={hud.polaroidZoom >= hud.polaroidMaxZoom - 0.01}
              onClick={(e) => {
                e.currentTarget.blur();
                onAdjustPolaroidZoom(1);
              }}
              className="ps1-hud-btn cursor-pointer border-2 border-white/85 bg-black/60 px-2.5 py-1 text-sm font-bold text-white disabled:opacity-45"
            >
              + Zoom
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onShootPolaroid();
              }}
              className="ps1-hud-btn cursor-pointer border-2 border-[#ffe885] bg-black/75 px-3 py-1 text-sm font-bold text-[#ffe885]"
            >
              {isTouch ? 'Fotografar' : '[Clique] Fotografar'}
            </button>
            <span className="ps1-hud-text px-2 text-xs font-bold text-white/95 sm:text-sm">
              {isTouch ? 'Toque em Câmera para guardar' : '[Scroll] Zoom · [X] Guardar'}
            </span>
          </div>
        </div>
      )}
      {hud.healAnimActive && <PixelHealingFlaskFpp key={hud.healAnimId} />}
      {hud.sneezeAnimActive && (
        <div
          key={hud.sneezeAnimId}
          className="ps1-sneeze-popup pointer-events-none fixed left-1/2 top-[35%] z-25 flex -translate-x-1/2 flex-col items-center"
          aria-live="polite"
        >
          <span className="ps1-hud-text text-xl font-bold tracking-wider text-[#e3f5ff] sm:text-2xl">
            Atchim!
          </span>
          <div className="relative mt-1 h-4 w-20" aria-hidden="true">
            <span className="ps1-sneeze-drop-l absolute left-5 top-0 h-1.5 w-1.5 bg-[#d9f4ff] shadow-[1px_1px_0px_#000000]" />
            <span className="ps1-sneeze-drop-r absolute right-5 top-0 h-1.5 w-1.5 bg-[#ffffff] shadow-[1px_1px_0px_#000000]" />
            <span className="ps1-sneeze-drop-l absolute left-8 top-1 h-1 w-1 bg-[#9cd9ff] shadow-[1px_1px_0px_#000000]" />
            <span className="ps1-sneeze-drop-r absolute right-8 top-1 h-1 w-1 bg-[#d9f4ff] shadow-[1px_1px_0px_#000000]" />
          </div>
        </div>
      )}

      {(hud.isBeingDragged || hud.dragIntensity > 0.05) && (
        <div
          className="vignette-drag-pulse pointer-events-none fixed inset-0 z-20"
          aria-hidden="true"
        />
      )}
      {!hud.isBeingDragged && hud.health < 45 && (
        <div
          className="vignette-low-health pointer-events-none fixed inset-0"
          aria-hidden="true"
        />
      )}
      {hud.soakedIntensity > 0.05 && !hud.wearingRaincoat && (
        <div
          className="vignette-rain-soaked pointer-events-none fixed inset-0 z-[12]"
          style={{ opacity: Math.min(1, 0.35 + hud.soakedIntensity * 0.65) }}
          aria-hidden="true"
        >
          <span className="rain-soaked-drop" style={{ left: '14%', top: '8%', animationDelay: '0ms' }} />
          <span className="rain-soaked-drop" style={{ left: '28%', top: '5%', animationDelay: '280ms' }} />
          <span className="rain-soaked-drop" style={{ left: '47%', top: '11%', animationDelay: '540ms' }} />
          <span className="rain-soaked-drop" style={{ left: '66%', top: '6%', animationDelay: '160ms' }} />
          <span className="rain-soaked-drop" style={{ left: '83%', top: '9%', animationDelay: '410ms' }} />
          <span className="rain-soaked-drop" style={{ left: '22%', top: '72%', animationDelay: '350ms' }} />
          <span className="rain-soaked-drop" style={{ left: '76%', top: '70%', animationDelay: '690ms' }} />
        </div>
      )}
      {hud.wearingRaincoat && (
        <div
          className="raincoat-hood-rim pointer-events-none fixed inset-0 z-[11]"
          aria-hidden="true"
        />
      )}

      {hud.isBeingDragged && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-30 flex justify-center px-4">
          <div className="ps1-hud-text text-center text-base">
            <div className="font-bold tracking-wide">
              {(hud.dragMonsterName ?? 'Criatura').toUpperCase()} AGARROU VOCÊ! (
              {Math.round(Math.min(100, Math.max(0, hud.struggleProgress * 100)))}%)
            </div>
            <div className="mt-1 font-bold">
              {adaptControlPromptText('[Aperte E repetidamente para se soltar]', hud.activeControlMode)}
            </div>
            <div className="mt-1">
              {adaptControlPromptText('(ou Espaço)', hud.activeControlMode)}
            </div>
          </div>
        </div>
      )}

      {/* TOP BAR (Totally Transparent, White Text + Hard Black Shadow) */}
      <div className="flex items-start justify-between gap-6">
        {/* Top-Left: Time Cycle, Day & Active Contract Status */}
        <div className="ps1-hud-text flex max-w-sm flex-col gap-2.5 lg:max-w-md">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-xl font-bold leading-normal">
              <PixelCelestialIcon hourFloat={hud.hourFloat} day={hud.day} />
              <span>
                {hud.clockText} · {hud.phase}
              </span>
            </div>
            <div className="text-base leading-normal">
              {formatDayDeliveriesHudLine(hud.day, hud.completedDeliveriesCount)}
            </div>
          </div>
          {shouldShowContractHudBlock(hud, activeContracts.length) && (
            <div className="flex flex-col gap-2">
              {activeContracts.map((contract) => {
                const parcel =
                  (hud.carriedParcels ?? []).find((p) => p.orderId === contract.id) ?? null;
                const isLegacySingle =
                  activeContracts.length === 1 && contract.id === hud.activeContractOrderId;
                let stepText = '';
                if (parcel) {
                  stepText = `${
                    parcel.slot === 'rack' ? 'Traseira da Libélula' : 'Em Mãos'
                  } · ${contract.townName}${
                    contract.houseLabel ? ` (${contract.houseLabel})` : ''
                  }`;
                } else if (isLegacySingle && deliveryHud.stepLine) {
                  stepText = deliveryHud.stepLine;
                } else if ((hud.craftedPotions[contract.potionId] ?? 0) > 0) {
                  stepText = `Embalar na Bancada [E] → ${contract.townName}`;
                } else {
                  stepText = `Preparar no Caldeirão → ${contract.townName}${
                    contract.houseLabel ? ` (${contract.houseLabel})` : ''
                  }`;
                }
                return (
                  <div key={contract.id} className="flex flex-col gap-0.5">
                    <div className="text-base font-bold leading-snug sm:text-lg">
                      Contrato #{contract.orderNumber}: {contract.potionName}
                    </div>
                    <div className="text-sm leading-snug sm:text-base">{stepText}</div>
                  </div>
                );
              })}
            </div>
          )}
          {shouldShowNightRiskHudBlock(hud) && (
            <div className="text-base leading-relaxed">
              {hud.onSafeShortcut
                ? 'Atalho Seguro (Mapa)'
                : hud.inCrossroadsFog
                ? 'Névoa da Encruzilhada'
                : hud.nightEscalation >= 0.75
                ? 'Noite Crítica'
                : hud.nightEscalation >= 0.4
                ? 'Noite Densa'
                : 'Anoitecer'}
              {hud.nightEscalation > 0.1
                ? ` · Risco ${Math.round(Math.min(100, hud.nightEscalation * 100))}%`
                : ''}
              {hud.weatherState === 'heavy_rain'
                ? ' · Chuva Forte'
                : hud.weatherState === 'light_rain'
                ? ' · Chuva Leve'
                : ''}
            </div>
          )}
          {(hud.nearCampfire || hud.coldImmunityTimer > 0) && (
            <div className="text-sm font-bold leading-snug text-[#ffb86c]">
              {hud.nearCampfire ? 'Aquecendo na Fogueira · ' : ''}
              {hud.coldImmunityTimer > 0
                ? `Imune ao Frio · ${Math.ceil(hud.coldImmunityTimer)}s`
                : 'Calor reconfortante'}
            </div>
          )}
          {hud.hasCold ? (
            <div className="text-sm font-bold leading-snug text-[#bfe6ff]">
              Resfriado ·{' '}
              {hud.consumables.hotTeas > 0
                ? adaptControlPromptText('Tome Chá Quente [H]', hud.activeControlMode)
                : 'Procure Chá Quente nas lojas ou durma'}
            </div>
          ) : hud.pendingCold ? (
            <div className="text-sm font-bold leading-snug text-[#ffe885]">
              Friagem acumulada · Risco de resfriado amanhã
            </div>
          ) : hud.coldImmunityTimer <= 0 && hud.rainExposure >= 35 && hud.rainIntensity >= 0.15 ? (
            <div className="text-sm font-bold leading-snug text-[#d4ecff]">
              Frio da chuva: {hud.rainExposure}%
            </div>
          ) : null}
        </div>

        {/* Top-Right: Conquistas + Pause Button + Bark Coins (Login & Title Settings stay exclusive to Title Screen) */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              tabIndex={-1}
              title={`Conquistas (${hud.achievements.unlockedIds.length}/12)`}
              aria-label="Conquistas"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenAchievements();
              }}
              className="ps1-hud-btn flex cursor-pointer items-center gap-1 whitespace-nowrap px-1.5 py-0.5 text-sm font-bold text-[#ffd966] hover:scale-105"
            >
              <PixelTrophyIcon
                size={18}
                gold={hud.achievements.unlockedIds.length > 0}
              />
              <span>{hud.achievements.unlockedIds.length}/12</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              title={isTouch ? 'Pausar' : 'Pausar [Esc / P]'}
              aria-label="Pausar"
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              className="ps1-hud-btn flex cursor-pointer items-center justify-center p-0.5 hover:scale-105"
            >
              <PixelPauseIcon />
            </button>
          </div>

          <div className="ps1-hud-text flex items-center gap-1.5 text-base font-bold">
            <span className="inline-flex drop-shadow-[2px_2px_0px_#000000]">
              <PixelShopItemIcon id="bark_coin" size={18} />
            </span>
            <span>{hud.barkCoins} cascas</span>
          </div>

          {tutorialStep &&
            !modalOpen &&
            !hud.polaroidViewfinderActive &&
            !(hud.holdingBestiary && hud.bestiaryBookPhase !== 'closed') && (
            tutorialCollapsed ? (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setTutorialCollapsed(false);
                }}
                className="font-pixel ps1-hud-text mt-1 cursor-pointer border-2 border-white bg-transparent px-2.5 py-1 text-sm font-bold text-white shadow-[2px_2px_0px_#000000] hover:underline hover:decoration-2 hover:underline-offset-4 focus-visible:outline-none"
              >
                [+] Tutorial ({tutorialStep.stepNumber}/{tutorialStep.totalSteps})
              </button>
            ) : (
              <aside
                aria-label="Tutorial da primeira entrega"
                className="font-pixel ps1-hud-text mt-1 max-w-[280px] border-2 border-white bg-transparent p-2.5 text-left text-white shadow-[2px_2px_0px_#000000] sm:max-w-[320px] sm:p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold leading-none text-white sm:text-sm">
                    Tutorial 1ª Entrega ({tutorialStep.stepNumber}/{tutorialStep.totalSteps})
                  </span>
                  <button
                    type="button"
                    tabIndex={-1}
                    title="Ocultar tutorial"
                    aria-label="Ocultar tutorial"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setTutorialCollapsed(true);
                    }}
                    className="ps1-hud-btn cursor-pointer px-1 text-sm font-bold leading-none text-white"
                  >
                    [–]
                  </button>
                </div>
                <div
                  className="mt-1.5 h-1.5 w-full overflow-hidden border border-white/75"
                  aria-hidden="true"
                >
                  <div
                    className="h-full bg-[#4ade80] transition-[width] duration-300"
                    style={{
                      width: `${Math.round((tutorialStep.stepNumber / tutorialStep.totalSteps) * 100)}%`,
                    }}
                  />
                </div>
                <div className="mt-2 flex flex-col gap-1.5">
                  <div className="text-sm font-bold leading-snug text-[#ffe885] sm:text-base">
                    {tutorialStep.heading}
                  </div>
                  <p className="whitespace-pre-line text-xs font-normal leading-snug text-white sm:text-sm">
                    {adaptControlPromptText(tutorialStep.instruction, hud.activeControlMode)}
                  </p>
                  <p className="whitespace-pre-line text-xs font-normal leading-snug text-white/95 sm:text-sm">
                    {adaptControlPromptText(tutorialStep.tip, hud.activeControlMode)}
                  </p>
                </div>
              </aside>
            )
          )}
        </div>
      </div>

      {/* TOP-CENTER: Mounted Flight Controls, Toast & Pointer Lock Prompt */}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-20 flex flex-col items-center gap-1.5 px-4 text-center sm:top-6">
        {hud.isMounted && !hud.isBeingDragged && !isTouch && (
          <div className="ps1-hud-text text-base font-bold leading-snug">
            [E] DESMONTAR · [ESPAÇO] SUBIR · [CTRL] DESCER
          </div>
        )}
        {hud.recentBadgeUnlock && (
          <div
            key={hud.recentBadgeUnlock.unlockSeq}
            className="ps1-wood-box flex max-w-md items-center gap-3 border-[#ffd966] px-3.5 py-2 text-left"
            role="status"
            aria-live="polite"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#ffd966] bg-[#2a170b]">
              <PixelBadgeIcon id={hud.recentBadgeUnlock.id} unlocked size={26} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold uppercase tracking-wider text-[#ffd966]">
                Conquista Desbloqueada
              </div>
              <div className="truncate text-sm font-bold text-white">
                {hud.recentBadgeUnlock.title}
              </div>
            </div>
          </div>
        )}
        {hud.bestiaryAlertText && (
          <div
            className="ps1-hud-text border-2 border-[#ffe885] bg-[#1a110a]/85 px-4 py-1.5 text-sm font-bold tracking-wide text-[#ffe885] shadow-[2px_2px_0px_#000000] sm:text-base"
            role="status"
            aria-live="polite"
          >
            {hud.bestiaryAlertText} ({hud.bestiaryDiscoveredCount}/{hud.bestiaryTotalCount})
          </div>
        )}
        {hud.toastMessage && (
          <div className="ps1-hud-text max-w-xl text-base font-bold leading-snug">
            {adaptControlPromptText(hud.toastMessage, hud.activeControlMode)}
          </div>
        )}
        {!hud.isPointerLocked &&
          !modalOpen &&
          !isTouch &&
          !(hud.holdingBestiary && hud.bestiaryBookPhase === 'open') && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRequestLock();
            }}
            className="ps1-hud-btn pointer-events-auto cursor-pointer text-base font-bold"
          >
            &gt; Clique na tela para travar o mouse (ou arraste / setas)
          </button>
        )}
      </div>

      {/* CENTER RETICLE & INTERACTION PROMPT (Transparent, White Text + Hard Shadow) */}
      {!hud.backpackOpen && !hud.polaroidViewfinderActive && !(hud.holdingBestiary && hud.bestiaryBookPhase === 'open') && (
        <div className="pointer-events-none fixed left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
          <div
            className={`bg-white shadow-[2px_2px_0px_#000000] transition-transform duration-150 ${
              hud.activePrompt?.available ? 'h-2.5 w-2.5 scale-125' : 'h-1.5 w-1.5'
            }`}
          />
          {hud.activePrompt && (
            <div className="ps1-hud-text mt-4 text-center text-base">
              {hud.activePrompt.label && (
                <div className="font-bold leading-snug">{hud.activePrompt.label}</div>
              )}
              {hud.activePrompt.hint && (
                <div className="font-bold leading-snug">
                  {adaptControlPromptText(hud.activePrompt.hint, hud.activeControlMode)}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* CRISP UI TYPOGRAPHY OVERLAY FOR OPEN 3D BESTIARY BOOK */}
      {hud.holdingBestiary &&
        hud.bestiaryBookPhase === 'open' &&
        !modalOpen &&
        !hud.polaroidViewfinderActive && (
          <BestiaryBookOverlay
            hud={hud}
            onBestiaryPrevPage={onBestiaryPrevPage}
            onBestiaryNextPage={onBestiaryNextPage}
            onBestiaryIndex={onBestiaryIndex}
            onBestiaryJumpToSpread={onBestiaryJumpToSpread}
            onBestiaryCloseBook={onBestiaryCloseBook}
          />
        )}

      {/* DIEGETIC 3D BESTIARY PAGE NAVIGATION BAR (No 2D Pop-up!) */}
      {hud.holdingBestiary &&
        !modalOpen &&
        !hud.polaroidViewfinderActive &&
        !(isTouch && hud.bestiaryBookPhase === 'open') && (
        <div className="pointer-events-auto fixed bottom-16 left-1/2 z-20 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2 sm:bottom-20">
          {hud.bestiaryBookPhase === 'open' ? (
            <>
              <button
                type="button"
                tabIndex={-1}
                disabled={hud.bestiaryBookSpread <= 0}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onBestiaryPrevPage();
                }}
                className="ps1-hud-btn cursor-pointer border border-white/80 bg-black/55 px-2.5 py-1 text-xs font-bold text-white disabled:opacity-40 sm:text-sm"
              >
                &lt; Pág. Ant.
              </button>
              <button
                type="button"
                tabIndex={-1}
                disabled={hud.bestiaryBookSpread === 0}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onBestiaryIndex();
                }}
                className="ps1-hud-btn cursor-pointer border border-white/80 bg-black/55 px-2.5 py-1 text-xs font-bold text-white disabled:opacity-45 sm:text-sm"
              >
                Índice ({hud.bestiaryBookSpread}/{hud.bestiaryBookTotalSpreads - 1})
              </button>
              <button
                type="button"
                tabIndex={-1}
                disabled={hud.bestiaryBookSpread >= hud.bestiaryBookTotalSpreads - 1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onBestiaryNextPage();
                }}
                className="ps1-hud-btn cursor-pointer border border-white/80 bg-black/55 px-2.5 py-1 text-xs font-bold text-white disabled:opacity-40 sm:text-sm"
              >
                Próx. Pág. &gt;
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onBestiaryCloseBook();
                }}
                className="ps1-hud-btn cursor-pointer border border-[#ffe885]/85 bg-black/55 px-2.5 py-1 text-xs font-bold text-[#ffe885] sm:text-sm"
              >
                Fechar Capa
              </button>
            </>
          ) : hud.bestiaryBookPhase === 'closed' ? (
            <span className="ps1-hud-text pointer-events-none text-xs font-bold text-white/95 sm:text-sm">
              {isTouch
                ? 'Toque no livro para abrir o Bestiário'
                : '[Clique no Livro] Abrir Bestiário'}
            </span>
          ) : null}
        </div>
      )}

      {/* 3D BACKPACK HOVER TOOLTIP & CONTROLS HINT */}
      {hud.backpackOpen && hud.backpackHoveredItem && (
        <div
          className="font-pixel pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-full whitespace-nowrap border-2 border-[#ffe885] bg-black/85 px-2.5 py-1 text-sm font-bold text-[#fff4b8] shadow-[2px_2px_0px_#000000] sm:text-base"
          style={{
            left: `${Math.round(hud.backpackHoveredItem.screenX)}px`,
            top: `${Math.round(hud.backpackHoveredItem.screenY)}px`,
          }}
        >
          {hud.backpackHoveredItem.name}
          {hud.backpackHoveredItem.showCount !== false ? ` (x${hud.backpackHoveredItem.count})` : ''}
        </div>
      )}

      {hud.backpackOpen && (
        <div className="ps1-hud-text pointer-events-none fixed bottom-24 left-1/2 z-20 max-w-[92vw] -translate-x-1/2 text-center text-xs font-bold sm:whitespace-nowrap sm:text-sm">
          {hud.backpackEmpty
            ? isTouch
              ? 'Mochila vazia · Toque em Mochila para fechar'
              : 'Mochila vazia · [1 / Esc] Fechar'
            : isTouch
            ? 'Toque no item para usar ou equipar · Mochila para fechar'
            : '[Setas / WASD] Navegar · [Clique / E] Selecionar · [1 / Esc] Fechar'}
        </div>
      )}

      {/* BOTTOM CLUSTER (Totally Transparent, White Text + Hard Shadow) */}
      <div className="flex items-end justify-between gap-6">
        {/* Bottom-Left: Line 1 (Vida Bar) -> Line 2 (Energia Bar) -> Line 3 ([1] Mochila, [2] Lista & [3] Mapa) */}
        <div className="flex flex-col gap-2">
          {/* Linha 1: Barra de Vida */}
          <PixelStatBar
            label="Vida"
            percent={displayedHealthPct}
            tone="health"
            widthClass="w-48 sm:w-56"
          />

          {/* Linha 2: Barra de Energia (mais curta que a de Vida: ~71% a 75%) */}
          <PixelStatBar
            label="Energia"
            percent={staminaPct}
            tone="stamina"
            widthClass="w-36 sm:w-40"
          />

          {/* Linha 3 (Base): [1] Mochila, [2] Lista e [3] Mapa */}
          <div className="pointer-events-auto mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleOverlay('backpack');
              }}
              className={`ps1-hud-btn cursor-pointer text-base font-bold ${
                hud.backpackOpen ? 'underline decoration-2 underline-offset-4' : ''
              } ${isTouch ? 'py-1' : ''}`}
            >
              {hud.backpackOpen ? '> ' : ''}{keyTag('[1]')}Mochila ({totalLoosePotions})
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleOverlay('list');
              }}
              className={`ps1-hud-btn cursor-pointer text-base font-bold ${
                hud.activeOverlay === 'list' ? 'underline decoration-2 underline-offset-4' : ''
              } ${isTouch ? 'py-1' : ''}`}
            >
              {hud.activeOverlay === 'list' ? '> ' : ''}{keyTag('[2]')}Lista (
              {activeContracts.length}/{maxContracts})
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleOverlay('map');
              }}
              className={`ps1-hud-btn cursor-pointer text-base font-bold ${
                hud.activeOverlay === 'map' ? 'underline decoration-2 underline-offset-4' : ''
              } ${isTouch ? 'py-1' : ''}`}
            >
              {hud.activeOverlay === 'map' ? '> ' : ''}{keyTag('[3]')}Mapa
            </button>
          </div>
        </div>

        {/* Bottom-Right: Line 1 (Barra de Óleo) -> Line 2 ([R] Óleo (x/2)) */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          {(hud.sprintBoostTimer > 0 || hud.coldImmunityTimer > 0) && (
            <div className="flex flex-wrap items-center justify-end gap-3">
              {hud.sprintBoostTimer > 0 && (
                <div className="ps1-hud-text text-base font-bold">
                  Tônico Ativo {Math.ceil(hud.sprintBoostTimer)}s
                </div>
              )}
              {hud.coldImmunityTimer > 0 && (
                <div className="ps1-hud-text text-base font-bold text-[#ffb86c]">
                  Imune ao Frio {Math.ceil(hud.coldImmunityTimer)}s
                </div>
              )}
            </div>
          )}

          {(hud.consumables.soundFlasks > 0 ||
            hud.consumables.fairySweets > 0 ||
            hud.consumables.sprintTonics > 0 ||
            hud.consumables.hotTeas > 0 ||
            hud.consumables.warmElixirs > 0 ||
            hud.hasWateringCan ||
            hud.hasBestiaryKit ||
            (hud.hasRaincoat && hud.wearingRaincoat) ||
            hud.equippedPotionId !== null ||
            hud.equippedIngredientId !== null ||
            hud.holdingEmptyFlask ||
            hud.carryingPurchasedOilBarrel ||
            totalPackedBoxes > 0) && (
            <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
              {hud.equippedPotionId && !hud.isCarryingBox && (
                <span className="ps1-hud-text text-base font-bold">
                  Em mãos: {POTION_NAMES[hud.equippedPotionId]}
                </span>
              )}
              {hud.holdingEmptyFlask && !hud.isCarryingBox && (
                <span className="ps1-hud-text text-base font-bold">Em mãos: Frasco Vazio</span>
              )}
              {hud.equippedIngredientId && !hud.isCarryingBox && (
                <span className="ps1-hud-text text-base font-bold">
                  Em mãos: {INGREDIENT_NAMES[hud.equippedIngredientId]}
                </span>
              )}
              {hud.carryingPurchasedOilBarrel && (
                <span className="ps1-hud-text text-base font-bold text-[#ffd98a]">
                  Barril de Óleo na carga ({hud.cabinOilCharges}/{hud.maxCabinOilCharges})
                </span>
              )}
              {hud.hasBestiaryKit && (
                <>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTogglePolaroid();
                    }}
                    className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                      hud.polaroidViewfinderActive
                        ? 'text-[#ffe885] underline decoration-2 underline-offset-4'
                        : ''
                    } ${isTouch ? 'py-1' : ''}`}
                  >
                    {hud.polaroidViewfinderActive ? '> ' : ''}
                    {keyTag('[X]')}Câmera
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleBestiary();
                    }}
                    className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                      hud.holdingBestiary
                        ? 'text-[#ffe885] underline decoration-2 underline-offset-4'
                        : ''
                    } ${isTouch ? 'py-1' : ''}`}
                  >
                    {hud.holdingBestiary ? '> ' : ''}{keyTag('[Z]')}Bestiário ({hud.bestiaryDiscoveredCount}/
                    {hud.bestiaryTotalCount})
                  </button>
                </>
              )}
              {hud.hasWateringCan && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleWateringCan();
                  }}
                  className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                    hud.holdingWateringCan ? 'underline decoration-2 underline-offset-4' : ''
                  } ${isTouch ? 'py-1' : ''}`}
                >
                  {hud.holdingWateringCan ? '> ' : ''}{keyTag('[4]')}Regador
                </button>
              )}
              {(totalPackedBoxes > 0 || (hud.carriedParcels?.length ?? 0) > 0) && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleCarryBox();
                  }}
                  className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                    hud.isCarryingBox ? 'underline decoration-2 underline-offset-4' : ''
                  } ${isTouch ? 'py-1' : ''}`}
                >
                  {hud.isCarryingBox ? '> ' : ''}{keyTag('[5]')}
                  {rackParcel && handParcel
                    ? `Trocar Caixa (${activeParcelOrder ? activeParcelOrder.townName.split(' ')[0] : 'Mãos'} · 2/2)`
                    : `Caixa (${activeParcelOrder ? activeParcelOrder.townName.split(' ')[0] : totalPackedBoxes})`}
                </button>
              )}
              {hud.consumables.soundFlasks > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUseSoundFlask();
                  }}
                  className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                    isTouch ? 'py-1' : ''
                  }`}
                >
                  {keyTag('[G]')}Suspiro ({hud.consumables.soundFlasks})
                </button>
              )}
              {hud.consumables.fairySweets > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUseFairySweet();
                  }}
                  className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                    isTouch ? 'py-1' : ''
                  }`}
                >
                  {keyTag('[T]')}Doces ({hud.consumables.fairySweets})
                </button>
              )}
              {hud.consumables.sprintTonics > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUseSprintTonic();
                  }}
                  className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                    isTouch ? 'py-1' : ''
                  }`}
                >
                  {keyTag('[K]')}Corrida ({hud.consumables.sprintTonics})
                </button>
              )}
              {hud.consumables.hotTeas > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUseHotTea();
                  }}
                  className={`ps1-hud-btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-base font-bold ${
                    hud.hasCold
                      ? 'text-[#ffd98a] underline decoration-2 underline-offset-4'
                      : ''
                  } ${isTouch ? 'py-1' : ''}`}
                >
                  <PixelShopItemIcon id="hot_tea" size={16} />
                  <span>
                    {keyTag('[H]')}Chá ({hud.consumables.hotTeas})
                  </span>
                </button>
              )}
              {hud.consumables.warmElixirs > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUseWarmElixir();
                  }}
                  className={`ps1-hud-btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-base font-bold ${
                    hud.coldImmunityTimer > 0
                      ? 'text-[#ffb86c] underline decoration-2 underline-offset-4'
                      : ''
                  } ${isTouch ? 'py-1' : ''}`}
                >
                  <PixelShopItemIcon id="warm_elixir" size={16} />
                  <span>
                    {keyTag('[J]')}Térmico ({hud.consumables.warmElixirs})
                  </span>
                </button>
              )}
              {hud.hasRaincoat && hud.wearingRaincoat && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUnequipRaincoat();
                  }}
                  className={`ps1-hud-btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-base font-bold text-[#ffe885] underline decoration-2 underline-offset-4 ${
                    isTouch ? 'py-1' : ''
                  }`}
                >
                  <PixelRaincoatIcon size={18} worn />
                  <span>{keyTag('[V]')}Tirar Capa</span>
                </button>
              )}
            </div>
          )}

          {/* Linha 1: Barra de Óleo */}
          <div className="flex items-end justify-end">
            <PixelStatBar
              label="Óleo"
              percent={oilPct}
              tone="oil"
              widthClass="w-44 sm:w-52"
            />
          </div>

          {/* Linha de base (inferior): [R] Óleo (x/2) logo abaixo da barra de óleo */}
          <div className="mt-0.5 flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onUseOilFlask();
              }}
              className={`ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold ${
                isTouch ? 'py-1' : ''
              }`}
            >
              {keyTag('[R]')}Óleo ({hud.oilFlasks}/{hud.maxOilFlasks})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
