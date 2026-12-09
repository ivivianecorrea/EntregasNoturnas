import React from 'react';
import { getDeliveryHudStatus } from '../game/alchemy';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleHeadBob: () => void;
  onToggleOverlay: (overlay: 'list' | 'map') => void;
  onToggleCarryBox: () => void;
  onUseHealingPotion: () => void;
  onToggleLanternMode: () => void;
  onUseOilFlask: () => void;
  onUseSoundFlask: () => void;
  onUseFairySweet: () => void;
  onUseSprintTonic: () => void;
  onRequestLock: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  onTogglePause,
  onToggleMute,
  onToggleHeadBob,
  onToggleOverlay,
  onToggleCarryBox,
  onUseHealingPotion,
  onToggleLanternMode,
  onUseOilFlask,
  onUseSoundFlask,
  onUseFairySweet,
  onUseSprintTonic,
  onRequestLock,
}) => {
  const totalIngredients = Object.values(hud.ingredients).reduce((a, b) => a + b, 0);
  const totalPackedBoxes = Object.values(hud.packedBoxes).reduce((a, b) => a + b, 0);
  const activeContract = hud.activeContractOrderId
    ? hud.deliveries.find((d) => d.id === hud.activeContractOrderId && !d.delivered) ?? null
    : null;
  const deliveryHud = getDeliveryHudStatus(hud);
  const activeParcelOrder = hud.activeParcelTownId
    ? hud.deliveries.find((d) => d.townId === hud.activeParcelTownId)
    : null;
  const modalOpen =
    hud.activeStation !== 'none' ||
    hud.activeDialogue !== null ||
    hud.activeOverlay !== 'none';
  const oilPct = Math.round((hud.lanternOil / Math.max(1, hud.maxLanternOil)) * 100);
  const lanternLabel = hud.lanternEmber
    ? 'Brasa no Pavio'
    : hud.lanternMode === 'strong'
    ? 'Luz Forte'
    : hud.lanternMode === 'low'
    ? 'Luz Baixa'
    : 'Apagado';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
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

      {hud.isBeingDragged && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-30 flex justify-center px-4">
          <div className="ps1-hud-text text-center">
            <div className="text-xl font-bold tracking-wide">
              {(hud.dragMonsterName ?? 'Criatura').toUpperCase()} AGARROU VOCÊ! (
              {Math.round(Math.min(100, Math.max(0, hud.struggleProgress * 100)))}%)
            </div>
            <div className="mt-1 text-lg font-bold">
              [Aperte E repetidamente para se soltar]
            </div>
            <div className="mt-1 text-base">
              (ou Espaço · Luz Forte [F] ajuda a resistir)
            </div>
          </div>
        </div>
      )}

      {/* TOP BAR (Totally Transparent, White Text + Hard Black Shadow) */}
      <div className="flex items-start justify-between gap-6">
        {/* Top-Left: Time Cycle, Day & Quick Delivery Status */}
        <div className="ps1-hud-text max-w-md">
          <div className="text-xl font-bold leading-snug">
            {hud.clockText} · {hud.phase}
          </div>
          <div className="text-base">
            Dia {hud.day} · {hud.isMounted ? `Em Voo (${hud.altitude}m)` : 'A Pé'}
          </div>
          <div className="mt-1.5 text-base font-bold leading-snug">
            {deliveryHud.contractLine}
          </div>
          <div className="mt-0.5 text-base leading-snug">
            {deliveryHud.stepLine}
          </div>
          {(hud.inCrossroadsFog || hud.onSafeShortcut || hud.nightEscalation > 0.1) && (
            <div className="mt-1 text-base">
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
            </div>
          )}
        </div>

        {/* Top-Center: Transient Toast & Pointer Lock Prompt */}
        <div className="flex flex-col items-center gap-2 text-center">
          {hud.toastMessage && (
            <div className="ps1-hud-text max-w-xl text-base font-bold leading-snug sm:text-lg">
              {hud.toastMessage}
            </div>
          )}
          {!hud.isPointerLocked && !modalOpen && (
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

        {/* Top-Right: Minimal Text Controls */}
        <div className="pointer-events-auto flex items-center gap-4">
          <button
            type="button"
            tabIndex={-1}
            title="Alternar Balanço de Câmera [B]"
            aria-label="Alternar Balanço de Câmera"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleHeadBob();
            }}
            className={`ps1-hud-btn cursor-pointer text-base font-bold ${
              hud.settings.headBobEnabled ? 'underline decoration-2 underline-offset-4' : ''
            }`}
          >
            Balanço [B]
          </button>
          <button
            type="button"
            tabIndex={-1}
            title="Silenciar Áudio [M]"
            aria-label="Silenciar Áudio"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="ps1-hud-btn cursor-pointer text-base font-bold"
          >
            {hud.settings.muted ? 'Mudo [M]' : 'Som [M]'}
          </button>
          <button
            type="button"
            tabIndex={-1}
            title="Pausar [P]"
            aria-label="Pausar Jogo"
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePause();
            }}
            className="ps1-hud-btn cursor-pointer text-base font-bold"
          >
            Pausa [P]
          </button>
        </div>
      </div>

      {/* CENTER RETICLE & INTERACTION PROMPT (Transparent, White Text + Hard Shadow) */}
      <div className="pointer-events-none fixed left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
        <div
          className={`bg-white shadow-[2px_2px_0px_#000000] transition-transform duration-150 ${
            hud.activePrompt?.available ? 'h-2.5 w-2.5 scale-125' : 'h-1.5 w-1.5'
          }`}
        />
        {hud.activePrompt && (
          <div className="ps1-hud-text mt-4 text-center">
            <div className="text-lg font-bold leading-snug">{hud.activePrompt.label}</div>
            <div className="text-base font-bold leading-snug">{hud.activePrompt.hint}</div>
          </div>
        )}
      </div>

      {/* BOTTOM CLUSTER (Totally Transparent, White Text + Hard Shadow) */}
      <div className="flex items-end justify-between gap-6">
        {/* Bottom-Left: Lantern Oil, Health, Inventory & Quick Triggers */}
        <div className="flex flex-col gap-1.5">
          <div className="ps1-hud-text text-base leading-snug sm:text-lg">
            <div className="font-bold">
              Lampião ({lanternLabel}): {oilPct}%
            </div>
            <div className="font-bold">Vitalidade: {hud.health}%</div>
            <div className="mt-1 text-base">
              Ingr.: {totalIngredients}/{hud.maxIngredients} · Caixas: {totalPackedBoxes}
              {hud.upgrades.fragileSeals > 0 ? ' (Reforç.)' : ''} · {hud.barkCoins} cascas
            </div>
          </div>

          <div className="pointer-events-auto mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleLanternMode();
              }}
              className="ps1-hud-btn cursor-pointer text-base font-bold"
            >
              [F/Dir.] {lanternLabel}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onUseOilFlask();
              }}
              className="ps1-hud-btn cursor-pointer text-base font-bold"
            >
              [R] Óleo ({hud.oilFlasks}/{hud.maxOilFlasks})
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onUseHealingPotion();
              }}
              className="ps1-hud-btn cursor-pointer text-base font-bold"
            >
              [1/Q] Cura ({hud.potionsCarried}/{hud.maxPotions})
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
              }`}
            >
              {hud.activeOverlay === 'list' ? '> ' : ''}[2] Lista ({activeContract ? 'Ativa' : 'Vazia'})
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
              }`}
            >
              {hud.activeOverlay === 'map' ? '> ' : ''}[3] Mapa
            </button>
            {hud.hasWateringCan && (
              <span className="ps1-hud-text text-base font-bold">Regador em mãos</span>
            )}
            {totalPackedBoxes > 0 && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleCarryBox();
                }}
                className={`ps1-hud-btn cursor-pointer text-base font-bold ${
                  hud.isCarryingBox ? 'underline decoration-2 underline-offset-4' : ''
                }`}
              >
                {hud.isCarryingBox ? '> ' : ''}[5] Caixa (
                {activeParcelOrder ? activeParcelOrder.townName.split(' ')[0] : totalPackedBoxes})
              </button>
            )}
          </div>
        </div>

        {/* Bottom-Right: Consumables */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          {hud.sprintBoostTimer > 0 && (
            <div className="ps1-hud-text text-base font-bold">
              Tônico Ativo {Math.ceil(hud.sprintBoostTimer)}s
            </div>
          )}
          <div className="flex flex-wrap items-center justify-end gap-4">
            {hud.consumables.soundFlasks > 0 && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUseSoundFlask();
                }}
                className="ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold"
              >
                [G] Suspiro ({hud.consumables.soundFlasks})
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
                className="ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold"
              >
                [T] Doces ({hud.consumables.fairySweets})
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
                className="ps1-hud-btn cursor-pointer whitespace-nowrap text-base font-bold"
              >
                [V] Corrida ({hud.consumables.sprintTonics})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
