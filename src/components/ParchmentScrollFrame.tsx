import React, { useEffect, useRef } from 'react';

export type ScrollPinVariant = 'none' | 'wax_seal';
export type ScrollHighlightState = 'none' | 'hover' | 'selected';

interface DrawPixelScrollOptions {
  pxWidth: number;
  pinVariant: ScrollPinVariant;
  highlight: ScrollHighlightState;
}

const ROLL_H = 17;

function hash2d(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
}

export function drawPixelScroll(
  canvas: HTMLCanvasElement,
  cssWidth: number,
  cssHeight: number,
  options: DrawPixelScrollOptions
) {
  const pxW = options.pxWidth;
  const pxH = Math.max(150, Math.round((cssHeight / Math.max(1, cssWidth)) * pxW));
  if (canvas.width !== pxW || canvas.height !== pxH) {
    canvas.width = pxW;
    canvas.height = pxH;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, pxW, pxH);

  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  const outlineColor =
    options.highlight === 'selected'
      ? '#ffdf78'
      : options.highlight === 'hover'
      ? '#f0c458'
      : '#2b180b';
  const paperEdgeColor =
    options.highlight === 'selected'
      ? '#ffdf78'
      : options.highlight === 'hover'
      ? '#e8b948'
      : '#3d2412';

  // 1. Paper body between the two rolls (narrower than the rolls, wavy torn edges)
  const baseLeft = Math.max(14, Math.round(pxW * 0.092));
  const baseRight = pxW - baseLeft - 1;
  const bodyTop = ROLL_H;
  const bodyBottom = pxH - ROLL_H - 1;

  for (let y = bodyTop; y <= bodyBottom; y++) {
    const waveL =
      Math.round(Math.sin(y * 0.16) * 1.4 + Math.cos(y * 0.43) * 0.8) +
      (hash2d(1, y) < 0.16 ? 2 : hash2d(2, y) < 0.14 ? 1 : 0);
    const waveR =
      Math.round(Math.cos(y * 0.15 + 1.1) * 1.4 + Math.sin(y * 0.41) * 0.8) +
      (hash2d(3, y) < 0.16 ? 2 : hash2d(4, y) < 0.14 ? 1 : 0);

    const edgeL = baseLeft + Math.max(0, waveL);
    const edgeR = baseRight - Math.max(0, waveR);

    for (let x = edgeL; x <= edgeR; x++) {
      const distTop = y - bodyTop;
      const distBot = bodyBottom - y;
      const rollShadowDist = Math.min(distTop, distBot);

      if (x === edgeL || x === edgeR) {
        px(x, y, 1, 1, paperEdgeColor);
        continue;
      }
      if (x === edgeL + 1 || x === edgeR - 1) {
        if (options.highlight !== 'none') {
          px(x, y, 1, 1, options.highlight === 'selected' ? '#d49a2a' : '#8a5d22');
        } else {
          px(x, y, 1, 1, rollShadowDist < 3 ? '#7c5832' : '#c6a268');
        }
        continue;
      }

      if (rollShadowDist === 0) {
        px(x, y, 1, 1, '#614122');
      } else if (rollShadowDist === 1 || rollShadowDist === 2) {
        px(x, y, 1, 1, '#875f36');
      } else if (rollShadowDist === 3 || rollShadowDist === 4) {
        px(x, y, 1, 1, '#ac824e');
      } else if (rollShadowDist <= 7) {
        px(x, y, 1, 1, '#c9a66d');
      } else {
        const blob =
          Math.sin(x * 0.14 + Math.cos(y * 0.11) * 1.8) +
          Math.cos(y * 0.13 - Math.sin(x * 0.09) * 1.4);
        const speck = hash2d(x, y);
        let shade = '#ead7ae';
        if (blob > 0.75) shade = '#f2e3c2';
        else if (blob < -0.85) shade = '#d8be89';
        else if (blob < -0.3) shade = '#e1ca98';
        if (speck < 0.035) shade = '#cfb17a';
        else if (speck > 0.975) shade = '#f5ead0';
        px(x, y, 1, 1, shade);
      }
    }
  }

  // 2. Rolled top and bottom horizontal cylinders with spiral ends & dark arabesques
  const drawRoll = (startY: number, isTop: boolean) => {
    const rLeft = 3;
    const rRight = pxW - 4;
    const rWidth = rRight - rLeft + 1;

    const bandColors = isTop
      ? [
          outlineColor,
          '#694626',
          '#d8bd88',
          '#eddab2',
          '#f6e9cc',
          '#f6e9cc',
          '#ead6ac',
          '#dec28d',
          '#d2b178',
          '#c59f63',
          '#b68d52',
          '#a37a43',
          '#8e6535',
          '#755028',
          '#5b3c1c',
          '#3d2412',
          outlineColor,
        ]
      : [
          outlineColor,
          '#5b3c1c',
          '#a37a43',
          '#d2b178',
          '#ead6ac',
          '#f6e9cc',
          '#f6e9cc',
          '#eddab2',
          '#dec28d',
          '#d2b178',
          '#c59f63',
          '#b68d52',
          '#9c723d',
          '#825b2d',
          '#63411f',
          '#3d2412',
          outlineColor,
        ];

    for (let dy = 0; dy < ROLL_H; dy++) {
      const y = startY + dy;
      const trim = dy === 0 || dy === ROLL_H - 1 ? 2 : dy === 1 || dy === ROLL_H - 2 ? 1 : 0;
      px(rLeft + trim, y, rWidth - trim * 2, 1, bandColors[dy]);
      px(rLeft + trim, y, 1, 1, outlineColor);
      px(rRight - trim, y, 1, 1, outlineColor);
    }

    for (let x = rLeft + 16; x < rRight - 16; x += 9) {
      px(x, startY + 5, 3, 1, '#dec28d');
      px(x + 4, startY + 10, 4, 1, '#9c723d');
    }

    const drawSpiralEnd = (cx: number, flip: 1 | -1) => {
      const cy = startY + 8;
      for (let dy = -5; dy <= 5; dy++) {
        for (let dx = -5; dx <= 5; dx++) {
          if (dx * dx + dy * dy <= 26) {
            px(cx + dx, cy + dy, 1, 1, '#b68d52');
          }
        }
      }
      const spiralOffsets: Array<[number, number]> = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
        [-1, 1],
        [-1, 0],
        [-1, -1],
        [0, -2],
        [1, -2],
        [2, -1],
        [2, 0],
        [2, 1],
        [2, 2],
        [1, 3],
        [0, 3],
        [-1, 3],
        [-2, 2],
        [-3, 1],
        [-3, 0],
        [-3, -1],
        [-3, -2],
        [-2, -3],
        [-1, -4],
        [0, -4],
        [1, -4],
        [2, -4],
        [3, -3],
        [4, -2],
        [4, -1],
        [4, 0],
        [4, 1],
        [4, 2],
        [3, 3],
        [2, 4],
        [1, 5],
        [0, 5],
        [-1, 5],
        [-2, 5],
        [-3, 4],
        [-4, 3],
      ];
      for (const [ox, oy] of spiralOffsets) {
        px(cx + ox * flip, cy + oy, 1, 1, '#2b180b');
      }
      const capX = cx + 6 * flip;
      px(capX, startY + 2, 1, ROLL_H - 4, '#3d2412');
    };

    drawSpiralEnd(rLeft + 6, 1);
    drawSpiralEnd(rRight - 6, -1);

    const arabColor = '#4a2b14';
    const arabHighlight = '#7a4f29';
    const drawArabesque = (ax: number, ay: number) => {
      px(ax, ay - 2, 1, 5, arabColor);
      px(ax - 2, ay, 5, 1, arabColor);
      px(ax - 1, ay - 1, 3, 3, arabHighlight);
      px(ax, ay, 1, 1, arabColor);
      for (const dir of [-1, 1]) {
        px(ax + dir * 3, ay - 1, 2, 1, arabColor);
        px(ax + dir * 5, ay - 2, 2, 1, arabColor);
        px(ax + dir * 7, ay - 1, 1, 2, arabColor);
        px(ax + dir * 6, ay + 1, 1, 1, arabColor);
        px(ax + dir * 3, ay + 1, 2, 1, arabColor);
        px(ax + dir * 5, ay + 2, 2, 1, arabColor);
      }
    };

    const centerX = Math.floor(pxW / 2);
    const midY = startY + Math.floor(ROLL_H / 2);
    if (options.pinVariant === 'none' || !isTop) {
      drawArabesque(centerX, midY);
    }
    drawArabesque(rLeft + 24, midY);
    drawArabesque(rRight - 24, midY);
  };

  drawRoll(0, true);
  drawRoll(pxH - ROLL_H, false);

  // 3. Optional red wax seal + dark nail pin at top center (for Mural de Pedidos)
  if (options.pinVariant === 'wax_seal') {
    const sx = Math.floor(pxW / 2);
    const sy = 12;

    // Outer dark crimson edge + irregular wax drips
    for (let dy = -6; dy <= 7; dy++) {
      for (let dx = -6; dx <= 6; dx++) {
        const distSq = dx * dx + dy * dy;
        const drip = dy === 7 && Math.abs(dx) <= 1;
        if (distSq <= 34 || drip) {
          let col = '#8c1b15';
          if (distSq >= 25 || drip) col = '#4a0c09';
          else if (dx <= -1 && dy <= -1 && distSq <= 16) col = '#c93a2e';
          else if (distSq <= 12) col = '#a6231b';
          px(sx + dx, sy + dy, 1, 1, col);
        }
      }
    }

    // Small dark iron pin/nail head in the center of the wax seal
    px(sx - 2, sy - 2, 5, 5, '#2b180b');
    px(sx - 1, sy - 1, 3, 3, '#6e655f');
    px(sx - 1, sy - 1, 1, 1, '#b5aba2');
  }
}

