import React from 'react';
import type { HudSnapshot, LeftHandItem } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleHeadBob: () => void;
  onEquipLeftHand: (item: LeftHandItem) => void;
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
        <circle cx="12" cy="12" r="5" fill="#f2b866" stroke="#090d1a" strokeWidth="1.5" />
        <path
          d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"
          stroke="#f2b866"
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
        fill={phase === 'Anoitecer' ? '#e08b67' : '#a4b9ff'}
        stroke="#090d1a"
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
  onEquipLeftHand,
  onToggleLanternMode,
  onUseOilFlask,
  onUseSoundFlask,
  onUseFairySweet,
  onUseSprintTonic,
  onRequestLock,
}) => {
  const deliveredCount = hud.deliveries.filter((d) => d.delivered).length;
  const modalOpen = hud.activeStation !== 'none' || hud.activeDialogue !== null;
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
      {/* Subtle low-health peripheral frame */}
      {hud.health < 45 && (
        <div
          className="pointer-events-none fixed inset-0 border-4 border-[#c93e53]/60"
          aria-hidden="true"
        />
      )}

      {/* TOP BAR CLUSTER */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Day, Time Cycle & Objective */}
        <div className="max-w-xs border border-[#374263] bg-[#0b1020]/85 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5">
            <PhaseIcon phase={hud.phase} />
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono-tabular text-lg font-bold leading-none text-[#f2eadb]">
                  {hud.clockText}
                </span>
                <span className="text-xs font-semibold tracking-wide text-[#e09d4c]">
                  {hud.phase}
                </span>
              </div>
              <div className="mt-1 font-mono-tabular text-[11px] text-[#9aa5c4]">
                Dia {hud.day} · {hud.isMounted ? `Em Voo (${hud.altitude}m)` : 'A Pé'}
              </div>
            </div>
          </div>
          <div className="mt-2 border-t border-[#26304a] pt-1.5 text-[11px] leading-snug text-[#d4cfc3]">
            {hud.phase === 'Tarde'
              ? `Entrega ${hud.currentDeliveryNumber}: colha/regue no quintal, misture no Caldeirão e embale na Bancada`
              : deliveredCount < hud.deliveries.length
              ? `Entregue ${hud.deliveries.length - deliveredCount} Caixa(s) Embalada(s) na Libélula`
              : 'Volte à cabana e durma na cama até a tarde seguinte'}
          </div>
          {(hud.inCrossroadsFog || hud.nightEscalation > 0.1) && (
            <div className="mt-1.5 flex items-center justify-between gap-2 font-mono-tabular text-[10px]">
              <span className={hud.inCrossroadsFog ? 'text-[#9cb4ff]' : 'text-[#c9849e]'}>
                {hud.inCrossroadsFog
                  ? 'Névoa da Encruzilhada'
                  : hud.nightEscalation >= 0.75
                  ? 'Noite Crítica'
                  : hud.nightEscalation >= 0.4
                  ? 'Noite Densa'
                  : 'Anoitecer'}
              </span>
              {hud.nightEscalation > 0.1 && (
                <span className="text-[#9aa5c4]">
                  Risco {Math.round(Math.min(100, hud.nightEscalation * 100))}%
                </span>
              )}
            </div>
          )}
        </div>

        {/* Top-Center: Transient toast or pointer lock nudge */}
        <div className="flex flex-col items-center gap-1.5">
          {hud.toastMessage && (
            <div className="border border-[#614a35] bg-[#121426]/90 px-4 py-1.5 text-center text-xs font-medium text-[#f2dfbe]">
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
              className="pointer-events-auto cursor-pointer border border-[#3a4668] bg-[#0c1122]/80 px-3 py-1 text-[11px] text-[#b8c2de] hover:border-[#d9944a] hover:text-[#f2eadb]"
            >
              Clique na tela para travar o mouse (ou arraste / setas)
            </button>
          )}
        </div>

        {/* Top-Right: Compact Icon Utility Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            title="Alternar Balanço de Câmera [B]"
            aria-label="Alternar Balanço de Câmera"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleHeadBob();
            }}
            className={`cursor-pointer border px-2.5 py-2 text-xs font-mono-tabular transition-colors ${
              hud.settings.headBobEnabled
                ? 'border-[#d9944a] bg-[#1b1929]/90 text-[#f2c485]'
                : 'border-[#333c59] bg-[#0b1020]/85 text-[#8a94b0]'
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
            className="cursor-pointer border border-[#333c59] bg-[#0b1020]/85 px-2.5 py-2 text-xs font-mono-tabular text-[#cfd6ea] hover:border-[#d9944a]"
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
            className="cursor-pointer border border-[#333c59] bg-[#0b1020]/85 px-2.5 py-2 text-xs font-mono-tabular text-[#cfd6ea] hover:border-[#d9944a]"
          >
            Pausa [P]
          </button>
        </div>
      </div>

      {/* CENTER RETICLE & INTERACT PROMPT */}
      <div className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
        <div
          className={`transition-transform duration-150 ${
            hud.activePrompt?.available
              ? 'h-2.5 w-2.5 scale-110 border border-[#090d1a] bg-[#ffbe63]'
              : 'h-1.5 w-1.5 bg-[#f2eadb]/85 shadow-[0_0_2px_#05070f]'
          }`}
        />
        {hud.activePrompt && (
          <div className="mt-4 border border-[#7d5a34] bg-[#0c1020]/90 px-3 py-1.5 text-center">
            <div className="text-xs font-semibold text-[#f5d093]">{hud.activePrompt.label}</div>
            <div className="font-mono-tabular text-[11px] text-[#cfd6ea]">{hud.activePrompt.hint}</div>
          </div>
        )}
      </div>

      {/* BOTTOM CLUSTER */}
      <div className="flex items-end justify-between gap-4">
        {/* Bottom-Left: Lantern Oil, Health, and Left-Hand Viewmodel Slots */}
        <div className="flex flex-col gap-2">
          <div className="w-[276px] border border-[#374263] bg-[#0b1020]/85 p-3">
            <div className="flex items-center justify-between text-[11px] text-[#d99b52]">
              <span className="font-semibold tracking-wide">
                Lampião · {lanternLabel}
              </span>
              <span className="font-mono-tabular">{oilPct}%</span>
            </div>
            <div className="mt-1 h-2 w-full bg-[#1a2038]">
              <div
                className={`h-full transition-[width] duration-150 ${
                  hud.lanternEmber
                    ? 'bg-[#d94d26]'
                    : hud.lanternMode === 'off'
                    ? 'bg-[#4f5878]'
                    : hud.lanternMode === 'low'
                    ? 'bg-[#c9853b]'
                    : 'bg-[#ffad4d]'
                }`}
                style={{ width: `${Math.max(hud.lanternEmber ? 4 : 0, Math.min(100, oilPct))}%` }}
              />
            </div>

            <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#7ed6a3]">
              <span className="font-semibold tracking-wide">Vitalidade</span>
              <span className="font-mono-tabular">{hud.health}%</span>
            </div>
            <div className="mt-1 h-2 w-full bg-[#1a2038]">
              <div
                className="h-full bg-[#45b87b] transition-[width] duration-150"
                style={{ width: `${Math.max(0, Math.min(100, hud.health))}%` }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-[#222a45] pt-1.5 font-mono-tabular text-[10px] text-[#b8c2de]">
              <span>Ingr.: {Object.values(hud.ingredients).reduce((a, b) => a + b, 0)}</span>
              <span>Caixas: {Object.values(hud.packedBoxes).reduce((a, b) => a + b, 0)}/{hud.deliveries.length}</span>
              <span className="text-[#f5c77e]">{hud.barkCoins} cascas</span>
            </div>

            <div className="pointer-events-auto mt-2 flex items-center gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleLanternMode();
                }}
                className="flex-1 cursor-pointer whitespace-nowrap border border-[#5c4328] bg-[#14192b] px-2 py-1 font-mono-tabular text-[10px] text-[#f2c485] hover:border-[#e09d4c]"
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
                className="cursor-pointer whitespace-nowrap border border-[#3a4668] bg-[#14192b] px-2 py-1 font-mono-tabular text-[10px] text-[#e09d4c] hover:border-[#e09d4c]"
              >
                [R] Óleo ({hud.oilFlasks})
              </button>
            </div>
          </div>

          {/* Left-Hand Equipment Slots [1] [2] [3] */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onEquipLeftHand('potion');
              }}
              className={`cursor-pointer border px-2.5 py-1.5 text-left transition-colors ${
                hud.leftHandItem === 'potion'
                  ? 'border-[#54d98c] bg-[#132920]/95 text-[#c7ffe0]'
                  : 'border-[#333c59] bg-[#0b1020]/85 text-[#b8c2de] hover:border-[#54d98c]'
              }`}
            >
              <div className="font-mono-tabular text-[10px] text-[#8f9bb8]">[1] Mão Esq.</div>
              <div className="text-xs font-medium">
                Frasco ({hud.potionsCarried}/{hud.maxPotions})
              </div>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onEquipLeftHand('list');
              }}
              className={`cursor-pointer border px-2.5 py-1.5 text-left transition-colors ${
                hud.leftHandItem === 'list'
                  ? 'border-[#e0a24c] bg-[#261f18]/95 text-[#ffe8c2]'
                  : 'border-[#333c59] bg-[#0b1020]/85 text-[#b8c2de] hover:border-[#e0a24c]'
              }`}
            >
              <div className="font-mono-tabular text-[10px] text-[#8f9bb8]">[2] Mão Esq.</div>
              <div className="text-xs font-medium">
                Lista ({deliveredCount}/{hud.deliveries.length})
              </div>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onEquipLeftHand('map');
              }}
              className={`cursor-pointer border px-2.5 py-1.5 text-left transition-colors ${
                hud.leftHandItem === 'map'
                  ? 'border-[#8fa8ff] bg-[#161c33]/95 text-[#dce4ff]'
                  : 'border-[#333c59] bg-[#0b1020]/85 text-[#b8c2de] hover:border-[#8fa8ff]'
              }`}
            >
              <div className="font-mono-tabular text-[10px] text-[#8f9bb8]">[3] Mão Esq.</div>
              <div className="text-xs font-medium">Mapa</div>
            </button>

            {hud.hasWateringCan && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onEquipLeftHand('watering_can');
                }}
                className={`cursor-pointer border px-2.5 py-1.5 text-left transition-colors ${
                  hud.leftHandItem === 'watering_can'
                    ? 'border-[#7ec8e3] bg-[#14262e]/95 text-[#d4f4ff]'
                    : 'border-[#333c59] bg-[#0b1020]/85 text-[#b8c2de] hover:border-[#7ec8e3]'
                }`}
              >
                <div className="font-mono-tabular text-[10px] text-[#8f9bb8]">[4] Mão Esq.</div>
                <div className="text-xs font-medium">Regador</div>
              </button>
            )}
          </div>
        </div>

        {/* Bottom-right kept clear for the right-hand swinging lantern viewmodel; compact quick triggers */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          {hud.sprintBoostTimer > 0 && (
            <div className="border border-[#735b2a] bg-[#1e180d]/90 px-2.5 py-1 font-mono-tabular text-[11px] text-[#ffd479]">
              Tônico Ativo {Math.ceil(hud.sprintBoostTimer)}s
            </div>
          )}
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {hud.consumables.soundFlasks > 0 && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUseSoundFlask();
                }}
                className="cursor-pointer whitespace-nowrap border border-[#4e6094] bg-[#12182b]/90 px-2 py-1 font-mono-tabular text-[10px] text-[#b8ccff] hover:border-[#8fa8ff]"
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
                className="cursor-pointer whitespace-nowrap border border-[#754157] bg-[#24131b]/90 px-2 py-1 font-mono-tabular text-[10px] text-[#ffb8d0] hover:border-[#ff82a9]"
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
                className="cursor-pointer whitespace-nowrap border border-[#755a2e] bg-[#241c0f]/90 px-2 py-1 font-mono-tabular text-[10px] text-[#ffd48a] hover:border-[#f0b467]"
              >
                [V] Corrida ({hud.consumables.sprintTonics})
              </button>
            )}
            {hud.potionsCarried > 0 && (
              <div className="font-mono-tabular text-[11px] text-[#7ed6a3] hud-text-shadow">
                [Q] Cura ({hud.potionsCarried})
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
