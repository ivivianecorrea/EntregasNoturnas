import * as THREE from 'three';
import { CABIN_CENTER, groundHeightAt, PIER_CENTER, TOWN_A, TOWN_B, TOWN_C } from './physics';
import type { Ps1MaterialSet } from './ps1Materials';
import {
  CANOPY_LANDING_ZONES,
  distanceToAnyRoad,
  MIRROR_PUDDLES,
  NARROW_BRIDGES,
  sampleRoutePoint,
} from './routes';
import type { FaunaSpecies, IngredientId, InteractableInfo, PlantIngredientId, TownId } from './types';

export type { FaunaSpecies };

export type FaunaBiome =
  | 'water_bank'
  | 'forest_edge'
  | 'meadow_glade'
  | 'deep_woods'
  | 'canopy_woods';

export const FAUNA_BIOME_BY_SPECIES: Record<FaunaSpecies, FaunaBiome> = {
  frog: 'water_bank',
  fox: 'forest_edge',
  squirrel: 'forest_edge',
  deer: 'meadow_glade',
  rabbit: 'meadow_glade',
  boar: 'deep_woods',
  beetle: 'deep_woods',
  owl: 'canopy_woods',
};

export const POND_CENTER = {
  x: PIER_CENTER.x,
  z: PIER_CENTER.z + 6.5,
};
export const POND_RADIUS = 7.8;

export interface WaterProximity {
  edgeDist: number;
  insideWater: boolean;
  source: 'pond' | 'stream' | 'puddle';
}

export function getWaterProximity(x: number, z: number): WaterProximity {
  // 1. Cabin Misty Pond
  const dPond = Math.hypot(x - POND_CENTER.x, z - POND_CENTER.z);
  let best: WaterProximity = {
    edgeDist: Math.abs(dPond - POND_RADIUS),
    insideWater: dPond < POND_RADIUS,
    source: 'pond',
  };

  // 2. Streams underneath the 6 wooden plank bridges (Plane 38 x 5.6 aligned to bridge yaw)
  for (const b of NARROW_BRIDGES) {
    const dx = x - b.x;
    const dz = z - b.z;
    const sinY = Math.sin(b.yaw);
    const cosY = Math.cos(b.yaw);
    // localX runs along stream length (±19m); localZ runs across stream width (±2.8m)
    const alongStream = dx * cosY - dz * sinY;
    const acrossStream = dx * sinY + dz * cosY;
    const halfLen = 19;
    const halfW = 2.8;
    const inside = Math.abs(alongStream) < halfLen && Math.abs(acrossStream) < halfW;
    const edgeDist = inside
      ? Math.min(halfLen - Math.abs(alongStream), halfW - Math.abs(acrossStream))
      : Math.hypot(
          alongStream - Math.max(-halfLen, Math.min(halfLen, alongStream)),
          acrossStream - Math.max(-halfW, Math.min(halfW, acrossStream))
        );
    if (inside && !best.insideWater) {
      best = { edgeDist, insideWater: true, source: 'stream' };
    } else if (inside === best.insideWater && edgeDist < best.edgeDist) {
      best = { edgeDist, insideWater: inside, source: 'stream' };
    }
  }

  // 3. Roadside dark mirror water puddles along Ponte do Espelho d'Água
  for (const puddle of MIRROR_PUDDLES) {
    const dp = Math.hypot(x - puddle.x, z - puddle.z);
    const inside = dp < puddle.radius;
    const edgeDist = Math.abs(dp - puddle.radius);
    if (inside && !best.insideWater) {
      best = { edgeDist, insideWater: true, source: 'puddle' };
    } else if (inside === best.insideWater && edgeDist < best.edgeDist) {
      best = { edgeDist, insideWater: inside, source: 'puddle' };
    }
  }

  return best;
}

export interface FaunaDropMeta {
  label: string;
  hint: string;
  dropLabel: string;
  ingredientId: IngredientId;
  amount: number;
  bonusSeed?: PlantIngredientId;
  bonusLanternOil?: number;
}

export const FAUNA_SPECIES_META: Record<FaunaSpecies, FaunaDropMeta> = {
  fox: {
    label: 'Raposa-Vermelha',
    hint: '[E] Coletar Essência de Brasa (Óleo Luminoso)',
    dropLabel: 'Essência de Brasa',
    ingredientId: 'oleo_luminoso',
    amount: 2,
  },
  deer: {
    label: 'Cervo-da-Clareira',
    hint: '[E] Coletar Musgo de Galhada & Orvalho',
    dropLabel: 'Musgo de Galhada',
    ingredientId: 'flor_orvalho',
    amount: 2,
  },
  owl: {
    label: 'Coruja-do-Bosque',
    hint: '[E] Coletar Penas Noturnas (Folha de Cinza)',
    dropLabel: 'Penas Noturnas',
    ingredientId: 'folha_cinza',
    amount: 2,
  },
  boar: {
    label: 'Javali-das-Raízes',
    hint: '[E] Coletar Trufas & Raízes (Cogumelo Vidro)',
    dropLabel: 'Trufas & Raízes',
    ingredientId: 'cogumelo_vidro',
    amount: 2,
  },
  beetle: {
    label: 'Besouro-Rinoceronte',
    hint: '[E] Coletar Gotas de Óleo Luminoso',
    dropLabel: 'Gotas de Óleo Luminoso',
    ingredientId: 'oleo_luminoso',
    amount: 1,
    bonusLanternOil: 12,
  },
  frog: {
    label: 'Sapo-da-Floresta',
    hint: '[E] Coletar Resina & Muco Mágico',
    dropLabel: 'Resina Mágica',
    ingredientId: 'resina',
    amount: 2,
  },
  rabbit: {
    label: 'Coelho-da-Mata',
    hint: '[E] Coletar Ervas & Semente Silvestre',
    dropLabel: 'Ervas & Semente',
    ingredientId: 'flor_orvalho',
    amount: 1,
    bonusSeed: 'flor_orvalho',
  },
  squirrel: {
    label: 'Esquilo-da-Floresta',
    hint: '[E] Coletar Sementes & Ervas Secas',
    dropLabel: 'Sementes & Ervas',
    ingredientId: 'folha_cinza',
    amount: 1,
    bonusSeed: 'cogumelo_vidro',
  },
};

export type FaunaRarity = 'comum' | 'incomum' | 'raro';

export interface FaunaTreeAnchor {
  x: number;
  z: number;
  trunkRadius: number;
  climbHeight: number;
}

export interface FaunaHabitatZone {
  id: string;
  species: FaunaSpecies;
  habitatName: string;
  regionName: string;
  wx: number;
  wz: number;
  radius: number;
}

// Single source of truth shared between TornPaperMap icons and world fauna spawning.
// Every zone is strictly locked to 1 exclusive species (>= 4 specimens).
export const FAUNA_HABITAT_ZONES: FaunaHabitatZone[] = [
  {
    id: 'zone-frog',
    species: 'frog',
    habitatName: 'Lago da Cabana',
    regionName: 'Cabana & Riachos',
    wx: 18,
    wz: 22,
    radius: 26,
  },
  {
    id: 'zone-rabbit',
    species: 'rabbit',
    habitatName: 'Clareira Noroeste',
    regionName: 'Clarabóia dos Cogumelos',
    wx: -98,
    wz: 24,
    radius: 28,
  },
  {
    id: 'zone-fox',
    species: 'fox',
    habitatName: 'Mata dos Cogumelos',
    regionName: 'Clarabóia dos Cogumelos',
    wx: -242,
    wz: 138,
    radius: 28,
  },
  {
    id: 'zone-boar',
    species: 'boar',
    habitatName: 'Raízes da Clarabóia',
    regionName: 'Clarabóia dos Cogumelos',
    wx: -268,
    wz: 306,
    radius: 28,
  },
  {
    id: 'zone-deer',
    species: 'deer',
    habitatName: 'Campos Leste',
    regionName: "Ponte do Espelho d'Água",
    wx: 185,
    wz: 54,
    radius: 28,
  },
  {
    id: 'zone-beetle',
    species: 'beetle',
    habitatName: "Margem do Espelho d'Água",
    regionName: "Ponte do Espelho d'Água",
    wx: 294,
    wz: 306,
    radius: 28,
  },
  {
    id: 'zone-squirrel',
    species: 'squirrel',
    habitatName: 'Pinhal do Salgueiro',
    regionName: 'Raiz Oca do Salgueiro',
    wx: 68,
    wz: 168,
    radius: 28,
  },
  {
    id: 'zone-owl',
    species: 'owl',
    habitatName: 'Copas do Salgueiro',
    regionName: 'Raiz Oca do Salgueiro',
    wx: -62,
    wz: 288,
    radius: 28,
  },
];

export interface FaunaVariantSpec {
  rarity: FaunaRarity;
  variantLabel: string;
  tintHex: number;
  scale: number;
}

const SPECIES_VARIANTS: Record<FaunaSpecies, Record<FaunaRarity, FaunaVariantSpec>> = {
  fox: {
    comum: { rarity: 'comum', variantLabel: '', tintHex: 0xffffff, scale: 0.98 },
    incomum: { rarity: 'incomum', variantLabel: 'Crepuscular', tintHex: 0xffc6a3, scale: 1.06 },
    raro: { rarity: 'raro', variantLabel: 'Brasa Real', tintHex: 0xffb163, scale: 1.15 },
  },
  deer: {
    comum: { rarity: 'comum', variantLabel: '', tintHex: 0xffffff, scale: 0.98 },
    incomum: { rarity: 'incomum', variantLabel: 'Musgo Dourado', tintHex: 0xd9ebb5, scale: 1.07 },
    raro: { rarity: 'raro', variantLabel: 'Alba da Clareira', tintHex: 0xf7f1dc, scale: 1.15 },
  },
  owl: {
    comum: { rarity: 'comum', variantLabel: '', tintHex: 0xffffff, scale: 0.98 },
    incomum: { rarity: 'incomum', variantLabel: 'Nevada', tintHex: 0xdfe7ff, scale: 1.06 },
    raro: { rarity: 'raro', variantLabel: 'Lunar', tintHex: 0xc2d8ff, scale: 1.15 },
  },
  boar: {
    comum: { rarity: 'comum', variantLabel: '', tintHex: 0xffffff, scale: 0.98 },
    incomum: { rarity: 'incomum', variantLabel: 'Cinza-Raiz', tintHex: 0xc9bcc9, scale: 1.08 },
    raro: { rarity: 'raro', variantLabel: 'Trufeiro Dourado', tintHex: 0xeed098, scale: 1.16 },
  },
  beetle: {
    comum: { rarity: 'comum', variantLabel: '', tintHex: 0xffffff, scale: 1.0 },
    incomum: { rarity: 'incomum', variantLabel: 'Esmeralda', tintHex: 0x9ef5c8, scale: 1.1 },
    raro: { rarity: 'raro', variantLabel: 'Âmbar Real', tintHex: 0xffe07d, scale: 1.2 },
  },
  frog: {
    comum: { rarity: 'comum', variantLabel: '', tintHex: 0xffffff, scale: 0.98 },
    incomum: { rarity: 'incomum', variantLabel: 'Espelho-Azul', tintHex: 0x9addff, scale: 1.08 },
    raro: { rarity: 'raro', variantLabel: 'Musgo Luminoso', tintHex: 0xa8ff96, scale: 1.16 },
  },
  rabbit: {
    comum: { rarity: 'comum', variantLabel: '', tintHex: 0xffffff, scale: 0.98 },
    incomum: { rarity: 'incomum', variantLabel: 'Dourado', tintHex: 0xf5dcb0, scale: 1.07 },
    raro: { rarity: 'raro', variantLabel: 'Branco-Neve', tintHex: 0xffffff, scale: 1.15 },
  },
  squirrel: {
    comum: { rarity: 'comum', variantLabel: '', tintHex: 0xffffff, scale: 0.98 },
    incomum: { rarity: 'incomum', variantLabel: 'Ruivo-Claro', tintHex: 0xffcca6, scale: 1.07 },
    raro: { rarity: 'raro', variantLabel: 'Cauda-Prata', tintHex: 0xdce6f2, scale: 1.15 },
  },
};

