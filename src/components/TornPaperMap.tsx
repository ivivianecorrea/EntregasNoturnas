import React, { useEffect, useRef } from 'react';
import { TOWN_A, TOWN_B, TOWN_C } from '../game/alchemy';
import {
  CABIN_POS,
  MIRROR_PUDDLES,
  NARROW_BRIDGES,
  PIER_POS,
  ROUTE_CROSSROADS,
  TOWN_ROUTES,
  TRUNK_PATH,
} from '../game/routes';
import type { FaunaSpecies, HudSnapshot, TownId } from '../game/types';

interface TornPaperMapProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSwitchToList: () => void;
}

const CANVAS_W = 300;
const CANVAS_H = 248;

const TOWN_DISPLAY_NAMES: Record<TownId, string> = {
  mushroom_skylight: 'Clarabóia dos Cogumelos',
  mirror_bridge: "Ponte do Espelho d'Água",
  willow_root: 'Raiz Oca do Salgueiro',
};

function toMapCoords(wx: number, wz: number): { px: number; py: number } {
  return {
    px: Math.round(CANVAS_W * 0.5 + wx * 0.275),
    py: Math.round(54 + wz * 0.28),
  };
}

function hash2d(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
}

function drawPixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness = 1,
  dashed = false
) {
  ctx.fillStyle = color;
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  let step = 0;

  while (true) {
    if (!dashed || Math.floor(step / 3) % 2 === 0) {
      const off = Math.floor(thickness / 2);
      ctx.fillRect(ix0 - off, iy0 - off, thickness, thickness);
    }
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
    step++;
  }
}

