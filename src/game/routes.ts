import { TOWN_A, TOWN_B, TOWN_C } from './alchemy';
import type { TownId } from './types';

export const CABIN_POS = { x: 0, z: 0 };
export const PIER_POS = { x: 0, z: 14 };
export const CENTRAL_CROSSROADS = { x: 0, z: 32 };

export interface RouteWaypoint {
  x: number;
  z: number;
}

export interface NarrowBridgeDef {
  id: string;
  townId: TownId;
  x: number;
  z: number;
  yaw: number;
  length: number;
  width: number;
  deckY: number;
}

export interface CrossroadsDef {
  id: string;
  x: number;
  z: number;
  fogRadius: number;
  rotY: number;
  lines: string[];
  inFog: boolean;
}

export interface CanopyZoneDef {
  id: string;
  x: number;
  z: number;
  radius: number;
  reason: string;
}

// Shared trunk from Cabin -> Pier -> Central Crossroads -> Fork at (0, 46)
export const TRUNK_PATH: RouteWaypoint[] = [
  { x: 0, z: 3.5 },
  { x: 0, z: 14 },
  { x: 0, z: 32 },
  { x: 0, z: 46 },
];

// Winding S-curve routes (~680-730m each from Pier -> Town entrance: 1.5 - 2.5 min traversal)
export const TOWN_ROUTES: Record<TownId, RouteWaypoint[]> = {
  mushroom_skylight: [
    { x: 0, z: 46 },
    { x: -34, z: 62 },
    { x: -78, z: 54 },
    { x: -112, z: 96 },
    { x: -136, z: 120 }, // Bridge A1 midpoint (-124, 108)
    { x: -182, z: 112 },
    { x: -168, z: 162 }, // Secondary Crossroads West + Canopy A1
    { x: -214, z: 204 },
    { x: -268, z: 196 },
    { x: -248, z: 256 },
    { x: -292, z: 278 },
    { x: -312, z: 306 }, // Bridge A2 midpoint (-302, 292)
    { x: -286, z: 334 }, // Canopy A2
    { x: -322, z: 325 },
    { x: TOWN_A.x, z: TOWN_A.z - 33 },
  ],
  mirror_bridge: [
    { x: 0, z: 46 },
    { x: 38, z: 58 },
    { x: 84, z: 48 },
    { x: 118, z: 92 },
    { x: 142, z: 116 }, // Bridge B1 midpoint (130, 104)
    { x: 194, z: 108 },
    { x: 184, z: 164 }, // Secondary Crossroads East + Canopy B1
    { x: 238, z: 202 },
    { x: 288, z: 192 },
    { x: 268, z: 258 },
    { x: 312, z: 286 },
    { x: 332, z: 314 }, // Bridge B2 midpoint (322, 300)
    { x: 308, z: 344 }, // Canopy B2
    { x: 338, z: 338 },
    { x: TOWN_B.x, z: TOWN_B.z - 33 },
  ],
  willow_root: [
    { x: 0, z: 46 },
    { x: -26, z: 88 },
    { x: 24, z: 132 },
    { x: 38, z: 166 }, // Bridge C1 midpoint (31, 149)
    { x: -24, z: 208 },
    { x: -58, z: 248 }, // Secondary Crossroads North + Canopy C1
    { x: -18, z: 294 },
    { x: 46, z: 326 },
    { x: 28, z: 374 },
    { x: 8, z: 404 }, // Bridge C2 midpoint (18, 389)
    { x: -28, z: 432 }, // Canopy C2
    { x: -34, z: 446 },
    { x: -10, z: 450 },
    { x: TOWN_C.x, z: TOWN_C.z - 33 },
  ],
};

function makeBridgeBetween(
  id: string,
  townId: TownId,
  p1: RouteWaypoint,
  p2: RouteWaypoint,
  width = 6.6,
  length = 18
): NarrowBridgeDef {
  const x = (p1.x + p2.x) * 0.5;
  const z = (p1.z + p2.z) * 0.5;
  const yaw = Math.atan2(p2.x - p1.x, p2.z - p1.z);
  return {
    id,
    townId,
    x,
    z,
    yaw,
    length,
    width,
    deckY: 0.12,
  };
}

