import { FOREST_CAMPFIRE_SPOTS } from './campfires';
import { FAUNA_HABITAT_ZONES, getWaterProximity } from './faunaBuilder';
import {
  CABIN_CENTER,
  PIER_CENTER,
  TOWN_A,
  TOWN_B,
  TOWN_C,
  WORLD_RADIUS,
} from './physics';
import {
  CANOPY_LANDING_ZONES,
  distanceToAnyRoad,
  NARROW_BRIDGES,
  ROUTE_CROSSROADS,
  sampleRoutePoint,
} from './routes';
import { TOWN_HALF_EXTENT } from './townLayout';
import type { TownId } from './types';

export interface PineTreePlacement {
  x: number;
  z: number;
  s: number;
}

export interface TwistedTreePlacement {
  x: number;
  z: number;
  s: number;
  rot: number;
}

export interface FernPlacement {
  x: number;
  z: number;
  s: number;
  rot: number;
}

export interface FullMapForestLayout {
  treeCoords: PineTreePlacement[];
  twistedCoords: TwistedTreePlacement[];
  fernCoords: FernPlacement[];
}

const TOWN_CENTERS = [TOWN_A, TOWN_B, TOWN_C];
const TOWN_CLEAR_HALF = TOWN_HALF_EXTENT + 6.5; // 37.5m clean clearing around 62x62m towns

export function isForestPointClearOfLandmarks(
  tx: number,
  tz: number,
  roadMin = 5.8
): boolean {
  if (Math.hypot(tx, tz) > WORLD_RADIUS - 14) return false;
  if (Math.hypot(tx - CABIN_CENTER.x, tz - CABIN_CENTER.z) < 12.8) return false;
  if (Math.hypot(tx - PIER_CENTER.x, tz - PIER_CENTER.z) < 11.8) return false;

  for (const town of TOWN_CENTERS) {
    if (
      Math.abs(tx - town.x) < TOWN_CLEAR_HALF &&
      Math.abs(tz - town.z) < TOWN_CLEAR_HALF
    ) {
      return false;
    }
  }

  if (distanceToAnyRoad(tx, tz) < roadMin) return false;

  for (const b of NARROW_BRIDGES) {
    if (Math.hypot(tx - b.x, tz - b.z) < 15.0) return false;
  }
  for (const c of CANOPY_LANDING_ZONES) {
    if (Math.hypot(tx - c.x, tz - c.z) < 9.5) return false;
  }
  for (const cr of ROUTE_CROSSROADS) {
    if (Math.hypot(tx - cr.x, tz - cr.z) < 8.5) return false;
  }
  for (const spot of FOREST_CAMPFIRE_SPOTS) {
    if (Math.hypot(tx - spot.x, tz - spot.z) < 4.8) return false;
  }
  for (const hz of FAUNA_HABITAT_ZONES) {
    if (hz.species === 'frog' && Math.hypot(tx - hz.wx, tz - hz.wz) < 10.5) {
      return false;
    }
  }
  return true;
}

/**
 * Generates a full-map procedural forest spanning all quadrants out to the mountain cliff ring,
 * keeping roads, bridges, campfires, water, cabin/pier clearings, and all 3 expanded towns unobstructed.
 */