export interface ForestObstacleCircle {
  x: number;
  z: number;
  radius: number;
}

export interface FaunaPlacement {
  id: string;
  zoneId?: string;
  species: FaunaSpecies;
  biome: FaunaBiome;
  rarity: FaunaRarity;
  variantLabel: string;
  scale: number;
  x: number;
  z: number;
  phase: number;
  roamRadius: number;
  anchorTree?: FaunaTreeAnchor;
}

export interface ForestCritterRig {
  id: string;
  zoneId?: string;
  kind: FaunaSpecies;
  biome: FaunaBiome;
  rarity: FaunaRarity;
  variantLabel: string;
  ingredientId: IngredientId;
  dropLabel: string;
  amount: number;
  bonusSeed?: PlantIngredientId;
  bonusLanternOil?: number;
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot?: THREE.Group;
  tailPivot?: THREE.Group;
  legs: THREE.Object3D[];
  hindLegs: THREE.Object3D[];
  homeX: number;
  homeZ: number;
  roamRadius: number;
  phase: number;
  cooldown: number;
  captured: boolean;
  scaredTimer: number;
  fleeOffsetX: number;
  fleeOffsetZ: number;
  fleeDirX: number;
  fleeDirZ: number;
  anchorTree?: FaunaTreeAnchor;
  interactable: InteractableInfo;
}

