import type {
  FaunaSpecies,
  IngredientId,
  RareIngredientId,
  RecipeId,
  TownId,
} from './types';
import type { StorageLike } from './weather';

export const GUEST_ACHIEVEMENTS_KEY = 'vespera_guest_achievements_v1';
export const ACCOUNT_ACHIEVEMENTS_CACHE_PREFIX = 'vespera_account_achievements_cache_v1_';

export type BadgeId =
  | 'first_flight'
  | 'first_delivery'
  | 'valley_cartographer'
  | 'night_survivor'
  | 'wildlife_friend'
  | 'storm_courier'
  | 'first_brew'
  | 'garden_keeper'
  | 'recipe_collector'
  | 'master_alchemist'
  | 'rare_essence'
  | 'warm_remedy';

export type BadgeCategory = 'exploracao' | 'alquimia';

export const VALID_BADGE_IDS: readonly BadgeId[] = [
  'first_flight',
  'first_delivery',
  'valley_cartographer',
  'night_survivor',
  'wildlife_friend',
  'storm_courier',
  'first_brew',
  'garden_keeper',
  'recipe_collector',
  'master_alchemist',
  'rare_essence',
  'warm_remedy',
] as const;

const VALID_TOWN_IDS: readonly TownId[] = [
  'mushroom_skylight',
  'mirror_bridge',
  'willow_root',
];

const VALID_SPECIES: readonly FaunaSpecies[] = [
  'fox',
  'deer',
  'owl',
  'boar',
  'beetle',
  'frog',
  'rabbit',
  'squirrel',
];

const VALID_RECIPE_IDS: readonly RecipeId[] = [
  'elixir_orvalho',
  'tonico_nevoa',
  'essencia_cinzas',
  'oleo_solar',
  'oleo_brasa',
  'oleo_cristalino',
  'oleo_cinzas',
  'cura_campestre',
  'frasco_suspiro',
  'tonico_agilidade',
  'elixir_termico',
];

const VALID_INGREDIENT_IDS: readonly IngredientId[] = [
  'flor_orvalho',
  'cogumelo_vidro',
  'folha_cinza',
  'oleo_luminoso',
  'resina',
  'esporo_dourado',
  'lagrima_espelho',
  'seiva_salgueiro',
];

const RARE_INGREDIENT_IDS: readonly RareIngredientId[] = [
  'esporo_dourado',
  'lagrima_espelho',
  'seiva_salgueiro',
];

export interface AchievementStats {
  totalDeliveries: number;
  daysCompleted: number;
  potionsBrewed: number;
  gardenHarvests: number;
  flewDragonfly: boolean;
  deliveredInRain: boolean;
  curedColdWithTea: boolean;
  visitedTowns: TownId[];
  capturedSpecies: FaunaSpecies[];
  discoveredRecipes: RecipeId[];
  discoveredIngredients: IngredientId[];
}

export interface AchievementAccountState {
  unlockedIds: BadgeId[];
  unlockedAt: Record<string, number>;
  stats: AchievementStats;
}

export interface BadgeDefinition {
  id: BadgeId;
  category: BadgeCategory;
  title: string;
  description: string;
  accentHex: string;
  isUnlockedByStats: (stats: AchievementStats) => boolean;
  progressLabel: (stats: AchievementStats, unlocked: boolean) => string;
}

