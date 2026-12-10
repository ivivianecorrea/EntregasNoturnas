import React, { useEffect, useMemo, useRef, useState } from 'react';
import { TOWN_A, TOWN_B, TOWN_C } from '../game/alchemy';
import { FAUNA_HABITAT_ZONES, FAUNA_SPECIES_META } from '../game/faunaBuilder';
import {
  CABIN_POS,
  NARROW_BRIDGES,
  PIER_POS,
  TOWN_ROUTES,
  TRUNK_PATH,
} from '../game/routes';
import type { FaunaMapMarker, FaunaSpecies, HudSnapshot, TownId } from '../game/types';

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

  // 1. Clean, smooth aged-beige torn paper sheet (torn outer borders + single light center fold crease, zero dark blotches/scribbles)
  const topEdges = new Int16Array(CANVAS_W);
  const botEdges = new Int16Array(CANVAS_W);
  const leftEdges = new Int16Array(CANVAS_H);
  const rightEdges = new Int16Array(CANVAS_H);

  for (let x = 0; x < CANVAS_W; x++) {
    const cornerDip = Math.max(0, 12 - Math.min(x, CANVAS_W - 1 - x)) * 0.22;
    const jagT =
      Math.round(Math.sin(x * 0.085) * 1.6 + Math.cos(x * 0.22) * 0.9) +
      (hash2d(x, 11) < 0.18 ? 1 : 0);
    const jagB =
      Math.round(Math.cos(x * 0.09 + 0.8) * 1.6 + Math.sin(x * 0.23) * 0.9) +
      (hash2d(x, 21) < 0.18 ? 1 : 0);
    topEdges[x] = Math.round(5 + cornerDip + Math.max(0, jagT));
    botEdges[x] = Math.round(CANVAS_H - 6 - cornerDip - Math.max(0, jagB));
  }

  for (let y = 0; y < CANVAS_H; y++) {
    const jagL =
      Math.round(Math.sin(y * 0.09 + 0.4) * 1.6 + Math.cos(y * 0.24) * 0.9) +
      (hash2d(31, y) < 0.18 ? 1 : 0);
    const jagR =
      Math.round(Math.cos(y * 0.085 + 1.5) * 1.6 + Math.sin(y * 0.21) * 0.9) +
      (hash2d(41, y) < 0.18 ? 1 : 0);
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
        px(x, y, 1, 1, '#5a3a1e');
        continue;
      }
      if (dEdge === 1) {
        px(x, y, 1, 1, '#f7ecd1');
        continue;
      }
      if (dEdge === 2) {
        px(x, y, 1, 1, '#e6cf9b');
        continue;
      }

      // Uniform, gentle aged beige paper with subtle edge shading and 1 faint center fold crease
      let col = '#f1e3be';
      if (dEdge <= 5) {
        col = '#e7d2a1';
      }

      const vFoldDist = Math.abs(x - 150);
      if (vFoldDist < 1) {
        col = '#e3cc98';
      } else if (vFoldDist === 1) {
        col = '#f5ead0';
      }

      px(x, y, 1, 1, col);
    }
  }

  // Subtle clean top & bottom divider lines inside paper margins
  drawPixelLine(ctx, 16, 37, CANVAS_W - 17, 37, '#b99b66', 1);
  drawPixelLine(ctx, 16, CANVAS_H - 21, CANVAS_W - 17, CANVAS_H - 21, '#b99b66', 1);

  // 2. Soft clean streams beneath bridges & small Cabin pond (no clutter dots on roads)
  for (const b of NARROW_BRIDGES) {
    const sx = Math.cos(b.yaw);
    const sz = -Math.sin(b.yaw);
    const pts: Array<{ x: number; y: number }> = [];
    for (let s = -16; s <= 16; s += 4) {
      const wave = Math.sin(s * 0.25 + b.x * 0.1) * 1.8;
      const wx = b.x + sx * s - Math.sin(b.yaw) * wave;
      const wz = b.z + sz * s + Math.cos(b.yaw) * wave;
      const mp = toMapCoords(wx, wz);
      pts.push({ x: mp.px, y: mp.py });
    }
    for (let i = 0; i < pts.length - 1; i++) {
      drawPixelLine(ctx, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, '#9cb6ba', 2);
    }
  }

  const pondCenter = toMapCoords(PIER_POS.x + 12, PIER_POS.z + 6);
  px(pondCenter.px - 4, pondCenter.py - 2, 9, 4, '#9cb6ba');
  px(pondCenter.px - 3, pondCenter.py - 3, 7, 6, '#9cb6ba');

  // 3. Crisp continuous roads connecting Cabin -> 3 Towns (zero dots/specks on top)
  const drawCleanRoad = (pts: Array<{ x: number; z: number }>) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = toMapCoords(pts[i].x, pts[i].z);
      const b = toMapCoords(pts[i + 1].x, pts[i + 1].z);
      drawPixelLine(ctx, a.px, a.py, b.px, b.py, '#d8b779', 3);
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = toMapCoords(pts[i].x, pts[i].z);
      const b = toMapCoords(pts[i + 1].x, pts[i + 1].z);
      drawPixelLine(ctx, a.px, a.py, b.px, b.py, '#3b210e', 1);
    }
  };
  drawCleanRoad(TRUNK_PATH);
  drawCleanRoad(TOWN_ROUTES.mushroom_skylight);
  drawCleanRoad(TOWN_ROUTES.mirror_bridge);
  drawCleanRoad(TOWN_ROUTES.willow_root);

  const cab = toMapCoords(CABIN_POS.x, CABIN_POS.z);
  const pier = toMapCoords(PIER_POS.x, PIER_POS.z);
  const tA = toMapCoords(TOWN_A.x, TOWN_A.z);
  const tB = toMapCoords(TOWN_B.x, TOWN_B.z);
  const tC = toMapCoords(TOWN_C.x, TOWN_C.z);

  if (shortcutsUnlocked) {
    drawPixelLine(ctx, pier.px, pier.py, tA.px, tA.py, '#286649', 1, true);
    drawPixelLine(ctx, pier.px, pier.py, tB.px, tB.py, '#286649', 1, true);
    drawPixelLine(ctx, tA.px, tA.py, tC.px, tC.py, '#286649', 1, true);
    drawPixelLine(ctx, tC.px, tC.py, tB.px, tB.py, '#286649', 1, true);
  }

  // 4. Only 5 small discrete decorative trees in empty corners (well away from trails & labels)
  const drawDiscreteTree = (tx: number, ty: number, kind: number) => {
    const treeCol = '#6e5233';
    if (kind % 2 === 0) {
      px(tx, ty - 4, 1, 1, treeCol);
      px(tx - 1, ty - 3, 3, 1, treeCol);
      px(tx - 2, ty - 2, 5, 1, treeCol);
      px(tx, ty - 1, 1, 2, treeCol);
    } else {
      px(tx - 1, ty - 3, 3, 1, treeCol);
      px(tx - 2, ty - 2, 5, 1, treeCol);
      px(tx - 1, ty - 1, 3, 1, treeCol);
      px(tx, ty, 1, 1, treeCol);
    }
  };
  const cornerTrees: Array<[number, number]> = [
    [32, 60],
    [216, 52],
    [34, 200],
    [262, 198],
    [268, 114],
  ];
  cornerTrees.forEach(([tx, ty], i) => drawDiscreteTree(tx, ty, i));

  // 5. Clean minimal Compass Rose in top-right corner
  const rx = CANVAS_W - 30;
  const ry = 63;
  drawPixelLine(ctx, rx, ry - 10, rx, ry + 10, '#3b210e', 1);
  drawPixelLine(ctx, rx - 10, ry, rx + 10, ry, '#3b210e', 1);
  px(rx - 1, ry - 9, 3, 2, '#3b210e');
  px(rx - 2, ry - 7, 5, 1, '#3b210e');

  // 6. Distinct Cabin cottage icon (warm brown roof & gold walls)
  px(cab.px - 5, cab.py - 3, 11, 7, '#2b180a');
  px(cab.px - 4, cab.py - 5, 9, 2, '#5c2f16');
  px(cab.px - 2, cab.py - 6, 5, 1, '#5c2f16');
  px(cab.px - 3, cab.py - 2, 7, 5, '#d6a456');
  px(cab.px - 1, cab.py, 2, 3, '#4a2610');

  // 7. 3 Town Icons + Clear Crimson Ring/X for Active Contract
  const towns: Array<{ id: TownId; pt: { px: number; py: number } }> = [
    { id: 'mushroom_skylight', pt: tA },
    { id: 'mirror_bridge', pt: tB },
    { id: 'willow_root', pt: tC },
  ];

  for (const t of towns) {
    const { px: tx, py: ty } = t.pt;
    const isContract = activeTownId === t.id;

    px(tx - 4, ty - 4, 9, 8, '#2b180a');
    px(tx - 3, ty - 3, 7, 6, '#f7ebd0');
    px(tx - 1, ty - 1, 3, 3, isContract ? '#9e1914' : '#59371b');

    if (isContract) {
      const red = '#9e1914';
      for (let i = 0; i < 20; i++) {
        const ang = (i / 20) * Math.PI * 2;
        const cx = Math.round(tx + Math.cos(ang) * 8);
        const cy = Math.round(ty + Math.sin(ang) * 8);
        px(cx, cy, 2, 2, red);
      }
      drawPixelLine(ctx, tx - 5, ty - 5, tx + 5, ty + 5, red, 2);
      drawPixelLine(ctx, tx - 5, ty + 5, tx + 5, ty - 5, red, 2);
    }
  }
}

