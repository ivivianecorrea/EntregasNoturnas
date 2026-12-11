import {
  createEmptyIngredients,
  createEmptyPackedBoxes,
  createEmptyPotions,
  createEmptySeeds,
  createEmptyShelfSlots,
  createOrdersForDay,
  SHELF_SLOT_COUNT,
} from './alchemy';
import { isValidDifficultyId } from './difficulty';
import {
  clampBestiarySpread,
  isValidBestiaryEntryId,
  type BestiaryEntryId,
} from './bestiary';
import { createInitialGardenBeds } from './garden';
import { INPUT_MODE_ORDER } from './inputMode';
import { START_HOUR } from './timeCycle';
import {
  createInitialConsumables,
  createInitialUpgrades,
  MAX_CABIN_OIL_CHARGES,
} from './townCatalog';
import type {
  CarriedParcel,
  DeliveryOrder,
  GameSettings,
  GardenBedStatus,
  IngredientId,
  IngredientInventory,
  InputModePreference,
  PackedBoxInventory,
  PlantSeedInventory,
  PlayerUpgrades,
  PotionId,
  PotionInventory,
  RecipeId,
  SpecialConsumables,
} from './types';
import {
  COLD_EXPOSURE_THRESHOLD,
  createInitialColdExposureState,
  type ColdExposureState,
  type StorageLike,
} from './weather';

export const GUEST_SAVE_KEY = 'vespera_guest_save_v1';
export const ACCOUNT_CACHE_KEY_PREFIX = 'vespera_account_save_cache_v1_';

export const DEFAULT_AUDIO_VOLUME_SETTINGS = {
  masterVolume: 1,
  sfxVolume: 1,
  ambienceVolume: 1,
  voicesVolume: 1,
} as const;

function clampVolumeUnit(val: unknown, fallback = 1): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(1, Math.round(val * 100) / 100));
}

export interface SerializableBestiaryProgress {
  unlocked: boolean;
  discoveredIds: BestiaryEntryId[];
  lastPage: number;
}

export interface SerializableGameProgress {
  day: number;
  hourFloat: number;
  score: number;
  bestScore: number;
  barkCoins: number;
  upgrades: PlayerUpgrades;
  consumables: SpecialConsumables;
  oilFlasks: number;
  potionsCarried: number;
  hasWateringCan: boolean;
  hasRaincoat: boolean;
  wearingRaincoat: boolean;
  coldState: ColdExposureState;
  sneezeCooldown: number;
  emptyFlasks: number;
  completedDeliveriesCount: number;
  tutorialCompleted: boolean;
  tutorialReturnedToCabin: boolean;
  activeContractOrderId: string | null;
  activeContractOrderIds?: string[];
  carriedParcels?: CarriedParcel[];
  nextOrderSequence?: number;
  deliveries: DeliveryOrder[];
  ingredients: IngredientInventory;
  seeds: PlantSeedInventory;
  craftedPotions: PotionInventory;
  shelfSlots: (PotionId | null)[];
  packedBoxes: PackedBoxInventory;
  gardenBeds: GardenBedStatus[];
  cauldronIngredients: IngredientId[];
  discoveredIngredients: IngredientId[];
  discoveredRecipes: RecipeId[];
  packingBenchPotionId: PotionId | null;
  cabinOilCharges: number;
  carryingPurchasedOilBarrel: boolean;
  settings: GameSettings;
  bestiary?: SerializableBestiaryProgress;
}

const finiteNonNeg = (val: unknown, fallback = 0): number =>
  typeof val === 'number' && Number.isFinite(val) && val >= 0 ? val : fallback;

const intNonNeg = (val: unknown, fallback = 0): number =>
  Math.floor(finiteNonNeg(val, fallback));

function clampRecordNumbers<K extends string>(
  raw: unknown,
  defaults: Record<K, number>
): Record<K, number> {
  const out = { ...defaults };
  if (typeof raw === 'object' && raw !== null) {
    const src = raw as Record<string, unknown>;
    for (const key of Object.keys(defaults) as K[]) {
      out[key] = intNonNeg(src[key], defaults[key]);
    }
  }
  return out;
}

