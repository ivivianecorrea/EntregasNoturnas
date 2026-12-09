import React from 'react';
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

const PhaseIcon: React.FC<{ phase: HudSnapshot['phase'] }> = ({ phase }) => {
  if (phase === 'Tarde') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="5" fill="#d9872b" stroke="#2b1b0e" strokeWidth="1.5" />
        <path
          d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"
          stroke="#8a4b14"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        d="M15.5 3.5a8.5 8.5 0 1 0 5 14.5 7 7 0 0 1-5-14.5Z"
        fill={phase === 'Anoitecer' ? '#b84c27' : '#3a4a6e'}
        stroke="#2b1b0e"
        strokeWidth="1.5"
      />
    </svg>
  );
};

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
  const openOrdersCount = hud.deliveries.filter((d) => !d.delivered).length;
  const totalIngredients = Object.values(hud.ingredients).reduce((a, b) => a + b, 0);
  const totalPackedBoxes = Object.values(hud.packedBoxes).reduce((a, b) => a + b, 0);
  const activeContract = hud.activeContractOrderId
    ? hud.deliveries.find((d) => d.id === hud.activeContractOrderId && !d.delivered) ?? null
    : null;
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
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-5">
      {/* Pulsing dark-crimson border & vignette when dragged into the dark forest or low health */}
      {(hud.isBeingDragged || hud.dragIntensity > 0.05) && (
        <div
          className="vignette-drag-pulse pointer-events-none fixed inset-0 z-20"
          aria-hidden="true"
        />
      )}
      {!hud.isBeingDragged && hud.health < 45 && (
        <div
          className="vignette-low-health pointer-events-none fixed inset-0 border-4 border-[#a6261d]/70"
          aria-hidden="true"
        />
      )}
      {hud.isBeingDragged && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-30 flex justify-center px-4">
          <div className="wood-frame w-full max-w-md p-2">
            <div className="parchment-sheet px-4 py-3">
              <div className="flex items-center justify-between gap-2 font-mono-tabular text-sm font-bold text-[#751812]">
                <span>{(hud.dragMonsterName ?? 'Criatura').toUpperCase()} AGARROU VOCÊ!</span>
                <span>{Math.round(Math.min(100, Math.max(0, hud.struggleProgress * 100)))}%</span>
              </div>
              <div className="mt-1 text-center text-base font-bold text-[#2b1b0e]">
                [Aperte E repetidamente para se soltar]
              </div>
              <div className="parchment-bar-track mt-2 grid grid-cols-[repeat(16,minmax(0,1fr))] gap-0.5 p-1">
                {Array.from({ length: 16 }).map((_, segIdx) => {
                  const filled = hud.struggleProgress * 16 > segIdx;
                  return (
                    <div
                      key={segIdx}
                      className={`h-3 ${
                        filled
                          ? hud.struggleProgress > 0.7
                            ? 'bg-[#2a7a42]'
                            : 'bg-[#b8601c]'
                          : 'bg-[#2e1c0f]'
                      }`}
                    />
                  );
                })}
              </div>
              <div className="mt-1 text-center text-xs font-bold text-[#52351b]">
                (ou Espaço · Luz Forte [F] ajuda a resistir)
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOP BAR CLUSTER */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Day, Time Cycle & Active Contract Parchment Note */}
        <div className="parchment-sheet max-w-xs px-4 py-3">
          <div className="flex items-center gap-2.5">
            <PhaseIcon phase={hud.phase} />
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono-tabular text-xl font-bold leading-none text-[#2b1b0e]">
                  {hud.clockText}
                </span>
                <span className="font-display text-sm font-extrabold tracking-wide text-[#753912]">
                  {hud.phase}
                </span>
              </div>
              <div className="mt-1 font-mono-tabular text-xs font-bold text-[#52351b]">
                Dia {hud.day} · {hud.isMounted ? `Em Voo (${hud.altitude}m)` : 'A Pé'}
              </div>
            </div>
          </div>
          <div className="mt-2 border-t parchment-divider pt-2 text-sm font-bold leading-snug text-[#2b1b0e]">
            {openOrdersCount === 0
              ? 'Volte à cabana e durma na cama até a tarde seguinte'
              : activeContract
              ? hud.packedBoxes[activeContract.townId] > 0
                ? `Contrato ativo: entregue em ${activeContract.townName}`
                : `Contrato #${activeContract.orderNumber}: prepare para ${activeContract.townName}`
              : 'Escolha 1 pedido no Mural da cabana'}
          </div>
          {(hud.inCrossroadsFog || hud.onSafeShortcut || hud.nightEscalation > 0.1) && (
            <div className="mt-1.5 flex items-center justify-between gap-2 font-mono-tabular text-xs font-bold">
              <span
                className={
                  hud.onSafeShortcut
                    ? 'text-[#1c5e3a]'
                    : hud.inCrossroadsFog
                    ? 'text-[#2b3f66]'
                    : 'text-[#781f17]'
                }
              >
                {hud.onSafeShortcut
                  ? 'Atalho Seguro (Mapa)'
                  : hud.inCrossroadsFog
                  ? 'Névoa da Encruzilhada'
                  : hud.nightEscalation >= 0.75
                  ? 'Noite Crítica'
                  : hud.nightEscalation >= 0.4
                  ? 'Noite Densa'
                  : 'Anoitecer'}
              </span>
              {hud.nightEscalation > 0.1 && (
                <span className="text-[#52351b]">
                  Risco {Math.round(Math.min(100, hud.nightEscalation * 100))}%
                </span>
              )}
            </div>
          )}
        </div>

        {/* Top-Center: Transient parchment toast & pointer lock wood button */}
        <div className="flex flex-col items-center gap-2">
          {hud.toastMessage && (
            <div className="parchment-sheet max-w-lg px-5 py-2 text-center text-sm font-bold text-[#2b1b0e]">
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
              className="btn-wood pointer-events-auto cursor-pointer px-4 py-1.5 text-sm font-bold"
            >
              Clique na tela para travar o mouse (ou arraste / setas)
            </button>
          )}
        </div>

        {/* Top-Right: Rustic Wood Utility Buttons */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            title="Alternar Balanço de Câmera [B]"
            aria-label="Alternar Balanço de Câmera"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleHeadBob();
            }}
            className={`cursor-pointer px-3 py-2 text-sm font-bold ${
              hud.settings.headBobEnabled ? 'btn-leather' : 'btn-wood'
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
            className="btn-wood cursor-pointer px-3 py-2 text-sm font-bold"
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
            className="btn-wood cursor-pointer px-3 py-2 text-sm font-bold"
          >
            Pausa [P]
          </button>
        </div>
      </div>

      {/* CENTER RETICLE & INTERACT PROMPT */}
      <div className="pointer-events-none fixed left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
        <div
          className={`transition-transform duration-150 ${
            hud.activePrompt?.available
              ? 'h-3 w-3 scale-110 border-2 border-[#2b1b0e] bg-[#f5c26b]'
              : 'h-2 w-2 border border-[#2b1b0e] bg-[#f5e7c9]/90'
          }`}
        />
        {hud.activePrompt && (
          <div className="parchment-sheet mt-4 px-4 py-2 text-center">
            <div className="font-display text-sm font-extrabold text-[#2b1b0e]">
              {hud.activePrompt.label}
            </div>
            <div className="font-hand text-sm font-bold text-[#6e1c14]">
              {hud.activePrompt.hint}
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM CLUSTER */}
      <div className="flex items-end justify-between gap-4">
        {/* Bottom-Left: Lantern Oil, Health Parchment Ledger & Rustic Inventory Tags */}
        <div className="flex flex-col gap-2">
          <div className="parchment-sheet w-[310px] p-3.5">
            <div className="flex items-center justify-between text-sm font-bold text-[#753912]">
              <span>Lampião · {lanternLabel}</span>
              <span className="font-mono-tabular">{oilPct}%</span>
            </div>
            <div className="parchment-bar-track mt-1 h-2.5 w-full">
              <div
                className={`h-full transition-[width] duration-150 ${
                  hud.lanternEmber
                    ? 'bg-[#a6261d]'
                    : hud.lanternMode === 'off'
                    ? 'bg-[#6b5a48]'
                    : hud.lanternMode === 'low'
                    ? 'bg-[#b87128]'
                    : 'bg-[#e39632]'
                }`}
                style={{ width: `${Math.max(hud.lanternEmber ? 4 : 0, Math.min(100, oilPct))}%` }}
              />
            </div>

            <div className="mt-2.5 flex items-center justify-between text-sm font-bold text-[#1d542e]">
              <span>Vitalidade</span>
              <span className="font-mono-tabular">{hud.health}%</span>
            </div>
            <div className="parchment-bar-track mt-1 h-2.5 w-full">
              <div
                className="h-full bg-[#36854d] transition-[width] duration-150"
                style={{ width: `${Math.max(0, Math.min(100, hud.health))}%` }}
              />
            </div>

            <div className="mt-2.5 flex items-center justify-between border-t parchment-divider pt-2 font-mono-tabular text-xs font-bold text-[#2b1b0e]">
              <span>Ingr.: {totalIngredients}/{hud.maxIngredients}</span>
              <span>
                Caixas: {totalPackedBoxes}
                {hud.upgrades.fragileSeals > 0 ? ' (Reforç.)' : ''}
              </span>
              <span className="text-[#6e380d]">{hud.barkCoins} cascas</span>
            </div>

            <div className="pointer-events-auto mt-2.5 flex items-center gap-2">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleLanternMode();
                }}
                className="btn-leather flex-1 cursor-pointer whitespace-nowrap px-2.5 py-1.5 text-xs font-bold"
              >
                [F / Dir.] {lanternLabel}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUseOilFlask();
                }}
                className="btn-wood cursor-pointer whitespace-nowrap px-2.5 py-1.5 text-xs font-bold"
              >
                [R] Óleo ({hud.oilFlasks}/{hud.maxOilFlasks})
              </button>
            </div>
          </div>

          {/* 2D Parchment Overlays & Quick Pouch Buttons */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onUseHealingPotion();
              }}
              className="btn-wood cursor-pointer px-3 py-1.5 text-left"
            >
              <div className="text-[11px] font-bold text-[#d9c196]">[1 / Q] Bolsa</div>
              <div className="text-sm font-bold text-[#a9e3b5]">
                Cura ({hud.potionsCarried}/{hud.maxPotions})
              </div>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleOverlay('list');
              }}
              className={`cursor-pointer px-3 py-1.5 text-left ${
                hud.activeOverlay === 'list' ? 'btn-wax' : 'btn-leather'
              }`}
            >
              <div className="text-[11px] font-bold text-[#f2dfc0]">[2] Carta</div>
              <div className="text-sm font-bold">
                Lista ({activeContract ? 'Ativa' : 'Vazia'})
              </div>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleOverlay('map');
              }}
              className={`cursor-pointer px-3 py-1.5 text-left ${
                hud.activeOverlay === 'map' ? 'btn-wax' : 'btn-leather'
              }`}
            >
              <div className="text-[11px] font-bold text-[#f2dfc0]">[3] Pergaminho</div>
              <div className="text-sm font-bold">Mapa</div>
            </button>

            {hud.hasWateringCan && (
              <div className="parchment-sheet px-3 py-1.5 text-left">
                <div className="text-[11px] font-bold text-[#52351b]">Bolsa</div>
                <div className="text-sm font-bold text-[#2b1b0e]">Regador</div>
              </div>
            )}

            {totalPackedBoxes > 0 && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleCarryBox();
                }}
                className={`cursor-pointer px-3 py-1.5 text-left ${
                  hud.isCarryingBox ? 'btn-wax' : 'btn-wood'
                }`}
              >
                <div className="text-[11px] font-bold text-[#f2dfc0]">[5] Em Mãos</div>
                <div className="text-sm font-bold">
                  Caixa ({activeParcelOrder ? activeParcelOrder.townName.split(' ')[0] : totalPackedBoxes})
                </div>
              </button>
            )}
          </div>
        </div>

        {/* Bottom-right quick consumable leather tags */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {hud.sprintBoostTimer > 0 && (
            <div className="parchment-sheet px-3 py-1 text-sm font-bold text-[#6e1c14]">
              Tônico Ativo {Math.ceil(hud.sprintBoostTimer)}s
            </div>
          )}
          <div className="flex flex-wrap items-center justify-end gap-2">
            {hud.consumables.soundFlasks > 0 && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUseSoundFlask();
                }}
                className="btn-wood cursor-pointer whitespace-nowrap px-3 py-1.5 text-xs font-bold"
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
                className="btn-leather cursor-pointer whitespace-nowrap px-3 py-1.5 text-xs font-bold"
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
                className="btn-leather cursor-pointer whitespace-nowrap px-3 py-1.5 text-xs font-bold"
              >
                [V] Corrida ({hud.consumables.sprintTonics})
              </button>
            )}
            {hud.potionsCarried > 0 && (
              <div className="parchment-sheet px-3 py-1 text-xs font-bold text-[#1d542e]">
                [Q] Cura ({hud.potionsCarried})
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