const PixelFaunaMapIcon: React.FC<{ species: FaunaSpecies }> = ({ species }) => {
  const ink = '#241509';
  const paper = '#f1e3be';

  switch (species) {
    case 'frog':
      return (
        <svg width="13" height="13" viewBox="0 0 10 10" shapeRendering="crispEdges" className="block [image-rendering:pixelated]">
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
        <svg width="13" height="13" viewBox="0 0 10 10" shapeRendering="crispEdges" className="block [image-rendering:pixelated]">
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
        <svg width="13" height="13" viewBox="0 0 10 10" shapeRendering="crispEdges" className="block [image-rendering:pixelated]">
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
        <svg width="13" height="13" viewBox="0 0 10 10" shapeRendering="crispEdges" className="block [image-rendering:pixelated]">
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
        <svg width="13" height="13" viewBox="0 0 10 10" shapeRendering="crispEdges" className="block [image-rendering:pixelated]">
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
        <svg width="13" height="13" viewBox="0 0 10 10" shapeRendering="crispEdges" className="block [image-rendering:pixelated]">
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
        <svg width="13" height="13" viewBox="0 0 10 10" shapeRendering="crispEdges" className="block [image-rendering:pixelated]">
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
        <svg width="13" height="13" viewBox="0 0 10 10" shapeRendering="crispEdges" className="block [image-rendering:pixelated]">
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
  const isTouch = hud.activeControlMode === 'touch';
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

  const [hoveredZoneId, setHoveredZoneId] = useState<string | null>(null);

  // Strictly 1 representative icon per habitat zone, synchronized 1:1 with world fauna spawns
  const habitatIcons = useMemo(() => {
    const byZone = new Map<string, FaunaMapMarker[]>();
    for (const m of hud.faunaMarkers) {
      if (!m.zoneId) continue;
      const list = byZone.get(m.zoneId);
      if (list) list.push(m);
      else byZone.set(m.zoneId, [m]);
    }
    return FAUNA_HABITAT_ZONES.map((zone) => {
      const markers = (byZone.get(zone.id) ?? []).filter((m) => m.species === zone.species);
      const activeCount = markers.filter((m) => m.active).length;
      const totalCount = markers.length;
      const anyActive = totalCount === 0 || activeCount > 0;
      const meta = FAUNA_SPECIES_META[zone.species];
      const pt = toMapCoords(zone.wx, zone.wz);
      return {
        id: zone.id,
        species: zone.species,
        habitatName: zone.habitatName,
        label: meta.label,
        dropLabel: meta.dropLabel,
        activeCount,
        totalCount,
        active: anyActive,
        px: pt.px,
        py: pt.py,
      };
    });
  }, [hud.faunaMarkers]);

  const hoveredHabitat = hoveredZoneId
    ? habitatIcons.find((h) => h.id === hoveredZoneId) ?? null
    : null;

  // Town labels positioned cleanly below each town marker, completely clear of all roads
  const townLabels = [
    {
      id: 'mushroom_skylight' as TownId,
      name: TOWN_DISPLAY_NAMES.mushroom_skylight,
      leftPct: (Math.max(18, tAPx.px - 22) / CANVAS_W) * 100,
      topPct: ((tAPx.py + 12) / CANVAS_H) * 100,
      alignClass: '',
    },
    {
      id: 'mirror_bridge' as TownId,
      name: TOWN_DISPLAY_NAMES.mirror_bridge,
      leftPct: (Math.min(CANVAS_W - 18, tBPx.px + 20) / CANVAS_W) * 100,
      topPct: ((tBPx.py + 12) / CANVAS_H) * 100,
      alignClass: '-translate-x-full',
    },
    {
      id: 'willow_root' as TownId,
      name: TOWN_DISPLAY_NAMES.willow_root,
      leftPct: (tCPx.px / CANVAS_W) * 100,
      topPct: ((tCPx.py + 12) / CANVAS_H) * 100,
      alignClass: '-translate-x-1/2',
    },
  ];

  const textHalo =
    '[text-shadow:0_1px_0_#f1e3be,0_-1px_0_#f1e3be,1px_0_0_#f1e3be,-1px_0_0_#f1e3be]';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto touch-pan-y bg-transparent p-3 sm:p-5">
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
                className="cursor-pointer border-2 border-[#2b180a] bg-[#e9d5a3] px-2.5 py-1 text-xs font-bold text-[#1f1208] hover:bg-[#d8bc7c] sm:px-3 sm:text-sm"
              >
                {isTouch ? 'Lista' : '[2] Lista'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer border-2 border-[#2b180a] bg-[#e9d5a3] px-2.5 py-1 text-xs font-bold text-[#1f1208] hover:bg-[#d8bc7c] sm:px-3 sm:text-sm"
              >
                {isTouch ? 'Fechar' : 'Fechar [3 / Esc]'}
              </button>
            </div>
          </div>

          {/* Crisp Labels for Compass, Cabin, 3 Towns, 1-per-Habitat Icons & Highlighted Player */}
          <div className="pointer-events-none absolute inset-0">
            {/* Compass letters */}
            <div
              style={{
                left: `${((CANVAS_W - 30) / CANVAS_W) * 100}%`,
                top: `${(44 / CANVAS_H) * 100}%`,
              }}
              className="absolute -translate-x-1/2 text-[11px] font-bold text-[#2b180a]"
            >
              N
            </div>
            <div
              style={{
                left: `${((CANVAS_W - 30) / CANVAS_W) * 100}%`,
                top: `${(74 / CANVAS_H) * 100}%`,
              }}
              className="absolute -translate-x-1/2 text-[11px] font-bold text-[#2b180a]"
            >
              S
            </div>

            {/* Cabin Label placed cleanly beside Cabin icon (off the trunk road) */}
            <div
              style={{
                left: `${((cabPx.px - 9) / CANVAS_W) * 100}%`,
                top: `${((cabPx.py - 6) / CANVAS_H) * 100}%`,
              }}
              className={`absolute -translate-x-full whitespace-nowrap text-xs font-bold text-[#1f1208] sm:text-sm ${textHalo}`}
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
                  className={`absolute whitespace-nowrap text-xs font-bold sm:text-sm ${textHalo} ${pin.alignClass} ${
                    isContract
                      ? 'text-[#8c130e] underline decoration-2 underline-offset-2'
                      : 'text-[#1f1208]'
                  }`}
                >
                  {pin.name}
                </div>
              );
            })}

            {/* Strictly 1 Clean Pixel Icon per Habitat Zone (synced with world spawns) */}
            {habitatIcons.map((hab) => (
              <div
                key={hab.id}
                role="button"
                tabIndex={0}
                aria-label={hab.label}
                style={{
                  left: `${(hab.px / CANVAS_W) * 100}%`,
                  top: `${(hab.py / CANVAS_H) * 100}%`,
                }}
                onMouseEnter={() => setHoveredZoneId(hab.id)}
                onMouseLeave={() =>
                  setHoveredZoneId((prev) => (prev === hab.id ? null : prev))
                }
                onFocus={() => setHoveredZoneId(hab.id)}
                onBlur={() =>
                  setHoveredZoneId((prev) => (prev === hab.id ? null : prev))
                }
                className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer p-1.5 transition-transform duration-150 hover:scale-125 focus:scale-125 focus:outline-none ${
                  hab.active ? 'opacity-100' : 'opacity-50'
                }`}
              >
                <PixelFaunaMapIcon species={hab.species} />
              </div>
            ))}

            {/* Floating Hover Tooltip showing the Animal Name & Live Zone Availability */}
            {hoveredHabitat && (
              <div
                role="tooltip"
                style={{
                  left: `${Math.max(14, Math.min(86, (hoveredHabitat.px / CANVAS_W) * 100))}%`,
                  top: `${(hoveredHabitat.py / CANVAS_H) * 100}%`,
                }}
                className={`pointer-events-none absolute z-20 -translate-x-1/2 whitespace-nowrap border-2 border-[#2b180a] bg-[#f7ebd0] px-2 py-1 text-center text-[#1f1208] shadow-[2px_2px_0px_#2b180a] ${
                  hoveredHabitat.py < 82 ? 'translate-y-4' : '-translate-y-[calc(100%+12px)]'
                }`}
              >
                <div className="text-xs font-bold leading-tight">{hoveredHabitat.label}</div>
                <div className="text-[10px] font-bold leading-tight text-[#5c3a1d]">
                  {hoveredHabitat.habitatName} ·{' '}
                  {hoveredHabitat.totalCount > 0
                    ? hoveredHabitat.activeCount > 0
                      ? `${hoveredHabitat.activeCount}/${hoveredHabitat.totalCount} animais`
                      : 'Reaparecendo em breve'
                    : hoveredHabitat.dropLabel}
                </div>
              </div>
            )}

            {/* High-Contrast Player / Dragonfly Marker (bright cyan-blue with crisp white halo so it never blends into Cabin) */}
            <div
              style={{
                left: `${(playerPx / CANVAS_W) * 100}%`,
                top: `${(playerPy / CANVAS_H) * 100}%`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              <span
                aria-hidden="true"
                className="absolute -inset-1.5 rounded-full border-2 border-[#0e7490] bg-[#38bdf8]/25"
              />
              <svg
                width="20"
                height="20"
                viewBox="0 0 12 12"
                shapeRendering="crispEdges"
                style={{ transform: `rotate(${playerAngleDeg}deg)` }}
                className="relative block drop-shadow-[0_1px_0_#ffffff] [image-rendering:pixelated]"
              >
                {hud.isRidingDragonfly ? (
                  <>
                    {/* High-contrast dragonfly marker pointing in look direction */}
                    <rect x="5" y="0" width="2" height="12" fill="#ffffff" />
                    <rect x="1" y="3" width="10" height="3" fill="#ffffff" />
                    <rect x="2" y="6" width="8" height="2" fill="#ffffff" />
                    <rect x="5" y="1" width="2" height="10" fill="#084c61" />
                    <rect x="5" y="2" width="2" height="7" fill="#0ea5e9" />
                    <rect x="1" y="4" width="4" height="1" fill="#084c61" />
                    <rect x="7" y="4" width="4" height="1" fill="#084c61" />
                    <rect x="2" y="6" width="3" height="1" fill="#084c61" />
                    <rect x="7" y="6" width="3" height="1" fill="#084c61" />
                  </>
                ) : (
                  <>
                    {/* High-contrast directional player arrow marker */}
                    <rect x="5" y="0" width="2" height="2" fill="#ffffff" />
                    <rect x="4" y="2" width="4" height="2" fill="#ffffff" />
                    <rect x="2" y="4" width="8" height="4" fill="#ffffff" />
                    <rect x="2" y="8" width="3" height="3" fill="#ffffff" />
                    <rect x="7" y="8" width="3" height="3" fill="#ffffff" />
                    <rect x="5" y="1" width="2" height="2" fill="#084c61" />
                    <rect x="4" y="3" width="4" height="2" fill="#084c61" />
                    <rect x="3" y="5" width="6" height="3" fill="#084c61" />
                    <rect x="3" y="8" width="2" height="2" fill="#084c61" />
                    <rect x="7" y="8" width="2" height="2" fill="#084c61" />
                    <rect x="5" y="3" width="2" height="4" fill="#38bdf8" />
                    <rect x="4" y="5" width="4" height="2" fill="#38bdf8" />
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
              <span className="text-[#084c61]">Marcador Azul: Você</span> · 1 ícone por habitat
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