const VALID_POTION_IDS: PotionId[] = ['elixir_orvalho', 'tonico_nevoa', 'essencia_cinzas'];

function asPotionOrNull(v: unknown): PotionId | null {
  return typeof v === 'string' && (VALID_POTION_IDS as string[]).includes(v)
    ? (v as PotionId)
    : null;
}

export function sanitizeSerializableProgress(
  raw: unknown
): SerializableGameProgress | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const src = raw as Partial<SerializableGameProgress>;

  const day = Math.max(1, Math.min(99999, intNonNeg(src.day, 1)));
  const completedDeliveriesCount = Math.min(
    999999,
    intNonNeg(src.completedDeliveriesCount, 0)
  );
  const score = Math.min(999999999, intNonNeg(src.score, 0));
  const bestScore = Math.max(score, Math.min(999999999, intNonNeg(src.bestScore, 0)));
  const barkCoins = Math.min(999999999, intNonNeg(src.barkCoins, 35));

  const defaultUpgrades = createInitialUpgrades();
  const rawUpg = (src.upgrades ?? {}) as Partial<PlayerUpgrades>;
  const upgrades: PlayerUpgrades = {
    lanternLevel: Math.min(3, intNonNeg(rawUpg.lanternLevel, defaultUpgrades.lanternLevel)),
    bagLevel: Math.min(3, intNonNeg(rawUpg.bagLevel, defaultUpgrades.bagLevel)),
    fragileSeals: Math.min(99, intNonNeg(rawUpg.fragileSeals, defaultUpgrades.fragileSeals)),
    mapShortcutsUnlocked: Boolean(rawUpg.mapShortcutsUnlocked),
    dragonflySpeedLevel: Math.min(
      3,
      intNonNeg(rawUpg.dragonflySpeedLevel, defaultUpgrades.dragonflySpeedLevel)
    ),
    dragonflyAgilityLevel: Math.min(
      3,
      intNonNeg(rawUpg.dragonflyAgilityLevel, defaultUpgrades.dragonflyAgilityLevel)
    ),
    cloakLevel: Math.min(3, intNonNeg(rawUpg.cloakLevel, defaultUpgrades.cloakLevel)),
    cauldronLevel: Math.min(3, intNonNeg(rawUpg.cauldronLevel, defaultUpgrades.cauldronLevel)),
    cameraLensLevel: Math.min(
      3,
      intNonNeg(rawUpg.cameraLensLevel, defaultUpgrades.cameraLensLevel)
    ),
    cameraWideAngleLevel: Math.min(
      3,
      intNonNeg(rawUpg.cameraWideAngleLevel, defaultUpgrades.cameraWideAngleLevel)
    ),
    dragonflyDualCargo: Boolean(rawUpg.dragonflyDualCargo),
  };

  const defaultCons = createInitialConsumables();
  const rawCons = (src.consumables ?? {}) as Partial<SpecialConsumables>;
  const consumables: SpecialConsumables = {
    soundFlasks: Math.min(5, intNonNeg(rawCons.soundFlasks, defaultCons.soundFlasks)),
    fairySweets: Math.min(5, intNonNeg(rawCons.fairySweets, defaultCons.fairySweets)),
    sprintTonics: Math.min(5, intNonNeg(rawCons.sprintTonics, defaultCons.sprintTonics)),
    hotTeas: Math.min(4, intNonNeg(rawCons.hotTeas, defaultCons.hotTeas)),
    warmElixirs: Math.min(4, intNonNeg(rawCons.warmElixirs, defaultCons.warmElixirs)),
  };

  const hasRaincoat = Boolean(src.hasRaincoat);
  const wearingRaincoat = hasRaincoat && Boolean(src.wearingRaincoat);

  const defaultCold = createInitialColdExposureState();
  const rawCold = (src.coldState ?? {}) as Partial<ColdExposureState>;
  const coldState: ColdExposureState = {
    exposure: Math.min(
      COLD_EXPOSURE_THRESHOLD,
      finiteNonNeg(rawCold.exposure, defaultCold.exposure)
    ),
    pendingCold: Boolean(rawCold.pendingCold),
    hasCold: Boolean(rawCold.hasCold),
  };

  const rawDeliveries = Array.isArray(src.deliveries) ? src.deliveries : [];
  const defaultOrders = createOrdersForDay(day, completedDeliveriesCount + 1);
  const deliveries: DeliveryOrder[] =
    rawDeliveries.length > 0
      ? rawDeliveries.slice(0, 6).map((d, idx) => {
          const fallback = defaultOrders[idx % defaultOrders.length];
          const item = (typeof d === 'object' && d !== null ? d : {}) as Partial<DeliveryOrder>;
          return {
            id: typeof item.id === 'string' && item.id ? item.id : fallback.id,
            orderNumber: intNonNeg(item.orderNumber, fallback.orderNumber),
            townId: item.townId ?? fallback.townId,
            townName: typeof item.townName === 'string' ? item.townName : fallback.townName,
            recipient: typeof item.recipient === 'string' ? item.recipient : fallback.recipient,
            houseId: typeof item.houseId === 'string' ? item.houseId : fallback.houseId,
            houseLabel: typeof item.houseLabel === 'string' ? item.houseLabel : fallback.houseLabel,
            potionId: asPotionOrNull(item.potionId) ?? fallback.potionId,
            potionName:
              typeof item.potionName === 'string' ? item.potionName : fallback.potionName,
            recipeLabel:
              typeof item.recipeLabel === 'string' ? item.recipeLabel : fallback.recipeLabel,
            tag: item.tag ?? fallback.tag,
            x: typeof item.x === 'number' && Number.isFinite(item.x) ? item.x : fallback.x,
            z: typeof item.z === 'number' && Number.isFinite(item.z) ? item.z : fallback.z,
            delivered: Boolean(item.delivered),
          };
        })
      : defaultOrders;

  const activeContractOrderId =
    typeof src.activeContractOrderId === 'string' &&
    deliveries.some((d) => d.id === src.activeContractOrderId && !d.delivered)
      ? src.activeContractOrderId
      : null;

  const maxContracts = upgrades.dragonflyDualCargo ? 2 : 1;
  const rawActiveIds = Array.isArray(src.activeContractOrderIds)
    ? src.activeContractOrderIds
    : activeContractOrderId
    ? [activeContractOrderId]
    : [];
  const activeContractOrderIds = Array.from(
    new Set(
      rawActiveIds.filter(
        (id): id is string =>
          typeof id === 'string' && deliveries.some((d) => d.id === id && !d.delivered)
      )
    )
  ).slice(0, maxContracts);
  const resolvedPrimaryContractId = activeContractOrderIds[0] ?? activeContractOrderId ?? null;

  const rawCarriedParcels = Array.isArray(src.carriedParcels) ? src.carriedParcels : [];
  const carriedParcels: CarriedParcel[] = [];
  for (const rawP of rawCarriedParcels) {
    if (carriedParcels.length >= maxContracts) break;
    if (typeof rawP !== 'object' || rawP === null) continue;
    const p = rawP as Partial<CarriedParcel>;
    if (typeof p.orderId !== 'string') continue;
    const matchingOrder = deliveries.find((d) => d.id === p.orderId && !d.delivered);
    if (!matchingOrder) continue;
    if (carriedParcels.some((existing) => existing.orderId === p.orderId)) continue;
    const slot: 'hand' | 'rack' =
      p.slot === 'rack' && upgrades.dragonflyDualCargo && carriedParcels.some((e) => e.slot === 'hand')
        ? 'rack'
        : carriedParcels.some((e) => e.slot === 'hand')
        ? 'rack'
        : 'hand';
    carriedParcels.push({
      orderId: matchingOrder.id,
      townId: matchingOrder.townId,
      townName: matchingOrder.townName,
      recipient: matchingOrder.recipient,
      houseId: matchingOrder.houseId,
      houseLabel: matchingOrder.houseLabel,
      potionId: matchingOrder.potionId,
      potionName: matchingOrder.potionName,
      reinforced: Boolean(p.reinforced),
      slot,
    });
  }
  const maxOrderNum = deliveries.reduce((m, d) => Math.max(m, d.orderNumber), 0);
  const nextOrderSequence = Math.max(
    maxOrderNum + 1,
    completedDeliveriesCount + 1,
    intNonNeg(src.nextOrderSequence, maxOrderNum + 1)
  );

  const rawShelf = Array.isArray(src.shelfSlots) ? src.shelfSlots : createEmptyShelfSlots();
  const shelfSlots: (PotionId | null)[] = Array.from({ length: SHELF_SLOT_COUNT }, (_, idx) =>
    asPotionOrNull(rawShelf[idx])
  );

  const defaultBeds = createInitialGardenBeds();
  const rawBeds = Array.isArray(src.gardenBeds) ? src.gardenBeds : [];
  const gardenBeds: GardenBedStatus[] = defaultBeds.map((fb, idx) => {
    const b = (typeof rawBeds[idx] === 'object' && rawBeds[idx] !== null
      ? rawBeds[idx]
      : {}) as Partial<GardenBedStatus>;
    return {
      id: typeof b.id === 'string' && b.id ? b.id : fb.id,
      stage: b.stage ?? fb.stage,
      ingredientId: b.ingredientId ?? null,
      watered: Boolean(b.watered),
      nightsRemaining: intNonNeg(b.nightsRemaining, fb.nightsRemaining),
    };
  });

  const rawSettings = (src.settings ?? {}) as Partial<GameSettings>;
  const settings: GameSettings = {
    headBobEnabled: rawSettings.headBobEnabled !== false,
    ps1JitterEnabled: rawSettings.ps1JitterEnabled !== false,
    muted: Boolean(rawSettings.muted),
    masterVolume: clampVolumeUnit(
      rawSettings.masterVolume,
      DEFAULT_AUDIO_VOLUME_SETTINGS.masterVolume
    ),
    sfxVolume: clampVolumeUnit(rawSettings.sfxVolume, DEFAULT_AUDIO_VOLUME_SETTINGS.sfxVolume),
    ambienceVolume: clampVolumeUnit(
      rawSettings.ambienceVolume,
      DEFAULT_AUDIO_VOLUME_SETTINGS.ambienceVolume
    ),
    voicesVolume: clampVolumeUnit(
      rawSettings.voicesVolume,
      DEFAULT_AUDIO_VOLUME_SETTINGS.voicesVolume
    ),
    difficulty: isValidDifficultyId(rawSettings.difficulty) ? rawSettings.difficulty : 'normal',
    inputModePreference:
      rawSettings.inputModePreference &&
      INPUT_MODE_ORDER.includes(rawSettings.inputModePreference as InputModePreference)
        ? (rawSettings.inputModePreference as InputModePreference)
        : 'auto',
  };

  return {
    day,
    hourFloat:
      typeof src.hourFloat === 'number' && Number.isFinite(src.hourFloat)
        ? Math.max(0, Math.min(24, src.hourFloat))
        : START_HOUR,
    score,
    bestScore,
    barkCoins,
    upgrades,
    consumables,
    oilFlasks: Math.min(10, intNonNeg(src.oilFlasks, 2)),
    potionsCarried: Math.min(20, intNonNeg(src.potionsCarried, 1)),
    hasWateringCan: Boolean(src.hasWateringCan),
    hasRaincoat,
    wearingRaincoat,
    coldState,
    sneezeCooldown: finiteNonNeg(src.sneezeCooldown, 0),
    emptyFlasks: Math.min(20, intNonNeg(src.emptyFlasks, 0)),
    completedDeliveriesCount,
    tutorialCompleted: Boolean(src.tutorialCompleted),
    tutorialReturnedToCabin: Boolean(src.tutorialReturnedToCabin),
    activeContractOrderId: resolvedPrimaryContractId,
    activeContractOrderIds,
    carriedParcels,
    nextOrderSequence,
    deliveries,
    ingredients: clampRecordNumbers(src.ingredients, createEmptyIngredients()),
    seeds: clampRecordNumbers(src.seeds, createEmptySeeds()),
    craftedPotions: clampRecordNumbers(src.craftedPotions, createEmptyPotions()),
    shelfSlots,
    packedBoxes: clampRecordNumbers(src.packedBoxes, createEmptyPackedBoxes()),
    gardenBeds,
    cauldronIngredients: Array.isArray(src.cauldronIngredients)
      ? (src.cauldronIngredients.slice(0, 3) as IngredientId[])
      : [],
    discoveredIngredients: Array.isArray(src.discoveredIngredients)
      ? (src.discoveredIngredients.slice(0, 16) as IngredientId[])
      : [],
    discoveredRecipes: Array.isArray(src.discoveredRecipes)
      ? (src.discoveredRecipes.slice(0, 16) as RecipeId[])
      : [],
    packingBenchPotionId: asPotionOrNull(src.packingBenchPotionId),
    cabinOilCharges: Math.min(
      MAX_CABIN_OIL_CHARGES,
      intNonNeg(src.cabinOilCharges, MAX_CABIN_OIL_CHARGES)
    ),
    carryingPurchasedOilBarrel: Boolean(src.carryingPurchasedOilBarrel),
    settings,
    bestiary: {
      unlocked: Boolean(src.bestiary?.unlocked),
      discoveredIds: Array.isArray(src.bestiary?.discoveredIds)
        ? Array.from(
            new Set(src.bestiary.discoveredIds.filter((id): id is BestiaryEntryId => isValidBestiaryEntryId(id)))
          ).slice(0, 64)
        : [],
      lastPage: clampBestiarySpread(src.bestiary?.lastPage ?? 0),
    },
  };
}

