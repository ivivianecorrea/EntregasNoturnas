import type { AchievementAccountState, BadgeId } from './achievements';
import type { WakeCutsceneHudState } from './wakeCutscene';
export type TimePhase = 'Manhã' | 'Tarde' | 'Anoitecer' | 'Noite' | 'Madrugada';

export type LeftHandItem =
  | 'none'
  | 'parcel_box'
  | 'potion'
  | 'empty_flask'
  | 'ingredient'
  | 'watering_can';

export type ActiveOverlayScreen = 'none' | 'list' | 'map' | 'backpack';

export type LanternMode = 'strong' | 'low' | 'off';

export type WeatherKind = 'clear' | 'light_rain' | 'heavy_rain';

export type MonsterArchetype =
  | 'distant_silhouette'
  | 'peeking_gnome'
  | 'tall_big_eyes'
  | 'smooth_watcher'
  | 'shadow_puller'
  | 'moss_statue'
  | 'dew_tracker'
  | 'thorn_runner'
  | 'magpie_fairy'
  | 'spore_crawler'
  | 'drowned_reflection'
  | 'vine_hanged'
  | 'parcel_thief'
  | 'jumpscare_stalker';

export type TownId = 'mushroom_skylight' | 'mirror_bridge' | 'willow_root';

export type FaunaSpecies =
  | 'fox'
  | 'deer'
  | 'owl'
  | 'boar'
  | 'beetle'
  | 'frog'
  | 'rabbit'
  | 'squirrel';

export interface FaunaMapMarker {
  id: string;
  zoneId?: string;
  species: FaunaSpecies;
  label: string;
  dropLabel: string;
  x: number;
  z: number;
  active: boolean;
  onCooldown: boolean;
}

export type ShopId =
  | 'lantern_atelier'
  | 'pocket_warehouse'
  | 'flask_cork_shop'
  | 'map_stall'
  | 'travel_apothecary'
  | 'dragonfly_workshop';

export type GameMode = 'title' | 'playing' | 'paused' | 'gameover';

export type GameOutcome = 'none' | 'day_complete' | 'oil_depleted' | 'forest_lost';

export type PlantIngredientId = 'flor_orvalho' | 'cogumelo_vidro' | 'folha_cinza';

export type RareIngredientId =
  | 'esporo_dourado'
  | 'lagrima_espelho'
  | 'seiva_salgueiro';

export type IngredientId =
  | PlantIngredientId
  | 'oleo_luminoso'
  | 'resina'
  | RareIngredientId;

export type PotionId =
  | 'elixir_orvalho'
  | 'tonico_nevoa'
  | 'essencia_cinzas';

export type RecipeId =
  | PotionId
  | 'oleo_solar'
  | 'oleo_brasa'
  | 'oleo_cristalino'
  | 'oleo_cinzas'
  | 'cura_campestre'
  | 'frasco_suspiro'
  | 'tonico_agilidade';

export type OrderTag = 'frasco frágil' | 'entrega urgente' | 'receita pura' | 'selo noturno';

export type IngredientInventory = Record<IngredientId, number>;
export type PlantSeedInventory = Record<PlantIngredientId, number>;
export type PotionInventory = Record<PotionId, number>;
export type PackedBoxInventory = Record<TownId, number>;

export type PlantBedStage = 'empty' | 'planted_dry' | 'growing' | 'ready';

export interface GardenBedStatus {
  id: string;
  stage: PlantBedStage;
  ingredientId: PlantIngredientId | null;
  watered: boolean;
  nightsRemaining: number;
}

export interface DeliveryOrder {
  id: string;
  orderNumber: number;
  townId: TownId;
  townName: string;
  recipient: string;
  potionId: PotionId;
  potionName: string;
  recipeLabel: string;
  tag: OrderTag;
  x: number;
  z: number;
  delivered: boolean;
}

export interface PlayerUpgrades {
  lanternLevel: number; // Lampião Aprimorado: 0..3 (+raio de luz e duração de óleo)
  bagLevel: number; // Alforjes da Libélula: 0..3 (+capacidade máxima de ingredientes)
  fragileSeals: number; // Loja de Frascos e Rolhas: lacres resistentes acumuláveis
  mapShortcutsUnlocked: boolean; // Banca de Mapas: marca atalhos no mapa e bosque
  dragonflySpeedLevel: number; // Arnês de Voo: 0..3 (+velocidade de voo da libélula)
  dragonflyAgilityLevel: number; // Arnês de Voo: 0..3 (+agilidade de pouso/decolagem)
  cloakLevel: number; // Capa Reforçada: 0..3 (+vitalidade máxima)
  cauldronLevel: number; // Caldeirão de Cobre: 0..3 (-tempo de preparo e chance de frasco extra)
}

export interface SpecialConsumables {
  soundFlasks: number; // Frasco de Suspiro/Som [G]
  fairySweets: number; // Doces para distrair Fadas-Gralha [T]
  sprintTonics: number; // Tônico de Corrida [X]
  hotTeas: number; // Chá Quente [H]
}

export interface AabbCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
  minY?: number;
}

