import React, { useEffect, useRef } from 'react';
import { INGREDIENT_NAMES, type CraftResult } from '../game/alchemy';
import type { IngredientId } from '../game/types';
import { PixelIngredientIcon } from './PixelIngredientIcon';

interface PixelCauldronViewProps {
  slotA: IngredientId | null;
  slotB: IngredientId | null;
  preview: CraftResult | null;
  onClearSlotA: () => void;
  onClearSlotB: () => void;
}

interface LiquidPalette {
  deep: string;
  mid: string;
  swirl: string;
  bubble: string;
  highlight: string;
}

const INGREDIENT_LIQUIDS: Record<IngredientId, LiquidPalette> = {
  flor_orvalho: {
    deep: '#114d73',
    mid: '#2989bd',
    swirl: '#68d8ff',
    bubble: '#9ee8ff',
    highlight: '#e6fbff',
  },
  cogumelo_vidro: {
    deep: '#3c1b6e',
    mid: '#6c38b5',
    swirl: '#a56eff',
    bubble: '#cda8ff',
    highlight: '#f2e6ff',
  },
  folha_cinza: {
    deep: '#244a38',
    mid: '#447a5f',
    swirl: '#7eb896',
    bubble: '#b5dec5',
    highlight: '#ebf7ef',
  },
  oleo_luminoso: {
    deep: '#6e3208',
    mid: '#b55d12',
    swirl: '#ff9d2e',
    bubble: '#ffd166',
    highlight: '#fff3ba',
  },
  resina: {
    deep: '#1c4d19',
    mid: '#388532',
    swirl: '#6cd15c',
    bubble: '#a5eb91',
    highlight: '#e8ffd9',
  },
  esporo_dourado: {
    deep: '#704406',
    mid: '#c98614',
    swirl: '#ffca45',
    bubble: '#ffe58f',
    highlight: '#fffbe0',
  },
  lagrima_espelho: {
    deep: '#183f66',
    mid: '#367ab8',
    swirl: '#7ecbff',
    bubble: '#bce8ff',
    highlight: '#f0fbff',
  },
  seiva_salgueiro: {
    deep: '#194a36',
    mid: '#2d825d',
    swirl: '#64d19c',
    bubble: '#a5f0c7',
    highlight: '#e6fff0',
  },
};

function getLiquidPalette(
  slotA: IngredientId | null,
  slotB: IngredientId | null,
  preview: CraftResult | null
): LiquidPalette {
  if (preview) {
    if (preview.potionId === 'elixir_orvalho') {
      return {
        deep: '#1a3875',
        mid: '#386bc2',
        swirl: '#73b3ff',
        bubble: '#b0dcff',
        highlight: '#ecf7ff',
      };
    }
    if (preview.potionId === 'tonico_nevoa') {
      return {
        deep: '#2d3b5c',
        mid: '#527099',
        swirl: '#8fb8c9',
        bubble: '#c4e0e6',
        highlight: '#f0fafc',
      };
    }
    if (preview.potionId === 'essencia_cinzas') {
      return {
        deep: '#144c47',
        mid: '#2a8076',
        swirl: '#64c9b8',
        bubble: '#a8ebde',
        highlight: '#e6fff9',
      };
    }
    if (preview.kind === 'lantern_oil') {
      return {
        deep: '#733006',
        mid: '#c4620e',
        swirl: '#ffb22e',
        bubble: '#ffe073',
        highlight: '#fff8cc',
      };
    }
    return {
      deep: '#184a27',
      mid: '#2e8747',
      swirl: '#68cf7c',
      bubble: '#a8edb4',
      highlight: '#e8ffec',
    };
  }

  if (slotA) return INGREDIENT_LIQUIDS[slotA];
  if (slotB) return INGREDIENT_LIQUIDS[slotB];

  return {
    deep: '#172922',
    mid: '#244034',
    swirl: '#355c4b',
    bubble: '#5c8a74',
    highlight: '#96bfa8',
  };
}

const GRID = 76;