function hash2d(x: number, y: number, seed = 401): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function makeNearestTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function generateForestFaunaPlacements(
  obstacles: ForestObstacleCircle[],
  rand: () => number
): FaunaPlacement[] {
  interface FaunaScheduleEntry {
    species: FaunaSpecies;
    zone?: FaunaHabitatZone;
    rarity: FaunaRarity;
    routeBias?: TownId;
    waterHint?: number;
    canopyIdx?: number;
  }

  const schedule: FaunaScheduleEntry[] = [];

  // 1. Every map habitat zone spawns 5 animals EXCLUSIVELY of its locked icon species (with subtle rarity/tint variety)
  const rarityPattern: FaunaRarity[] = ['comum', 'incomum', 'comum', 'incomum', 'raro'];
  FAUNA_HABITAT_ZONES.forEach((zone, zIdx) => {
    for (let slotIdx = 0; slotIdx < 5; slotIdx++) {
      const rarity = rarityPattern[(slotIdx + zIdx) % rarityPattern.length];
      schedule.push({ species: zone.species, zone, rarity });
    }
  });

  // 2. Outside the marked icon zones, all 8 species roam in lower density/quantity across the forests
  const ambientEntries: Array<{
    species: FaunaSpecies;
    rarity: FaunaRarity;
    routeBias?: TownId;
    waterHint?: number;
    canopyIdx?: number;
  }> = [
    { species: 'frog', rarity: 'comum', waterHint: 2 },
    { species: 'frog', rarity: 'incomum', waterHint: 4 },
    { species: 'fox', rarity: 'comum', routeBias: 'mushroom_skylight' },
    { species: 'fox', rarity: 'incomum', routeBias: 'mirror_bridge' },
    { species: 'deer', rarity: 'comum', routeBias: 'mushroom_skylight' },
    { species: 'deer', rarity: 'incomum', routeBias: 'willow_root' },
    { species: 'owl', rarity: 'comum', routeBias: 'mushroom_skylight', canopyIdx: 1 },
    { species: 'owl', rarity: 'incomum', routeBias: 'mirror_bridge', canopyIdx: 3 },
    { species: 'boar', rarity: 'comum', routeBias: 'willow_root' },
    { species: 'boar', rarity: 'incomum', routeBias: 'mirror_bridge' },
    { species: 'beetle', rarity: 'comum', routeBias: 'mushroom_skylight' },
    { species: 'beetle', rarity: 'incomum', routeBias: 'willow_root' },
    { species: 'rabbit', rarity: 'comum', routeBias: 'mirror_bridge' },
    { species: 'rabbit', rarity: 'incomum', routeBias: 'willow_root' },
    { species: 'squirrel', rarity: 'comum', routeBias: 'mushroom_skylight' },
    { species: 'squirrel', rarity: 'incomum', routeBias: 'mirror_bridge' },
  ];
  for (const amb of ambientEntries) {
    schedule.push(amb);
  }

  const placements: FaunaPlacement[] = [];

  const isInsideAnyIconZone = (x: number, z: number, extraMargin = 16): boolean => {
    for (const hz of FAUNA_HABITAT_ZONES) {
      if (Math.hypot(x - hz.wx, z - hz.wz) < hz.radius + extraMargin) return true;
    }
    return false;
  };

  const isSpotSafe = (
    x: number,
    z: number,
    species: FaunaSpecies,
    roamRadius: number,
    ignoreSpacing = false,
    targetZone?: FaunaHabitatZone
  ): boolean => {
    const isFrog = species === 'frog';
    const forZone = Boolean(targetZone);

    // Strictly enforce separation: forest/ambient critters cannot intrude into marked icon zones,
    // and marked zones cannot intrude into each other
    if (targetZone) {
      if (species !== targetZone.species) return false;
      for (const hz of FAUNA_HABITAT_ZONES) {
        if (hz.id !== targetZone.id && Math.hypot(x - hz.wx, z - hz.wz) < hz.radius + 14) {
          return false;
        }
      }
    } else if (isInsideAnyIconZone(x, z, 16)) {
      return false;
    }

    // Strictly keep outside cabin yard & garden beds
    if (Math.hypot(x - CABIN_CENTER.x, z - CABIN_CENTER.z) < 17.5) return false;
    // Keep outside wooden pier deck
    if (Math.hypot(x - PIER_CENTER.x, z - PIER_CENTER.z) < 11.5) return false;

    // Keep outside town perimeters & bridge plank decks
    if (Math.hypot(x - TOWN_A.x, z - TOWN_A.z) < 22) return false;
    if (Math.hypot(x - TOWN_B.x, z - TOWN_B.z) < 22) return false;
    if (Math.hypot(x - TOWN_C.x, z - TOWN_C.z) < 22) return false;

    for (const b of NARROW_BRIDGES) {
      const dBridge = Math.hypot(x - b.x, z - b.z);
      if (isFrog) {
        const sinY = Math.sin(b.yaw);
        const cosY = Math.cos(b.yaw);
        const alongStream = Math.abs((x - b.x) * cosY - (z - b.z) * sinY);
        const acrossStream = Math.abs((x - b.x) * sinY + (z - b.z) * cosY);
        if (alongStream < b.width * 0.5 + 2.2 && acrossStream < b.length * 0.5 + 1.5) {
          return false;
        }
      } else if (dBridge < 12) {
        return false;
      }
    }

    // Never sit directly on cobblestone trails
    const roadDist = distanceToAnyRoad(x, z);
    if (roadDist < (isFrog ? 3.2 : 4.2)) return false;

    // Water & biome constraints
    const water = getWaterProximity(x, z);
    if (isFrog) {
      if (water.insideWater || water.edgeDist < 0.7 || water.edgeDist > 4.2) return false;
      const roamCheckOffsets: Array<[number, number]> = [
        [roamRadius, 0],
        [-roamRadius, 0],
        [0, roamRadius],
        [0, -roamRadius],
      ];
      for (const [ox, oz] of roamCheckOffsets) {
        if (getWaterProximity(x + ox, z + oz).insideWater) return false;
      }
    } else {
      if (water.insideWater || water.edgeDist < 2.2) return false;
      const gy = groundHeightAt(x, z);
      if (species === 'deer' || species === 'rabbit') {
        if (gy > 2.25) return false;
      } else if (gy > 2.75) {
        return false;
      }
    }

    // Clear tree trunks & obstacle circles including roam radius buffer
    const obsMargin = Math.max(1.85, roamRadius * 0.75 + 1.1);
    for (const ob of obstacles) {
      if (Math.hypot(x - ob.x, z - ob.z) < ob.radius + obsMargin) return false;
    }

    if (!ignoreSpacing) {
      const sameSpeciesMinSep = forZone
        ? isFrog
          ? 4.1
          : 5.4
        : species === 'frog' || species === 'rabbit' || species === 'squirrel' || species === 'beetle'
        ? 11
        : 15;
      const otherMinSep = forZone ? 4.2 : 7;
      for (const prev of placements) {
        const minSep = prev.species === species ? sameSpeciesMinSep : otherMinSep;
        if (Math.hypot(x - prev.x, z - prev.z) < minSep) return false;
      }
    }
    return true;
  };

  const sampleWaterBankNear = (wx: number, wz: number, attempt: number): { x: number; z: number } => {
    const candidates: Array<{ dist: number; kind: 'pond' | 'bridge' | 'puddle'; idx: number }> = [
      { dist: Math.hypot(wx - POND_CENTER.x, wz - POND_CENTER.z), kind: 'pond' as const, idx: 0 },
      ...NARROW_BRIDGES.map((b, idx) => ({
        dist: Math.hypot(wx - b.x, wz - b.z),
        kind: 'bridge' as const,
        idx,
      })),
      ...MIRROR_PUDDLES.map((p, idx) => ({
        dist: Math.hypot(wx - p.x, wz - p.z),
        kind: 'puddle' as const,
        idx,
      })),
    ].sort((a, b) => a.dist - b.dist);

    const nearCandidates = candidates.filter((c) => c.dist <= 65);
    const pool = nearCandidates.length > 0 && attempt < 260 ? nearCandidates : candidates;
    const pick = pool[attempt % Math.min(pool.length, 2)];
    if (pick.kind === 'pond') {
      const angle = rand() * Math.PI * 2;
      const dist = POND_RADIUS + 1.05 + rand() * 2.5;
      return {
        x: POND_CENTER.x + Math.cos(angle) * dist,
        z: POND_CENTER.z + Math.sin(angle) * dist,
      };
    }
    if (pick.kind === 'bridge') {
      const b = NARROW_BRIDGES[pick.idx];
      const sinY = Math.sin(b.yaw);
      const cosY = Math.cos(b.yaw);
      const sideLen = rand() > 0.5 ? 1 : -1;
      const sideBank = rand() > 0.5 ? 1 : -1;
      const alongStream = sideLen * (6.4 + rand() * 10.5);
      const acrossStream = sideBank * (3.7 + rand() * 1.9);
      return {
        x: b.x + alongStream * cosY + acrossStream * sinY,
        z: b.z - alongStream * sinY + acrossStream * cosY,
      };
    }
    const puddle = MIRROR_PUDDLES[pick.idx];
    const ang = rand() * Math.PI * 2;
    const dist = puddle.radius + 1.25 + rand() * 1.8;
    return {
      x: puddle.x + Math.cos(ang) * dist,
      z: puddle.z + Math.sin(ang) * dist,
    };
  };

  const sampleFrogCandidate = (hint: number, attempt: number): { x: number; z: number } => {
    const slot = (hint + Math.floor(attempt / 40)) % 7;
    if (slot <= 5) {
      const b = NARROW_BRIDGES[(slot + Math.floor(attempt / 14)) % NARROW_BRIDGES.length];
      const sinY = Math.sin(b.yaw);
      const cosY = Math.cos(b.yaw);
      const sideLen = rand() > 0.5 ? 1 : -1;
      const sideBank = rand() > 0.5 ? 1 : -1;
      const alongStream = sideLen * (6.8 + rand() * 8.5);
      const acrossStream = sideBank * (3.9 + rand() * 1.6);
      return {
        x: b.x + alongStream * cosY + acrossStream * sinY,
        z: b.z - alongStream * sinY + acrossStream * cosY,
      };
    }
    const puddle = MIRROR_PUDDLES[(hint + attempt) % MIRROR_PUDDLES.length];
    const ang = rand() * Math.PI * 2;
    const dist = puddle.radius + 1.4 + rand() * 1.6;
    return {
      x: puddle.x + Math.cos(ang) * dist,
      z: puddle.z + Math.sin(ang) * dist,
    };
  };

  const sampleTreeSideSpot = (
    targetX: number,
    targetZ: number,
    maxSearchRadius: number,
    outsideZonesOnly: boolean,
    minOffset = 1.92,
    spread = 0.75
  ): { x: number; z: number } | null => {
    const nearbyTrees = obstacles.filter((ob) => {
      if (outsideZonesOnly && isInsideAnyIconZone(ob.x, ob.z, 18)) return false;
      return Math.hypot(ob.x - targetX, ob.z - targetZ) <= maxSearchRadius;
    });
    if (nearbyTrees.length === 0) return null;
    const tree = nearbyTrees[Math.floor(rand() * nearbyTrees.length)];
    const ang = rand() * Math.PI * 2;
    const dist = tree.radius + minOffset + rand() * spread;
    return {
      x: tree.x + Math.cos(ang) * dist,
      z: tree.z + Math.sin(ang) * dist,
    };
  };

  const sampleZoneCandidate = (
    zone: FaunaHabitatZone,
    species: FaunaSpecies,
    attempt: number
  ): { x: number; z: number } => {
    if (species === 'frog') {
      return sampleWaterBankNear(zone.wx, zone.wz, attempt);
    }
    if ((species === 'owl' || species === 'squirrel') && attempt < 220) {
      const treeSpot = sampleTreeSideSpot(
        zone.wx,
        zone.wz,
        zone.radius + 6,
        false,
        species === 'owl' ? 1.92 : 3.05,
        species === 'owl' ? 0.72 : 1.65
      );
      if (treeSpot) return treeSpot;
    }
    const ang = rand() * Math.PI * 2;
    const maxR = attempt > 240 ? zone.radius + 12 : zone.radius;
    const r = 3.5 + Math.sqrt(rand()) * Math.max(4, maxR - 3.5);
    return {
      x: zone.wx + Math.cos(ang) * r,
      z: zone.wz + Math.sin(ang) * r,
    };
  };

  const sampleBiomeCandidate = (
    species: FaunaSpecies,
    routeBias: TownId | undefined,
    canopyIdx?: number
  ): { x: number; z: number } => {
    const routes: TownId[] = ['mushroom_skylight', 'mirror_bridge', 'willow_root'];
    const townId = routeBias ?? routes[Math.floor(rand() * routes.length)];

    if (species === 'owl') {
      if (canopyIdx !== undefined || rand() < 0.7) {
        const canopy =
          CANOPY_LANDING_ZONES[
            (canopyIdx ?? Math.floor(rand() * CANOPY_LANDING_ZONES.length)) %
              CANOPY_LANDING_ZONES.length
          ];
        const treeSpot = sampleTreeSideSpot(canopy.x, canopy.z, 34, true, 1.92, 0.72);
        if (treeSpot) return treeSpot;
        const ang = rand() * Math.PI * 2;
        const r = 15 + rand() * 16;
        return { x: canopy.x + Math.cos(ang) * r, z: canopy.z + Math.sin(ang) * r };
      }
      const pt = sampleRoutePoint(townId, 0.22 + rand() * 0.66);
      const treeSpot = sampleTreeSideSpot(pt.x, pt.z, 36, true, 1.92, 0.72);
      if (treeSpot) return treeSpot;
      const side = rand() > 0.5 ? 1 : -1;
      const perp = 11 + rand() * 18;
      return { x: pt.x + -pt.tz * side * perp, z: pt.z + pt.tx * side * perp };
    }

    if (species === 'fox' || species === 'squirrel') {
      const t = 0.08 + rand() * 0.82;
      const pt = sampleRoutePoint(townId, t);
      if (species === 'squirrel' && rand() < 0.75) {
        const treeSpot = sampleTreeSideSpot(pt.x, pt.z, 34, true, 3.05, 1.65);
        if (treeSpot) return treeSpot;
      }
      const side = rand() > 0.5 ? 1 : -1;
      const perp = 6.5 + rand() * 14.5;
      return {
        x: pt.x + -pt.tz * side * perp + (rand() - 0.5) * 6,
        z: pt.z + pt.tx * side * perp + (rand() - 0.5) * 6,
      };
    }

    if (species === 'deer' || species === 'rabbit') {
      const t = 0.14 + rand() * 0.76;
      const pt = sampleRoutePoint(townId, t);
      const side = rand() > 0.5 ? 1 : -1;
      const perp = species === 'rabbit' ? 6.0 + rand() * 13 : 12 + rand() * 22;
      return {
        x: pt.x + -pt.tz * side * perp + (rand() - 0.5) * 8,
        z: pt.z + pt.tx * side * perp + (rand() - 0.5) * 8,
      };
    }

    const t = 0.14 + rand() * 0.76;
    const pt = sampleRoutePoint(townId, t);
    const side = rand() > 0.5 ? 1 : -1;
    const perp = species === 'boar' ? 13 + rand() * 22 : 9 + rand() * 18;
    return {
      x: pt.x + -pt.tz * side * perp + (rand() - 0.5) * 8,
      z: pt.z + pt.tx * side * perp + (rand() - 0.5) * 8,
    };
  };

  const findNearestTreeAnchor = (
    x: number,
    z: number,
    species: FaunaSpecies,
    idx: number
  ): FaunaTreeAnchor | undefined => {
    if (species !== 'owl' && species !== 'squirrel') return undefined;
    let bestOb: ForestObstacleCircle | null = null;
    let bestDist = Infinity;
    for (const ob of obstacles) {
      const d = Math.hypot(x - ob.x, z - ob.z);
      if (d < bestDist && d <= 16) {
        bestDist = d;
        bestOb = ob;
      }
    }
    if (!bestOb) return undefined;
    return {
      x: bestOb.x,
      z: bestOb.z,
      trunkRadius: Math.max(0.3, bestOb.radius * 0.48),
      climbHeight: species === 'owl' ? 2.15 : 2.6 + (idx % 3) * 0.45,
    };
  };

  schedule.forEach((entry, idx) => {
    const { species, zone, rarity, routeBias, waterHint, canopyIdx } = entry;
    const roamRadius =
      species === 'owl'
        ? 0
        : species === 'frog'
        ? 1.15
        : species === 'beetle'
        ? 1.6
        : species === 'deer'
        ? 3.4
        : 2.5;

    let chosenX = 0;
    let chosenZ = 0;
    let found = false;

    for (let attempt = 0; attempt < 360; attempt++) {
      const cand = zone
        ? sampleZoneCandidate(zone, species, attempt)
        : species === 'frog'
        ? sampleFrogCandidate(waterHint ?? idx, attempt)
        : sampleBiomeCandidate(species, routeBias, canopyIdx);

      if (
        zone &&
        attempt < 300 &&
        Math.hypot(cand.x - zone.wx, cand.z - zone.wz) > zone.radius + 16
      ) {
        continue;
      }

      if (isSpotSafe(cand.x, cand.z, species, roamRadius, attempt > 240, zone)) {
        chosenX = cand.x;
        chosenZ = cand.z;
        found = true;
        break;
      }
    }

    if (!found && zone) {
      if (species === 'frog') {
        // Sweep pond shoreline in clean angular increments so all pond frogs find dry grassy rim spots
        for (let r = POND_RADIUS + 1.25; r <= POND_RADIUS + 3.4 && !found; r += 0.55) {
          for (let step = 0; step < 36; step++) {
            const ang = (step / 36) * Math.PI * 2 + idx * 0.41;
            const fx = POND_CENTER.x + Math.cos(ang) * r;
            const fz = POND_CENTER.z + Math.sin(ang) * r;
            if (isSpotSafe(fx, fz, species, roamRadius, true, zone)) {
              chosenX = fx;
              chosenZ = fz;
              found = true;
              break;
            }
          }
        }
      } else {
        // Zone-local concentric ring search so every zone always stays fully populated
        for (let r = 5; r <= zone.radius + 16 && !found; r += 3.5) {
          for (let step = 0; step < 16; step++) {
            const ang = (step / 16) * Math.PI * 2 + idx * 0.37;
            const fx = zone.wx + Math.cos(ang) * r;
            const fz = zone.wz + Math.sin(ang) * r;
            if (isSpotSafe(fx, fz, species, roamRadius, true, zone)) {
              chosenX = fx;
              chosenZ = fz;
              found = true;
              break;
            }
          }
        }
      }
    }

    if (!found) {
      for (let step = 0; step < 32; step++) {
        let fx = 0;
        let fz = 0;
        if (species === 'frog') {
          const cand = zone
            ? sampleWaterBankNear(zone.wx, zone.wz, step)
            : (() => {
                const b = NARROW_BRIDGES[(idx + step) % NARROW_BRIDGES.length];
                const sinY = Math.sin(b.yaw);
                const cosY = Math.cos(b.yaw);
                const sideSign = step % 2 === 0 ? 1 : -1;
                return {
                  x: b.x + (8.5 + (step % 4) * 1.6) * cosY + sideSign * 4.3 * sinY,
                  z: b.z - (8.5 + (step % 4) * 1.6) * sinY + sideSign * 4.3 * cosY,
                };
              })();
          fx = cand.x;
          fz = cand.z;
        } else {
          const pt = sampleRoutePoint(
            routeBias ?? 'mushroom_skylight',
            0.18 + ((idx * 3 + step) % 13) * 0.055
          );
          const side = (idx + step) % 2 === 0 ? 1 : -1;
          const offset = 12 + (step % 4) * 3.5;
          fx = pt.x + -pt.tz * side * offset;
          fz = pt.z + pt.tx * side * offset;
        }
        if (isSpotSafe(fx, fz, species, roamRadius, true, zone)) {
          chosenX = fx;
          chosenZ = fz;
          found = true;
          break;
        }
      }
      if (!found) return;
    }

    const variantSpec = SPECIES_VARIANTS[species][rarity];
    placements.push({
      id: zone ? `fauna-${zone.id}-${species}-${idx + 1}` : `fauna-amb-${species}-${idx + 1}`,
      zoneId: zone?.id,
      species,
      biome: FAUNA_BIOME_BY_SPECIES[species],
      rarity,
      variantLabel: variantSpec.variantLabel,
      scale: variantSpec.scale,
      x: chosenX,
      z: chosenZ,
      phase: rand() * Math.PI * 2,
      roamRadius,
      anchorTree: findNearestTreeAnchor(chosenX, chosenZ, species, idx),
    });
  });

  return placements;
}

