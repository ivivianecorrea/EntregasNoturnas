import React, { useEffect, useRef } from 'react';

interface TornPaperNoteProps {
  children: React.ReactNode;
  pxWidth?: number;
  className?: string;
  contentClassName?: string;
}

function hash2d(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
}

function drawTornNote(canvas: HTMLCanvasElement, cssW: number, cssH: number, pxW: number) {
  const pxH = Math.max(20, Math.round((cssH / Math.max(1, cssW)) * pxW));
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

  const topEdges = new Int16Array(pxW);
  const botEdges = new Int16Array(pxW);
  const leftEdges = new Int16Array(pxH);
  const rightEdges = new Int16Array(pxH);

  for (let x = 0; x < pxW; x++) {
    const cornerDip = Math.max(0, 8 - Math.min(x, pxW - 1 - x)) * 0.28;
    const jagT =
      Math.round(Math.sin(x * 0.12) * 1.4 + Math.cos(x * 0.29) * 0.9) +
      (hash2d(x, 7) < 0.2 ? 2 : hash2d(x, 8) < 0.2 ? 1 : 0);
    const jagB =
      Math.round(Math.cos(x * 0.11 + 0.7) * 1.4 + Math.sin(x * 0.27) * 0.9) +
      (hash2d(x, 17) < 0.2 ? 2 : hash2d(x, 18) < 0.2 ? 1 : 0);
    topEdges[x] = Math.round(3 + cornerDip + Math.max(0, jagT));
    botEdges[x] = Math.round(pxH - 4 - cornerDip - Math.max(0, jagB));
  }

  for (let y = 0; y < pxH; y++) {
    const jagL =
      Math.round(Math.sin(y * 0.13 + 0.5) * 1.4 + Math.cos(y * 0.31) * 0.9) +
      (hash2d(27, y) < 0.2 ? 2 : hash2d(28, y) < 0.2 ? 1 : 0);
    const jagR =
      Math.round(Math.cos(y * 0.12 + 1.3) * 1.4 + Math.sin(y * 0.28) * 0.9) +
      (hash2d(37, y) < 0.2 ? 2 : hash2d(38, y) < 0.2 ? 1 : 0);
    leftEdges[y] = Math.round(3 + Math.max(0, jagL));
    rightEdges[y] = Math.round(pxW - 4 - Math.max(0, jagR));
  }

  for (let y = 0; y < pxH; y++) {
    const edgeL = leftEdges[y];
    const edgeR = rightEdges[y];
    for (let x = edgeL; x <= edgeR; x++) {
      const edgeT = topEdges[x];
      const edgeB = botEdges[x];
      if (y < edgeT || y > edgeB) continue;

      const dEdge = Math.min(x - edgeL, edgeR - x, y - edgeT, edgeB - y);
      if (dEdge === 0) {
        px(x, y, 1, 1, '#4a2d15');
        continue;
      }
      if (dEdge === 1) {
        px(x, y, 1, 1, hash2d(x, y) < 0.4 ? '#f6ebd0' : '#ead4a4');
        continue;
      }
      if (dEdge === 2) {
        px(x, y, 1, 1, hash2d(x, y) < 0.3 ? '#f4e6c4' : '#d5b374');
        continue;
      }

      const crumple =
        Math.sin(x * 0.1 + Math.cos(y * 0.08) * 1.9) +
        Math.cos(y * 0.1 - Math.sin(x * 0.07) * 1.6);
      let col = '#ead49b';
      if (crumple > 0.7) col = '#f2e2b6';
      else if (crumple < -0.75) col = '#d8b774';
      else if (crumple < -0.25) col = '#e2c588';

      const foldDiag = Math.abs(x - y * 0.72 - 42);
      if (foldDiag < 0.9) col = '#c59d5b';
      else if (foldDiag >= 0.9 && foldDiag < 1.8) col = '#f4e6c1';

      const speck = hash2d(x, y);
      if (speck < 0.025) col = '#c29c5e';
      else if (speck > 0.98) col = '#f5e8c6';

      px(x, y, 1, 1, col);
    }
  }
}

export const TornPaperNote: React.FC<TornPaperNoteProps> = ({
  children,
  pxWidth = 136,
  className = '',
  contentClassName = 'px-6 py-6 text-[#1f1208]',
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
        drawTornNote(canvas, rect.width, rect.height, pxWidth);
      }
    };

    redraw();
    if (typeof ResizeObserver !== 'undefined') {
      const obs = new ResizeObserver(() => redraw());
      obs.observe(container);
      return () => obs.disconnect();
    }
    window.addEventListener('resize', redraw);
    return () => window.removeEventListener('resize', redraw);
  }, [pxWidth]);

  return (
    <div
      ref={containerRef}
      className={`relative bg-transparent [text-shadow:none] drop-shadow-[0_10px_16px_rgba(0,0,0,0.68)] ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full [image-rendering:pixelated]"
      />
      <div className={`relative z-10 ${contentClassName}`}>{children}</div>
    </div>
  );
};