function drawTornMapCanvas(
  canvas: HTMLCanvasElement,
  activeTownId: TownId | null,
  shortcutsUnlocked: boolean
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  // 1. Irregularly torn edges on all 4 sides + lighter frayed inner paper lip + crumpled/aged beige-sepia texture
  const topEdges = new Int16Array(CANVAS_W);
  const botEdges = new Int16Array(CANVAS_W);
  const leftEdges = new Int16Array(CANVAS_H);
  const rightEdges = new Int16Array(CANVAS_H);

  for (let x = 0; x < CANVAS_W; x++) {
    const cornerDip = Math.max(0, 14 - Math.min(x, CANVAS_W - 1 - x)) * 0.25;
    const jagT =
      Math.round(Math.sin(x * 0.085) * 1.8 + Math.cos(x * 0.23) * 1.1) +
      (hash2d(x, 11) < 0.22 ? 2 : hash2d(x, 12) < 0.22 ? 1 : 0);
    const jagB =
      Math.round(Math.cos(x * 0.09 + 0.8) * 1.8 + Math.sin(x * 0.24) * 1.1) +
      (hash2d(x, 21) < 0.22 ? 2 : hash2d(x, 22) < 0.22 ? 1 : 0);
    topEdges[x] = Math.round(5 + cornerDip + Math.max(0, jagT));
    botEdges[x] = Math.round(CANVAS_H - 6 - cornerDip - Math.max(0, jagB));
  }

  for (let y = 0; y < CANVAS_H; y++) {
    const jagL =
      Math.round(Math.sin(y * 0.095 + 0.4) * 1.8 + Math.cos(y * 0.25) * 1.2) +
      (hash2d(31, y) < 0.22 ? 2 : hash2d(32, y) < 0.22 ? 1 : 0);
    const jagR =
      Math.round(Math.cos(y * 0.09 + 1.5) * 1.8 + Math.sin(y * 0.22) * 1.2) +
      (hash2d(41, y) < 0.22 ? 2 : hash2d(42, y) < 0.22 ? 1 : 0);
    leftEdges[y] = Math.round(5 + Math.max(0, jagL));
    rightEdges[y] = Math.round(CANVAS_W - 6 - Math.max(0, jagR));
  }

  for (let y = 0; y < CANVAS_H; y++) {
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
        // Lighter frayed torn-fiber inner lip
        px(x, y, 1, 1, hash2d(x, y) < 0.4 ? '#f6ebd0' : '#ead4a4');
        continue;
      }
      if (dEdge === 2) {
        px(x, y, 1, 1, hash2d(x, y) < 0.3 ? '#f4e6c4' : '#d5b374');
        continue;
      }

      // Crumpled/aged yellowish-beige & sepia wash + fold creases + age blotches
      const crumple =
        Math.sin(x * 0.07 + Math.cos(y * 0.06) * 2.1) +
        Math.cos(y * 0.075 - Math.sin(x * 0.055) * 1.9);
      const stain =
        Math.sin((x - 75) * 0.045) * Math.cos((y - 60) * 0.05) +
        Math.sin((x - 210) * 0.05) * Math.sin((y - 180) * 0.045);

      let col = '#ead49b';
      if (crumple > 0.72) col = '#f2e2b6';
      else if (crumple < -0.78) col = '#d8b774';
      else if (crumple < -0.25) col = '#e2c588';

      if (stain > 0.58) col = '#cfb070';
      if (dEdge <= 5) col = '#d8b97c';

      // Soft fold creases across the loose sheet (vertical center + horizontal + diagonal corner fold)
      const vFoldDist = Math.abs(x - 149 + Math.sin(y * 0.04) * 1.5);
      const hFoldDist = Math.abs(y - 126 + Math.cos(x * 0.035) * 1.5);
      const diagFoldDist = Math.abs(x - y * 1.18 - 115);

      if (vFoldDist < 1.1 || hFoldDist < 1.1 || diagFoldDist < 1.0) {
        col = '#c59d5b';
      } else if (
        (vFoldDist >= 1.1 && vFoldDist < 2.2) ||
        (hFoldDist >= 1.1 && hFoldDist < 2.2)
      ) {
        col = '#f4e6c1';
      }

      const speck = hash2d(x, y);
      if (speck < 0.018) col = '#c29c5e';
      else if (speck > 0.985) col = '#f5e8c6';

      px(x, y, 1, 1, col);
    }
  }

  // Subtle hand-inked border tick frame slightly inside the torn edges
  drawPixelLine(ctx, 13, 38, CANVAS_W - 14, 38, 'rgba(43, 24, 10, 0.35)', 1, true);
  drawPixelLine(ctx, 13, CANVAS_H - 22, CANVAS_W - 14, CANVAS_H - 22, 'rgba(43, 24, 10, 0.35)', 1, true);

  // 2. Hand-drawn streams/rivers crossing beneath the 6 bridges (dark brown ink banks + pale water wash)
  for (const b of NARROW_BRIDGES) {
    const bp = toMapCoords(b.x, b.z);
    // Stream runs perpendicular to bridge yaw
    const sx = Math.cos(b.yaw);
    const sz = -Math.sin(b.yaw);
    const pts: Array<{ x: number; y: number }> = [];
    for (let s = -22; s <= 22; s += 4) {
      const wave = Math.sin(s * 0.25 + b.x * 0.1) * 2.5;
      const wx = b.x + sx * s - Math.sin(b.yaw) * wave;
      const wz = b.z + sz * s + Math.cos(b.yaw) * wave;
      const mp = toMapCoords(wx, wz);
      pts.push({ x: mp.px, y: mp.py });
    }
    for (let i = 0; i < pts.length - 1; i++) {
      drawPixelLine(ctx, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, '#8fa399', 3);
      drawPixelLine(ctx, pts[i].x - 1, pts[i].y - 1, pts[i + 1].x - 1, pts[i + 1].y - 1, '#2b180a', 1);
      drawPixelLine(ctx, pts[i].x + 1, pts[i].y + 1, pts[i + 1].x + 1, pts[i + 1].y + 1, '#2b180a', 1);
    }
  }

  // Cabin Misty Pond & Mirror Puddles water washes so wetland frog habitats read clearly on map
  const pondCenter = toMapCoords(PIER_POS.x, PIER_POS.z + 6.5);
  px(pondCenter.px - 3, pondCenter.py - 2, 7, 5, '#2b180a');
  px(pondCenter.px - 2, pondCenter.py - 1, 5, 3, '#8fa399');
  for (const puddle of MIRROR_PUDDLES) {
    const pp = toMapCoords(puddle.x, puddle.z);
    px(pp.px - 1, pp.py - 1, 3, 3, '#2b180a');
    px(pp.px, pp.py, 1, 1, '#8fa399');
  }

  // 3. Hand-drawn dirt roads in dark brown ink (#2b180a)
  const drawRoad = (pts: Array<{ x: number; z: number }>) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = toMapCoords(pts[i].x, pts[i].z);
      const b = toMapCoords(pts[i + 1].x, pts[i + 1].z);
      drawPixelLine(ctx, a.px, a.py, b.px, b.py, '#b88f52', 3);
      drawPixelLine(ctx, a.px, a.py, b.px, b.py, '#2b180a', 1);
    }
  };
  drawRoad(TRUNK_PATH);
  drawRoad(TOWN_ROUTES.mushroom_skylight);
  drawRoad(TOWN_ROUTES.mirror_bridge);
  drawRoad(TOWN_ROUTES.willow_root);

  // Safe shortcuts if purchased
  const cab = toMapCoords(CABIN_POS.x, CABIN_POS.z);
  const pier = toMapCoords(PIER_POS.x, PIER_POS.z);
  const tA = toMapCoords(TOWN_A.x, TOWN_A.z);
  const tB = toMapCoords(TOWN_B.x, TOWN_B.z);
  const tC = toMapCoords(TOWN_C.x, TOWN_C.z);

  if (shortcutsUnlocked) {
    drawPixelLine(ctx, pier.px, pier.py, tA.px, tA.py, '#23593f', 1, true);
    drawPixelLine(ctx, pier.px, pier.py, tB.px, tB.py, '#23593f', 1, true);
    drawPixelLine(ctx, tA.px, tA.py, tC.px, tC.py, '#23593f', 1, true);
    drawPixelLine(ctx, tC.px, tC.py, tB.px, tB.py, '#23593f', 1, true);
  }

  // Crossroads faint ink rings
  for (const cr of ROUTE_CROSSROADS) {
    const cpt = toMapCoords(cr.x, cr.z);
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      px(
        Math.round(cpt.px + Math.cos(ang) * 4),
        Math.round(cpt.py + Math.sin(ang) * 4),
        1,
        1,
        '#4a2d15'
      );
    }
  }

  // 4. Bridges across streams (wooden deck + dark ink rails)
  for (const b of NARROW_BRIDGES) {
    const bp = toMapCoords(b.x, b.z);
    px(bp.px - 3, bp.py - 2, 6, 4, '#2b180a');
    px(bp.px - 2, bp.py - 1, 4, 2, '#ecd8a8');
  }

  // 5. Hand-drawn miniature forest tree sketches in dark ink (#2b180a)
  const drawSketchTree = (tx: number, ty: number, kind: number) => {
    if (kind % 2 === 0) {
      // Pine sketch
      px(tx, ty - 5, 1, 1, '#2b180a');
      px(tx - 1, ty - 4, 3, 1, '#2b180a');
      px(tx - 2, ty - 3, 5, 1, '#2b180a');
      px(tx - 1, ty - 2, 3, 1, '#2b180a');
      px(tx - 3, ty - 1, 7, 1, '#2b180a');
      px(tx, ty, 1, 2, '#2b180a');
    } else {
      // Rounded woodland tree sketch
      px(tx - 1, ty - 4, 3, 1, '#2b180a');
      px(tx - 2, ty - 3, 1, 2, '#2b180a');
      px(tx + 2, ty - 3, 1, 2, '#2b180a');
      px(tx - 1, ty - 1, 3, 1, '#2b180a');
      px(tx, ty, 1, 2, '#2b180a');
    }
  };

  const treeCoords: Array<[number, number]> = [
    [28, 62], [44, 52], [35, 86], [24, 114], [52, 128], [28, 146], [42, 182],
    [68, 198], [94, 178], [108, 142], [102, 102], [116, 62], [184, 58], [198, 92],
    [190, 144], [218, 134], [248, 86], [268, 64], [264, 118], [266, 178], [228, 192],
    [182, 196], [112, 196], [84, 152], [134, 158], [164, 150], [202, 74], [88, 72],
    [60, 168], [242, 156],
  ];
  treeCoords.forEach(([tx, ty], i) => drawSketchTree(tx, ty, i));

  // 6. Simple hand-inked Compass Rose in the top-right corner
  const rx = CANVAS_W - 34;
  const ry = 66;
  drawPixelLine(ctx, rx, ry - 12, rx, ry + 12, '#2b180a', 1);
  drawPixelLine(ctx, rx - 12, ry, rx + 12, ry, '#2b180a', 1);
  drawPixelLine(ctx, rx - 6, ry - 6, rx + 6, ry + 6, '#5c391b', 1);
  drawPixelLine(ctx, rx - 6, ry + 6, rx + 6, ry - 6, '#5c391b', 1);
  // North arrow head
  px(rx - 1, ry - 11, 3, 2, '#2b180a');
  px(rx - 2, ry - 9, 5, 1, '#2b180a');
  // Small circle ring
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    px(
      Math.round(rx + Math.cos(ang) * 8),
      Math.round(ry + Math.sin(ang) * 8),
      1,
      1,
      '#2b180a'
    );
  }

  // 7. Cabin pixelated cottage icon
  px(cab.px - 4, cab.py - 3, 9, 6, '#2b180a');
  px(cab.px - 5, cab.py - 3, 11, 1, '#2b180a');
  px(cab.px - 3, cab.py - 5, 7, 2, '#4a2d15');
  px(cab.px - 1, cab.py - 6, 3, 1, '#4a2d15');
  px(cab.px - 2, cab.py - 1, 5, 3, '#c89b5a');
  px(cab.px - 1, cab.py, 2, 2, '#ffe082');

  // 8. 3 Town Pixel Icons + Dark Red Hand-Drawn Circle/X for Active Contract Town
  const towns: Array<{ id: TownId; pt: { px: number; py: number } }> = [
    { id: 'mushroom_skylight', pt: tA },
    { id: 'mirror_bridge', pt: tB },
    { id: 'willow_root', pt: tC },
  ];

  for (const t of towns) {
    const { px: tx, py: ty } = t.pt;
    const isContract = activeTownId === t.id;

    // Pixelated town gatehouse/lantern marker
    px(tx - 4, ty - 4, 9, 8, '#2b180a');
    px(tx - 3, ty - 3, 7, 6, '#f2dfaf');
    px(tx - 1, ty - 1, 3, 3, isContract ? '#8c1712' : '#4a2d15');

    if (isContract) {
      // Hand-drawn rough dark crimson circle + 'X' mark
      const red = '#8a140f';
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2;
        const wobble = (i % 3 === 0 ? 1 : 0) * 0.8;
        const cx = Math.round(tx + Math.cos(ang) * (9 + wobble));
        const cy = Math.round(ty + Math.sin(ang) * (9 - wobble * 0.5));
        px(cx, cy, 2, 2, red);
      }
      drawPixelLine(ctx, tx - 6, ty - 6, tx + 6, ty + 6, red, 2);
      drawPixelLine(ctx, tx - 6, ty + 6, tx + 6, ty - 6, red, 2);
    }
  }
}