export function buildForestFauna(
  root: THREE.Group,
  mats: Ps1MaterialSet,
  obstacles: ForestObstacleCircle[],
  groundHeightAt: (x: number, z: number) => number,
  interactables: InteractableInfo[],
  interactableTargets: THREE.Object3D[],
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  hitProxyMat: THREE.Material,
  tagInteractable: (obj: THREE.Object3D, id: string) => void,
  textures: THREE.Texture[],
  rand: () => number
): ForestCritterRig[] {
  // 32x32 / 64x64 procedural nearest-neighbor pixel textures for all 7 animal families
  const foxFurTex = makeNearestTex(64, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, y, 501);
        ctx.fillStyle = n > 0.72 ? '#d9652b' : n > 0.3 ? '#b8491e' : '#8f3112';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const deerCoatTex = makeNearestTex(64, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const spot = hash2d(Math.floor(x / 4), Math.floor(y / 4), 509) > 0.87;
        const n = hash2d(x, y, 521);
        ctx.fillStyle = spot ? '#e6d3b3' : n > 0.65 ? '#9c6e46' : n > 0.25 ? '#7d5333' : '#5e3b22';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const owlPlumageTex = makeNearestTex(64, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const bar = y % 6 < 2;
        const n = hash2d(x, Math.floor(y / 2), 541);
        ctx.fillStyle = bar ? '#d9cab2' : n > 0.6 ? '#7a6352' : n > 0.25 ? '#594538' : '#3d2e26';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const boarHideTex = makeNearestTex(64, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const bristle = hash2d(x, Math.floor(y / 3), 557);
        ctx.fillStyle = bristle > 0.7 ? '#4a3a35' : bristle > 0.3 ? '#332624' : '#1f1617';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const beetleShellTex = makeNearestTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const seam = x === 15 || x === 16;
        const n = hash2d(x, y, 569);
        ctx.fillStyle = seam ? '#121b2b' : n > 0.72 ? '#2b5e73' : n > 0.32 ? '#1e4259' : '#162c42';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const frogSkinTex = makeNearestTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const wart = hash2d(Math.floor(x / 3), Math.floor(y / 3), 577) > 0.82;
        const n = hash2d(x, y, 587);
        ctx.fillStyle = wart ? '#7da852' : n > 0.6 ? '#4e8048' : '#365e38';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const rabbitFurTex = makeNearestTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, y, 593);
        ctx.fillStyle = n > 0.7 ? '#b8a997' : n > 0.3 ? '#968776' : '#736557';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const squirrelFurTex = makeNearestTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, y, 601);
        ctx.fillStyle = n > 0.68 ? '#a85b32' : n > 0.3 ? '#874523' : '#633018';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  textures.push(
    foxFurTex,
    deerCoatTex,
    owlPlumageTex,
    boarHideTex,
    beetleShellTex,
    frogSkinTex,
    rabbitFurTex,
    squirrelFurTex
  );

  // Shared PS1 materials per (species, rarity) for clear color & rarity diversity
  const baseTextures: Record<FaunaSpecies, THREE.Texture> = {
    fox: foxFurTex,
    deer: deerCoatTex,
    owl: owlPlumageTex,
    boar: boarHideTex,
    beetle: beetleShellTex,
    frog: frogSkinTex,
    rabbit: rabbitFurTex,
    squirrel: squirrelFurTex,
  };
  const variantMaterials = new Map<string, THREE.Material>();
  for (const sp of Object.keys(SPECIES_VARIANTS) as FaunaSpecies[]) {
    for (const r of ['comum', 'incomum', 'raro'] as FaunaRarity[]) {
      const spec = SPECIES_VARIANTS[sp][r];
      variantMaterials.set(
        `${sp}:${r}`,
        mats.makeMat({
          color: spec.tintHex,
          map: baseTextures[sp],
          emissive: r === 'raro' ? spec.tintHex : 0x000000,
          emissiveIntensity: r === 'raro' ? 0.14 : 0,
        })
      );
    }
  }
  const getVariantMat = (sp: FaunaSpecies, r: FaunaRarity): THREE.Material =>
    variantMaterials.get(`${sp}:${r}`)!;

  const creamFurMat = mats.makeMat({ color: 0xe8dfd0 });
  const darkHoofMat = mats.makeMat({ color: 0x1d1921 });
  const antlerMat = mats.makeMat({ color: 0xcab99b });
  const tuskMat = mats.makeMat({ color: 0xf0e9d2 });
  const amberEyeMat = mats.makeMat({
    color: 0xffc857,
    emissive: 0xd98a16,
    emissiveIntensity: 0.7,
  });
  const glowAmberSacMat = mats.makeMat({
    color: 0xffb84d,
    emissive: 0xff8c1a,
    emissiveIntensity: 1.4,
  });
  const glowResinMat = mats.makeMat({
    color: 0x8cf07a,
    emissive: 0x3b9e38,
    emissiveIntensity: 0.9,
  });

  // Helper to build a top-pivoted articulated limb (shoulder/hip at y=0, extends downward)
  const makeLeg = (rTop: number, rBot: number, len: number, mat: THREE.Material, footMat?: THREE.Material) => {
    const pivot = new THREE.Group();
    const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rTop, rBot, len, 5)), mat);
    shaft.position.y = -len * 0.5;
    pivot.add(shaft);
    if (footMat) {
      const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rBot * 1.15, rBot * 1.35, len * 0.24, 5)), footMat);
      foot.position.y = -len * 0.9;
      pivot.add(foot);
    }
    return pivot;
  };

  const placements = generateForestFaunaPlacements(obstacles, rand);
  const rigs: ForestCritterRig[] = [];

  for (const p of placements) {
    const gy = groundHeightAt(p.x, p.z);
    const meta = FAUNA_SPECIES_META[p.species];
    const foxMat = getVariantMat('fox', p.rarity);
    const deerMat = getVariantMat('deer', p.rarity);
    const owlMat = getVariantMat('owl', p.rarity);
    const boarMat = getVariantMat('boar', p.rarity);
    const beetleMat = getVariantMat('beetle', p.rarity);
    const frogMat = getVariantMat('frog', p.rarity);
    const rabbitMat = getVariantMat('rabbit', p.rarity);
    const squirrelMat = getVariantMat('squirrel', p.rarity);

    const g = new THREE.Group();
    g.position.set(p.x, gy, p.z);
    g.scale.setScalar(p.scale);

    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    let headPivot: THREE.Group | undefined;
    let tailPivot: THREE.Group | undefined;
    const legs: THREE.Object3D[] = [];
    const hindLegs: THREE.Object3D[] = [];

    let owlPerchLocalY = 1.95;
    if (p.species === 'fox') {
      // Anatomical low-poly Fox: chest + slender waist, raised neck, angular head with snout & pointed ears, 4 socks legs, bushy tail
      const chest = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.14, 0.48, 7)), foxMat);
      chest.rotation.x = Math.PI / 2;
      chest.position.set(0, 0.42, 0.08);
      const rump = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.38, 7)), foxMat);
      rump.rotation.x = Math.PI / 2;
      rump.position.set(0, 0.41, -0.22);
      const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 0.28, 6)), foxMat);
      neck.position.set(0, 0.57, 0.3);
      neck.rotation.x = 0.42;
      const bib = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.24, 5)), creamFurMat);
      bib.position.set(0, 0.46, 0.34);
      bib.rotation.x = Math.PI * 0.88;

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.69, 0.38);
      const cranium = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.14, 0)), foxMat);
      const muzzle = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.085, 0.24, 5)), foxMat);
      muzzle.rotation.x = Math.PI / 2;
      muzzle.position.set(0, -0.02, 0.19);
      const nose = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.03, 0)), darkHoofMat);
      nose.position.set(0, -0.02, 0.31);
      const earGeo = trackGeo(new THREE.ConeGeometry(0.055, 0.15, 4));
      const earL = new THREE.Mesh(earGeo, foxMat);
      earL.position.set(-0.085, 0.14, -0.02);
      earL.rotation.z = 0.18;
      const earR = new THREE.Mesh(earGeo, foxMat);
      earR.position.set(0.085, 0.14, -0.02);
      earR.rotation.z = -0.18;
      const eyeGeo = trackGeo(new THREE.OctahedronGeometry(0.022, 0));
      const eyeL = new THREE.Mesh(eyeGeo, amberEyeMat);
      eyeL.position.set(-0.075, 0.03, 0.1);
      const eyeR = new THREE.Mesh(eyeGeo, amberEyeMat);
      eyeR.position.set(0.075, 0.03, 0.1);
      headPivot.add(cranium, muzzle, nose, earL, earR, eyeL, eyeR);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.42, -0.4);
      const tailMain = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.48, 6)), foxMat);
      tailMain.rotation.x = -Math.PI * 0.62;
      tailMain.position.set(0, -0.06, -0.2);
      const tailTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.18, 5)), creamFurMat);
      tailTip.rotation.x = Math.PI * 0.38;
      tailTip.position.set(0, -0.17, -0.42);
      tailPivot.add(tailMain, tailTip);

      const legFL = makeLeg(0.045, 0.032, 0.36, foxMat, darkHoofMat);
      legFL.position.set(-0.11, 0.36, 0.22);
      const legFR = makeLeg(0.045, 0.032, 0.36, foxMat, darkHoofMat);
      legFR.position.set(0.11, 0.36, 0.22);
      const legBL = makeLeg(0.055, 0.034, 0.36, foxMat, darkHoofMat);
      legBL.position.set(-0.11, 0.36, -0.28);
      const legBR = makeLeg(0.055, 0.034, 0.36, foxMat, darkHoofMat);
      legBR.position.set(0.11, 0.36, -0.28);
      legs.push(legFL, legFR, legBL, legBR);

      bodyPivot.add(chest, rump, neck, bib, headPivot, tailPivot, legFL, legFR, legBL, legBR);
    } else if (p.species === 'deer') {
      // Anatomical low-poly Deer: deep chest, long raised neck, angular antlers, 4 long legs + hooves
      const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.25, 1.05, 7)), deerMat);
      torso.rotation.x = Math.PI / 2;
      torso.position.set(0, 0.92, 0);
      const rumpPatch = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.16, 0)), creamFurMat);
      rumpPatch.position.set(0, 0.92, -0.5);
      const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.19, 0.62, 6)), deerMat);
      neck.position.set(0, 1.24, 0.48);
      neck.rotation.x = 0.36;

      headPivot = new THREE.Group();
      headPivot.position.set(0, 1.54, 0.62);
      const skull = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.16, 0)), deerMat);
      const snout = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.26, 5)), deerMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.03, 0.22);
      const nose = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.032, 0)), darkHoofMat);
      nose.position.set(0, -0.02, 0.34);
      const earGeo = trackGeo(new THREE.ConeGeometry(0.055, 0.18, 4));
      const earL = new THREE.Mesh(earGeo, deerMat);
      earL.position.set(-0.14, 0.12, -0.04);
      earL.rotation.z = 0.65;
      const earR = new THREE.Mesh(earGeo, deerMat);
      earR.position.set(0.14, 0.12, -0.04);
      earR.rotation.z = -0.65;

      // Angular branching antlers
      for (const side of [-1, 1]) {
        const beam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.03, 0.44, 5)), antlerMat);
        beam.position.set(side * 0.12, 0.3, -0.02);
        beam.rotation.z = -side * 0.38;
        beam.rotation.x = -0.22;
        const tine1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.02, 0.2, 4)), antlerMat);
        tine1.position.set(side * 0.2, 0.42, 0.08);
        tine1.rotation.x = 0.45;
        const tine2 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.018, 0.18, 4)), antlerMat);
        tine2.position.set(side * 0.22, 0.48, -0.08);
        tine2.rotation.z = -side * 0.25;
        headPivot.add(beam, tine1, tine2);
      }
      headPivot.add(skull, snout, nose, earL, earR);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.96, -0.54);
      const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.18, 4)), creamFurMat);
      tail.rotation.x = -2.2;
      tailPivot.add(tail);

      const legFL = makeLeg(0.055, 0.036, 0.78, deerMat, darkHoofMat);
      legFL.position.set(-0.15, 0.82, 0.36);
      const legFR = makeLeg(0.055, 0.036, 0.78, deerMat, darkHoofMat);
      legFR.position.set(0.15, 0.82, 0.36);
      const legBL = makeLeg(0.065, 0.038, 0.78, deerMat, darkHoofMat);
      legBL.position.set(-0.15, 0.82, -0.36);
      const legBR = makeLeg(0.065, 0.038, 0.78, deerMat, darkHoofMat);
      legBR.position.set(0.15, 0.82, -0.36);
      legs.push(legFL, legFR, legBL, legBR);

      bodyPivot.add(torso, rumpPatch, neck, headPivot, tailPivot, legFL, legFR, legBL, legBR);
    } else if (p.species === 'owl') {
      // Anatomical low-poly Owl perched coherently on a real nearby tree branch (or tall deadwood bough)
      const treeAnchor = p.anchorTree;
      const distToTree = treeAnchor ? Math.hypot(treeAnchor.x - p.x, treeAnchor.z - p.z) : Infinity;
      if (treeAnchor && distToTree <= 5.5) {
        owlPerchLocalY = treeAnchor.climbHeight;
        const dx = treeAnchor.x - p.x;
        const dz = treeAnchor.z - p.z;
        const span = Math.max(0.6, Math.hypot(dx, dz));
        const branchLen = span + 0.55;
        const branchMesh = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.09, 0.16, branchLen, 6)),
          mats.barkMat
        );
        const dirVec = new THREE.Vector3(-dx, 0.08, -dz).normalize();
        branchMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirVec);
        branchMesh.position.set(dx * 0.45, owlPerchLocalY - 0.1, dz * 0.45);

        const forkTwig = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.04, 0.08, 0.72, 5)),
          mats.barkMat
        );
        forkTwig.position.set(-dx * 0.14, owlPerchLocalY + 0.18, -dz * 0.14);
        forkTwig.rotation.z = 0.55;
        g.add(branchMesh, forkTwig);

        // Watch outward away from trunk
        bodyPivot.rotation.y = Math.atan2(-dx, -dz);
      } else {
        owlPerchLocalY = 1.85;
        const perchStump = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.22, 0.38, owlPerchLocalY, 6)),
          mats.barkMat
        );
        perchStump.position.y = owlPerchLocalY * 0.5;
        const perchBranch = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 0.95, 5)),
          mats.barkMat
        );
        perchBranch.rotation.z = Math.PI / 2 - 0.12;
        perchBranch.position.set(0.2, owlPerchLocalY - 0.06, 0);
        g.add(perchStump, perchBranch);
      }

      bodyPivot.position.set(0, owlPerchLocalY, 0);
      const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.42, 7)), owlMat);
      torso.position.y = 0.24;
      const belly = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.17, 0)), creamFurMat);
      belly.scale.set(0.9, 1.15, 0.65);
      belly.position.set(0, 0.22, 0.09);

      const wingGeo = trackGeo(new THREE.ConeGeometry(0.13, 0.42, 5));
      const wingL = new THREE.Mesh(wingGeo, owlMat);
      wingL.position.set(-0.19, 0.24, -0.02);
      wingL.rotation.z = -0.22;
      wingL.rotation.x = Math.PI;
      const wingR = new THREE.Mesh(wingGeo, owlMat);
      wingR.position.set(0.19, 0.24, -0.02);
      wingR.rotation.z = 0.22;
      wingR.rotation.x = Math.PI;

      const tailFeathers = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.1, 0.24, 5)), owlMat);
      tailFeathers.position.set(0, 0.04, -0.18);
      tailFeathers.rotation.x = 2.4;

      const talonGeo = trackGeo(new THREE.ConeGeometry(0.04, 0.12, 4));
      const talL = new THREE.Mesh(talonGeo, darkHoofMat);
      talL.position.set(-0.08, 0.02, 0.05);
      const talR = new THREE.Mesh(talonGeo, darkHoofMat);
      talR.position.set(0.08, 0.02, 0.05);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.48, 0.02);
      const headDome = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.18, 0)), owlMat);
      const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 7)), creamFurMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(0, 0, 0.14);
      const eyeGeo = trackGeo(new THREE.OctahedronGeometry(0.042, 0));
      const eyeL = new THREE.Mesh(eyeGeo, amberEyeMat);
      eyeL.position.set(-0.068, 0.02, 0.17);
      const eyeR = new THREE.Mesh(eyeGeo, amberEyeMat);
      eyeR.position.set(0.068, 0.02, 0.17);
      const beak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.032, 0.09, 4)), darkHoofMat);
      beak.rotation.x = Math.PI * 0.72;
      beak.position.set(0, -0.03, 0.19);
      const tuftGeo = trackGeo(new THREE.ConeGeometry(0.045, 0.12, 4));
      const tuftL = new THREE.Mesh(tuftGeo, owlMat);
      tuftL.position.set(-0.12, 0.16, 0.04);
      tuftL.rotation.z = 0.45;
      const tuftR = new THREE.Mesh(tuftGeo, owlMat);
      tuftR.position.set(0.12, 0.16, 0.04);
      tuftR.rotation.z = -0.45;
      headPivot.add(headDome, disc, eyeL, eyeR, beak, tuftL, tuftR);

      bodyPivot.add(torso, belly, wingL, wingR, tailFeathers, talL, talR, headPivot);
    } else if (p.species === 'boar') {
      // Anatomical low-poly Wild Boar: heavy barrel body, dorsal bristle ridge, wide flat snout & curved ivory tusks
      const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.24, 0.72, 7)), boarMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.44, 0);
      const crest = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.1, 0.56, 4)), boarMat);
      crest.rotation.x = Math.PI / 2;
      crest.position.set(0, 0.7, 0.02);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.48, 0.42);
      const skull = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.22, 0)), boarMat);
      const snout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.15, 0.24, 6)), boarMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.05, 0.22);
      const noseDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.04, 6)), creamFurMat);
      noseDisc.rotation.x = Math.PI / 2;
      noseDisc.position.set(0, -0.05, 0.35);
      const tuskGeo = trackGeo(new THREE.ConeGeometry(0.024, 0.16, 4));
      const tuskL = new THREE.Mesh(tuskGeo, tuskMat);
      tuskL.position.set(-0.095, -0.04, 0.28);
      tuskL.rotation.z = 0.52;
      tuskL.rotation.x = 0.35;
      const tuskR = new THREE.Mesh(tuskGeo, tuskMat);
      tuskR.position.set(0.095, -0.04, 0.28);
      tuskR.rotation.z = -0.52;
      tuskR.rotation.x = 0.35;
      const earGeo = trackGeo(new THREE.ConeGeometry(0.06, 0.13, 4));
      const earL = new THREE.Mesh(earGeo, boarMat);
      earL.position.set(-0.14, 0.18, -0.02);
      earL.rotation.z = 0.35;
      const earR = new THREE.Mesh(earGeo, boarMat);
      earR.position.set(0.14, 0.18, -0.02);
      earR.rotation.z = -0.35;
      headPivot.add(skull, snout, noseDisc, tuskL, tuskR, earL, earR);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.5, -0.38);
      const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.035, 0.2, 4)), boarMat);
      tail.rotation.x = -2.1;
      tailPivot.add(tail);

      const legFL = makeLeg(0.065, 0.042, 0.32, boarMat, darkHoofMat);
      legFL.position.set(-0.16, 0.32, 0.22);
      const legFR = makeLeg(0.065, 0.042, 0.32, boarMat, darkHoofMat);
      legFR.position.set(0.16, 0.32, 0.22);
      const legBL = makeLeg(0.07, 0.042, 0.32, boarMat, darkHoofMat);
      legBL.position.set(-0.16, 0.32, -0.22);
      const legBR = makeLeg(0.07, 0.042, 0.32, boarMat, darkHoofMat);
      legBR.position.set(0.16, 0.32, -0.22);
      legs.push(legFL, legFR, legBL, legBR);

      bodyPivot.add(barrel, crest, headPivot, tailPivot, legFL, legFR, legBL, legBR);
    } else if (p.species === 'beetle') {
      // Anatomical low-poly Rhinoceros Beetle: segmented thorax + domed iridescent elytra + curved frontal horn + 6 articulated legs
      const abdomen = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.28, 0)), beetleMat);
      abdomen.scale.set(1.05, 0.72, 1.25);
      abdomen.position.set(0, 0.22, -0.06);
      const thorax = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.22, 6)), beetleMat);
      thorax.rotation.x = Math.PI / 2;
      thorax.position.set(0, 0.22, 0.25);
      const headShield = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.13, 0)), darkHoofMat);
      headShield.position.set(0, 0.19, 0.38);
      const hornBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.055, 0.22, 5)), mats.brassMat);
      hornBase.rotation.x = Math.PI * 0.32;
      hornBase.position.set(0, 0.28, 0.48);
      const hornTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.032, 0.16, 5)), mats.brassMat);
      hornTip.rotation.x = -0.15;
      hornTip.position.set(0, 0.4, 0.56);
      const lanternSac = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.14, 0)), glowAmberSacMat);
      lanternSac.position.set(0, 0.21, -0.36);

      // 6 articulated scuttling legs (3 per side)
      for (const lz of [0.22, 0.02, -0.18]) {
        for (const side of [-1, 1]) {
          const legGroup = new THREE.Group();
          legGroup.position.set(side * 0.22, 0.18, lz);
          const femur = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.022, 0.18, 4)), darkHoofMat);
          femur.rotation.z = side * 1.15;
          femur.position.set(side * 0.08, 0.02, 0);
          const tibia = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.014, 0.2, 4)), darkHoofMat);
          tibia.rotation.z = -side * 0.25;
          tibia.position.set(side * 0.17, -0.08, 0);
          legGroup.add(femur, tibia);
          legs.push(legGroup);
          bodyPivot.add(legGroup);
        }
      }

      bodyPivot.add(abdomen, thorax, headShield, hornBase, hornTip, lanternSac);
    } else if (p.species === 'frog') {
      // Anatomical low-poly Forest Frog: angled crouched body, broad head, protruding eyes, glowing resin throat sac, bent hind legs for jumping
      const torso = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.24, 0)), frogMat);
      torso.scale.set(1.05, 0.72, 1.2);
      torso.rotation.x = -0.32;
      torso.position.set(0, 0.2, -0.02);
      const head = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 0.18, 6)), frogMat);
      head.rotation.x = Math.PI / 2;
      head.position.set(0, 0.28, 0.19);
      const throatSac = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.12, 0)), glowResinMat);
      throatSac.position.set(0, 0.18, 0.24);
      const eyeGeo = trackGeo(new THREE.OctahedronGeometry(0.055, 0));
      const eyeL = new THREE.Mesh(eyeGeo, amberEyeMat);
      eyeL.position.set(-0.11, 0.36, 0.2);
      const eyeR = new THREE.Mesh(eyeGeo, amberEyeMat);
      eyeR.position.set(0.11, 0.36, 0.2);

      // Front supportive legs
      const fLegL = makeLeg(0.032, 0.024, 0.22, frogMat);
      fLegL.position.set(-0.16, 0.2, 0.16);
      const fLegR = makeLeg(0.032, 0.024, 0.22, frogMat);
      fLegR.position.set(0.16, 0.2, 0.16);
      legs.push(fLegL, fLegR);

      // Folded Z-bent hind legs that extend during hops
      for (const side of [-1, 1]) {
        const hindPivot = new THREE.Group();
        hindPivot.position.set(side * 0.2, 0.14, -0.14);
        const thigh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.04, 0.22, 5)), frogMat);
        thigh.rotation.x = -0.95;
        thigh.position.set(0, 0.05, -0.08);
        const shin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.025, 0.24, 5)), frogMat);
        shin.rotation.x = 0.85;
        shin.position.set(0, -0.04, -0.08);
        const foot = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.14, 4)), frogMat);
        foot.rotation.x = Math.PI / 2;
        foot.position.set(0, -0.12, 0.04);
        hindPivot.add(thigh, shin, foot);
        hindLegs.push(hindPivot);
        bodyPivot.add(hindPivot);
      }

      bodyPivot.add(torso, head, throatSac, eyeL, eyeR, fLegL, fLegR);
    } else if (p.species === 'rabbit') {
      // Anatomical low-poly Rabbit: compact haunches, long tall angled ears, cotton tail, bent hind legs
      const haunch = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.2, 0)), rabbitMat);
      haunch.scale.set(0.95, 0.9, 1.25);
      haunch.position.set(0, 0.22, -0.04);
      const chest = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.15, 0.22, 6)), rabbitMat);
      chest.rotation.x = Math.PI * 0.38;
      chest.position.set(0, 0.28, 0.14);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.37, 0.22);
      const skull = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.11, 0)), rabbitMat);
      const nose = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.024, 0)), creamFurMat);
      nose.position.set(0, -0.01, 0.12);
      const earGeo = trackGeo(new THREE.ConeGeometry(0.04, 0.26, 4));
      const earL = new THREE.Mesh(earGeo, rabbitMat);
      earL.position.set(-0.055, 0.19, -0.02);
      earL.rotation.x = -0.2;
      earL.rotation.z = 0.16;
      const earR = new THREE.Mesh(earGeo, rabbitMat);
      earR.position.set(0.055, 0.19, -0.02);
      earR.rotation.x = -0.2;
      earR.rotation.z = -0.16;
      const eyeGeo = trackGeo(new THREE.OctahedronGeometry(0.018, 0));
      const eyeL = new THREE.Mesh(eyeGeo, darkHoofMat);
      eyeL.position.set(-0.065, 0.02, 0.08);
      const eyeR = new THREE.Mesh(eyeGeo, darkHoofMat);
      eyeR.position.set(0.065, 0.02, 0.08);
      headPivot.add(skull, nose, earL, earR, eyeL, eyeR);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.2, -0.28);
      const cottonTail = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.075, 0)), creamFurMat);
      tailPivot.add(cottonTail);

      const fLegL = makeLeg(0.028, 0.02, 0.18, rabbitMat);
      fLegL.position.set(-0.08, 0.18, 0.15);
      const fLegR = makeLeg(0.028, 0.02, 0.18, rabbitMat);
      fLegR.position.set(0.08, 0.18, 0.15);
      legs.push(fLegL, fLegR);

      for (const side of [-1, 1]) {
        const hind = new THREE.Group();
        hind.position.set(side * 0.12, 0.16, -0.1);
        const thigh = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.08, 0)), rabbitMat);
        thigh.scale.set(0.7, 0.9, 1.3);
        const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.032, 0.18, 4)), rabbitMat);
        foot.rotation.x = Math.PI / 2;
        foot.position.set(0, -0.12, 0.06);
        hind.add(thigh, foot);
        hindLegs.push(hind);
        bodyPivot.add(hind);
      }

      bodyPivot.add(haunch, chest, headPivot, tailPivot, fLegL, fLegR);
    } else {
      // Anatomical low-poly Forest Squirrel: agile arched body, cream belly, nimble paws, curved S-tail
      const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.13, 0.34, 6)), squirrelMat);
      torso.rotation.x = Math.PI * 0.42;
      torso.position.set(0, 0.2, 0.02);
      const belly = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.095, 0)), creamFurMat);
      belly.position.set(0, 0.18, 0.05);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.32, 0.18);
      const skull = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.095, 0)), squirrelMat);
      const earGeo = trackGeo(new THREE.ConeGeometry(0.03, 0.085, 4));
      const earL = new THREE.Mesh(earGeo, squirrelMat);
      earL.position.set(-0.05, 0.09, -0.02);
      const earR = new THREE.Mesh(earGeo, squirrelMat);
      earR.position.set(0.05, 0.09, -0.02);
      const eyeGeo = trackGeo(new THREE.OctahedronGeometry(0.018, 0));
      const eyeL = new THREE.Mesh(eyeGeo, darkHoofMat);
      eyeL.position.set(-0.055, 0.02, 0.075);
      const eyeR = new THREE.Mesh(eyeGeo, darkHoofMat);
      eyeR.position.set(0.055, 0.02, 0.075);
      headPivot.add(skull, earL, earR, eyeL, eyeR);

      // Multi-segment S-curved bushy tail arcing up behind squirrel
      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.16, -0.15);
      const t1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.04, 0.22, 5)), squirrelMat);
      t1.rotation.x = -0.35;
      t1.position.set(0, 0.1, -0.06);
      const t2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.055, 0.24, 5)), squirrelMat);
      t2.rotation.x = 0.25;
      t2.position.set(0, 0.28, -0.08);
      const t3 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.18, 5)), squirrelMat);
      t3.rotation.x = 0.78;
      t3.position.set(0, 0.42, 0.0);
      tailPivot.add(t1, t2, t3);

      const fL = makeLeg(0.024, 0.016, 0.14, squirrelMat);
      fL.position.set(-0.06, 0.14, 0.12);
      const fR = makeLeg(0.024, 0.016, 0.14, squirrelMat);
      fR.position.set(0.06, 0.14, 0.12);
      const bL = makeLeg(0.032, 0.02, 0.16, squirrelMat);
      bL.position.set(-0.08, 0.16, -0.1);
      const bR = makeLeg(0.032, 0.02, 0.16, squirrelMat);
      bR.position.set(0.08, 0.16, -0.1);
      legs.push(fL, fR, bL, bR);

      bodyPivot.add(torso, belly, headPivot, tailPivot, fL, fR, bL, bR);
    }

    // Raycast hit proxy tailored cleanly to species silhouette & perch height
    const proxyH = p.species === 'deer' ? 1.65 : p.species === 'owl' ? 1.35 : 1.05;
    const hitProxy = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.68, 0.68, proxyH, 6)),
      hitProxyMat
    );
    hitProxy.position.y = p.species === 'owl' ? owlPerchLocalY + 0.35 : proxyH * 0.5;
    g.add(hitProxy);

    tagInteractable(g, p.id);
    root.add(g);
    interactableTargets.push(g);

    const rareTag = p.rarity === 'raro' ? ' · Raro' : '';
    const displayLabel = p.variantLabel ? `${meta.label} (${p.variantLabel}${rareTag})` : meta.label;
    const dropAmount = meta.amount + (p.rarity === 'raro' ? 1 : 0);
    const bonusOil = meta.bonusLanternOil ? meta.bonusLanternOil + (p.rarity === 'raro' ? 6 : 0) : undefined;

    const info: InteractableInfo = {
      id: p.id,
      kind: 'critter',
      label: displayLabel,
      hint: meta.hint,
      x: p.x,
      y: gy + (p.species === 'owl' ? owlPerchLocalY + 0.28 : 0.55),
      z: p.z,
      radius: p.species === 'owl' || p.species === 'squirrel' ? 4.8 : 3.8,
      ingredientId: meta.ingredientId,
    };
    interactables.push(info);

    rigs.push({
      id: p.id,
      zoneId: p.zoneId,
      kind: p.species,
      biome: p.biome,
      rarity: p.rarity,
      variantLabel: p.variantLabel,
      ingredientId: meta.ingredientId,
      dropLabel: meta.dropLabel,
      amount: dropAmount,
      bonusSeed: meta.bonusSeed,
      bonusLanternOil: bonusOil,
      group: g,
      bodyPivot,
      headPivot,
      tailPivot,
      legs,
      hindLegs,
      homeX: p.x,
      homeZ: p.z,
      roamRadius: p.roamRadius,
      phase: p.phase,
      cooldown: 0,
      captured: false,
      scaredTimer: 0,
      fleeOffsetX: 0,
      fleeOffsetZ: 0,
      fleeDirX: 0,
      fleeDirZ: 0,
      anchorTree: p.anchorTree,
      interactable: info,
    });
  }

  return rigs;
}