export const BADGE_DEFINITIONS: readonly BadgeDefinition[] = [
  // EXPLORAÇÃO (6)
  {
    id: 'first_flight',
    category: 'exploracao',
    title: 'Asas da Noite',
    description: 'Decole na Libélula Gigante ao cair da tarde pela primeira vez.',
    accentHex: '#7ce8ff',
    isUnlockedByStats: (s) => s.flewDragonfly,
    progressLabel: (_s, u) => (u ? 'Concluído' : '0/1 voo'),
  },
  {
    id: 'first_delivery',
    category: 'exploracao',
    title: 'Primeiro Carimbo',
    description: 'Entregue sua primeira encomenda lacrada em uma das vilas do vale.',
    accentHex: '#ffd966',
    isUnlockedByStats: (s) => s.totalDeliveries >= 1,
    progressLabel: (s) => `${Math.min(1, s.totalDeliveries)}/1 entrega`,
  },
  {
    id: 'valley_cartographer',
    category: 'exploracao',
    title: 'Cartógrafo do Vale',
    description: 'Visite as três vilas: Clarabóia, Espelho d’Água e Raiz do Salgueiro.',
    accentHex: '#9fe88d',
    isUnlockedByStats: (s) => s.visitedTowns.length >= 3,
    progressLabel: (s) => `${Math.min(3, s.visitedTowns.length)}/3 vilas`,
  },
  {
    id: 'night_survivor',
    category: 'exploracao',
    title: 'Turno Vencido',
    description: 'Sobreviva à escuridão da floresta e descanse na cabana ao fim do dia.',
    accentHex: '#c4b5fd',
    isUnlockedByStats: (s) => s.daysCompleted >= 1,
    progressLabel: (s) => `${Math.min(1, s.daysCompleted)}/1 dia`,
  },
  {
    id: 'wildlife_friend',
    category: 'exploracao',
    title: 'Olhar da Mata',
    description: 'Colete essências ou sementes de 4 espécies diferentes da fauna.',
    accentHex: '#f5b873',
    isUnlockedByStats: (s) => s.capturedSpecies.length >= 4,
    progressLabel: (s) => `${Math.min(4, s.capturedSpecies.length)}/4 espécies`,
  },
  {
    id: 'storm_courier',
    category: 'exploracao',
    title: 'Mensageiro da Chuva',
    description: 'Conclua uma entrega noturna enquanto chove sobre o vale.',
    accentHex: '#93c5fd',
    isUnlockedByStats: (s) => s.deliveredInRain,
    progressLabel: (_s, u) => (u ? 'Concluído' : '0/1 sob chuva'),
  },

  // ALQUIMIA (6)
  {
    id: 'first_brew',
    category: 'alquimia',
    title: 'Aprendiz do Caldeirão',
    description: 'Prepare e engarrafe sua primeira mistura no caldeirão da cabana.',
    accentHex: '#f9a8d4',
    isUnlockedByStats: (s) => s.potionsBrewed >= 1,
    progressLabel: (s) => `${Math.min(1, s.potionsBrewed)}/1 mistura`,
  },
  {
    id: 'garden_keeper',
    category: 'alquimia',
    title: 'Mãos na Terra',
    description: 'Colha ingredientes cultivados nos canteiros do quintal da cabana.',
    accentHex: '#6ee7b7',
    isUnlockedByStats: (s) => s.gardenHarvests >= 1,
    progressLabel: (s) => `${Math.min(1, s.gardenHarvests)}/1 colheita`,
  },
  {
    id: 'recipe_collector',
    category: 'alquimia',
    title: 'Grimório Vivo',
    description: 'Desvende 5 receitas diferentes no mural do caldeirão.',
    accentHex: '#fcd34d',
    isUnlockedByStats: (s) => s.discoveredRecipes.length >= 5,
    progressLabel: (s) => `${Math.min(5, s.discoveredRecipes.length)}/5 receitas`,
  },
  {
    id: 'master_alchemist',
    category: 'alquimia',
    title: 'Mestre Alquimista',
    description: 'Descubra todas as 10 receitas do mural do caldeirão.',
    accentHex: '#fbbf24',
    isUnlockedByStats: (s) => s.discoveredRecipes.length >= 10,
    progressLabel: (s) => `${Math.min(10, s.discoveredRecipes.length)}/10 receitas`,
  },
  {
    id: 'rare_essence',
    category: 'alquimia',
    title: 'Essência Rara',
    description: 'Obtenha um dos 3 ingredientes raros exclusivos das lojas do vale.',
    accentHex: '#fde047',
    isUnlockedByStats: (s) =>
      RARE_INGREDIENT_IDS.some((id) => s.discoveredIngredients.includes(id)),
    progressLabel: (s) => {
      const rareCount = RARE_INGREDIENT_IDS.filter((id) =>
        s.discoveredIngredients.includes(id)
      ).length;
      return `${Math.min(1, rareCount)}/1 raro`;
    },
  },
  {
    id: 'warm_remedy',
    category: 'alquimia',
    title: 'Chá da Cabana',
    description: 'Cure um resfriado tomando Chá Quente.',
    accentHex: '#fda4af',
    isUnlockedByStats: (s) => s.curedColdWithTea,
    progressLabel: (_s, u) => (u ? 'Concluído' : '0/1 cura'),
  },
];

export const BADGE_BY_ID: Record<BadgeId, BadgeDefinition> = BADGE_DEFINITIONS.reduce(
  (acc, b) => {
    acc[b.id] = b;
    return acc;
  },
  {} as Record<BadgeId, BadgeDefinition>
);

export function createEmptyAchievementStats(): AchievementStats {
  return {
    totalDeliveries: 0,
    daysCompleted: 0,
    potionsBrewed: 0,
    gardenHarvests: 0,
    flewDragonfly: false,
    deliveredInRain: false,
    curedColdWithTea: false,
    visitedTowns: [],
    capturedSpecies: [],
    discoveredRecipes: [],
    discoveredIngredients: [],
  };
}

export function createInitialAchievementState(): AchievementAccountState {
  return {
    unlockedIds: [],
    unlockedAt: {},
    stats: createEmptyAchievementStats(),
  };
}

function uniqueAllowed<T extends string>(raw: unknown, allowed: readonly T[]): T[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<T>();
  const out: T[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && (allowed as readonly string[]).includes(item)) {
      const typed = item as T;
      if (!seen.has(typed)) {
        seen.add(typed);
        out.push(typed);
      }
    }
  }
  return out;
}

