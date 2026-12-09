import React from 'react';
import type { HudSnapshot } from '../game/types';
import { WaxSeal } from './WaxSeal';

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
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d0704]/80 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
          className="wood-frame w-full max-w-md p-2.5"
        >
          <div className="parchment-sheet p-6">
            <WaxSeal className="absolute -right-3 -top-3" />

            <h2 id="pause-title" className="font-display text-2xl font-extrabold text-[#2b1b0e]">
              Jogo Pausado
            </h2>
            <p className="mt-1 font-mono-tabular text-sm font-bold text-[#5c3d22]">
              Dia {hud.day} · {hud.clockText} ({hud.phase})
            </p>

            <div className="mt-4 flex flex-col gap-2.5 border-y-2 parchment-divider py-4">
              <button
                type="button"
                onClick={onToggleHeadBob}
                className="parchment-note flex cursor-pointer items-center justify-between px-4 py-2.5 text-base font-bold text-[#2b1b0e] hover:brightness-95"
              >
                <span>Balanço de Câmera</span>
                <span className="font-mono-tabular text-sm font-bold text-[#752319]">
                  {hud.settings.headBobEnabled ? 'Ligado' : 'Desligado'}
                </span>
              </button>
              <button
                type="button"
                onClick={onTogglePs1Jitter}
                className="parchment-note flex cursor-pointer items-center justify-between px-4 py-2.5 text-base font-bold text-[#2b1b0e] hover:brightness-95"
              >
                <span>Tremor de Vértices PS1</span>
                <span className="font-mono-tabular text-sm font-bold text-[#752319]">
                  {hud.settings.ps1JitterEnabled ? 'Ligado' : 'Desligado'}
                </span>
              </button>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="btn-wax cursor-pointer px-5 py-3 font-display text-base font-bold"
              >
                Continuar
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onRestartDay}
                  className="btn-leather cursor-pointer px-4 py-2.5 text-sm font-bold"
                >
                  Reiniciar Dia
                </button>
                <button
                  type="button"
                  onClick={onReturnTitle}
                  className="btn-wood cursor-pointer px-4 py-2.5 text-sm font-bold"
                >
                  Voltar ao Título
                </button>
              </div>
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
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d0704]/85 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="outcome-title"
          className="wood-frame w-full max-w-md p-2.5"
        >
          <div className="parchment-sheet p-6">
            <WaxSeal className="absolute -right-3 -top-3" />

            {!isVictory && (
              <div className="mb-1 font-mono-tabular text-xs font-bold uppercase tracking-widest text-[#7d1b14]">
                Fim da Noite · Dia {hud.day}
              </div>
            )}
            <h2
              id="outcome-title"
              className={`font-display text-2xl font-extrabold ${
                isVictory ? 'text-[#2b1b0e]' : 'text-[#6e1712]'
              }`}
            >
              {isVictory
                ? `Dia ${hud.day} Concluído`
                : hud.outcome === 'oil_depleted'
                ? 'O Lampião se Apagou'
                : 'Engolido pela Floresta'}
            </h2>
            <p className="font-hand mt-2 text-base leading-relaxed text-[#382312]">
              {isVictory
                ? 'Você descansou na cabana até o início da tarde seguinte, pronto para uma nova jornada.'
                : hud.outcome === 'oil_depleted'
                ? 'Sem óleo no lampião, a névoa noturna engoliu a trilha.'
                : 'As criaturas da mata arrastaram você para longe da estrada e sua vitalidade zerou.'}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2.5 border-y-2 parchment-divider py-4 text-center">
              <div className="parchment-note p-2.5">
                <div className="text-xs font-bold text-[#5c3d22]">Entregas</div>
                <div className="mt-1 font-mono-tabular text-xl font-bold text-[#2b1b0e]">
                  {deliveredCount}/{hud.deliveries.length}
                </div>
              </div>
              <div className="parchment-note p-2.5">
                <div className="text-xs font-bold text-[#5c3d22]">Pontuação</div>
                <div className="mt-1 font-mono-tabular text-xl font-bold text-[#753f12]">
                  {hud.score}
                </div>
              </div>
              <div className="parchment-note p-2.5">
                <div className="text-xs font-bold text-[#5c3d22]">Recorde</div>
                <div className="mt-1 font-mono-tabular text-xl font-bold text-[#235432]">
                  {hud.bestScore}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={isVictory ? onNextDay : onRestartDay}
                className="btn-wax cursor-pointer px-5 py-3 font-display text-base font-bold"
              >
                {isVictory ? 'Acordar na Tarde Seguinte' : `Reiniciar Dia ${hud.day}`}
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="btn-leather cursor-pointer px-4 py-2.5 text-sm font-bold"
              >
                Voltar ao Título
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
