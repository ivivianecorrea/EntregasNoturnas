import React from 'react';
import { WaxSeal } from './WaxSeal';

interface TitleScreenProps {
  bestScore: number;
  onStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ bestScore, onStart }) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-r from-[#140b05]/92 via-[#1c0f07]/68 to-transparent p-6 sm:p-12">
      <div className="wood-frame max-w-xl p-2.5 sm:mt-8">
        <div className="parchment-sheet p-6 sm:p-8">
          <WaxSeal className="absolute -right-3 -top-3 h-11 w-11" />
          <WaxSeal className="absolute -bottom-3 -left-3 h-9 w-9 opacity-90" />

          <div className="mb-5 flex items-center gap-4 border-b-2 parchment-divider pb-4">
            <svg
              viewBox="0 0 64 64"
              className="h-14 w-14 shrink-0"
              aria-hidden="true"
            >
              <path
                d="M32 6 L38 14 L26 14 Z"
                fill="#a65f26"
                stroke="#2b1b0e"
                strokeWidth="2"
              />
              <rect
                x="22"
                y="14"
                width="20"
                height="4"
                fill="#7a441b"
                stroke="#2b1b0e"
                strokeWidth="2"
              />
              <polygon
                points="23,18 41,18 39,42 25,42"
                fill="#e89435"
                stroke="#2b1b0e"
                strokeWidth="2"
              />
              <polygon points="29,24 35,24 32,37" fill="#fff0b8" />
              <rect
                x="21"
                y="42"
                width="22"
                height="6"
                fill="#7a441b"
                stroke="#2b1b0e"
                strokeWidth="2"
              />
              <path
                d="M8 22 C16 17, 21 20, 22 25 C16 26, 11 26, 8 22 Z"
                fill="#698a96"
                fillOpacity="0.72"
                stroke="#2b1b0e"
                strokeWidth="1.5"
              />
              <path
                d="M56 22 C48 17, 43 20, 42 25 C48 26, 53 26, 56 22 Z"
                fill="#698a96"
                fillOpacity="0.72"
                stroke="#2b1b0e"
                strokeWidth="1.5"
              />
            </svg>
            <div>
              <h1 className="font-display text-4xl font-extrabold tracking-wide text-[#2b1b0e] sm:text-5xl">
                VESPERA
              </h1>
              <p className="font-hand text-base font-bold tracking-wider text-[#6e2d18] sm:text-lg">
                Entregas de Lampião
              </p>
            </div>
          </div>

          <p className="font-hand mb-6 text-base leading-relaxed text-[#2b1b0e] sm:text-lg">
            Prepare suas poções à tarde na cabana, abasteça o óleo do lampião e voe
            com a libélula gigante pela floresta noturna até as vilas do vale.
          </p>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart();
              }}
              className="btn-wax cursor-pointer px-7 py-3 font-display text-base font-bold tracking-wider focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e6b36a]"
            >
              Iniciar Turno
            </button>

            {bestScore > 0 && (
              <span className="font-mono-tabular text-base font-bold text-[#5e3819]">
                Recorde: {bestScore} pts
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="parchment-sheet max-w-4xl self-start px-4 py-2 text-sm font-bold text-[#2b1b0e]">
        WASD Mover · Shift Correr · Espaço Pular · E Interagir · F/Botão Dir. Lampião · R Óleo · 2 Lista · 3 Mapa · 5 Caixa · Esc Pausar
      </div>
    </div>
  );
};
