import React from 'react';
import { BADGE_DEFINITIONS } from '../game/achievements';
import type { AuthAccountSummary } from '../game/cloudSave';
import { DIFFICULTY_PROFILES } from '../game/difficulty';
import { INPUT_MODE_LABELS } from '../game/inputMode';
import type { HudSnapshot } from '../game/types';
import { PixelTrophyIcon } from './PixelBadgeIcon';

interface GameModalsProps {
  hud: HudSnapshot;
  account: AuthAccountSummary | null;
  onOpenAuthModal: () => void;
  onOpenAchievements: () => void;
  onLogout: () => void;
  onResume: () => void;
  onRestartDay: () => void;
  onNextDay: () => void;
  onReturnTitle: () => void;
  onToggleHeadBob: () => void;
  onToggleMute: () => void;
  onTogglePs1Jitter: () => void;
  onCycleInputMode: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  hud,
  account,
  onOpenAuthModal,
  onOpenAchievements,
  onLogout,
  onResume,
  onRestartDay,
  onNextDay,
  onReturnTitle,
  onToggleHeadBob,
  onToggleMute,
  onTogglePs1Jitter,
  onCycleInputMode,
}) => {
  const isTouch = hud.activeControlMode === 'touch';
  if (hud.mode === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
          className="ps1-wood-panel font-pixel w-full max-w-lg p-6 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="pause-title"
              className="text-2xl font-bold uppercase tracking-wider text-white [text-shadow:2px_2px_0px_#000000]"
            >
              Configurações
            </h2>
            {account ? (
              <button
                type="button"
                onClick={onLogout}
                className="ps1-wood-btn cursor-pointer px-3 py-1 text-xs font-bold text-[#ffd966] [text-shadow:2px_2px_0px_#000000]"
              >
                Sair ({account.displayName})
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="ps1-wood-btn cursor-pointer px-3 py-1 text-xs font-bold text-[#ffd966] [text-shadow:2px_2px_0px_#000000]"
              >
                Entrar / Registar
              </button>
            )}
          </div>
          <p className="mt-1 text-base text-white [text-shadow:2px_2px_0px_#000000]">
            Dia {hud.day} · {hud.clockText} ({hud.phase}) · {DIFFICULTY_PROFILES[hud.settings.difficulty].label}
          </p>

          <div className="ps1-wood-divider mt-4 flex flex-col gap-3 border-y-2 py-4">
            <button
              type="button"
              onClick={onCycleInputMode}
              className="ps1-wood-btn flex cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
            >
              <span>&gt; Controles</span>
              <span>
                [
                {hud.settings.inputModePreference === 'auto'
                  ? `Auto (${hud.activeControlMode === 'touch' ? 'Touch' : 'PC'})`
                  : INPUT_MODE_LABELS[hud.settings.inputModePreference]}
                ]
              </span>
            </button>
            <button
              type="button"
              onClick={onToggleHeadBob}
              className="ps1-wood-btn flex cursor-pointer items-center justify-between px-4 py-2.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
            >
              <span>
                {hud.settings.headBobEnabled ? '> ' : ''}Balanço da Câmera{isTouch ? '' : ' ([B])'}
              </span>
              <span>{hud.settings.headBobEnabled ? '[Ligado]' : '[Desligado]'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="ps1-wood-btn flex cursor-pointer items-center justify-between px-4 py-2.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
            >
              <span>
                {!hud.settings.muted ? '> ' : ''}Som{isTouch ? '' : ' ([M])'}
              </span>
              <span>{hud.settings.muted ? '[Mudo]' : '[Ligado]'}</span>
            </button>
            <button
              type="button"
              onClick={onTogglePs1Jitter}
              className="ps1-wood-btn flex cursor-pointer items-center justify-between px-4 py-2.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
            >
              <span>
                {hud.settings.ps1JitterEnabled ? '> ' : ''}Tremor de Vértices PS1
              </span>
              <span>{hud.settings.ps1JitterEnabled ? '[Ligado]' : '[Desligado]'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenAchievements}
              className="ps1-wood-btn flex cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-base font-bold text-[#ffd966] [text-shadow:2px_2px_0px_#000000]"
            >
              <span className="inline-flex items-center gap-2">
                <PixelTrophyIcon
                  size={18}
                  gold={hud.achievements.unlockedIds.length > 0}
                />
                <span>Conquistas & Distintivos</span>
              </span>
              <span>
                [{hud.achievements.unlockedIds.length}/{BADGE_DEFINITIONS.length}]
              </span>
            </button>
          </div>

          <div className="mt-5 flex flex-col gap-3">
            <button
              type="button"
              onClick={onResume}
              className="ps1-wood-btn-selected cursor-pointer px-5 py-3 text-lg font-bold text-white [text-shadow:2px_2px_0px_#000000]"
            >
              &gt; Continuar Jogo
            </button>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onRestartDay}
                className="ps1-wood-btn cursor-pointer px-4 py-2.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
              >
                Reiniciar Dia
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="ps1-wood-btn cursor-pointer px-4 py-2.5 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
              >
                Sair ao Título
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
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="outcome-title"
          className="ps1-wood-panel font-pixel w-full max-w-lg p-6 sm:p-7"
        >
          {!isVictory && (
            <div className="mb-1 text-base font-bold uppercase tracking-wider text-white">
              Fim da Noite · Dia {hud.day}
            </div>
          )}
          <h2 id="outcome-title" className="text-2xl font-bold text-white">
            {isVictory
              ? `Dia ${hud.day} Concluído`
              : hud.outcome === 'oil_depleted'
              ? 'O Lampião se Apagou'
              : 'Engolido pela Floresta'}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-white">
            {isVictory
              ? hud.activeContractOrderId
                ? 'Você descansou na cabana até a tarde seguinte. Seu contrato em andamento permanece salvo e aguarda o anoitecer.'
                : 'Você descansou na cabana até o início da tarde seguinte, pronto para uma nova jornada.'
              : hud.outcome === 'oil_depleted'
              ? 'Sem óleo no lampião, a névoa noturna engoliu a trilha.'
              : 'As criaturas da mata arrastaram você para longe da estrada e sua vitalidade zerou.'}
          </p>

          <div className="mt-5 grid grid-cols-3 gap-3 border-y-2 ps1-wood-divider py-4 text-center">
            <div className="ps1-wood-box p-3">
              <div className="text-base text-white">Entregas</div>
              <div className="mt-1 text-xl font-bold text-white">
                {deliveredCount}/{hud.deliveries.length}
              </div>
            </div>
            <div className="ps1-wood-box p-3">
              <div className="text-base text-white">Pontuação</div>
              <div className="mt-1 text-xl font-bold text-white">{hud.score}</div>
            </div>
            <div className="ps1-wood-box p-3">
              <div className="text-base text-white">Recorde</div>
              <div className="mt-1 text-xl font-bold text-white">{hud.bestScore}</div>
            </div>
          </div>

          {isVictory && hud.tutorialRewardGranted && (
            <div className="ps1-wood-box mt-4 px-4 py-2.5 text-center text-base font-bold text-white">
              Tutorial Concluído: +20 moedas de casca de recompensa! (Saldo: {hud.barkCoins})
            </div>
          )}

          {isVictory && hud.pendingCold && (
            <div className="ps1-wood-box mt-4 px-4 py-2.5 text-center text-sm font-bold text-[#bfe6ff]">
              Você pegou chuva e friagem demais hoje — pode acordar resfriado amanhã.
            </div>
          )}

          <div className="mt-5 flex flex-col gap-3">
            <button
              type="button"
              data-start="true"
              onClick={isVictory ? onNextDay : onRestartDay}
              className="ps1-wood-btn-selected cursor-pointer px-5 py-3 text-lg font-bold"
            >
              &gt; {isVictory ? 'Acordar na Tarde Seguinte' : `Reiniciar Dia ${hud.day}`}
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="ps1-wood-btn cursor-pointer px-4 py-2.5 text-base font-bold"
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