export const NARROW_BRIDGES: NarrowBridgeDef[] = [
  makeBridgeBetween('bridge-a1', 'mushroom_skylight', TOWN_ROUTES.mushroom_skylight[3], TOWN_ROUTES.mushroom_skylight[4]),
  makeBridgeBetween('bridge-a2', 'mushroom_skylight', TOWN_ROUTES.mushroom_skylight[10], TOWN_ROUTES.mushroom_skylight[11]),
  makeBridgeBetween('bridge-b1', 'mirror_bridge', TOWN_ROUTES.mirror_bridge[3], TOWN_ROUTES.mirror_bridge[4]),
  makeBridgeBetween('bridge-b2', 'mirror_bridge', TOWN_ROUTES.mirror_bridge[10], TOWN_ROUTES.mirror_bridge[11]),
  makeBridgeBetween('bridge-c1', 'willow_root', TOWN_ROUTES.willow_root[2], TOWN_ROUTES.willow_root[3]),
  makeBridgeBetween('bridge-c2', 'willow_root', TOWN_ROUTES.willow_root[8], TOWN_ROUTES.willow_root[9]),
];

export const ROUTE_CROSSROADS: CrossroadsDef[] = [
  {
    id: 'sign-crossroads',
    x: -2.4,
    z: 30.2,
    fogRadius: 13.5,
    rotY: 0.28,
    lines: ['<- CLARABOIA COGUM.', "-> ESPELHO D'AGUA", '^ RAIZ SALGUEIRO'],
    inFog: true,
  },
  {
    id: 'sign-west-mid',
    x: -171,
    z: 160,
    fogRadius: 11.5,
    rotY: -0.45,
    lines: ['^ CLARABOIA (NOROESTE)', 'v CABANA / ENCRUZ.', 'PONTE DE MADEIRA ADIANTE'],
    inFog: true,
  },
  {
    id: 'sign-east-mid',
    x: 187,
    z: 162,
    fogRadius: 11.5,
    rotY: 0.45,
    lines: ["^ ESPELHO D'AGUA", 'v CABANA / ENCRUZ.', 'COPA FECHADA ADIANTE'],
    inFog: true,
  },
  {
    id: 'sign-north-mid',
    x: -55,
    z: 246,
    fogRadius: 11.5,
    rotY: 0.2,
    lines: ['^ RAIZ DO SALGUEIRO', 'v ENCRUZILHADA SUL', 'CUIDADO: NEVOA DENSA'],
    inFog: true,
  },
];

// Closed-canopy sections & mist crossroads where the dragonfly must land so the player walks with the lantern
export const CANOPY_LANDING_ZONES: CanopyZoneDef[] = [
  {
    id: 'canopy-west-1',
    x: -168,
    z: 162,
    radius: 13.5,
    reason: 'Copa fechada sobre a encruzilhada — a libélula pousou para você seguir a pé com o lampião.',
  },
  {
    id: 'canopy-west-2',
    x: -286,
    z: 334,
    radius: 14.0,
    reason: 'Galhos baixos e retorcidos bloqueiam o céu — siga a pé com o lampião na cintura.',
  },
  {
    id: 'canopy-east-1',
    x: 184,
    z: 164,
    radius: 13.5,
    reason: 'Copa fechada de pinheiros — a libélula pousou para seguir a pé com o lampião.',
  },
  {
    id: 'canopy-east-2',
    x: 308,
    z: 344,
    radius: 14.0,
    reason: 'Troncos entrelaçados fecham o corredor — siga a pé com o lampião.',
  },
  {
    id: 'canopy-north-1',
    x: -58,
    z: 248,
    radius: 13.5,
    reason: 'Abóbada de galhos retorcidos — a libélula pousou para seguir a pé com o lampião.',
  },
  {
    id: 'canopy-north-2',
    x: -28,
    z: 432,
    radius: 14.0,
    reason: 'Raízes e galhos fecham a trilha — siga a pé com o lampião na cintura.',
  },
];

export const SHORTCUT_TRAIL_POINTS: Array<[number, number]> = [
  // West shortcut line
  [-65, 95],
  [-135, 168],
  [-210, 245],
  [-282, 305],
  // East shortcut line
  [70, 95],
  [145, 170],
  [225, 250],
  [298, 315],
  // North shortcut line
  [4, 120],
  [-8, 215],
  [12, 315],
  [8, 412],
];

function pointToSegmentDistSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): { distSq: number; t: number; projX: number; projZ: number } {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 0.0001) {
    const dx = px - ax;
    const dz = pz - az;
    return { distSq: dx * dx + dz * dz, t: 0, projX: ax, projZ: az };
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
  const projX = ax + vx * t;
  const projZ = az + vz * t;
  const dx = px - projX;
  const dz = pz - projZ;
  return { distSq: dx * dx + dz * dz, t, projX, projZ };
}

function polylineLength(pts: RouteWaypoint[]): number {
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    total += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
  }
  return total;
}