export interface FaunaRespawnTarget {
  id: string;
  zoneId?: string;
  homeX: number;
  homeZ: number;
  cooldown: number;
  captured: boolean;
  group?: { visible: boolean };
}

export function stepFaunaRespawns(
  critters: FaunaRespawnTarget[],
  playerX: number,
  playerZ: number,
  dt: number
): void {
  const hasPlayerPos = Number.isFinite(playerX) && Number.isFinite(playerZ);

  // 1. Cap cooldown when a whole habitat zone has been cleared, and respawn immediately once the player leaves
  if (hasPlayerPos) {
    for (const zone of FAUNA_HABITAT_ZONES) {
      const zoneCritters = critters.filter((c) => c.zoneId === zone.id);
      if (zoneCritters.length === 0) continue;

      const allCaptured = zoneCritters.every((c) => c.captured);
      if (allCaptured) {
        for (const c of zoneCritters) {
          c.cooldown = Math.min(c.cooldown, 14);
        }
      }

      const distToZone = Math.hypot(playerX - zone.wx, playerZ - zone.wz);
      if (distToZone > zone.radius + 42) {
        for (const c of zoneCritters) {
          if (c.captured) {
            c.captured = false;
            c.cooldown = 0;
            if (c.group) c.group.visible = true;
          }
        }
      }
    }
  }

  // 2. Tick respawn timers for remaining captured critters
  for (const c of critters) {
    if (!c.captured) {
      c.cooldown = Math.max(0, c.cooldown - dt);
      continue;
    }
    c.cooldown = Math.max(0, c.cooldown - dt);
    if (c.cooldown <= 0) {
      c.captured = false;
      c.cooldown = 0;
      if (c.group) c.group.visible = true;
    }
  }
}