interface ParchmentScrollFrameProps {
  children: React.ReactNode;
  ariaLabelledBy?: string;
  role?: 'dialog' | 'region';
  pxWidth?: number;
  pinVariant?: ScrollPinVariant;
  highlight?: ScrollHighlightState;
  className?: string;
  contentClassName?: string;
}

export const ParchmentScrollFrame: React.FC<ParchmentScrollFrameProps> = ({
  children,
  ariaLabelledBy,
  role,
  pxWidth = 196,
  pinVariant = 'none',
  highlight = 'none',
  className = '',
  contentClassName = 'px-[13%] pb-16 pt-16 text-center text-[#1f1208] sm:px-[14%] sm:pb-20 sm:pt-20',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const redraw = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        drawPixelScroll(canvas, rect.width, rect.height, {
          pxWidth,
          pinVariant,
          highlight,
        });
      }
    };

    redraw();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => redraw());
      observer.observe(container);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', redraw);
    return () => window.removeEventListener('resize', redraw);
  }, [pxWidth, pinVariant, highlight]);

  const shadowClass =
    highlight === 'selected'
      ? 'drop-shadow-[0_0_9px_rgba(255,215,96,0.9)]'
      : highlight === 'hover'
      ? 'drop-shadow-[0_0_7px_rgba(244,197,82,0.75)]'
      : 'drop-shadow-[0_8px_14px_rgba(0,0,0,0.65)]';

  return (
    <div
      ref={containerRef}
      role={role}
      aria-modal={role === 'dialog' ? true : undefined}
      aria-labelledby={ariaLabelledBy}
      className={`relative bg-transparent [text-shadow:none] ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full [image-rendering:pixelated] transition-[filter] duration-150 ${shadowClass}`}
      />
      <div className={`relative z-10 ${contentClassName}`}>{children}</div>
    </div>
  );
};