const ROUTE_LENGTHS: Record<TownId, number> = {
  mushroom_skylight: polylineLength(TOWN_ROUTES.mushroom_skylight),
  mirror_bridge: polylineLength(TOWN_ROUTES.mirror_bridge),
  willow_root: polylineLength(TOWN_ROUTES.willow_root),
};

export function getRouteLength(townId: TownId): number {
  return ROUTE_LENGTHS[townId];
}

export function sampleRoutePoint(
  townId: TownId,
  t: number
): { x: number; z: number; tx: number; tz: number } {
  const pts = TOWN_ROUTES[townId];
  const total = ROUTE_LENGTHS[townId];
  const targetDist = Math.max(0, Math.min(1, t)) * total;
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const segLen = Math.hypot(b.x - a.x, b.z - a.z);
    if (acc + segLen >= targetDist || i === pts.length - 2) {
      const localT = segLen > 0.001 ? Math.max(0, Math.min(1, (targetDist - acc) / segLen)) : 0;
      const nx = segLen > 0.001 ? (b.x - a.x) / segLen : 0;
      const nz = segLen > 0.001 ? (b.z - a.z) / segLen : 1;
      return {
        x: a.x + (b.x - a.x) * localT,
        z: a.z + (b.z - a.z) * localT,
        tx: nx,
        tz: nz,
      };
    }
    acc += segLen;
  }
  const last = pts[pts.length - 1];
  return { x: last.x, z: last.z, tx: 0, tz: 1 };
}

export function getPlayerRouteProgress(
  x: number,
  z: number
): { townId: TownId; progress: number; distanceToRoad: number } | null {
  let bestTown: TownId | null = null;
  let bestDistSq = Infinity;
  let bestProgress = 0;

  for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as TownId[]) {
    const pts = TOWN_ROUTES[townId];
    const total = ROUTE_LENGTHS[townId];
    let acc = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const segLen = Math.hypot(b.x - a.x, b.z - a.z);
      const hit = pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z);
      if (hit.distSq < bestDistSq) {
        bestDistSq = hit.distSq;
        bestTown = townId;
        bestProgress = total > 0 ? (acc + segLen * hit.t) / total : 0;
      }
      acc += segLen;
    }
  }

  const dist = Math.sqrt(bestDistSq);
  if (!bestTown || dist > 38) return null;
  return {
    townId: bestTown,
    progress: Math.max(0, Math.min(1, bestProgress)),
    distanceToRoad: dist,
  };
}

export function distanceToAnyRoad(x: number, z: number): number {
  return nearestRoadPoint(x, z).dist;
}

export function nearestRoadPoint(
  x: number,
  z: number
): { x: number; z: number; dist: number; townId: TownId | null } {
  let minSq = Infinity;
  let bestX = 0;
  let bestZ = 0;
  let bestTown: TownId | null = null;

  const checkPoly = (pts: RouteWaypoint[], townId: TownId | null) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const hit = pointToSegmentDistSq(x, z, pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z);
      if (hit.distSq < minSq) {
        minSq = hit.distSq;
        bestX = hit.projX;
        bestZ = hit.projZ;
        bestTown = townId;
      }
    }
  };
  checkPoly(TRUNK_PATH, null);
  checkPoly(TOWN_ROUTES.mushroom_skylight, 'mushroom_skylight');
  checkPoly(TOWN_ROUTES.mirror_bridge, 'mirror_bridge');
  checkPoly(TOWN_ROUTES.willow_root, 'willow_root');

  return {
    x: bestX,
    z: bestZ,
    dist: Math.sqrt(minSq),
    townId: bestTown,
  };
}