export interface FirestoreGameSavePayload {
  ownerId: string;
  schemaVersion: 1;
  day: number;
  score: number;
  bestScore: number;
  barkCoins: number;
  completedDeliveriesCount: number;
  hasCold: boolean;
  hasRaincoat: boolean;
  wearingRaincoat: boolean;
  snapshot: SerializableGameProgress;
}

export function buildFirestoreSavePayload(
  uid: string,
  progress: SerializableGameProgress
): FirestoreGameSavePayload {
  const clean = sanitizeSerializableProgress(progress) ?? progress;
  return {
    ownerId: uid,
    schemaVersion: 1,
    day: Math.max(1, Math.floor(clean.day)),
    score: Math.max(0, clean.score),
    bestScore: Math.max(clean.score, clean.bestScore),
    barkCoins: Math.max(0, clean.barkCoins),
    completedDeliveriesCount: Math.max(0, Math.floor(clean.completedDeliveriesCount)),
    hasCold: Boolean(clean.coldState.hasCold),
    hasRaincoat: Boolean(clean.hasRaincoat),
    wearingRaincoat: Boolean(clean.hasRaincoat && clean.wearingRaincoat),
    snapshot: clean,
  };
}

export function saveLocalProgressBackup(
  key: string,
  progress: SerializableGameProgress,
  storage?: StorageLike | null
): void {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return;
  try {
    target.setItem(key, JSON.stringify(progress));
  } catch {
    // ignore storage quota errors
  }
}

export function loadLocalProgressBackup(
  key: string,
  storage?: StorageLike | null
): SerializableGameProgress | null {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return null;
  try {
    const raw = target.getItem(key);
    if (!raw) return null;
    return sanitizeSerializableProgress(JSON.parse(raw));
  } catch {
    return null;
  }
}
