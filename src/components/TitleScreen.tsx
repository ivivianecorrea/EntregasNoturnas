import React from 'react';

interface TitleScreenProps {
  bestScore: number;
  onStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ bestScore, onStart }) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-r from-[#120b06]/88 via-[#120b06]/55 to-transparent p-6 sm:p-12">
      <div className="ps1-wood-panel max-w-xl p-6 sm:mt-8 sm:p-8">
        <div className="border-b-2 ps1-wood-divider pb-4">
          <h1 className="text-3xl font-bold tracking-wider text-white sm:text-4xl">
            ENTREGAS NOTURNAS
          </h1>
        </div>

        <p className="mt-5 mb-6 text-base leading-relaxed text-white sm:text-lg">
          Prepare suas poções à tarde na cabana, abasteça o óleo do lampião e voe
          com a libélula gigante pela floresta noturna até as vilas do vale.
        </p>

        <div className="flex flex-wrap items-center gap-6">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="ps1-wood-btn cursor-pointer px-6 py-3 text-lg font-bold tracking-wide"
          >
            &gt; Iniciar Turno
          </button>

          {bestScore > 0 && (
            <span className="text-base font-bold text-white sm:text-lg">
              Recorde: {bestScore} pts
            </span>
          )}
        </div>
      </div>

      <div className="ps1-hud-text max-w-5xl self-start text-base font-bold">
        WASD Mover · Shift Correr · Espaço Pular · E Interagir · F/Dir. Lampião · R Óleo · Q Cura · 1 Mochila · 2 Lista · 3 Mapa · 5 Caixa · Esc Pausar
      </div>
    </div>
  );
};