export function generateFullMapForestLayout(seedInit = 42): FullMapForestLayout {
  let seed = seedInit >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const treeCoords: PineTreePlacement[] = [];
  const twistedCoords: TwistedTreePlacement[] = [];
  const fernCoords: FernPlacement[] = [];

  // O(1) spatial hash prevents overlapping trunks and keeps generation instantaneous across the whole map
  const CELL_SIZE = 8;
  const occupiedCells = new Map<string, Array<{ x: number; z: number }>>();
  const keyOf = (cx: number, cz: number) => `${cx},${cz}`;

  const isTooCloseToTree = (x: number, z: number, minDist: number): boolean => {
    const cx = Math.floor(x / CELL_SIZE);
    const cz = Math.floor(z / CELL_SIZE);
    const minDistSq = minDist * minDist;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = occupiedCells.get(keyOf(cx + dx, cz + dz));
        if (!list) continue;
        for (const pt of list) {
          const ddx = pt.x - x;
          const ddz = pt.z - z;
          if (ddx * ddx + ddz * ddz < minDistSq) {
            return true;
          }
        }
      }
    }
    return false;
  };

  const pushTree = (x: number, z: number, twisted: boolean, s: number, rot = 0) => {
    const cx = Math.floor(x / CELL_SIZE);
    const cz = Math.floor(z / CELL_SIZE);
    const k = keyOf(cx, cz);
    const list = occupiedCells.get(k);
    if (list) list.push({ x, z });
    else occupiedCells.set(k, [{ x, z }]);

    if (twisted) {
      twistedCoords.push({ x, z, s, rot });
    } else {
      treeCoords.push({ x, z, s });
    }
  };

  // 1. Trail corridors along all 3 winding routes
  for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as TownId[]) {
    for (let s = 0; s < 320; s++) {
      const t = (s + rand() * 0.8) / 320;
      const pt = sampleRoutePoint(townId, t);
      const side = rand() > 0.5 ? 1 : -1;
      const perpDist = 6.0 + rand() * 34;
      const tx = pt.x + -pt.tz * side * perpDist + (rand() - 0.5) * 6;
      const tz = pt.z + pt.tx * side * perpDist + (rand() - 0.5) * 6;
      if (!isForestPointClearOfLandmarks(tx, tz, 5.8)) continue;
      const water = getWaterProximity(tx, tz);
      if (water.insideWater || water.edgeDist < 2.6) continue;
      if (isTooCloseToTree(tx, tz, 4.6)) continue;
      if (rand() < 0.34) {
        pushTree(tx, tz, true, 0.9 + rand() * 0.55, rand() * Math.PI * 2);
      } else {
        pushTree(tx, tz, false, 0.9 + rand() * 0.65);
      }
    }
  }

  // 2. Cabin clearing & Central Crossroads ring
  for (let i = 0; i < 160; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 15 + rand() * 48;
    const tx = Math.cos(angle) * dist;
    const tz = Math.sin(angle) * dist + 14;
    if (!isForestPointClearOfLandmarks(tx, tz, 5.8)) continue;
    const water = getWaterProximity(tx, tz);
    if (water.insideWater || water.edgeDist < 2.6) continue;
    if (isTooCloseToTree(tx, tz, 4.6)) continue;
    if (rand() < 0.3) {
      pushTree(tx, tz, true, 0.9 + rand() * 0.5, rand() * Math.PI * 2);
    } else {
      pushTree(tx, tz, false, 0.85 + rand() * 0.55);
    }
  }

  // 3. Forested fauna habitat zones
  for (const hz of FAUNA_HABITAT_ZONES) {
    if (hz.species === 'frog') continue;
    const treeGoal = hz.species === 'squirrel' || hz.species === 'owl' ? 16 : 9;
    for (let i = 0; i < treeGoal; i++) {
      const ang = (i / treeGoal) * Math.PI * 2 + rand() * 0.4;
      const dist = 5.5 + rand() * (hz.radius - 6);
      const tx = hz.wx + Math.cos(ang) * dist;
      const tz = hz.wz + Math.sin(ang) * dist;
      if (!isForestPointClearOfLandmarks(tx, tz, 5.8)) continue;
      const water = getWaterProximity(tx, tz);
      if (water.insideWater || water.edgeDist < 2.8) continue;
      if (isTooCloseToTree(tx, tz, 4.4)) continue;
      const preferTwisted = hz.species === 'owl' ? rand() < 0.55 : rand() < 0.25;
      if (preferTwisted) {
        pushTree(tx, tz, true, 0.9 + rand() * 0.45, rand() * Math.PI * 2);
      } else {
        pushTree(tx, tz, false, 0.88 + rand() * 0.5);
      }
    }
  }

  // 4. Full-map deep forest coverage across every quadrant up to the outer mountain rim
  const GRID_STEP = 15.5;
  const HALF_SPAN = WORLD_RADIUS - 16;
  for (let gx = -HALF_SPAN; gx <= HALF_SPAN; gx += GRID_STEP) {
    for (let gz = -HALF_SPAN; gz <= HALF_SPAN; gz += GRID_STEP) {
      if (rand() < 0.14) continue; // natural small glades & breathing room
      const tx = gx + (rand() - 0.5) * 11.5;
      const tz = gz + (rand() - 0.5) * 11.5;
      if (!isForestPointClearOfLandmarks(tx, tz, 5.8)) continue;
      const water = getWaterProximity(tx, tz);
      if (water.insideWater || water.edgeDist < 2.6) continue;
      if (isTooCloseToTree(tx, tz, 6.2)) continue;
      if (rand() < 0.3) {
        pushTree(tx, tz, true, 0.88 + rand() * 0.6, rand() * Math.PI * 2);
      } else {
        pushTree(tx, tz, false, 0.88 + rand() * 0.7);
      }
    }
  }

  // 5. Scattered ferns along trails & across the entire deep forest
  for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as TownId[]) {
    for (let i = 0; i < 90; i++) {
      const t = rand();
      const pt = sampleRoutePoint(townId, t);
      const side = rand() > 0.5 ? 1 : -1;
      const perp = 2.6 + rand() * 14;
      const fx = pt.x + -pt.tz * side * perp;
      const fz = pt.z + pt.tx * side * perp;
      if (!isForestPointClearOfLandmarks(fx, fz, 2.3)) continue;
      fernCoords.push({ x: fx, z: fz, s: 0.75 + rand() * 0.7, rot: rand() * Math.PI });
    }
  }

  for (let i = 0; i < 950; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 16 + Math.sqrt(rand()) * (WORLD_RADIUS - 30);
    const fx = Math.cos(angle) * dist;
    const fz = Math.sin(angle) * dist;
    if (!isForestPointClearOfLandmarks(fx, fz, 2.5)) continue;
    const water = getWaterProximity(fx, fz);
    if (water.insideWater || water.edgeDist < 1.6) continue;
    fernCoords.push({ x: fx, z: fz, s: 0.75 + rand() * 0.75, rot: rand() * Math.PI });
  }

  return {
    treeCoords,
    twistedCoords,
    fernCoords,
  };
}