export type InteractableKind =
  | 'plant_bed'
  | 'wild_plant'
  | 'watering_can'
  | 'critter'
  | 'order_board'
  | 'cauldron'
  | 'empty_flask_basket'
  | 'packing_station'
  | 'oil_barrel'
  | 'bed'
  | 'dragonfly'
  | 'delivery_box'
  | 'shop_counter'
  | 'signpost'
  | 'dropped_parcel'
  | 'coat_rack'
  | 'lamp_cord'
  | 'window_curtain'
  | 'cabin_door';

export interface InteractableInfo {
  id: string;
  kind: InteractableKind;
  label: string;
  hint: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  ingredientId?: IngredientId;
  shopId?: ShopId;
  townId?: TownId;
}

export type DifficultyId = 'easy' | 'normal' | 'hard';

export type InputModePreference = 'auto' | 'pc' | 'touch';
export type ActiveControlMode = 'pc' | 'touch';

export interface AudioVolumeSettings {
  masterVolume: number;
  sfxVolume: number;
  ambienceVolume: number;
  voicesVolume: number;
}

export interface GameSettings extends AudioVolumeSettings {
  headBobEnabled: boolean;
  ps1JitterEnabled: boolean;
  muted: boolean;
  difficulty: DifficultyId;
  inputModePreference: InputModePreference;
}

export type ActiveStationModal =
  | 'none'
  | 'order_board'
  | 'plant_bed';

export type ActiveDialogue =
  | {
      kind: 'shop';
      shopId: ShopId;
      townName: string;
      shopName: string;
      keeperName: string;
      greeting: string;
    }
  | {
      kind: 'recipient';
      orderId: string;
      townName: string;
      recipientName: string;
      greeting: string;
      deliveredLine: string;
    };

export interface HudSnapshot {
  mode: GameMode;
  outcome: GameOutcome;
  activeStation: ActiveStationModal;
  activeBedId: string | null;
  activeDialogue: ActiveDialogue | null;
  activeOverlay: ActiveOverlayScreen;
  day: number;
  hourFloat: number;
  clockText: string;
  phase: TimePhase;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  lanternOil: number;
  maxLanternOil: number;
  lanternMode: LanternMode;
  lanternEmber: boolean;
  oilFlasks: number;
  potionsCarried: number;
  maxPotions: number;
  maxIngredients: number;
  maxOilFlasks: number;
  barkCoins: number;
  upgrades: PlayerUpgrades;
  consumables: SpecialConsumables;
  sprintBoostTimer: number;
  ingredients: IngredientInventory;
  seeds: PlantSeedInventory;
  craftedPotions: PotionInventory;
  shelfPotions: PotionInventory;
  packedBoxes: PackedBoxInventory;
  activeParcelTownId: TownId | null;
  hasWateringCan: boolean;
  hasRaincoat: boolean;
  wearingRaincoat: boolean;
  hasCold: boolean;
  pendingCold: boolean;
  rainExposure: number;
  sneezeAnimActive: boolean;
  sneezeAnimId: number;
  gardenBeds: GardenBedStatus[];
  leftHandItem: LeftHandItem;
  equippedPotionId: PotionId | null;
  equippedIngredientId: IngredientId | null;
  holdingEmptyFlask: boolean;
  holdingWateringCan: boolean;
  backpackOpen: boolean;
  backpackEmpty: boolean;
  backpackHoveredItem: {
    name: string;
    count: number;
    screenX: number;
    screenY: number;
  } | null;
  cauldronIngredients: IngredientId[];
  cauldronState: 'empty' | 'brewing' | 'ready' | 'spoiled';
  cauldronReadyPotionId: PotionId | null;
  packingBenchPotionId: PotionId | null;
  cabinOilCharges: number;
  maxCabinOilCharges: number;
  carryingPurchasedOilBarrel: boolean;
  isCarryingBox: boolean;
  isMounted: boolean;
  isRidingDragonfly: boolean;
  isPointerLocked: boolean;
  nightEscalation: number;
  weatherState: WeatherKind;
  rainIntensity: number;
  soakedIntensity: number;
  isBeingDragged: boolean;
  dragIntensity: number;
  struggleProgress: number;
  dragMonsterName: string | null;
  inCrossroadsFog: boolean;
  onSafeShortcut: boolean;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  altitude: number;
  completedDeliveriesCount: number;
  currentDeliveryNumber: number;
  tutorialCompleted: boolean;
  tutorialReturnedToCabin: boolean;
  tutorialRewardGranted: boolean;
  activeContractOrderId: string | null;
  deliveries: DeliveryOrder[];
  faunaMarkers: FaunaMapMarker[];
  activePrompt: { label: string; hint: string; available: boolean } | null;
  toastMessage: string | null;
  healAnimActive: boolean;
  healAnimId: number;
  settings: GameSettings;
  activeControlMode: ActiveControlMode;
  score: number;
  bestScore: number;
  achievements: AchievementAccountState;
  recentBadgeUnlock: {
    id: BadgeId;
    title: string;
    accentHex: string;
    unlockSeq: number;
  } | null;
  wakeCutscene: WakeCutsceneHudState;
  jumpscare: {
    active: boolean;
    seq: number;
    progress: number;
    phraseCount: number;
  };
}