export interface SquirrelClimbPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  bodyPitch: number;
  climbing: boolean;
  perched: boolean;
}

const SQUIRREL_CYCLE_SECONDS = 14.0;

function smooth01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function computeSquirrelClimbPose(
  homeX: number,
  homeZ: number,
  roamRadius: number,
  phase: number,
  anchorTree: FaunaTreeAnchor | undefined,
  groundHeightAtFn: (x: number, z: number) => number
): SquirrelClimbPose {
  const t = phase * 0.95;
  const gx = homeX + Math.cos(t) * roamRadius;
  const gz = homeZ + Math.sin(t * 1.25) * roamRadius * 0.75;
  const vx = -Math.sin(t) * roamRadius * 0.95;
  const vz = Math.cos(t * 1.25) * 1.25 * roamRadius * 0.75 * 0.95;
  const groundYaw = Math.atan2(vx, vz);

  if (!anchorTree) {
    return {
      x: gx,
      y: groundHeightAtFn(gx, gz),
      z: gz,
      yaw: groundYaw,
      bodyPitch: 0,
      climbing: false,
      perched: false,
    };
  }

  const dx = homeX - anchorTree.x;
  const dz = homeZ - anchorTree.z;
  const len = Math.max(0.001, Math.hypot(dx, dz));
  const dirX = dx / len;
  const dirZ = dz / len;
  const attachX = anchorTree.x + dirX * (anchorTree.trunkRadius + 0.14);
  const attachZ = anchorTree.z + dirZ * (anchorTree.trunkRadius + 0.14);
  const baseGy = groundHeightAtFn(attachX, attachZ);
  const inwardYaw = Math.atan2(anchorTree.x - attachX, anchorTree.z - attachZ);
  const outwardYaw = Math.atan2(attachX - anchorTree.x, attachZ - anchorTree.z);

  const u = ((phase / SQUIRREL_CYCLE_SECONDS) % 1 + 1) % 1;

  if (u < 0.34) {
    return {
      x: gx,
      y: groundHeightAtFn(gx, gz),
      z: gz,
      yaw: groundYaw,
      bodyPitch: 0,
      climbing: false,
      perched: false,
    };
  }

  if (u < 0.44) {
    const k = smooth01((u - 0.34) / 0.1);
    const x = gx + (attachX - gx) * k;
    const z = gz + (attachZ - gz) * k;
    return {
      x,
      y: groundHeightAtFn(x, z),
      z,
      yaw: Math.atan2(attachX - gx, attachZ - gz),
      bodyPitch: -0.18 * k,
      climbing: false,
      perched: false,
    };
  }

  if (u < 0.56) {
    const k = smooth01((u - 0.44) / 0.12);
    return {
      x: attachX,
      y: baseGy + k * anchorTree.climbHeight,
      z: attachZ,
      yaw: inwardYaw,
      bodyPitch: -1.25,
      climbing: true,
      perched: false,
    };
  }

  if (u < 0.76) {
    return {
      x: attachX,
      y: baseGy + anchorTree.climbHeight,
      z: attachZ,
      yaw: outwardYaw,
      bodyPitch: 0.06,
      climbing: false,
      perched: true,
    };
  }

  if (u < 0.88) {
    const k = smooth01((u - 0.76) / 0.12);
    return {
      x: attachX,
      y: baseGy + (1 - k) * anchorTree.climbHeight,
      z: attachZ,
      yaw: inwardYaw,
      bodyPitch: 1.15,
      climbing: true,
      perched: false,
    };
  }

  const k = smooth01((u - 0.88) / 0.12);
  const x = attachX + (gx - attachX) * k;
  const z = attachZ + (gz - attachZ) * k;
  return {
    x,
    y: groundHeightAtFn(x, z),
    z,
    yaw: Math.atan2(gx - attachX, gz - attachZ),
    bodyPitch: 0,
    climbing: false,
    perched: false,
  };
}

