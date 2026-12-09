import React from 'react';
import type { HudSnapshot } from '../game/types';

interface GameModalsProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestartDay: () => void;
  onNextDay: () => void;
  onReturnTitle: () => void;
  onToggleHeadBob: () => void;
  onTogglePs1Jitter: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  hud,
  onResume,
  onRestartDay,
  onNextDay,
  onReturnTitle,
  onToggleHeadBob,
  onTogglePs1Jitter,
}) => {
  if (hud.mode === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060914]/80 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
          className="w-full max-w-md border border-[#525d82] bg-[#0e1326] p-6 shadow-2xl"
        >
          <h2 id="pause-title" className="font-display text-2xl font-bold text-[#f2eadb]">
            Jogo Pausado
          </h2>
          <p className="mt-1 font-mono-tabular text-xs text-[#9aa5c4]">
            Dia {hud.day} · {hud.clockText} ({hud.phase})
          </p>

          <div className="mt-5 flex flex-col gap-2.5 border-y border-[#27304d] py-4">
            <button
              type="button"
              onClick={onToggleHeadBob}
              className="flex cursor-pointer items-center justify-between border border-[#343f63] bg-[#141b33] px-4 py-2.5 text-sm text-[#e8e3d5] hover:border-[#d9944a]"
            >
              <span>Balanço de Câmera</span>
              <span className="font-mono-tabular text-xs text-[#e09d4c]">
                {hud.settings.headBobEnabled ? 'Ligado' : 'Desligado'}
              </span>
            </button>
            <button
              type="button"
              onClick={onTogglePs1Jitter}
              className="flex cursor-pointer items-center justify-between border border-[#343f63] bg-[#141b33] px-4 py-2.5 text-sm text-[#e8e3d5] hover:border-[#d9944a]"
            >
              <span>Tremor de Vértices PS1</span>
              <span className="font-mono-tabular text-xs text-[#e09d4c]">
                {hud.settings.ps1JitterEnabled ? 'Ligado' : 'Desligado'}
              </span>
            </button>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="cursor-pointer border border-[#f0b467] bg-[#c97e32] px-5 py-3 text-sm font-semibold text-[#090d1a] hover:bg-[#e09443]"
            >
              Continuar
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onRestartDay}
                className="cursor-pointer border border-[#3a4668] bg-[#141b33] px-4 py-2.5 text-xs font-medium text-[#cfd6ea] hover:border-[#d9944a]"
              >
                Reiniciar Dia
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="cursor-pointer border border-[#3a4668] bg-[#141b33] px-4 py-2.5 text-xs font-medium text-[#cfd6ea] hover:border-[#d9944a]"
              >
                Voltar ao Título
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (hud.mode === 'gameover') {
    const isVictory = hud.outcome === 'day_complete';
    const deliveredCount = hud.deliveries.filter((d) => d.delivered).length;

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060914]/85 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="outcome-title"
          className="w-full max-w-md border border-[#615648] bg-[#0e1326] p-6 shadow-2xl"
        >
          <h2 id="outcome-title" className="font-display text-2xl font-bold text-[#f2eadb]">
            {isVictory
              ? `Dia ${hud.day} Concluído`
              : hud.outcome === 'oil_depleted'
              ? 'O Lampião se Apagou'
              : 'Perdido na Floresta'}
          </h2>
          <p className="mt-2 text-sm text-[#c4beb2]">
            {isVictory
              ? 'Você descansou na cabana até o início da tarde seguinte, pronto para uma nova jornada.'
              : hud.outcome === 'oil_depleted'
              ? 'Sem óleo no lampião, a névoa noturna engoliu a trilha.'
              : 'As sombras da floresta noturna venceram sua resistência.'}
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2 border-y border-[#27304d] py-4 text-center">
            <div className="bg-[#141b33] p-2.5">
              <div className="text-[11px] text-[#9aa5c4]">Entregas</div>
              <div className="mt-1 font-mono-tabular text-lg font-bold text-[#f2eadb]">
                {deliveredCount}/{hud.deliveries.length}
              </div>
            </div>
            <div className="bg-[#141b33] p-2.5">
              <div className="text-[11px] text-[#9aa5c4]">Pontuação</div>
              <div className="mt-1 font-mono-tabular text-lg font-bold text-[#e09d4c]">
                {hud.score}
              </div>
            </div>
            <div className="bg-[#141b33] p-2.5">
              <div className="text-[11px] text-[#9aa5c4]">Recorde</div>
              <div className="mt-1 font-mono-tabular text-lg font-bold text-[#7ed6a3]">
                {hud.bestScore}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={isVictory ? onNextDay : onRestartDay}
              className="cursor-pointer border border-[#f0b467] bg-[#c97e32] px-5 py-3 text-sm font-semibold text-[#090d1a] hover:bg-[#e09443]"
            >
              {isVictory ? 'Acordar na Tarde Seguinte' : 'Tentar Novamente'}
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="cursor-pointer border border-[#3a4668] bg-[#141b33] px-4 py-2.5 text-xs font-medium text-[#cfd6ea] hover:border-[#d9944a]"
            >
              Voltar ao Título
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
