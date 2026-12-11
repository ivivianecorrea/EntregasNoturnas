import type { ColdExposureState } from './weather';

export type CampfireSector = 'west' | 'east' | 'north';

export interface ForestCampfireSpot {
  id: string;
  sector: CampfireSector;
  x: number;
  z: number;
  yaw: number;
}

export const CAMPFIRE_COUNT = 3;
export const CAMPFIRE_WARMTH_RADIUS = 4.8;
export const CAMPFIRE_PROXIMITY_IMMUNITY_CAP = 60;
export const CAMPFIRE_PROXIMITY_IMMUNITY_GAIN_PER_SEC = 24;
export const CAMPFIRE_INTERACT_IMMUNITY_DURATION = 90;
export const CAMPFIRE_AUDIO_MAX_DIST = 18;

/**
 * Curated scenic off-trail forest clearings spread across the West, East, and North routes.
 * 18 spots total (6 per sector); each night, 1 spot per sector is randomly selected (3 active campfires).
 */
export const FOREST_CAMPFIRE_SPOTS: ReadonlyArray<ForestCampfireSpot> = [
  // West sector (Clarabóia dos Cogumelos corridor) - indices 0..5
  { id: 'cf-west-1', sector: 'west', x: -54, z: 42, yaw: 0.4 },
  { id: 'cf-west-2', sector: 'west', x: -82, z: 84, yaw: 1.9 },
  { id: 'cf-west-3', sector: 'west', x: -162, z: 98, yaw: 0.9 },
  { id: 'cf-west-4', sector: 'west', x: -202, z: 174, yaw: 2.5 },
  { id: 'cf-west-5', sector: 'west', x: -244, z: 182, yaw: 1.1 },
  { id: 'cf-west-6', sector: 'west', x: -258, z: 282, yaw: 2.8 },

  // East sector (Ponte do Espelho d'Água corridor) - indices 6..11
  { id: 'cf-east-1', sector: 'east', x: 62, z: 36, yaw: 0.7 },
  { id: 'cf-east-2', sector: 'east', x: 88, z: 78, yaw: 2.1 },
  { id: 'cf-east-3', sector: 'east', x: 168, z: 94, yaw: 1.4 },
  { id: 'cf-east-4', sector: 'east', x: 222, z: 172, yaw: 2.9 },
  { id: 'cf-east-5', sector: 'east', x: 264, z: 178, yaw: 0.3 },
  { id: 'cf-east-6', sector: 'east', x: 278, z: 288, yaw: 2.2 },

  // North sector (Raiz Oca do Salgueiro corridor) - indices 12..17
  { id: 'cf-north-1', sector: 'north', x: 8, z: 98, yaw: 1.2 },
  { id: 'cf-north-2', sector: 'north', x: -22, z: 126, yaw: 2.7 },
  { id: 'cf-north-3', sector: 'north', x: 24, z: 198, yaw: 0.5 },
  { id: 'cf-north-4', sector: 'north', x: -20, z: 256, yaw: 1.8 },
  { id: 'cf-north-5', sector: 'north', x: 22, z: 292, yaw: 2.4 },
  { id: 'cf-north-6', sector: 'north', x: 54, z: 356, yaw: 0.8 },
];

const SECTOR_ORDER: readonly CampfireSector[] = ['west', 'east', 'north'];

function getSectorSpotIndices(sector: CampfireSector): number[] {
  const out: number[] = [];
  for (let i = 0; i < FOREST_CAMPFIRE_SPOTS.length; i++) {
    if (FOREST_CAMPFIRE_SPOTS[i].sector === sector) {
      out.push(i);
    }
  }
  return out;
}

/**
 * Randomly selects 3 campfire spot indices (1 per forest sector: west, east, north).
 * Excludes previous night's indices when available so all 3 campfires relocate every night.
 */
export function pickCampfireIndicesForNight(
  previousIndices?: ReadonlyArray<number>,
  rng: () => number = Math.random
): number[] {
  const prevSet = new Set(previousIndices ?? []);
  return SECTOR_ORDER.map((sector) => {
    const allInSector = getSectorSpotIndices(sector);
    const relocated = allInSector.filter((idx) => !prevSet.has(idx));
    const pool = relocated.length > 0 ? relocated : allInSector;
    const raw = Number.isFinite(rng()) ? Math.max(0, Math.min(0.9999999, rng())) : 0;
    return pool[Math.floor(raw * pool.length)];
  });
}

export function normalizeCampfireIndices(indices?: ReadonlyArray<number> | null): number[] {
  if (!Array.isArray(indices) || indices.length !== CAMPFIRE_COUNT) {
    return pickCampfireIndicesForNight();
  }
  const used = new Set<number>();
  const valid = indices.every((idx) => {
    if (
      typeof idx !== 'number' ||
      !Number.isInteger(idx) ||
      idx < 0 ||
      idx >= FOREST_CAMPFIRE_SPOTS.length ||
      used.has(idx)
    ) {
      return false;
    }
    used.add(idx);
    return true;
  });
  return valid ? [...indices] : pickCampfireIndicesForNight();
}

export interface CampfireWarmthStepInput {
  distToNearest: number;
  currentImmunity: number;
  coldState: ColdExposureState;
  soakedIntensity: number;
  dt: number;
}

export interface CampfireWarmthStepResult {
  inWarmthZone: boolean;
  nextImmunity: number;
  nextSoaked: number;
  exposureReduced: number;
}

/**
 * Applies comforting warmth when approaching an active forest campfire:
 * - Dries dampness/rain soak quickly
 * - Reduces accumulated chill (unless tomorrow's cold is already locked in)
 * - Restores temporary cold immunity up to CAMPFIRE_PROXIMITY_IMMUNITY_CAP
 */
export function stepCampfireProximityWarmth(
  input: CampfireWarmthStepInput
): CampfireWarmthStepResult {
  const safeDt = Math.max(0, Math.min(input.dt, 0.25));
  if (!Number.isFinite(input.distToNearest) || input.distToNearest > CAMPFIRE_WARMTH_RADIUS) {
    return {
      inWarmthZone: false,
      nextImmunity: Math.max(0, input.currentImmunity),
      nextSoaked: Math.max(0, input.soakedIntensity),
      exposureReduced: 0,
    };
  }

  let exposureReduced = 0;
  if (!input.coldState.pendingCold && input.coldState.exposure > 0) {
    const prev = input.coldState.exposure;
    input.coldState.exposure = Math.max(0, prev - 24 * safeDt);
    exposureReduced = prev - input.coldState.exposure;
  }

  const cooled = Math.max(0, input.currentImmunity);
  const boosted = Math.min(
    CAMPFIRE_PROXIMITY_IMMUNITY_CAP,
    cooled + CAMPFIRE_PROXIMITY_IMMUNITY_GAIN_PER_SEC * safeDt
  );
  // Keep any longer immunity (such as Warm Elixir) while topping up toward proximity cap
  const nextImmunity = Math.max(cooled, boosted);

  const decayedSoak = Math.max(0, input.soakedIntensity) * Math.exp(-4.5 * safeDt);
  const nextSoaked = decayedSoak < 0.01 ? 0 : decayedSoak;

  return {
    inWarmthZone: true,
    nextImmunity,
    nextSoaked,
    exposureReduced,
  };
}