const PixelFaunaMapIcon: React.FC<{ species: FaunaSpecies }> = ({ species }) => {
  const ink = '#1f1208';
  const paper = '#f2e2b6';

  switch (species) {
    case 'frog':
      return (
        <svg width="11" height="11" viewBox="0 0 10 10" shapeRendering="crispEdges" className="block [image-rendering:pixelated]">
          <rect x="2" y="1" width="2" height="2" fill={ink} />
          <rect x="6" y="1" width="2" height="2" fill={ink} />
          <rect x="2" y="2" width="1" height="1" fill={paper} />
          <rect x="7" y="2" width="1" height="1" fill={paper} />
          <rect x="2" y="3" width="6" height="3" fill={ink} />
          <rect x="1" y="5" width="2" height="2" fill={ink} />
          <rect x="7" y="5" width="2" height="2" fill={ink} />
          <rect x="0" y="7" width="3" height="2" fill={ink} />
          <rect x="7" y="7" width="3" height="2" fill={ink} />
          <rect x="3" y="6" width="1" height="2" fill={ink} />
          <rect x="6" y="6" width="1" height="2" fill={ink} />
        </svg>
      );
    case 'fox':
      return (
        <svg width="11" height="11" viewBox="0 0 10 10" shapeRendering="crispEdges" className="block [image-rendering:pixelated]">
          <rect x="1" y="1" width="1" height="2" fill={ink} />
          <rect x="3" y="1" width="1" height="2" fill={ink} />
          <rect x="0" y="3" width="4" height="2" fill={ink} />
          <rect x="2" y="2" width="2" height="1" fill={ink} />
          <rect x="3" y="4" width="4" height="2" fill={ink} />
          <rect x="7" y="3" width="2" height="2" fill={ink} />
          <rect x="8" y="2" width="1" height="1" fill={paper} />
          <rect x="3" y="6" width="1" height="2" fill={ink} />
          <rect x="6" y="6" width="1" height="2" fill={ink} />
        </svg>
      );
    case 'deer':
      return (
        <svg width="11" height="11" viewBox="0 0 10 10" shapeRendering="crispEdges" className="block [image-rendering:pixelated]">
          <rect x="1" y="0" width="1" height="2" fill={ink} />
          <rect x="3" y="0" width="1" height="2" fill={ink} />
          <rect x="2" y="1" width="1" height="1" fill={ink} />
          <rect x="1" y="2" width="3" height="2" fill={ink} />
          <rect x="3" y="4" width="2" height="1" fill={ink} />
          <rect x="4" y="5" width="5" height="2" fill={ink} />
          <rect x="4" y="7" width="1" height="2" fill={ink} />
          <rect x="8" y="7" width="1" height="2" fill={ink} />
        </svg>
      );
    case 'owl':
      return (
        <svg width="11" height="11" viewBox="0 0 10 10" shapeRendering="crispEdges" className="block [image-rendering:pixelated]">
          <rect x="2" y="1" width="1" height="1" fill={ink} />
          <rect x="7" y="1" width="1" height="1" fill={ink} />
          <rect x="2" y="2" width="6" height="5" fill={ink} />
          <rect x="3" y="3" width="1" height="1" fill={paper} />
          <rect x="6" y="3" width="1" height="1" fill={paper} />
          <rect x="4" y="4" width="2" height="1" fill={paper} />
          <rect x="3" y="7" width="4" height="1" fill={ink} />
          <rect x="1" y="8" width="8" height="1" fill={ink} />
        </svg>
      );
    case 'boar':
      return (
        <svg width="11" height="11" viewBox="0 0 10 10" shapeRendering="crispEdges" className="block [image-rendering:pixelated]">
          <rect x="3" y="2" width="4" height="1" fill={ink} />
          <rect x="1" y="3" width="7" height="3" fill={ink} />
          <rect x="0" y="4" width="2" height="2" fill={ink} />
          <rect x="0" y="3" width="1" height="1" fill={paper} />
          <rect x="2" y="6" width="1" height="2" fill={ink} />
          <rect x="4" y="6" width="1" height="2" fill={ink} />
          <rect x="6" y="6" width="1" height="2" fill={ink} />
        </svg>
      );
    case 'beetle':
      return (
        <svg width="11" height="11" viewBox="0 0 10 10" shapeRendering="crispEdges" className="block [image-rendering:pixelated]">
          <rect x="4" y="0" width="1" height="2" fill={ink} />
          <rect x="5" y="1" width="1" height="1" fill={ink} />
          <rect x="3" y="2" width="4" height="6" fill={ink} />
          <rect x="4" y="4" width="1" height="3" fill={paper} />
          <rect x="1" y="3" width="2" height="1" fill={ink} />
          <rect x="7" y="3" width="2" height="1" fill={ink} />
          <rect x="1" y="5" width="2" height="1" fill={ink} />
          <rect x="7" y="5" width="2" height="1" fill={ink} />
          <rect x="1" y="7" width="2" height="1" fill={ink} />
          <rect x="7" y="7" width="2" height="1" fill={ink} />
        </svg>
      );
    case 'rabbit':
      return (
        <svg width="11" height="11" viewBox="0 0 10 10" shapeRendering="crispEdges" className="block [image-rendering:pixelated]">
          <rect x="2" y="0" width="1" height="3" fill={ink} />
          <rect x="4" y="0" width="1" height="3" fill={ink} />
          <rect x="2" y="3" width="3" height="2" fill={ink} />
          <rect x="3" y="5" width="4" height="3" fill={ink} />
          <rect x="7" y="5" width="2" height="2" fill={ink} />
          <rect x="8" y="5" width="1" height="1" fill={paper} />
          <rect x="3" y="8" width="1" height="1" fill={ink} />
          <rect x="6" y="8" width="1" height="1" fill={ink} />
        </svg>
      );
    case 'squirrel':
    default:
      return (
        <svg width="11" height="11" viewBox="0 0 10 10" shapeRendering="crispEdges" className="block [image-rendering:pixelated]">
          <rect x="2" y="2" width="1" height="1" fill={ink} />
          <rect x="1" y="3" width="3" height="2" fill={ink} />
          <rect x="2" y="5" width="4" height="2" fill={ink} />
          <rect x="2" y="7" width="1" height="1" fill={ink} />
          <rect x="4" y="7" width="1" height="1" fill={ink} />
          <rect x="6" y="4" width="2" height="3" fill={ink} />
          <rect x="7" y="2" width="2" height="2" fill={ink} />
          <rect x="6" y="1" width="2" height="1" fill={ink} />
        </svg>
      );
  }
};