export interface MirrorPuddleDef {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export const MIRROR_PUDDLES: MirrorPuddleDef[] = [0.22, 0.37, 0.54, 0.71, 0.85].map((t, idx) => {
  const pt = sampleRoutePoint('mirror_bridge', t);
  return {
    id: `mirror-puddle-${idx + 1}`,
    x: pt.x + (idx % 2 === 0 ? 0.45 : -0.45),
    z: pt.z,
    radius: 2.35,
  };
});

export function isPointInMirrorPuddle(x: number, z: number): boolean {
  for (const p of MIRROR_PUDDLES) {
    if (Math.hypot(x - p.x, z - p.z) < p.radius) {
      return true;
    }
  }
  return false;
}

export function bridgeApproachFlatnessAt(x: number, z: number): number {
  let flat = 1;
  for (const b of NARROW_BRIDGES) {
    const d = Math.hypot(x - b.x, z - b.z);
    if (d < 22) {
      const t = Math.max(0, Math.min(1, (d - 11) / 11));
      const s = t * t * (3 - 2 * t);
      if (s < flat) flat = s;
    }
  }
  return flat;
}

/**
 * Computes terrain ravine dip beneath narrow bridges so streams run cleanly underneath.
 */
export function bridgeRavineOffsetAt(x: number, z: number): number {
  let minOffset = 0;
  for (const b of NARROW_BRIDGES) {
    const dx = x - b.x;
    const dz = z - b.z;
    if (Math.abs(dx) > 26 || Math.abs(dz) > 26) continue;
    const sinY = Math.sin(b.yaw);
    const cosY = Math.cos(b.yaw);
    // along = distance along bridge span; across = distance perpendicular (along stream)
    const along = dx * sinY + dz * cosY;
    const across = Math.abs(dx * cosY - dz * sinY);
    const halfSpan = b.length * 0.44;
    if (Math.abs(along) < halfSpan + 1.2 && across < 22) {
      const spanFactor = 1 - Math.max(0, Math.min(1, (Math.abs(along) - (halfSpan - 2.6)) / 3.8));
      const streamFactor = 1 - Math.max(0, Math.min(1, (across - 12) / 10));
      const dip = -2.15 * spanFactor * streamFactor;
      if (dip < minOffset) minOffset = dip;
    }
  }
  return minOffset;
}

/**
 * Returns the bridge deck elevation if (x, z) lies on a wide open bridge plank deck, otherwise -Infinity.
 */
export function bridgeDeckHeightAt(x: number, z: number): number {
  for (const b of NARROW_BRIDGES) {
    const dx = x - b.x;
    const dz = z - b.z;
    if (Math.abs(dx) > 16 || Math.abs(dz) > 16) continue;
    const sinY = Math.sin(b.yaw);
    const cosY = Math.cos(b.yaw);
    const along = dx * sinY + dz * cosY;
    const across = Math.abs(dx * cosY - dz * sinY);
    if (Math.abs(along) <= b.length * 0.5 + 0.9 && across <= b.width * 0.5 + 0.25) {
      return b.deckY;
    }
  }
  return -Infinity;
}

export const MAP_CANVAS_W = 300;
export const MAP_CANVAS_H = 238;

export function toForestMapCoords(wx: number, wz: number): { px: number; py: number } {
  return {
    px: Math.round(MAP_CANVAS_W * 0.5 + wx * 0.295),
    py: Math.round(45 + wz * 0.31),
  };
}

function clampMapMarkerCoords(px: number, py: number): { px: number; py: number } {
  return {
    px: Math.max(18, Math.min(MAP_CANVAS_W - 18, px)),
    py: Math.max(36, Math.min(MAP_CANVAS_H - 16, py)),
  };
}

export interface ForestMapActorMarkers {
  player: {
    px: number;
    py: number;
    angleDeg: number;
    variant: 'arrow';
    colorHex: '#38bdf8';
  };
  dragonfly: {
    px: number;
    py: number;
    angleDeg: number;
    colorHex: '#22c55e';
  } | null;
}

export function computeForestMapActorMarkers(state: {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  dragonflyX?: number;
  dragonflyZ?: number;
  dragonflyYaw?: number;
  isMounted?: boolean;
  isRidingDragonfly?: boolean;
}): ForestMapActorMarkers {
  const plRaw = toForestMapCoords(state.playerX, state.playerZ);
  const pl = clampMapMarkerCoords(plRaw.px, plRaw.py);
  const playerAngleDeg = (-state.playerYaw * 180) / Math.PI;

  const mounted = Boolean(state.isMounted || state.isRidingDragonfly);
  if (mounted) {
    return {
      player: {
        px: pl.px,
        py: pl.py,
        angleDeg: playerAngleDeg,
        variant: 'arrow',
        colorHex: '#38bdf8',
      },
      dragonfly: null,
    };
  }

  const dfWorldX = state.dragonflyX ?? PIER_POS.x;
  const dfWorldZ = state.dragonflyZ ?? PIER_POS.z;
  const dfYaw = state.dragonflyYaw ?? 0;
  const dfRaw = toForestMapCoords(dfWorldX, dfWorldZ);
  const df = clampMapMarkerCoords(dfRaw.px, dfRaw.py);
  const dfAngleDeg = ((Math.PI - dfYaw) * 180) / Math.PI;

  return {
    player: {
      px: pl.px,
      py: pl.py,
      angleDeg: playerAngleDeg,
      variant: 'arrow',
      colorHex: '#38bdf8',
    },
    dragonfly: {
      px: df.px,
      py: df.py,
      angleDeg: dfAngleDeg,
      colorHex: '#22c55e',
    },
  };
}

