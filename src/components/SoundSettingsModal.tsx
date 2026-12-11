import React, { useEffect } from 'react';
import type { AudioVolumeSettings } from '../game/types';

export const PixelSpeakerIcon: React.FC<{ size?: number; muted?: boolean }> = ({
  size = 20,
  muted = false,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className="block shrink-0 drop-shadow-[2px_2px_0px_#000000]"
    aria-hidden="true"
  >
    <rect x="2" y="6" width="3" height="4" fill="#ffffff" />
    <rect x="5" y="4" width="2" height="8" fill="#ffffff" />
    <rect x="7" y="2" width="2" height="12" fill="#ffffff" />
    {muted ? (
      <>
        <rect x="11" y="5" width="2" height="2" fill="#ff7a7a" />
        <rect x="13" y="7" width="2" height="2" fill="#ff7a7a" />
        <rect x="11" y="9" width="2" height="2" fill="#ff7a7a" />
        <rect x="13" y="5" width="2" height="2" fill="#ff7a7a" />
        <rect x="11" y="7" width="2" height="2" fill="#ff7a7a" />
        <rect x="13" y="9" width="2" height="2" fill="#ff7a7a" />
      </>
    ) : (
      <>
        <rect x="11" y="6" width="1" height="4" fill="#ffd966" />
        <rect x="13" y="4" width="1" height="8" fill="#ffd966" />
      </>
    )}
  </svg>
);

interface SoundSettingsModalProps {
  open: boolean;
  muted: boolean;
  volumes: AudioVolumeSettings;
  onToggleMute: () => void;
  onChangeVolume: (key: keyof AudioVolumeSettings, value: number) => void;
  onReset: () => void;
  onClose: () => void;
}

const SLIDER_ROWS: Array<{
  key: keyof AudioVolumeSettings;
  label: string;
  hint: string;
}> = [
  {
    key: 'masterVolume',
    label: 'Volume Geral (Master)',
    hint: 'Ganho principal de todo o áudio do jogo',
  },
  {
    key: 'sfxVolume',
    label: 'Efeitos (SFX)',
    hint: 'Passos, portas, caldeirão, chuva de voo e ações',
  },
  {
    key: 'ambienceVolume',
    label: 'Ambiente e Natureza',
    hint: 'Lareira, chuva, sussurros noturnos, pássaros e cigarras',
  },
  {
    key: 'voicesVolume',
    label: 'Música e Vozes',
    hint: 'Melodias retrô, alertas de criaturas e sons de entrega',
  },
];

export const SoundSettingsModal: React.FC<SoundSettingsModalProps> = ({
  open,
  muted,
  volumes,
  onToggleMute,
  onChangeVolume,
  onReset,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sound-settings-heading"
        className="ps1-wood-panel font-pixel w-full max-w-lg p-5 sm:p-6"
      >
        <div className="ps1-wood-divider flex items-center justify-between gap-3 border-b-2 pb-3">
          <div className="flex items-center gap-2.5">
            <PixelSpeakerIcon size={22} muted={muted} />
            <h2
              id="sound-settings-heading"
              className="text-xl font-bold uppercase tracking-wider text-white [text-shadow:2px_2px_0px_#000000] sm:text-2xl"
            >
              Menu de Som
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
            Voltar
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className={`${
              muted ? 'ps1-wood-btn' : 'ps1-wood-btn-selected'
            } flex w-full cursor-pointer items-center justify-between px-4 py-2.5 text-sm font-bold text-white sm:text-base`}
          >
            <span>Áudio do Jogo</span>
            <span className={muted ? 'text-[#ff9c9c]' : 'text-[#ffd966]'}>
              {muted ? '[Mudo]' : '[Ligado]'}
            </span>
          </button>

          {SLIDER_ROWS.map((row) => {
            const pct = Math.round((volumes[row.key] ?? 1) * 100);
            return (
              <div key={row.key} className="ps1-wood-box p-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`sound-slider-${row.key}`}
                    className="text-sm font-bold text-white sm:text-base"
                  >
                    {row.label}
                  </label>
                  <span className="text-sm font-bold text-[#ffd966] sm:text-base">
                    {pct}%
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-white/80 sm:text-xs">{row.hint}</p>
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Diminuir ${row.label}`}
                    disabled={pct <= 0}
                    onClick={() => onChangeVolume(row.key, Math.max(0, (pct - 10) / 100))}
                    className="ps1-wood-btn h-8 w-8 shrink-0 cursor-pointer text-sm font-bold text-white"
                  >
                    -
                  </button>
                  <input
                    id={`sound-slider-${row.key}`}
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={pct}
                    onChange={(e) => onChangeVolume(row.key, Number(e.target.value) / 100)}
                    className="h-2.5 w-full cursor-pointer accent-[#ffd966]"
                  />
                  <button
                    type="button"
                    aria-label={`Aumentar ${row.label}`}
                    disabled={pct >= 100}
                    onClick={() => onChangeVolume(row.key, Math.min(1, (pct + 10) / 100))}
                    className="ps1-wood-btn h-8 w-8 shrink-0 cursor-pointer text-sm font-bold text-white"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="ps1-wood-divider mt-4 flex items-center justify-between gap-3 border-t-2 pt-3.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onReset();
            }}
            className="ps1-wood-btn cursor-pointer px-3.5 py-2 text-xs font-bold text-white sm:text-sm"
          >
            Restaurar Padrão (100%)
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="ps1-wood-btn-selected cursor-pointer px-4 py-2 text-xs font-bold text-white sm:text-sm"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
};