const nonNegInt = (val: unknown, max = 999999): number =>
  typeof val === 'number' && Number.isFinite(val) && val >= 0
    ? Math.min(max, Math.floor(val))
    : 0;

export function sanitizeAchievementState(raw: unknown): AchievementAccountState {
  if (typeof raw !== 'object' || raw === null) {
    return createInitialAchievementState();
  }
  const src = raw as Partial<AchievementAccountState> & {
    stats?: Partial<AchievementStats>;
  };
  const rawStats = (src.stats ?? {}) as Partial<AchievementStats>;
  const stats: AchievementStats = {
    totalDeliveries: nonNegInt(rawStats.totalDeliveries),
    daysCompleted: nonNegInt(rawStats.daysCompleted),
    potionsBrewed: nonNegInt(rawStats.potionsBrewed),
    gardenHarvests: nonNegInt(rawStats.gardenHarvests),
    flewDragonfly: Boolean(rawStats.flewDragonfly),
    deliveredInRain: Boolean(rawStats.deliveredInRain),
    curedColdWithTea: Boolean(rawStats.curedColdWithTea),
    visitedTowns: uniqueAllowed(rawStats.visitedTowns, VALID_TOWN_IDS),
    capturedSpecies: uniqueAllowed(rawStats.capturedSpecies, VALID_SPECIES),
    discoveredRecipes: uniqueAllowed(rawStats.discoveredRecipes, VALID_RECIPE_IDS),
    discoveredIngredients: uniqueAllowed(rawStats.discoveredIngredients, VALID_INGREDIENT_IDS),
  };

  const unlockedIds = uniqueAllowed(src.unlockedIds, VALID_BADGE_IDS);
  const unlockedAt: Record<string, number> = {};
  if (typeof src.unlockedAt === 'object' && src.unlockedAt !== null) {
    for (const id of unlockedIds) {
      const ts = (src.unlockedAt as Record<string, unknown>)[id];
      if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) {
        unlockedAt[id] = Math.floor(ts);
      }
    }
  }

  return evaluateAchievementUnlocks({ unlockedIds, unlockedAt, stats }).state;
}

export function evaluateAchievementUnlocks(
  current: AchievementAccountState,
  nowMs = Date.now()
): { state: AchievementAccountState; newlyUnlocked: BadgeDefinition[] } {
  const existingSet = new Set<BadgeId>(current.unlockedIds);
  const nextUnlockedIds: BadgeId[] = [...current.unlockedIds];
  const nextUnlockedAt: Record<string, number> = { ...current.unlockedAt };
  const newlyUnlocked: BadgeDefinition[] = [];

  for (const badge of BADGE_DEFINITIONS) {
    if (!existingSet.has(badge.id) && badge.isUnlockedByStats(current.stats)) {
      existingSet.add(badge.id);
      nextUnlockedIds.push(badge.id);
      nextUnlockedAt[badge.id] = Math.floor(nowMs);
      newlyUnlocked.push(badge);
    } else if (existingSet.has(badge.id) && !(badge.id in nextUnlockedAt)) {
      nextUnlockedAt[badge.id] = Math.floor(nowMs);
    }
  }

  return {
    state: {
      unlockedIds: nextUnlockedIds,
      unlockedAt: nextUnlockedAt,
      stats: {
        ...current.stats,
        visitedTowns: [...current.stats.visitedTowns],
        capturedSpecies: [...current.stats.capturedSpecies],
        discoveredRecipes: [...current.stats.discoveredRecipes],
        discoveredIngredients: [...current.stats.discoveredIngredients],
      },
    },
    newlyUnlocked,
  };
}

export interface FirestoreAchievementsPayload {
  ownerId: string;
  schemaVersion: 1;
  unlockedCount: number;
  unlockedIds: BadgeId[];
  unlockedAt: Record<string, number>;
  stats: AchievementStats;
}

export function buildFirestoreAchievementsPayload(
  uid: string,
  state: AchievementAccountState
): FirestoreAchievementsPayload {
  const clean = sanitizeAchievementState(state);
  return {
    ownerId: uid,
    schemaVersion: 1,
    unlockedCount: clean.unlockedIds.length,
    unlockedIds: clean.unlockedIds,
    unlockedAt: clean.unlockedAt,
    stats: clean.stats,
  };
}

export function saveLocalAchievementsBackup(
  key: string,
  state: AchievementAccountState,
  storage?: StorageLike | null
): void {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return;
  try {
    target.setItem(key, JSON.stringify(sanitizeAchievementState(state)));
  } catch {
    // ignore storage quota errors
  }
}

export function loadLocalAchievementsBackup(
  key: string,
  storage?: StorageLike | null
): AchievementAccountState | null {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return null;
  try {
    const raw = target.getItem(key);
    if (!raw) return null;
    return sanitizeAchievementState(JSON.parse(raw));
  } catch {
    return null;
  }
}
