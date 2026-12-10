import React from 'react';
import type { AuthAccountSummary } from '../game/cloudSave';
import { DIFFICULTY_ORDER, DIFFICULTY_PROFILES } from '../game/difficulty';
import { INPUT_MODE_LABELS, INPUT_MODE_ORDER } from '../game/inputMode';
import type { ActiveControlMode, DifficultyId, InputModePreference } from '../game/types';
import { PixelTrophyIcon } from './PixelBadgeIcon';

interface TitleScreenProps {
  bestScore: number;
  difficulty: DifficultyId;
  inputModePreference: InputModePreference;
  activeControlMode: ActiveControlMode;
  authReady: boolean;
  account: AuthAccountSummary | null;
  savedRunDay: number | null;
  unlockedBadgeCount: number;
  totalBadgeCount: number;
  onChangeDifficulty: (difficulty: DifficultyId) => void;
  onChangeInputMode: (mode: InputModePreference) => void;
  onContinueSaved?: () => void;
  onStart: () => void;
  onOpenAchievements: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  bestScore,
  difficulty,
  inputModePreference,
  activeControlMode,
  authReady,
  account,
  savedRunDay,
  unlockedBadgeCount,
  totalBadgeCount,
  onChangeDifficulty,
  onChangeInputMode,
  onContinueSaved,
  onStart,
  onOpenAchievements,
  onOpenAuth,
  onLogout,
}) => {
  const activeProfile = DIFFICULTY_PROFILES[difficulty];
  const isTouch = activeControlMode === 'touch';

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto touch-pan-y bg-gradient-to-r from-[#120b06]/88 via-[#120b06]/55 to-transparent p-4 sm:p-12">
      <div className="ps1-wood-panel max-w-xl p-5 sm:mt-6 sm:p-8">
        <div className="border-b-2 ps1-wood-divider pb-4">
          <h1 className="text-2xl font-bold tracking-wider text-white sm:text-4xl">
            ENTREGAS NOTURNAS
          </h1>
          <div className="ps1-wood-box mt-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs sm:text-sm">
            <span className="truncate font-bold text-white">
              {!authReady
                ? 'A verificar sessão...'
                : account
                ? `Conta: ${account.displayName}`
                : 'Modo Convidado (Local)'}
            </span>
            {authReady && (
              account ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onLogout();
                  }}
                  className="ps1-wood-btn cursor-pointer px-2.5 py-1 text-xs font-bold text-[#ffd966]"
                >
                  Sair
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenAuth();
                  }}
                  className="ps1-wood-btn cursor-pointer px-2.5 py-1 text-xs font-bold text-[#ffd966]"
                >
                  Entrar / Registar
                </button>
              )
            )}
          </div>
        </div>

        <p className="mt-4 mb-4 text-sm leading-relaxed text-white sm:mt-5 sm:mb-5 sm:text-lg">
          Prepare suas poções à tarde na cabana, abasteça o óleo do lampião e voe
          com a libélula gigante pela floresta noturna até as vilas do vale.
        </p>

        <div className="mb-4 sm:mb-5">
          <div className="mb-2 text-sm font-bold text-white sm:text-base">
            Dificuldade
          </div>
          <div
            className="grid grid-cols-3 gap-2.5"
            role="group"
            aria-label="Seletor de dificuldade"
          >
            {DIFFICULTY_ORDER.map((id) => {
              const profile = DIFFICULTY_PROFILES[id];
              const selected = difficulty === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onChangeDifficulty(id);
                  }}
                  className={`${
                    selected ? 'ps1-wood-btn-selected' : 'ps1-wood-btn'
                  } cursor-pointer px-2.5 py-2 text-sm font-bold text-white sm:px-3 sm:text-base`}
                >
                  {selected ? '> ' : ''}
                  {profile.label}
                </button>
              );
            })}
          </div>
          <div className="ps1-wood-box mt-2 px-3 py-2 text-xs leading-snug text-white sm:mt-2.5 sm:text-base">
            {activeProfile.cycleSummary} · {activeProfile.monsterSummary}
          </div>
        </div>

        <div className="mb-5 sm:mb-6">
          <div className="mb-2 flex items-center justify-between gap-2 text-sm font-bold text-white sm:text-base">
            <span>Controles</span>
            <span className="text-xs font-normal text-white/90 sm:text-sm">
              Ativo: {activeControlMode === 'touch' ? 'Toque (Touch)' : 'Teclado e Mouse (PC)'}
            </span>
          </div>
          <div
            className="grid grid-cols-3 gap-2.5"
            role="group"
            aria-label="Modo de controlos"
          >
            {INPUT_MODE_ORDER.map((mode) => {
              const selected = inputModePreference === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={selected}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onChangeInputMode(mode);
                  }}
                  className={`${
                    selected ? 'ps1-wood-btn-selected' : 'ps1-wood-btn'
                  } cursor-pointer px-2.5 py-2 text-sm font-bold text-white sm:px-3 sm:text-base`}
                >
                  {selected ? '> ' : ''}
                  {INPUT_MODE_LABELS[mode]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-5">
          {savedRunDay !== null && onContinueSaved ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onContinueSaved();
                }}
                className="ps1-wood-btn-selected cursor-pointer px-5 py-2.5 text-base font-bold tracking-wide sm:px-6 sm:py-3 sm:text-lg"
              >
                &gt; Continuar (Dia {savedRunDay})
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStart();
                }}
                className="ps1-wood-btn cursor-pointer px-4 py-2.5 text-sm font-bold tracking-wide sm:px-5 sm:py-3 sm:text-base"
              >
                Novo Turno
              </button>
            </>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart();
              }}
              className="ps1-wood-btn cursor-pointer px-5 py-2.5 text-base font-bold tracking-wide sm:px-6 sm:py-3 sm:text-lg"
            >
              &gt; Iniciar Turno
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenAchievements();
            }}
            className="ps1-wood-btn inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap px-3.5 py-2.5 text-sm font-bold text-[#ffd966] sm:text-base"
          >
            <PixelTrophyIcon size={18} gold={unlockedBadgeCount > 0} />
            <span>
              Distintivos ({unlockedBadgeCount}/{totalBadgeCount})
            </span>
          </button>

          {bestScore > 0 && (
            <span className="text-sm font-bold text-white sm:text-lg">
              Recorde: {bestScore} pts
            </span>
          )}
        </div>
      </div>

      <div className="ps1-hud-text mt-4 max-w-5xl self-start text-xs font-bold sm:text-base">
        {isTouch
          ? 'Analógico Mover/Voar · Arraste a tela Olhar · Interagir · Pular/Subir · Lampião, Cura, Óleo, Mochila, Lista e Mapa nos cantos'
          : 'WASD Mover · Shift Correr · Espaço Pular · E Interagir · F/Dir. Lampião · R Óleo · Q Cura · 1 Mochila · 2 Lista · 3 Mapa · 5 Caixa · Esc Pausar'}
      </div>
    </div>
  );
};