export interface FaunaSneezeTarget {
  captured: boolean;
  kind: FaunaSpecies;
  scaredTimer: number;
  fleeDirX: number;
  fleeDirZ: number;
  interactable: Pick<InteractableInfo, 'x' | 'z'>;
}

export function scareFaunaOnSneeze(
  critters: FaunaSneezeTarget[],
  originX: number,
  originZ: number,
  radius = 12
): number {
  let scaredCount = 0;
  for (const c of critters) {
    if (c.captured) continue;
    const dx = c.interactable.x - originX;
    const dz = c.interactable.z - originZ;
    const dist = Math.hypot(dx, dz);
    if (dist <= radius) {
      const invLen = dist > 0.001 ? 1 / dist : 0;
      c.fleeDirX = dist > 0.001 ? dx * invLen : 1;
      c.fleeDirZ = dist > 0.001 ? dz * invLen : 0;
      c.scaredTimer = c.kind === 'owl' ? 4.5 : 6.5;
      scaredCount += 1;
    }
  }
  return scaredCount;
}

export function updateForestFaunaAnimations(
  critters: ForestCritterRig[],
  elapsed: number,
  dt: number,
  isNightWindow: boolean,
  groundHeightAt: (x: number, z: number) => number,
  playerX = Infinity,
  playerZ = Infinity
) {
  void isNightWindow;
  stepFaunaRespawns(critters, playerX, playerZ, dt);

  for (const c of critters) {
    c.phase += dt;

    // Keep wildlife active and visible day and night; only hide specimens currently captured awaiting respawn
    const activeVisible = !c.captured;
    c.group.visible = activeVisible;
    if (!activeVisible) {
      c.scaredTimer = 0;
      c.fleeOffsetX = 0;
      c.fleeOffsetZ = 0;
      continue;
    }

    const isScared = c.scaredTimer > 0;
    if (isScared) {
      c.scaredTimer = Math.max(0, c.scaredTimer - dt);
    } else if (Math.abs(c.fleeOffsetX) > 0.01 || Math.abs(c.fleeOffsetZ) > 0.01) {
      const settle = Math.exp(-1.5 * dt);
      c.fleeOffsetX *= settle;
      c.fleeOffsetZ *= settle;
    } else {
      c.fleeOffsetX = 0;
      c.fleeOffsetZ = 0;
    }

    if (c.kind === 'owl') {
      // Perched owl stays on its tree branch / bough and swivels head vigilantly (or ruffles when startled)
      const gy = groundHeightAt(c.homeX, c.homeZ);
      const startleHop = isScared ? Math.abs(Math.sin(elapsed * 15 + c.phase)) * 0.14 : 0;
      c.group.position.set(c.homeX, gy + startleHop, c.homeZ);
      if (c.headPivot) {
        c.headPivot.rotation.y = Math.sin(elapsed * (isScared ? 7.5 : 1.15) + c.phase) * (isScared ? 1.35 : 0.95);
        c.headPivot.rotation.z = Math.sin(elapsed * (isScared ? 12 : 2.4) + c.phase) * (isScared ? 0.2 : 0.08);
      }
      c.bodyPivot.rotation.x = Math.sin(elapsed * (isScared ? 14 : 1.8) + c.phase) * (isScared ? 0.14 : 0.04);
      c.bodyPivot.rotation.z = isScared ? Math.sin(elapsed * 22 + c.phase) * 0.12 : 0;
      continue;
    }

    if (c.kind === 'squirrel') {
      if (isScared && c.anchorTree) {
        const dx = c.homeX - c.anchorTree.x;
        const dz = c.homeZ - c.anchorTree.z;
        const len = Math.max(0.001, Math.hypot(dx, dz));
        const attachX = c.anchorTree.x + (dx / len) * (c.anchorTree.trunkRadius + 0.14);
        const attachZ = c.anchorTree.z + (dz / len) * (c.anchorTree.trunkRadius + 0.14);
        const baseGy = groundHeightAt(attachX, attachZ);
        const fleeY = baseGy + c.anchorTree.climbHeight + 0.55;
        const outwardYaw = Math.atan2(attachX - c.anchorTree.x, attachZ - c.anchorTree.z);
        c.group.position.set(attachX, fleeY, attachZ);
        c.group.rotation.y = outwardYaw;
        c.bodyPivot.rotation.x = 0.08 + Math.sin(elapsed * 24) * 0.05;
        c.legs.forEach((leg) => {
          leg.rotation.x = 0;
        });
        if (c.tailPivot) {
          c.tailPivot.rotation.y = Math.sin(elapsed * 18) * 0.48;
          c.tailPivot.rotation.x = 0.2;
        }
        if (c.headPivot) {
          c.headPivot.rotation.y = Math.sin(elapsed * 9) * 0.55;
        }
        c.interactable.x = attachX;
        c.interactable.y = fleeY + 0.42;
        c.interactable.z = attachZ;
        continue;
      }

      const pose = computeSquirrelClimbPose(
        c.homeX,
        c.homeZ,
        c.roamRadius,
        c.phase,
        c.anchorTree,
        groundHeightAt
      );
      if (isScared && !c.anchorTree) {
        const maxDist = 11.5;
        const curDist = Math.hypot(c.fleeOffsetX, c.fleeOffsetZ);
        if (curDist < maxDist) {
          c.fleeOffsetX += c.fleeDirX * 5.2 * dt;
          c.fleeOffsetZ += c.fleeDirZ * 5.2 * dt;
        }
      }
      const sx = pose.x + c.fleeOffsetX;
      const sz = pose.z + c.fleeOffsetZ;
      const sy = isScared ? groundHeightAt(sx, sz) : pose.y;
      c.group.position.set(sx, sy, sz);
      c.group.rotation.y = isScared ? Math.atan2(c.fleeDirX, c.fleeDirZ) : pose.yaw;
      c.bodyPivot.rotation.x = isScared ? 0 : pose.bodyPitch;

      const gaitFreq = isScared ? 20 : pose.climbing ? 18 : pose.perched ? 0 : 11;
      const gaitAmp = isScared ? 0.6 : pose.climbing ? 0.55 : pose.perched ? 0 : 0.42;
      c.legs.forEach((leg, i) => {
        const sidePhase = i % 2 === 0 ? 0 : Math.PI;
        const pairPhase = i >= 2 ? Math.PI * 0.65 : 0;
        leg.rotation.x = gaitAmp > 0 ? Math.sin(c.phase * gaitFreq + sidePhase + pairPhase) * gaitAmp : 0;
      });
      if (c.tailPivot) {
        c.tailPivot.rotation.y = Math.sin(c.phase * (pose.perched || isScared ? 8.2 : 4.2)) * 0.28;
        c.tailPivot.rotation.x = Math.sin(c.phase * 2.5) * 0.1;
      }
      if (c.headPivot) {
        c.headPivot.rotation.x = Math.sin(c.phase * 2.2) * 0.1;
        c.headPivot.rotation.y = Math.sin(c.phase * (pose.perched ? 2.6 : 1.4)) * (pose.perched ? 0.42 : 0.16);
      }
      c.interactable.x = sx;
      c.interactable.y = sy + 0.42;
      c.interactable.z = sz;
      continue;
    }

    if (c.kind === 'frog' || c.kind === 'rabbit') {
      if (isScared) {
        const curDist = Math.hypot(c.fleeOffsetX, c.fleeOffsetZ);
        if (curDist < 12) {
          const fleeSpeed = c.kind === 'rabbit' ? 5.6 : 3.8;
          c.fleeOffsetX += c.fleeDirX * fleeSpeed * dt;
          c.fleeOffsetZ += c.fleeDirZ * fleeSpeed * dt;
        }
      }
      // Periodic hop wave with extended hind legs during airborne arc
      const hopRate = (c.kind === 'rabbit' ? 1.9 : 1.35) * (isScared ? 2.1 : 1);
      const cycle = (c.phase * hopRate) % (Math.PI * 2);
      const rawHop = Math.max(0, Math.sin(cycle));
      const hopHeight = rawHop * (c.kind === 'rabbit' ? 0.42 : 0.34) * (isScared ? 1.35 : 1);
      const orbitAngle = c.phase * (c.kind === 'rabbit' ? 0.65 : 0.32);
      const cx = c.homeX + Math.sin(orbitAngle) * c.roamRadius + c.fleeOffsetX;
      const cz = c.homeZ + Math.cos(orbitAngle * 0.85) * c.roamRadius * 0.8 + c.fleeOffsetZ;
      const dx = Math.cos(orbitAngle) * c.roamRadius * (c.kind === 'rabbit' ? 0.65 : 0.32);
      const dz = -Math.sin(orbitAngle * 0.85) * c.roamRadius * 0.8 * 0.85 * (c.kind === 'rabbit' ? 0.65 : 0.32);

      const gy = groundHeightAt(cx, cz);
      c.group.position.set(cx, gy + hopHeight, cz);
      c.group.rotation.y = isScared ? Math.atan2(c.fleeDirX, c.fleeDirZ) : Math.atan2(dx, dz);

      c.bodyPivot.rotation.x = -rawHop * 0.25;
      c.hindLegs.forEach((hl) => {
        hl.rotation.x = rawHop * 0.72;
      });
      c.legs.forEach((fl, idx) => {
        fl.rotation.x = -rawHop * 0.45 * (idx % 2 === 0 ? 1 : 0.85);
      });
      if (c.headPivot) {
        c.headPivot.rotation.y = Math.sin(c.phase * 3.1) * 0.12;
      }
      c.interactable.x = cx;
      c.interactable.y = gy + 0.45 + hopHeight;
      c.interactable.z = cz;
      continue;
    }

    if (isScared) {
      const curDist = Math.hypot(c.fleeOffsetX, c.fleeOffsetZ);
      if (curDist < 12) {
        const fleeSpeed = c.kind === 'fox' || c.kind === 'deer' ? 5.8 : 4.2;
        c.fleeOffsetX += c.fleeDirX * fleeSpeed * dt;
        c.fleeOffsetZ += c.fleeDirZ * fleeSpeed * dt;
      }
    }

    // Quadruped / 6-legged gait roaming around clearing home coordinate
    const speedRate = c.kind === 'fox' ? 0.58 : c.kind === 'beetle' ? 0.55 : 0.36;
    const t = c.phase * speedRate;
    const cx = c.homeX + Math.cos(t) * c.roamRadius + c.fleeOffsetX;
    const cz = c.homeZ + Math.sin(t * 1.25) * c.roamRadius * 0.75 + c.fleeOffsetZ;
    const vx = -Math.sin(t) * c.roamRadius * speedRate;
    const vz = Math.cos(t * 1.25) * 1.25 * c.roamRadius * 0.75 * speedRate;

    const gy = groundHeightAt(cx, cz);
    c.group.position.set(cx, gy, cz);
    c.group.rotation.y = isScared ? Math.atan2(c.fleeDirX, c.fleeDirZ) : Math.atan2(vx, vz);

    const gaitFreq = (c.kind === 'beetle' ? 14 : 6.5) * (isScared ? 2.1 : 1);
    const gaitAmp = (c.kind === 'beetle' ? 0.32 : 0.42) * (isScared ? 1.35 : 1);
    c.legs.forEach((leg, i) => {
      const sidePhase = i % 2 === 0 ? 0 : Math.PI;
      const pairPhase = i >= 2 ? Math.PI * 0.65 : 0;
      leg.rotation.x = Math.sin(c.phase * gaitFreq + sidePhase + pairPhase) * gaitAmp;
    });

    if (c.tailPivot) {
      c.tailPivot.rotation.y = Math.sin(c.phase * (isScared ? 9.5 : 4.2)) * 0.25;
      c.tailPivot.rotation.x = Math.sin(c.phase * 2.5) * 0.08;
    }
    if (c.headPivot) {
      c.headPivot.rotation.x = Math.sin(c.phase * 1.9) * 0.09;
      c.headPivot.rotation.y = Math.sin(c.phase * 1.3) * 0.14;
    }

    c.interactable.x = cx;
    c.interactable.y = gy + (c.kind === 'deer' ? 1.05 : 0.5);
    c.interactable.z = cz;
  }
}