export const PixelCauldronView: React.FC<PixelCauldronViewProps> = ({
  slotA,
  slotB,
  preview,
  onClearSlotA,
  onClearSlotB,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paletteRef = useRef<LiquidPalette>(getLiquidPalette(slotA, slotB, preview));
  const activityRef = useRef<number>((slotA ? 1 : 0) + (slotB ? 1 : 0));

  useEffect(() => {
    paletteRef.current = getLiquidPalette(slotA, slotB, preview);
    activityRef.current = (slotA ? 1 : 0) + (slotB ? 1 : 0);
  }, [slotA, slotB, preview]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bubbles = Array.from({ length: 12 }, (_, i) => ({
      angle: (i / 12) * Math.PI * 2 + i * 0.4,
      dist: 4 + ((i * 7) % 16),
      phase: (i * 0.27) % 1,
      speed: 0.35 + (i % 4) * 0.14,
      maxR: i % 3 === 0 ? 2 : 1,
    }));

    let rafId = 0;
    let lastTs = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      const pal = paletteRef.current;
      const activity = activityRef.current;
      const t = now * 0.001;

      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, GRID, GRID);

      const px = (x: number, y: number, w: number, h: number, color: string) => {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
      };

      const cx = Math.floor(GRID / 2);
      const cy = Math.floor(GRID / 2);

      // Subtle warm hearth embers peeking beneath the top-down cauldron
      const emberGlow = Math.sin(t * 4.2) > 0 ? '#8c3111' : '#a83c16';
      for (let y = 0; y < GRID; y++) {
        for (let x = 0; x < GRID; x++) {
          const dx = x - cx;
          const dy = y - cy;
          const d2 = dx * dx + dy * dy;

          // Cast-iron side handles (left & right lugs seen from above)
          const inLeftHandle = x >= 2 && x <= 7 && Math.abs(dy) <= 6 && !(x >= 4 && x <= 5 && Math.abs(dy) <= 3);
          const inRightHandle = x >= GRID - 8 && x <= GRID - 3 && Math.abs(dy) <= 6 && !(x >= GRID - 6 && x <= GRID - 5 && Math.abs(dy) <= 3);

          if (inLeftHandle || inRightHandle) {
            const isEdge =
              Math.abs(dy) === 6 ||
              x === 2 ||
              x === GRID - 3 ||
              (inLeftHandle && x === 7) ||
              (inRightHandle && x === GRID - 8);
            px(x, y, 1, 1, isEdge ? '#0b0a0c' : '#3b3b42');
            continue;
          }

          if (d2 > 34 * 34 && d2 <= 36 * 36) {
            // Subtle hearth/drop shadow
            if ((x + y) % 3 === 0 && dy > 6) {
              px(x, y, 1, 1, emberGlow);
            } else if (d2 <= 35 * 35) {
              px(x, y, 1, 1, '#090708');
            }
            continue;
          }

          if (d2 <= 34 * 34) {
            if (d2 >= 33 * 33) {
              px(x, y, 1, 1, '#0b0a0c');
            } else if (d2 >= 27 * 27) {
              // Beveled cast-iron cauldron rim seen from top-down
              const rimRing = Math.sqrt(d2);
              let iron = '#2c2c33';
              if (rimRing < 28.4) iron = '#141418';
              else if (rimRing < 30.2) iron = dy < -4 ? '#5c5c66' : '#3a3a42';
              else if (rimRing < 31.8) iron = dx + dy < -6 ? '#4e4e57' : '#292930';
              else iron = '#1e1e24';
              px(x, y, 1, 1, iron);
            } else if (d2 >= 25 * 25) {
              // Inner cauldron wall shadow
              px(x, y, 1, 1, '#121014');
            } else {
              // Swirling magical liquid interior
              const ang = Math.atan2(dy, dx);
              const rad = Math.sqrt(d2);
              const speedMul = 1 + activity * 0.75;
              const swirlWave =
                Math.sin(rad * 0.42 - t * 2.4 * speedMul + ang * 2) +
                Math.cos(dx * 0.22 + dy * 0.18 + t * 1.6 * speedMul);

              let col = pal.mid;
              if (rad < 7 && swirlWave > 0.2) col = pal.swirl;
              else if (swirlWave > 0.85) col = pal.swirl;
              else if (swirlWave < -0.65) col = pal.deep;
              if (rad > 21 && dy < -8 && swirlWave > 0.3) col = pal.highlight;
              px(x, y, 1, 1, col);
            }
          }
        }
      }

      // 4 subtle rim rivets at cardinal diagonals
      const rivets: Array<[number, number]> = [
        [cx - 21, cy - 21],
        [cx + 21, cy - 21],
        [cx - 21, cy + 21],
        [cx + 21, cy + 21],
      ];
      for (const [rx, ry] of rivets) {
        px(rx, ry, 2, 2, '#6d6d78');
        px(rx, ry, 1, 1, '#9b9ba6');
      }

      // Animated pixel bubbles rising & popping inside the liquid
      const speedScale = 0.8 + activity * 0.55;
      for (const b of bubbles) {
        b.phase += dt * b.speed * speedScale;
        if (b.phase >= 1) {
          b.phase -= 1;
          b.angle = (b.angle + 1.15) % (Math.PI * 2);
        }
        const bx = Math.round(cx + Math.cos(b.angle + t * 0.35) * b.dist);
        const by = Math.round(cy + Math.sin(b.angle + t * 0.35) * b.dist - b.phase * 4);
        if ((bx - cx) * (bx - cx) + (by - cy) * (by - cy) >= 22 * 22) continue;

        if (b.phase < 0.72) {
          const r = b.phase > 0.35 && b.maxR === 2 ? 2 : 1;
          px(bx, by, r, r, pal.bubble);
          if (r === 2) {
            px(bx, by, 1, 1, pal.highlight);
          }
        } else {
          // Pop ring pixels
          px(bx - 1, by, 1, 1, pal.highlight);
          px(bx + 1, by, 1, 1, pal.highlight);
          px(bx, by - 1, 1, 1, pal.highlight);
          px(bx, by + 1, 1, 1, pal.highlight);
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative mx-auto flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
      <canvas
        ref={canvasRef}
        width={GRID}
        height={GRID}
        aria-hidden="true"
        className="h-full w-full [image-rendering:pixelated]"
      />

      {/* 2 Interactive Mixing Slots Positioned Inside the Top-Down Cauldron */}
      <div className="absolute inset-0 flex items-center justify-center gap-3 px-8">
        <button
          type="button"
          onClick={onClearSlotA}
          title={slotA ? `Remover ${INGREDIENT_NAMES[slotA]}` : 'Espaço 1 do caldeirão'}
          aria-label={slotA ? `Ingrediente 1: ${INGREDIENT_NAMES[slotA]} (clique para remover)` : 'Espaço 1 vazio'}
          className={`flex h-14 w-14 cursor-pointer flex-col items-center justify-center border-2 transition-colors ${
            slotA
              ? 'border-white bg-[#1a0e06]/85 shadow-[inset_0_0_0_1px_#5c381e] hover:bg-[#2c190c]/95'
              : 'border-dashed border-white/75 bg-black/50 hover:border-white hover:bg-black/65'
          }`}
        >
          {slotA ? (
            <PixelIngredientIcon id={slotA} size={28} />
          ) : (
            <span className="text-lg font-bold text-white [text-shadow:2px_2px_0px_#000000]">
              1
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onClearSlotB}
          title={slotB ? `Remover ${INGREDIENT_NAMES[slotB]}` : 'Espaço 2 do caldeirão'}
          aria-label={slotB ? `Ingrediente 2: ${INGREDIENT_NAMES[slotB]} (clique para remover)` : 'Espaço 2 vazio'}
          className={`flex h-14 w-14 cursor-pointer flex-col items-center justify-center border-2 transition-colors ${
            slotB
              ? 'border-white bg-[#1a0e06]/85 shadow-[inset_0_0_0_1px_#5c381e] hover:bg-[#2c190c]/95'
              : 'border-dashed border-white/75 bg-black/50 hover:border-white hover:bg-black/65'
          }`}
        >
          {slotB ? (
            <PixelIngredientIcon id={slotB} size={28} />
          ) : (
            <span className="text-lg font-bold text-white [text-shadow:2px_2px_0px_#000000]">
              2
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
