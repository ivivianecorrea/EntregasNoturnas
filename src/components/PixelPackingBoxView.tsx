import React, { useEffect, useRef } from 'react';
import { POTION_NAMES } from '../game/alchemy';
import type { PotionId } from '../game/types';
import { PixelPotionIcon } from './PixelPotionIcon';

interface PixelPackingBoxViewProps {
  placedPotion: PotionId | null;
  isSealed: boolean;
  onRemovePotion: () => void;
}

const GRID = 84;

function hash2d(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
}

function drawCrateCanvas(canvas: HTMLCanvasElement, isSealed: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, GRID, GRID);

  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  if (!isSealed) {
    // Open wooden/cardboard crate viewed from top-down with straw padding inside
    // Outer open flaps & shadow
    px(10, 10, 64, 64, '#0c0704');
    // Top/bottom/left/right outward cardboard/wood flaps
    px(14, 4, 56, 7, '#a87843');
    px(14, 4, 56, 1, '#261409');
    px(14, 10, 56, 1, '#5e3c1b');

    px(14, 73, 56, 7, '#8f6334');
    px(14, 79, 56, 1, '#261409');
    px(14, 73, 56, 1, '#c99659');

    px(4, 14, 7, 56, '#9c6e3b');
    px(4, 14, 1, 56, '#261409');
    px(10, 14, 1, 56, '#5e3c1b');

    px(73, 14, 7, 56, '#875c2f');
    px(79, 14, 1, 56, '#261409');
    px(73, 14, 1, 56, '#bf8d52');

    // Crate wooden rim
    px(11, 11, 62, 62, '#241308');
    px(12, 12, 60, 60, '#b58045');
    px(13, 13, 58, 58, '#c99557');
    px(16, 16, 52, 52, '#5e3c1b');

    // Dark recessed interior
    px(17, 17, 50, 50, '#2e1b0d');
    px(18, 18, 48, 48, '#3b2412');

    // Woven golden straw cushion lining inside the open box
    for (let y = 19; y <= 64; y++) {
      for (let x = 19; x <= 64; x++) {
        const h = hash2d(x, y);
        const strandA = ((x + y) % 5 === 0 || (x - y + 90) % 6 === 0) && h > 0.35;
        const strandB = ((x * 2 + y) % 7 === 0) && h > 0.45;
        if (strandA) {
          px(x, y, 1, 1, h > 0.72 ? '#f0d884' : '#cfa64e');
        } else if (strandB) {
          px(x, y, 1, 1, '#b38637');
        } else if (h < 0.28) {
          px(x, y, 1, 1, '#8c6423');
        } else if (h > 0.85) {
          px(x, y, 1, 1, '#dec06d');
        }
      }
    }

    // Diagonal straw wisps protruding near edges
    for (let i = 0; i < 14; i++) {
      const sx = 21 + ((i * 11) % 38);
      const sy = 21 + ((i * 17) % 38);
      px(sx, sy, 4, 1, '#f3df96');
      px(sx + 1, sy + 1, 3, 1, '#b88c39');
    }
    return;
  }

  // Sealed & Labeled Crate: closed wooden planks, crossed twine, parchment shipping label & red wax seal
  px(10, 10, 64, 64, '#0c0704');
  px(11, 11, 62, 62, '#241308');

  // Planked wooden lid
  for (let y = 13; y <= 70; y++) {
    const isSeam = y === 27 || y === 42 || y === 57;
    for (let x = 13; x <= 70; x++) {
      if (isSeam) {
        px(x, y, 1, 1, '#3d2410');
        continue;
      }
      const grain = Math.sin(x * 0.28 + Math.floor(y / 14) * 1.9);
      let wood = '#ad783e';
      if (grain > 0.55) wood = '#bd884b';
      else if (grain < -0.55) wood = '#94622e';
      if (x === 13 || y === 13) wood = '#d19b5c';
      if (x === 70 || y === 70) wood = '#6b441d';
      px(x, y, 1, 1, wood);
    }
  }

  // Corner crate nails
  const nails: Array<[number, number]> = [
    [15, 15],
    [67, 15],
    [15, 67],
    [67, 67],
  ];
  for (const [nx, ny] of nails) {
    px(nx, ny, 2, 2, '#241308');
    px(nx, ny, 1, 1, '#8c7a6b');
  }

  // Crossed rustic twine / rope (barbante)
  for (let i = 11; i <= 72; i++) {
    // Vertical twine
    px(40, i, 3, 1, '#7a6342');
    px(41, i, 2, 1, '#e6d3a7');
    px(41, i + (i % 3 === 0 ? 0 : 1), 1, 1, '#c7ae79');
    // Horizontal twine
    px(i, 40, 1, 3, '#7a6342');
    px(i, 41, 1, 2, '#e6d3a7');
  }

  // Small parchment shipping tag pinned near top-left of lid
  px(17, 18, 20, 14, '#3d2410');
  px(18, 19, 18, 12, '#edd8a8');
  px(20, 22, 12, 1, '#2b180a');
  px(20, 25, 14, 1, '#2b180a');
  px(20, 28, 9, 1, '#7a140f');

  // Stamped crimson red wax seal right over the center twine knot
  const cx = 42;
  const cy = 42;
  for (let dy = -8; dy <= 9; dy++) {
    for (let dx = -8; dx <= 8; dx++) {
      const d2 = dx * dx + dy * dy;
      const drip = dy === 9 && Math.abs(dx) <= 2;
      if (d2 <= 64 || drip) {
        let col = '#9c1c15';
        if (d2 >= 49 || drip) col = '#4a0b08';
        else if (dx <= -2 && dy <= -2 && d2 <= 28) col = '#d94538';
        else if (d2 <= 20) col = '#b8281e';
        px(cx + dx, cy + dy, 1, 1, col);
      }
    }
  }
  // Embossed inner ring on wax seal
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    px(Math.round(cx + Math.cos(ang) * 4), Math.round(cy + Math.sin(ang) * 4), 1, 1, '#610f0b');
  }
}

export const PixelPackingBoxView: React.FC<PixelPackingBoxViewProps> = ({
  placedPotion,
  isSealed,
  onRemovePotion,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawCrateCanvas(canvas, isSealed);
  }, [isSealed]);

  return (
    <div className="relative mx-auto flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
      <canvas
        ref={canvasRef}
        width={GRID}
        height={GRID}
        aria-hidden="true"
        className="h-full w-full [image-rendering:pixelated]"
      />

      {!isSealed && (
        <div className="absolute inset-0 flex items-center justify-center">
          {placedPotion ? (
            <button
              type="button"
              onClick={onRemovePotion}
              title={`Retirar ${POTION_NAMES[placedPotion]} da caixa`}
              aria-label={`${POTION_NAMES[placedPotion]} na caixa (clique para retirar)`}
              className="flex h-16 w-16 cursor-pointer items-center justify-center border-2 border-[#f3df96]/80 bg-[#2e1b0d]/70 shadow-[0_3px_0_#140a04] transition-transform hover:scale-105"
            >
              <PixelPotionIcon id={placedPotion} size={40} />
            </button>
          ) : (
            <div className="pointer-events-none flex h-16 w-28 items-center justify-center border-2 border-dashed border-[#f3df96]/70 bg-[#2e1b0d]/55 px-2 text-center text-xs font-bold leading-tight text-white [text-shadow:2px_2px_0px_#000000]">
              Clique na poção à esquerda
            </div>
          )}
        </div>
      )}
    </div>
  );
};
