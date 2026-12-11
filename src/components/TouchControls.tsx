import React, { useRef, useState } from 'react';
import type { HudSnapshot } from '../game/types';
import { PixelRaincoatIcon } from './PixelRaincoatIcon';
import { PixelShopItemIcon } from './PixelShopItemIcon';

interface TouchControlsProps {
  hud: HudSnapshot;
  onMoveChange: (strafe: number, forward: number, sprintActive: boolean) => void;
  onPrimaryAction: () => void;
  onSecondaryAction: () => void;
  onJumpChange: (held: boolean) => void;
  onDescendChange: (held: boolean) => void;
  onToggleLantern: () => void;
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
  onBestiaryCloseBook: () => void;
}

const STICK_MAX_RADIUS = 38;
const STICK_DEADZONE = 0.14;
const STICK_SPRINT_THRESHOLD = 0.82;

export const TouchControls: React.FC<TouchControlsProps> = ({
  hud,
  onMoveChange,
  onPrimaryAction,
  onSecondaryAction,
  onJumpChange,
  onDescendChange,
  onToggleLantern,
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
  onBestiaryCloseBook,
}) => {
  const stickZoneRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const jumpPointerIdRef = useRef<number | null>(null);
  const descendPointerIdRef = useRef<number | null>(null);

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stickSprinting, setStickSprinting] = useState(false);

  const modalOpen =
    hud.activeStation !== 'none' ||
    hud.activeDialogue !== null ||
    hud.activeOverlay !== 'none' ||
    hud.backpackOpen;

  if (
    hud.mode !== 'playing' ||
    hud.wakeCutscene.active ||
    hud.activeControlMode !== 'touch' ||
    modalOpen
  ) {
    return null;
  }

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = stickZoneRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const rawDx = clientX - centerX;
    const rawDy = clientY - centerY;
    const rawDist = Math.hypot(rawDx, rawDy);
    const clampedDist = Math.min(STICK_MAX_RADIUS, rawDist);
    const scale = rawDist > 0.001 ? clampedDist / rawDist : 0;
    const kx = rawDx * scale;
    const ky = rawDy * scale;
    setKnobOffset({ x: kx, y: ky });

    const normMag = clampedDist / STICK_MAX_RADIUS;
    if (normMag < STICK_DEADZONE) {
      setStickSprinting(false);
      onMoveChange(0, 0, false);
      return;
    }

    const strafe = kx / STICK_MAX_RADIUS;
    const forward = -ky / STICK_MAX_RADIUS;
    const isSprint = normMag >= STICK_SPRINT_THRESHOLD;
    setStickSprinting(isSprint);
    onMoveChange(strafe, forward, isSprint);
  };

  const resetStick = () => {
    stickPointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    setStickSprinting(false);
    onMoveChange(0, 0, false);
  };

  const primaryLabel = hud.isBeingDragged
    ? 'SOLTAR!'
    : hud.isMounted
    ? 'Desmontar'
    : 'Interagir';

  const primaryHighlighted = hud.isBeingDragged || Boolean(hud.activePrompt?.available);
  const showSecondaryAction =
    !hud.isMounted && Boolean(hud.activePrompt?.hint.includes('[F]'));
  const secondaryLabel = hud.activePrompt?.hint.toLowerCase().includes('esvaziar')
    ? 'Esvaziar'
    : 'Pegar';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-15 touch-none select-none"
      aria-label="Controlos táteis"
    >
      {/* Left Thumb: Virtual Movement / Flight Joystick */}
      <div className="pointer-events-auto fixed bottom-36 left-4 flex flex-col items-center gap-1.5 sm:bottom-40 sm:left-6">
        <div
          ref={stickZoneRef}
          role="slider"
          aria-label={hud.isMounted ? 'Analógico de voo' : 'Analógico de movimento'}
          aria-valuetext={`${Math.round(knobOffset.x)},${Math.round(-knobOffset.y)}`}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            if (stickPointerIdRef.current !== null) return;
            stickPointerIdRef.current = e.pointerId;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
            updateStickFromClient(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (stickPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            e.preventDefault();
            updateStickFromClient(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (stickPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            resetStick();
          }}
          onPointerCancel={(e) => {
            if (stickPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            resetStick();
          }}
          onLostPointerCapture={() => {
            if (stickPointerIdRef.current !== null) {
              resetStick();
            }
          }}
          className="relative flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-white/80 bg-black/40 shadow-[2px_2px_0px_#000000]"
        >
          {/* Subtle directional ticks */}
          <span className="pointer-events-none absolute top-1.5 h-1.5 w-0.5 bg-white/45" />
          <span className="pointer-events-none absolute bottom-1.5 h-1.5 w-0.5 bg-white/45" />
          <span className="pointer-events-none absolute left-1.5 h-0.5 w-1.5 bg-white/45" />
          <span className="pointer-events-none absolute right-1.5 h-0.5 w-1.5 bg-white/45" />

          {/* Draggable inner thumb */}
          <div
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
            className={`pointer-events-none flex h-11 w-11 items-center justify-center rounded-full border-2 shadow-[2px_2px_0px_#000000] transition-colors ${
              stickSprinting
                ? 'border-white bg-white/45'
                : 'border-white bg-white/25'
            }`}
          />
        </div>
        <span className="font-pixel ps1-hud-text text-xs font-bold uppercase tracking-wider">
          {hud.isMounted ? 'Voar' : stickSprinting ? 'Correr' : 'Mover'}
        </span>
      </div>

      {/* Right Thumb: Contextual Action + Polaroid / Bestiary / Raincoat + Jump / Ascend / Descend */}
      <div className="pointer-events-auto fixed bottom-36 right-4 flex flex-col items-end gap-2.5 sm:bottom-40 sm:right-6">
        {hud.polaroidViewfinderActive ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              tabIndex={-1}
              disabled={hud.polaroidZoom <= hud.polaroidMinZoom + 0.01}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onAdjustPolaroidZoom(-1);
              }}
              className="font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 disabled:opacity-45"
            >
              -Zoom
            </button>
            <button
              type="button"
              tabIndex={-1}
              disabled={hud.polaroidZoom >= hud.polaroidMaxZoom - 0.01}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onAdjustPolaroidZoom(1);
              }}
              className="font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 disabled:opacity-45"
            >
              +Zoom
            </button>
            <button
              type="button"
              tabIndex={-1}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onTogglePolaroid();
              }}
              className="font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95"
            >
              Fechar
            </button>
            <button
              type="button"
              tabIndex={-1}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onShootPolaroid();
              }}
              className="font-pixel ps1-hud-text min-h-[48px] touch-none cursor-pointer border-2 border-[#ffe885] bg-[#5c4308]/85 px-4 py-2 text-sm font-bold uppercase text-[#fff08a] shadow-[2px_2px_0px_#000000] active:scale-95"
            >
              Fotografar
            </button>
          </div>
        ) : hud.holdingBestiary && hud.bestiaryBookPhase === 'open' ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              tabIndex={-1}
              disabled={hud.bestiaryBookSpread <= 0}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onBestiaryPrevPage();
              }}
              className="font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 disabled:opacity-40"
            >
              &lt; Pág
            </button>
            <button
              type="button"
              tabIndex={-1}
              disabled={hud.bestiaryBookSpread === 0}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onBestiaryIndex();
              }}
              className="font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 disabled:opacity-45"
            >
              Índice
            </button>
            <button
              type="button"
              tabIndex={-1}
              disabled={hud.bestiaryBookSpread >= hud.bestiaryBookTotalSpreads - 1}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onBestiaryNextPage();
              }}
              className="font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 border-white/90 bg-black/55 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 disabled:opacity-40"
            >
              Pág &gt;
            </button>
            <button
              type="button"
              tabIndex={-1}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onBestiaryCloseBook();
              }}
              className="font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 border-[#ffe885] bg-[#4a3210]/80 px-3 py-2 text-sm font-bold uppercase text-[#fff08a] shadow-[2px_2px_0px_#000000] active:scale-95"
            >
              Fechar
            </button>
          </div>
        ) : (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Alternar lampião"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onToggleLantern();
            }}
            className={`font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 px-3 py-2 text-sm font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
              hud.lanternMode === 'strong'
                ? 'border-[#ffe885] bg-[#6e4b08]/85 text-[#fff4a8]'
                : hud.lanternMode === 'low'
                ? 'border-[#ffd27a] bg-[#422c0a]/75 text-[#ffe8a6]'
                : 'border-white/90 bg-black/50 text-white'
            }`}
          >
            {hud.lanternMode === 'strong'
              ? 'Lampião · Forte'
              : hud.lanternMode === 'low'
              ? 'Lampião · Fraca'
              : 'Lampião'}
          </button>
          {hud.hasBestiaryKit && (
            <>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Abrir câmera Polaroid"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onTogglePolaroid();
                }}
                className="font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 border-white/90 bg-black/50 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95"
              >
                Câmera
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Bestiário"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onToggleBestiary();
                }}
                className={`font-pixel ps1-hud-text min-h-[42px] touch-none cursor-pointer border-2 px-3 py-2 text-sm font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                  hud.holdingBestiary
                    ? 'border-[#ffe047] bg-[#5c4308]/75 text-[#fff08a]'
                    : 'border-white/90 bg-black/50 text-white'
                }`}
              >
                Bestiário
              </button>
            </>
          )}
          {hud.consumables.hotTeas > 0 && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="Tomar Chá Quente"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onUseHotTea();
              }}
              className={`font-pixel ps1-hud-text inline-flex min-h-[42px] touch-none cursor-pointer items-center gap-1.5 border-2 px-3 py-2 text-sm font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                hud.hasCold
                  ? 'border-[#ffc95c] bg-[#5c3008]/80 text-[#ffe8a6]'
                  : 'border-white/90 bg-black/50 text-white'
              }`}
            >
              <PixelShopItemIcon id="hot_tea" size={18} />
              <span>Chá ({hud.consumables.hotTeas})</span>
            </button>
          )}
          {hud.consumables.warmElixirs > 0 && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="Beber Elixir Térmico"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onUseWarmElixir();
              }}
              className={`font-pixel ps1-hud-text inline-flex min-h-[42px] touch-none cursor-pointer items-center gap-1.5 border-2 px-3 py-2 text-sm font-bold uppercase shadow-[2px_2px_0px_#000000] active:scale-95 ${
                hud.coldImmunityTimer > 0
                  ? 'border-[#ffb86c] bg-[#5c2608]/80 text-[#ffe0bd]'
                  : 'border-white/90 bg-black/50 text-white'
              }`}
            >
              <PixelShopItemIcon id="warm_elixir" size={18} />
              <span>Térmico ({hud.consumables.warmElixirs})</span>
            </button>
          )}
          {hud.hasRaincoat && hud.wearingRaincoat && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="Tirar capa de chuva"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onUnequipRaincoat();
              }}
              className="font-pixel ps1-hud-text inline-flex min-h-[42px] touch-none cursor-pointer items-center gap-1.5 border-2 border-[#ffe047] bg-[#5c4308]/75 px-3 py-2 text-sm font-bold uppercase text-[#fff08a] shadow-[2px_2px_0px_#000000] active:scale-95"
            >
              <PixelRaincoatIcon size={18} worn />
              <span>Tirar Capa</span>
            </button>
          )}
          {showSecondaryAction && (
            <button
              type="button"
              tabIndex={-1}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onSecondaryAction();
              }}
              className="font-pixel ps1-hud-text min-h-[42px] min-w-[96px] touch-none cursor-pointer border-2 border-white/90 bg-black/50 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
        )}

        <div className="flex items-end gap-2.5">
          {hud.isMounted && (
            <button
              type="button"
              tabIndex={-1}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                descendPointerIdRef.current = e.pointerId;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
                onDescendChange(true);
              }}
              onPointerUp={(e) => {
                if (descendPointerIdRef.current !== e.pointerId) return;
                e.stopPropagation();
                descendPointerIdRef.current = null;
                onDescendChange(false);
              }}
              onPointerCancel={(e) => {
                if (descendPointerIdRef.current !== e.pointerId) return;
                e.stopPropagation();
                descendPointerIdRef.current = null;
                onDescendChange(false);
              }}
              onLostPointerCapture={() => {
                descendPointerIdRef.current = null;
                onDescendChange(false);
              }}
              className="font-pixel ps1-hud-text min-h-[50px] min-w-[82px] touch-none cursor-pointer border-2 border-white/85 bg-black/45 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:bg-white/25"
            >
              Descer
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              jumpPointerIdRef.current = e.pointerId;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              onJumpChange(true);
            }}
            onPointerUp={(e) => {
              if (jumpPointerIdRef.current !== e.pointerId) return;
              e.stopPropagation();
              jumpPointerIdRef.current = null;
              onJumpChange(false);
            }}
            onPointerCancel={(e) => {
              if (jumpPointerIdRef.current !== e.pointerId) return;
              e.stopPropagation();
              jumpPointerIdRef.current = null;
              onJumpChange(false);
            }}
            onLostPointerCapture={() => {
              jumpPointerIdRef.current = null;
              onJumpChange(false);
            }}
            className="font-pixel ps1-hud-text min-h-[50px] min-w-[82px] touch-none cursor-pointer border-2 border-white/85 bg-black/45 px-3 py-2 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:bg-white/25"
          >
            {hud.isMounted ? 'Subir' : 'Pular'}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onPrimaryAction();
            }}
            className={`font-pixel ps1-hud-text min-h-[56px] min-w-[104px] touch-none cursor-pointer border-2 px-3.5 py-2.5 text-sm font-bold uppercase text-white shadow-[2px_2px_0px_#000000] active:scale-95 ${
              hud.isBeingDragged
                ? 'animate-pulse border-white bg-white/35'
                : primaryHighlighted
                ? 'border-white bg-white/25'
                : 'border-white/80 bg-black/45'
            }`}
          >
            {primaryLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
