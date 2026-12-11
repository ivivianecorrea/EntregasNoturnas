import React, { useEffect, useRef } from 'react';
import { computeScrollRollPositions } from '../game/parchmentAnim';

export type ScrollPinVariant = 'none' | 'wax_seal';
export type ScrollHighlightState = 'none' | 'hover' | 'selected';

interface DrawPixelScrollOptions {
  pxWidth: number;
  pinVariant: ScrollPinVariant;
  highlight: ScrollHighlightState;
  openProgress?: number;
}

interface CachedScrollSprites {
  key: string;
  pxW: number;
  pxH: number;
  paperCanvas: HTMLCanvasElement;
  topRollCanvas: HTMLCanvasElement;
  bottomRollCanvas: HTMLCanvasElement;
}

const ROLL_H = 17;
const scrollSpriteCache = new WeakMap<HTMLCanvasElement, CachedScrollSprites>();

function hash2d(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
}

function makeOffscreenCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function buildScrollSprites(
  pxW: number,
  pxH: number,
  pinVariant: ScrollPinVariant,
  highlight: ScrollHighlightState
): CachedScrollSprites {
  const key = `${pxW}x${pxH}-${pinVariant}-${highlight}`;
  const paperCanvas = makeOffscreenCanvas(pxW, pxH);
  const topRollH = pinVariant === 'wax_seal' ? ROLL_H + 4 : ROLL_H;
  const topRollCanvas = makeOffscreenCanvas(pxW, topRollH);
  const bottomRollCanvas = makeOffscreenCanvas(pxW, ROLL_H);

  const outlineColor =
    highlight === 'selected'
      ? '#ffdf78'
      : highlight === 'hover'
      ? '#f0c458'
      : '#2b180b';
  const paperEdgeColor =
    highlight === 'selected'
      ? '#ffdf78'
      : highlight === 'hover'
      ? '#e8b948'
      : '#3d2412';

  // 1. Pre-render full parchment body texture (stationary wavy edges & aged grain)
  const pCtx = paperCanvas.getContext('2d');
  if (pCtx) {
    pCtx.imageSmoothingEnabled = false;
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
        if (x === edgeL || x === edgeR) {
          pCtx.fillStyle = paperEdgeColor;
          pCtx.fillRect(x, y, 1, 1);
          continue;
        }
        if (x === edgeL + 1 || x === edgeR - 1) {
          pCtx.fillStyle =
            highlight !== 'none'
              ? highlight === 'selected'
                ? '#d49a2a'
                : '#8a5d22'
              : '#c6a268';
          pCtx.fillRect(x, y, 1, 1);
          continue;
        }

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
        pCtx.fillStyle = shade;
        pCtx.fillRect(x, y, 1, 1);
      }
    }
  }

  // 2. Helper to draw a rolled horizontal cylinder with spiral ends & dark arabesques
  const drawRollTo = (ctx: CanvasRenderingContext2D, isTop: boolean) => {
    ctx.imageSmoothingEnabled = false;
    const px = (x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };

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
      const trim = dy === 0 || dy === ROLL_H - 1 ? 2 : dy === 1 || dy === ROLL_H - 2 ? 1 : 0;
      px(rLeft + trim, dy, rWidth - trim * 2, 1, bandColors[dy]);
      px(rLeft + trim, dy, 1, 1, outlineColor);
      px(rRight - trim, dy, 1, 1, outlineColor);
    }

    for (let x = rLeft + 16; x < rRight - 16; x += 9) {
      px(x, 5, 3, 1, '#dec28d');
      px(x + 4, 10, 4, 1, '#9c723d');
    }

    const drawSpiralEnd = (cx: number, flip: 1 | -1) => {
      const cy = 8;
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
      px(capX, 2, 1, ROLL_H - 4, '#3d2412');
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
    const midY = Math.floor(ROLL_H / 2);
    if (pinVariant === 'none' || !isTop) {
      drawArabesque(centerX, midY);
    }
    drawArabesque(rLeft + 24, midY);
    drawArabesque(rRight - 24, midY);

    if (isTop && pinVariant === 'wax_seal') {
      const sx = centerX;
      const sy = 12;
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
      px(sx - 2, sy - 2, 5, 5, '#2b180b');
      px(sx - 1, sy - 1, 3, 3, '#6e655f');
      px(sx - 1, sy - 1, 1, 1, '#b5aba2');
    }
  };

  const tCtx = topRollCanvas.getContext('2d');
  if (tCtx) drawRollTo(tCtx, true);

  const bCtx = bottomRollCanvas.getContext('2d');
  if (bCtx) drawRollTo(bCtx, false);

  return {
    key,
    pxW,
    pxH,
    paperCanvas,
    topRollCanvas,
    bottomRollCanvas,
  };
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
  if (!ctx || typeof document === 'undefined') return;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, pxW, pxH);

  const key = `${pxW}x${pxH}-${options.pinVariant}-${options.highlight}`;
  let sprites = scrollSpriteCache.get(canvas);
  if (!sprites || sprites.key !== key) {
    sprites = buildScrollSprites(pxW, pxH, options.pinVariant, options.highlight);
    scrollSpriteCache.set(canvas, sprites);
  }

  const { topRollY, bottomRollY, bodyTop, openBodyHeight } = computeScrollRollPositions(
    pxH,
    ROLL_H,
    options.openProgress ?? 1
  );

  // 1. Draw only the unrolled portion of the parchment body between the two rolls
  if (openBodyHeight > 0) {
    ctx.drawImage(
      sprites.paperCanvas,
      0,
      bodyTop,
      pxW,
      openBodyHeight,
      0,
      bodyTop,
      pxW,
      openBodyHeight
    );

    // Subtle curled shadows right beneath the moving top & bottom cylinders, masked cleanly inside wavy edges
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    const shadowSteps = [
      { dist: 0, h: 1, color: 'rgba(58, 34, 15, 0.56)' },
      { dist: 1, h: 2, color: 'rgba(84, 52, 24, 0.42)' },
      { dist: 3, h: 2, color: 'rgba(116, 76, 36, 0.25)' },
      { dist: 5, h: 3, color: 'rgba(148, 102, 52, 0.12)' },
    ];
    for (const band of shadowSteps) {
      if (band.dist < openBodyHeight) {
        const h = Math.min(band.h, openBodyHeight - band.dist);
        ctx.fillStyle = band.color;
        ctx.fillRect(0, bodyTop + band.dist, pxW, h);
      }
      const botOffset = openBodyHeight - 1 - band.dist;
      if (botOffset >= 0) {
        const yStart = Math.max(bodyTop, bodyTop + botOffset - (band.h - 1));
        const h = bodyTop + botOffset - yStart + 1;
        if (h > 0) {
          ctx.fillStyle = band.color;
          ctx.fillRect(0, yStart, pxW, h);
        }
      }
    }
    ctx.restore();
  }

  // 2. Draw moving rolled top and bottom cylinders
  ctx.drawImage(sprites.topRollCanvas, 0, topRollY);
  ctx.drawImage(sprites.bottomRollCanvas, 0, bottomRollY);
}

interface ParchmentScrollFrameProps {
  children: React.ReactNode;
  ariaLabelledBy?: string;
  role?: 'dialog' | 'region';
  pxWidth?: number;
  pinVariant?: ScrollPinVariant;
  highlight?: ScrollHighlightState;
  openProgress?: number;
  contentVisible?: boolean;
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
  openProgress = 1,
  contentVisible = true,
  className = '',
  contentClassName = 'px-[13%] pb-16 pt-16 text-center text-[#1f1208] sm:px-[14%] sm:pb-20 sm:pt-20',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(openProgress);
  progressRef.current = openProgress;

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
          openProgress: progressRef.current,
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
  }, [pxWidth, pinVariant, highlight, openProgress]);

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
      <div
        aria-hidden={!contentVisible || undefined}
        className={`relative z-10 ${contentClassName} ${
          contentVisible
            ? 'opacity-100 transition-opacity duration-100 ease-out'
            : 'pointer-events-none invisible opacity-0 transition-none select-none'
        }`}
      >
        {children}
      </div>
    </div>
  );
};
