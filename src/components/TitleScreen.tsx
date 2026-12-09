import React from 'react';

interface TitleScreenProps {
  bestScore: number;
  onStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ bestScore, onStart }) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-r from-[#070b17]/90 via-[#070b17]/50 to-transparent p-8 sm:p-14">
      <div className="max-w-lg pt-6 sm:pt-12">
        {/* Bespoke inline SVG Lantern & Dragonfly Emblem */}
        <div className="mb-6 flex items-center gap-4">
          <svg
            viewBox="0 0 64 64"
            className="h-14 w-14 shrink-0"
            aria-hidden="true"
          >
            <path
              d="M32 6 L38 14 L26 14 Z"
              fill="#d9944a"
              stroke="#070b17"
              strokeWidth="2"
            />
            <rect
              x="22"
              y="14"
              width="20"
              height="4"
              fill="#b87635"
              stroke="#070b17"
              strokeWidth="2"
            />
            <polygon
              points="23,18 41,18 39,42 25,42"
              fill="#ffae4a"
              stroke="#070b17"
              strokeWidth="2"
            />
            <polygon points="29,24 35,24 32,37" fill="#fff0b8" />
            <rect
              x="21"
              y="42"
              width="22"
              height="6"
              fill="#b87635"
              stroke="#070b17"
              strokeWidth="2"
            />
            <path
              d="M8 22 C16 17, 21 20, 22 25 C16 26, 11 26, 8 22 Z"
              fill="#7fa8ff"
              fillOpacity="0.65"
              stroke="#070b17"
              strokeWidth="1.5"
            />
            <path
              d="M56 22 C48 17, 43 20, 42 25 C48 26, 53 26, 56 22 Z"
              fill="#7fa8ff"
              fillOpacity="0.65"
              stroke="#070b17"
              strokeWidth="1.5"
            />
          </svg>
          <div>
            <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-wide text-[#f2eadb] hud-text-shadow">
              VESPERA
            </h1>
            <p className="text-sm sm:text-base tracking-widest text-[#d99b52] hud-text-shadow">
              Entregas de Lampião
            </p>
          </div>
        </div>

        <p className="mb-8 max-w-md text-sm sm:text-base leading-relaxed text-[#cfc9bc] hud-text-shadow">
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
            className="cursor-pointer border border-[#f0b467] bg-[#c97e32] px-7 py-3.5 text-sm font-semibold tracking-wider text-[#090d1a] transition-transform duration-150 hover:bg-[#e09443] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c27a]"
          >
            Iniciar Turno
          </button>

          {bestScore > 0 && (
            <span className="font-mono-tabular text-xs text-[#b8b2a6] hud-text-shadow">
              Recorde: {bestScore} pts
            </span>
          )}
        </div>
      </div>

      <div className="font-mono-tabular text-xs text-[#b4b0a8] hud-text-shadow">
        WASD Mover · Shift Correr · Espaço Pular · E Interagir · F/Botão Dir. Lampião · R Óleo · 1-3 Mão Esq. · Esc Pausar
      </div>
    </div>
  );
};
