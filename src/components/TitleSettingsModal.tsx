import React, { useEffect } from 'react';
import { INPUT_MODE_LABELS, INPUT_MODE_ORDER } from '../game/inputMode';
import type { ActiveControlMode, InputModePreference } from '../game/types';
import { PixelTrophyIcon } from './PixelBadgeIcon';
import { PixelGearIcon } from './PixelGearIcon';
import { PixelSpeakerIcon } from './SoundSettingsModal';

interface TitleSettingsModalProps {
  open: boolean;
  disabledEscape?: boolean;
  inputModePreference: InputModePreference;
  activeControlMode: ActiveControlMode;
  muted: boolean;
  masterVolume: number;
  unlockedAchievementCount: number;
  totalAchievementCount: number;
  onChangeInputMode: (mode: InputModePreference) => void;
  onOpenSoundSettings: () => void;
  onOpenAchievements: () => void;
  onClose: () => void;
}

export const TitleSettingsModal: React.FC<TitleSettingsModalProps> = ({
  open,
  disabledEscape = false,
  inputModePreference,
  activeControlMode,
  muted,
  masterVolume,
  unlockedAchievementCount,
  totalAchievementCount,
  onChangeInputMode,
  onOpenSoundSettings,
  onOpenAchievements,
  onClose,
}) => {
  useEffect(() => {
    if (!open || disabledEscape) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, disabledEscape, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="title-settings-modal-heading"
        className="ps1-wood-panel font-pixel w-full max-w-lg p-5 sm:p-6"
      >
        <div className="ps1-wood-divider flex items-center justify-between gap-3 border-b-2 pb-3">
          <div className="flex items-center gap-2.5">
            <PixelGearIcon size={22} />
            <h2
              id="title-settings-modal-heading"
              className="text-xl font-bold uppercase tracking-wider text-white [text-shadow:2px_2px_0px_#000000] sm:text-2xl"
            >
              Configurações
            </h2>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="ps1-wood-btn shrink-0 cursor-pointer px-3 py-1 text-xs font-bold text-white"
          >
            Fechar
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-5">
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-white sm:text-base">
              <span>Controles</span>
              <span className="text-xs font-normal text-white/90 sm:text-sm">
                Ativo:{' '}
                {activeControlMode === 'touch'
                  ? 'Toque (Touch)'
                  : 'Teclado e Mouse (PC)'}
              </span>
            </div>
            <div
              className="grid grid-cols-3 gap-2.5"
              role="group"
              aria-label="Modo de controles"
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

          <div className="ps1-wood-divider border-t-2 pt-4">
            <div className="mb-2 text-sm font-bold text-white sm:text-base">
              Som e Áudio
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSoundSettings();
              }}
              className="ps1-wood-btn flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-sm font-bold text-white sm:text-base"
            >
              <span className="inline-flex items-center gap-2">
                <PixelSpeakerIcon size={18} muted={muted} />
                <span>Configurar Som</span>
              </span>
              <span className={muted ? 'text-[#ff9c9c]' : 'text-[#ffd966]'}>
                [{muted ? 'Mudo' : `${Math.round(masterVolume * 100)}%`}]
              </span>
            </button>
          </div>

          <div className="ps1-wood-divider border-t-2 pt-4">
            <div className="mb-2 text-sm font-bold text-white sm:text-base">
              Conquistas
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenAchievements();
              }}
              className="ps1-wood-btn flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-sm font-bold text-[#ffd966] sm:text-base"
            >
              <span className="inline-flex items-center gap-2">
                <PixelTrophyIcon
                  size={18}
                  gold={unlockedAchievementCount > 0}
                />
                <span>Ver Conquistas</span>
              </span>
              <span>
                ({unlockedAchievementCount}/{totalAchievementCount})
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