export const TornPaperMap: React.FC<TornPaperMapProps> = ({
  hud,
  onClose,
  onSwitchToList,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeOrder = hud.activeContractOrderId
    ? hud.deliveries.find((d) => d.id === hud.activeContractOrderId && !d.delivered) ?? null
    : null;
  const activeTownId = activeOrder?.townId ?? null;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawTornMapCanvas(canvas, activeTownId, hud.upgrades.mapShortcutsUnlocked);
  }, [activeTownId, hud.upgrades.mapShortcutsUnlocked]);

  const cabPx = toMapCoords(CABIN_POS.x, CABIN_POS.z);
  const tAPx = toMapCoords(TOWN_A.x, TOWN_A.z);
  const tBPx = toMapCoords(TOWN_B.x, TOWN_B.z);
  const tCPx = toMapCoords(TOWN_C.x, TOWN_C.z);

  // Real-time clamped player/dragonfly position
  const pl = toMapCoords(hud.playerX, hud.playerZ);
  const playerPx = Math.max(18, Math.min(CANVAS_W - 18, pl.px));
  const playerPy = Math.max(44, Math.min(CANVAS_H - 28, pl.py));
  const playerAngleDeg = (-hud.playerYaw * 180) / Math.PI;

  const townLabels = [
    {
      id: 'mushroom_skylight' as TownId,
      name: TOWN_DISPLAY_NAMES.mushroom_skylight,
      leftPct: (tAPx.px / CANVAS_W) * 100,
      topPct: ((tAPx.py - 18) / CANVAS_H) * 100,
      alignClass: '-translate-x-1/3',
    },
    {
      id: 'mirror_bridge' as TownId,
      name: TOWN_DISPLAY_NAMES.mirror_bridge,
      leftPct: (tBPx.px / CANVAS_W) * 100,
      topPct: ((tBPx.py - 18) / CANVAS_H) * 100,
      alignClass: '-translate-x-2/3',
    },
    {
      id: 'willow_root' as TownId,
      name: TOWN_DISPLAY_NAMES.willow_root,
      leftPct: (tCPx.px / CANVAS_W) * 100,
      topPct: ((tCPx.py + 12) / CANVAS_H) * 100,
      alignClass: '-translate-x-1/2',
    },
  ];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-transparent p-3 sm:p-5">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="retro-map-title"
        className="font-pixel relative mx-auto w-full max-w-[720px] select-none bg-transparent [text-shadow:none]"
      >
        <div className="relative w-full drop-shadow-[0_14px_22px_rgba(0,0,0,0.72)]">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="block h-auto w-full [image-rendering:pixelated]"
          />

          {/* Top Bar Inside the Torn Paper Margin */}
          <div className="absolute inset-x-[6%] top-[4.5%] flex flex-wrap items-center justify-between gap-2 text-[#1f1208]">
            <div>
              <h2
                id="retro-map-title"
                className="text-base font-bold uppercase tracking-wide text-[#1f1208] sm:text-xl"
              >
                Mapa da Floresta
              </h2>
              <p className="text-xs font-bold text-[#1f1208]/85 sm:text-sm">
                ({hud.playerX}, {hud.playerZ}) · {hud.phase}, {hud.clockText}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onSwitchToList}
                className="cursor-pointer border-2 border-[#2b180a] bg-[#e8cf96]/85 px-2.5 py-1 text-xs font-bold text-[#1f1208] hover:bg-[#d7b670] sm:px-3 sm:text-sm"
              >
                [2] Lista
              </button>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer border-2 border-[#2b180a] bg-[#e8cf96]/85 px-2.5 py-1 text-xs font-bold text-[#1f1208] hover:bg-[#d7b670] sm:px-3 sm:text-sm"
              >
                Fechar [3 / Esc]
              </button>
            </div>
          </div>

          {/* Crisp Pixel Labels for Compass, Cabin & 3 Towns */}
          <div className="pointer-events-none absolute inset-0">
            {/* Compass letters */}
            <div
              style={{
                left: `${((CANVAS_W - 34) / CANVAS_W) * 100}%`,
                top: `${(47 / CANVAS_H) * 100}%`,
              }}
              className="absolute -translate-x-1/2 text-[11px] font-bold text-[#2b180a]"
            >
              N
            </div>
            <div
              style={{
                left: `${((CANVAS_W - 34) / CANVAS_W) * 100}%`,
                top: `${(79 / CANVAS_H) * 100}%`,
              }}
              className="absolute -translate-x-1/2 text-[11px] font-bold text-[#2b180a]"
            >
              S
            </div>

            {/* Cabin Label */}
            <div
              style={{
                left: `${(cabPx.px / CANVAS_W) * 100}%`,
                top: `${((cabPx.py - 16) / CANVAS_H) * 100}%`,
              }}
              className="absolute -translate-x-1/2 whitespace-nowrap text-xs font-bold text-[#1f1208] sm:text-sm"
            >
              Cabana
            </div>

            {/* 3 Town Labels */}
            {townLabels.map((pin) => {
              const isContract = activeTownId === pin.id;
              return (
                <div
                  key={pin.id}
                  style={{
                    left: `${pin.leftPct}%`,
                    top: `${pin.topPct}%`,
                  }}
                  className={`absolute whitespace-nowrap text-xs font-bold sm:text-sm ${pin.alignClass} ${
                    isContract
                      ? 'text-[#7a120e] underline decoration-2 underline-offset-2'
                      : 'text-[#1f1208]'
                  }`}
                >
                  {pin.name}
                </div>
              );
            })}

            {/* Live Biome Fauna Pixel Icons (Dark Ink #1f1208) */}
            {hud.faunaMarkers.map((marker) => {
              const mp = toMapCoords(marker.x, marker.z);
              const mx = Math.max(16, Math.min(CANVAS_W - 16, mp.px));
              const my = Math.max(43, Math.min(CANVAS_H - 27, mp.py));
              const opacityClass = !marker.active
                ? 'opacity-30'
                : marker.onCooldown
                ? 'opacity-55'
                : 'opacity-100';
              return (
                <div
                  key={marker.id}
                  style={{
                    left: `${(mx / CANVAS_W) * 100}%`,
                    top: `${(my / CANVAS_H) * 100}%`,
                  }}
                  title={`${marker.label} · ${marker.dropLabel}${
                    !marker.active ? ' (recolhido à noite)' : marker.onCooldown ? ' (em descanso)' : ''
                  }`}
                  className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 cursor-help transition-opacity duration-200 ${opacityClass}`}
                >
                  <PixelFaunaMapIcon species={marker.species} />
                </div>
              );
            })}

            {/* Pulsing Real-Time Player / Dragonfly Icon */}
            <div
              style={{
                left: `${(playerPx / CANVAS_W) * 100}%`,
                top: `${(playerPy / CANVAS_H) * 100}%`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              <span
                aria-hidden="true"
                className="absolute -inset-2 animate-ping rounded-full border-2 border-[#8a140f]/75"
              />
              <span
                aria-hidden="true"
                className="absolute -inset-1 animate-pulse rounded-full bg-[#b3281b]/25"
              />
              <svg
                width="18"
                height="18"
                viewBox="0 0 12 12"
                shapeRendering="crispEdges"
                style={{ transform: `rotate(${playerAngleDeg}deg)` }}
                className="relative block [image-rendering:pixelated]"
              >
                {hud.isRidingDragonfly ? (
                  <>
                    {/* Crisp pixel dragonfly icon pointing up (north) */}
                    <rect x="5" y="1" width="2" height="10" fill="#1f1208" />
                    <rect x="5" y="2" width="2" height="8" fill="#a81c16" />
                    <rect x="1" y="3" width="4" height="2" fill="#2b180a" />
                    <rect x="7" y="3" width="4" height="2" fill="#2b180a" />
                    <rect x="2" y="4" width="3" height="1" fill="#f7ead0" />
                    <rect x="7" y="4" width="3" height="1" fill="#f7ead0" />
                    <rect x="2" y="6" width="3" height="1" fill="#2b180a" />
                    <rect x="7" y="6" width="3" height="1" fill="#2b180a" />
                  </>
                ) : (
                  <>
                    {/* Crisp pixel directional player marker */}
                    <rect x="5" y="1" width="2" height="2" fill="#2b180a" />
                    <rect x="4" y="3" width="4" height="2" fill="#2b180a" />
                    <rect x="3" y="5" width="6" height="3" fill="#2b180a" />
                    <rect x="2" y="8" width="3" height="2" fill="#2b180a" />
                    <rect x="7" y="8" width="3" height="2" fill="#2b180a" />
                    <rect x="5" y="2" width="2" height="6" fill="#b3281b" />
                    <rect x="4" y="4" width="4" height="3" fill="#d93829" />
                  </>
                )}
              </svg>
            </div>
          </div>

          {/* Bottom Ink Legend Strip Inside the Torn Paper Margin */}
          <div className="pointer-events-none absolute inset-x-[6%] bottom-[3.6%] flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[10px] font-bold text-[#1f1208] sm:text-xs">
            <span>
              {activeOrder
                ? `X Vermelho: Contrato #${activeOrder.orderNumber} (${activeOrder.townName})`
                : 'Sem contrato ativo'}
            </span>
            <span>
              Fauna por bioma ({hud.faunaMarkers.filter((m) => m.active).length} ativas) ·{' '}
              {hud.isRidingDragonfly ? 'Libélula em voo' : 'A pé'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
