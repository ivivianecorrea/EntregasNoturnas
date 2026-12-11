import * as THREE from 'three';
import {
  abandonOrderContract,
  canStartHealPotion,
  countShelfPotions,
  createEmptyIngredients,
  createEmptyPackedBoxes,
  createEmptyPotions,
  createEmptySeeds,
  createEmptyShelfSlots,
  createOrdersForDay,
  createOrdersPreservingActiveContracts,
  derivePackedBoxesFromParcels,
  evaluateCauldronMix,
  findFirstEmptyShelfSlot,
  getOrderBoardVisibleSlots,
  getPackedBoxLabel,
  HEAL_ANIM_DURATION,
  INGREDIENT_NAMES,
  MAX_CAULDRON_INGREDIENTS,
  packOrderIntoCarriedParcels,
  placePotionInShelfSlot,
  POTION_NAMES,
  replenishDeliveredOrderSlot,
  selectOrderContracts,
  stepHealingPotionAnim,
  swapCarriedParcelSlots,
  takePotionFromShelfSlot,
  TUTORIAL_COMPLETION_COIN_REWARD,
} from './alchemy';
import { detectFootstepSurface, GameAudio } from './audio';
import {
  BESTIARY_ENTRY_BY_ID,
  BESTIARY_TOTAL_ENTRIES,
  BESTIARY_TOTAL_SPREADS,
  buildFallbackBestiaryPortraitDataUrl,
  clampBestiarySpread,
  clampCameraZoom,
  ensureBestiaryPixelFontLoaded,
  evaluateCameraShotTargets,
  getBestiaryEntryForSpread,
  getCameraFovForZoom,
  getCameraZoomBounds,
  loadBestiaryPhotosCache,
  loadScenicPolaroidsCache,
  MAX_SCENIC_POLAROID_PHOTOS,
  registerBestiaryPhotoSubjects,
  saveBestiaryPhotosCache,
  saveScenicPolaroidsCache,
  selectBestiaryCaptureTargets,
  stepCameraZoom,
  type BestiaryEntryId,
  type CameraSubjectCandidate,
  type ScenicPolaroidPhoto,
} from './bestiary';
import { syncTownRecipientsForDay } from './townBuilder';
import { scareFaunaOnSneeze, updateForestFaunaAnimations } from './faunaBuilder';
import {
  CAMPFIRE_COUNT,
  CAMPFIRE_INTERACT_IMMUNITY_DURATION,
  pickCampfireIndicesForNight,
  stepCampfireProximityWarmth,
} from './campfires';
import {
  advanceGardenBedNight,
  createInitialGardenBeds,
  harvestGardenBed,
  interactWateringCanSpot,
  plantSeedInBed,
  waterGardenBed,
} from './garden';
import {
  clampOffRoadMonsterSpawn,
  computeForwardMonsterSpawn,
  computeNightEscalation,
  computeSignLanternRevealTarget,
  generateOffRoadEncounterPlan,
  generateRouteEncounterPlan,
  getEncounterZoneMode,
  getLanternLightProfile,
  getMonsterSpeedMultiplier,
  getNearestTownSector,
  getReactionTimeMultiplier,
  isInCrossroadsFog,
  nextLanternMode,
  ROUTE_EXCLUSIVE_MONSTER,
  stepMonsterAI,
  stepSignRevealProgress,
  type OffRoadEncounterSlot,
  type RouteEncounterPlan,
  type RouteEncounterSlot,
} from './nightMonsters';
import {
  CABIN_CENTER,
  CAMERA_NEAR_PLANE,
  canSafelyDismount,
  computeMountedDragonflyPose,
  createCabinDoorCollider,
  createStaticColliders,
  floorHeightAt,
  groundHeightAt,
  PIER_CENTER,
  PLAYER_EYE_HEIGHT,
  PLAYER_MOUNT_EYE_HEIGHT,
  PLAYER_RADIUS,
  resolveHorizontalCollision,
  sanitizeMountedTakeoffState,
  stepPlayerMovement,
  syncCabinDoorCollider,
  WALK_SPEED,
  type PlayerBodyState,
} from './physics';
import {
  getPlayerRouteProgress,
  isPointInMirrorPuddle,
  MIRROR_PUDDLES,
  nearestRoadPoint,
  sampleRoutePoint,
  SHORTCUT_TRAIL_POINTS,
} from './routes';
import { computePs1InternalSize } from './ps1Config';
import {
  createPs1MaterialSet,
  createPs1PostPass,
  createPs1Uniforms,
  PS1_WORLD_LIGHT_COUNT,
} from './ps1Materials';
import { DIFFICULTY_PROFILES, isValidDifficultyId } from './difficulty';
import {
  advanceGameHour,
  computeAtmosphere,
  computeBedTransition,
  computeCabinLightingProfile,
  computeCelestialSkyPositions,
  formatClock,
  GAME_HOURS_PER_SECOND,
  isDragonflyFlightWindow,
  isNightPeriod,
  START_HOUR,
} from './timeCycle';
import {
  computeDeliveryReward,
  createInitialConsumables,
  createInitialUpgrades,
  getCauldronExtraBottleChance,
  getDragonflyFlightModifiers,
  getLanternDrainMultiplier,
  getMaxActiveParcels,
  getMaxHealthForUpgrade,
  getMaxIngredientStockForUpgrade,
  getMaxLanternOilForUpgrade,
  getMaxOilFlasksForUpgrade,
  getMaxPotionsForUpgrade,
  getRecipientDialogue,
  hasFragileProtection,
  MAX_CABIN_OIL_CHARGES,
  MAX_OIL_FLASKS,
  purchaseShopOffer,
  SHOP_CATALOG,
  TOWN_METADATA,
} from './townCatalog';
import { getDeliverySpotById } from './townLayout';
import {
  detectInitialControlMode,
  INPUT_MODE_ORDER,
  nextInputModePreference,
  resolveActiveControlMode,
} from './inputMode';
import type {
  AabbCollider,
  ActiveControlMode,
  ActiveDialogue,
  ActiveOverlayScreen,
  ActiveStationModal,
  AudioVolumeSettings,
  BestiarySpreadScreenBounds,
  CarriedParcel,
  DeliveryOrder,
  DifficultyId,
  GameMode,
  GameOutcome,
  GameSettings,
  GardenBedStatus,
  HudSnapshot,
  IngredientId,
  InputModePreference,
  InteractableInfo,
  LanternMode,
  LeftHandItem,
  PackedBoxInventory,
  PlantIngredientId,
  PlantSeedInventory,
  PotionId,
  RecipeId,
  ShopId,
  TownId,
} from './types';
import type { AudioCategory } from './audio';
import {
  computeBackpackSlotLayout,
  createBackpack3DRig,
  getBackpackBaseSampleOffsets,
  resolveBackpackSurfaceY,
  type BackpackItemEntry,
} from './backpack3d';
import { createViewmodelRig } from './viewmodel';
import {
  COLD_STAMINA_REGEN_MULT,
  COLD_WAKEUP_TOAST,
  COLD_WALK_SPEED_MULT,
  computeLightningFlashEnvelope,
  computeRainExposureModifiers,
  createInitialColdExposureState,
  createInitialWeatherState,
  interactRaincoatRack,
  loadPersistedColdState,
  loadPersistedRaincoatState,
  resolveDayTransitionCold,
  rollNextSneezeDelay,
  savePersistedColdState,
  savePersistedRaincoatState,
  stepRainColdExposure,
  stepWeatherDirector,
  writeLightningBoltSegments,
  type ColdExposureState,
  type WeatherState,
} from './weather';
import {
  DEFAULT_AUDIO_VOLUME_SETTINGS,
  sanitizeSerializableProgress,
  type SerializableGameProgress,
} from './saveData';
import {
  createInitialAchievementState,
  evaluateAchievementUnlocks,
  sanitizeAchievementState,
  type AchievementAccountState,
  type AchievementStats,
} from './achievements';
import {
  createInactiveWakeCutsceneHud,
  createInitialWakeCutsceneState,
  evaluateWakeCutscenePose,
  stepWakeCutscene,
  WAKE_STAND_POS,
  type WakeCutsceneHudState,
  type WakeCutsceneState,
} from './wakeCutscene';
import { animateNightMonsterVisual } from './monsterBuilder';
import { buildWorld } from './worldBuilder';

const BEST_SCORE_KEY = 'vespera_best_score_v1';
const DIFFICULTY_KEY = 'vespera_difficulty_v1';
const INPUT_MODE_KEY = 'vespera_input_mode_v1';
const AUDIO_SETTINGS_KEY = 'vespera_audio_settings_v1';
const WATERING_ANIM_DURATION = 0.95;
const SNEEZE_ANIM_DURATION = 0.58;
const BACKPACK_OPEN_DURATION = 0.40;
const BACKPACK_CLOSE_DURATION = 0.36;
const STUDY_PICKUP_ANIM_DURATION = 1.6;
const POLAROID_DEVELOP_ANIM_DURATION = 2.4;
const BESTIARY_COVER_OPEN_DURATION = 0.34;
const BESTIARY_COVER_CLOSE_DURATION = 0.28;
const BESTIARY_PAGE_FLIP_DURATION = 0.24;
const WARM_ELIXIR_DURATION = 120;

export function computeRaincoatReminderMessage(input: {
  rainIntensity: number;
  inCabin: boolean;
  wearingRaincoat: boolean;
  hasRaincoat: boolean;
  isTouchControl: boolean;
  cooldownRemaining: number;
}): { message: string | null; resetCooldown: boolean } {
  if (input.inCabin || input.rainIntensity < 0.25 || input.wearingRaincoat) {
    return {
      message: null,
      resetCooldown: input.inCabin || input.rainIntensity < 0.15 || input.wearingRaincoat,
    };
  }
  if (input.cooldownRemaining > 0) {
    return { message: null, resetCooldown: false };
  }
  if (input.hasRaincoat) {
    return {
      message: 'Está chovendo! A chuva fria reduz sua energia sem proteção.',
      resetCooldown: false,
    };
  }
  return {
    message:
      'Está chovendo! Pegue a capa de chuva amarela no cabideiro da cabana para evitar resfriado.',
    resetCooldown: false,
  };
}

function detectSoftwareGl(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class VesperaEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private renderer: THREE.WebGLRenderer;
  private ps1RenderTarget: THREE.WebGLRenderTarget;
  private ps1PostPass = createPs1PostPass();
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private audio = new GameAudio();

  private ps1Uniforms = createPs1Uniforms();
  private materials = createPs1MaterialSet(this.ps1Uniforms);
  private world = buildWorld(this.materials);
  private backpackRig = createBackpack3DRig(this.ps1Uniforms);
  private viewmodel = createViewmodelRig();

  private fog: THREE.Fog;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private playerLanternLight: THREE.PointLight;

  // Pooled chimney smoke particle buffer (fireflies are rendered via world.firefliesPoints)
  private particleCount = 30;
  private particlePositions = new Float32Array(30 * 3);
  private particleVelocities = new Float32Array(30 * 3);
  private particleAges = new Float32Array(30);
  private particlePoints: THREE.Points;
  private particleGeo: THREE.BufferGeometry;
  private particleMat: THREE.PointsMaterial;

  // Dynamic night-flight weather: pooled rain streaks & 3D jagged lightning bolt
  private weatherState: WeatherState = createInitialWeatherState();
  private readonly rainCount = 420;
  private rainDropWorldPos = new Float32Array(420 * 3);
  private rainDropSpeedScale = new Float32Array(420);
  private rainLinePositions = new Float32Array(420 * 2 * 3);
  private rainGeo: THREE.BufferGeometry;
  private rainMat: THREE.LineBasicMaterial;
  private rainLines: THREE.LineSegments;
  private readonly maxBoltSegments = 48;
  private boltPositions = new Float32Array(48 * 2 * 3);
  private boltGeo: THREE.BufferGeometry;
  private boltMat: THREE.LineBasicMaterial;
  private boltLines: THREE.LineSegments;
  private lightningTimer = 0;
  private lightningDuration = 0.45;
  private lightningPeak = 0;
  private lightningKind: 'distant' | 'near' = 'distant';
  private activeLightningFlash = 0;
  private readonly lightningDir = new THREE.Vector3(0.4, 0.65, -0.6);
  private readonly _flashColor = new THREE.Color();
  private pendingThunder: Array<{
    delay: number;
    kind: 'distant' | 'near';
    pan: number;
    x: number;
    y: number;
    z: number;
  }> = [];

  private encounterPlan: RouteEncounterPlan = generateRouteEncounterPlan(1);
  private offRoadEncounterPlan: OffRoadEncounterSlot[] = generateOffRoadEncounterPlan(1);
  private offRoadTravelDist = 0;
  private lastMonsterTrackPos: { x: number; z: number } | null = null;
  private activeEncounter: {
    slot: RouteEncounterSlot;
    monsterIdx: number;
    timeActive: number;
  } | null = null;
  private isBeingDragged = false;
  private dragIntensity = 0;
  private activeDragStruggle = 0;
  private activeDragMonsterName: string | null = null;
  private droppedBoxTownId: TownId | null = null;
  private droppedParcel: CarriedParcel | null = null;
  private thiefStolenTownId: TownId | null = null;
  private stolenParcel: CarriedParcel | null = null;
  private traversalLeg: 'cabin' | 'outbound' | 'town' | 'inbound' = 'cabin';
  private jumpscareTimer = 0;
  private readonly jumpscareDuration = 2.65;
  private jumpscareSeq = 0;
  private jumpscarePendingDeath = false;
  private wakeCutsceneToastOverride: string | null = null;

  private cabinDoorCollider = createCabinDoorCollider();
  private campfireColliders: AabbCollider[] = Array.from({ length: CAMPFIRE_COUNT }, () => ({
    minX: 0,
    maxX: 0,
    minZ: 0,
    maxZ: 0,
    maxY: 1.5,
  }));
  private colliders = [
    ...createStaticColliders(),
    ...this.world.treeColliders,
    ...this.campfireColliders,
    this.cabinDoorCollider,
  ];
  private mode: GameMode = 'title';
  private outcome: GameOutcome = 'none';
  private wakeCutscene: WakeCutsceneState = createInitialWakeCutsceneState();
  private wakeCutsceneHud: WakeCutsceneHudState = createInactiveWakeCutsceneHud();
  private activeStation: ActiveStationModal = 'none';
  private activeBedId: string | null = null;
  private activeOrderBoardOrderId: string | null = null;
  private activeOrderBoardSlotIndex: number | null = null;
  private highlightedOrderBoardSlot: number | null = null;
  private activeOrderBoardTarget: { slotIndex: number; orderId: string | null } | null = null;
  private orderBoardFocusPhase: 'idle' | 'zooming_in' | 'reading' | 'zooming_out' = 'idle';
  private orderBoardZoomProgress = 0;
  private readonly orderBoardBaseCamPos = new THREE.Vector3();
  private readonly orderBoardBaseCamQuat = new THREE.Quaternion();
  private readonly orderBoardTargetCamPos = new THREE.Vector3();
  private readonly orderBoardTargetCamQuat = new THREE.Quaternion();
  private readonly _slipWorldPos = new THREE.Vector3();
  private readonly _slipWorldQuat = new THREE.Quaternion();
  private readonly _slipNormal = new THREE.Vector3();
  private readonly _slipLookMat = new THREE.Matrix4();
  private readonly _camUp = new THREE.Vector3(0, 1, 0);
  private lastSyncedBoardNight: boolean | null = null;
  private activeDialogue: ActiveDialogue | null = null;
  private activeOverlay: ActiveOverlayScreen = 'none';
  private day = 1;
  private hourFloat = START_HOUR;
  private health = 100;
  private maxHealth = 100;
  private stamina = 100;
  private maxStamina = 100;
  private lanternOil = 100;
  private maxLanternOil = 100;
  private lanternMode: LanternMode = 'off';
  private oilFlasks = 2;
  private emberAnnounced = false;
  private potionsCarried = 1;
  private maxPotions = 4;
  private maxIngredients = 18;
  private maxOilFlasks = MAX_OIL_FLASKS;
  private barkCoins = 35;
  private upgrades = createInitialUpgrades();
  private consumables = createInitialConsumables();
  private sprintBoostTimer = 0;
  private coldImmunityTimer = 0;
  private activeCampfireIndices: number[] = pickCampfireIndicesForNight();
  private campfirePositions: Array<{ x: number; y: number; z: number }> = [];
  private nearCampfireWarmth = false;
  private campfireToastCooldown = 0;
  private prevNightPeriodForCampfires = false;
  private healAnimTimer = 0;
  private healAnimId = 0;
  private ingredients = createEmptyIngredients();
  private seeds: PlantSeedInventory = createEmptySeeds();
  private craftedPotions = createEmptyPotions();
  private shelfSlots: (PotionId | null)[] = createEmptyShelfSlots();
  private packedBoxes: PackedBoxInventory = createEmptyPackedBoxes();
  private activeParcelTownId: TownId | null = null;
  private takeoffGraceTimer = 0;
  private fragileBreakCooldown = 0;
  private ceilingToastCooldown = 0;
  private dragonflyBankAngle = 0;
  private dragonflyParkBaseY = this.world.dragonflyRestPos.y;
  private hasWateringCan = false;
  private hasBestiaryKit = false;
  private bestiaryDiscoveredIds: BestiaryEntryId[] = [];
  private bestiaryLastSpread = 0;
  private bestiaryBookPhase: 'closed' | 'opening' | 'open' | 'closing' = 'closed';
  private bestiaryBookOpenProgress = 0;
  private bestiaryPendingCloseUnequip = false;
  private bestiaryFlipProgress = 0;
  private bestiaryFlipDirection = 1;
  private polaroidViewfinderActive = false;
  private polaroidZoom = 1.0;
  private polaroidFlashAlpha = 0;
  private polaroidDevelopTimer = 0;
  private pendingGalleryPinSync = false;
  private studyPickupAnimTimer = 0;
  private bestiaryAlertText: string | null = null;
  private bestiaryAlertTimer = 0;
  private bestiaryPhotos: Partial<Record<BestiaryEntryId, string>> = {};
  private bestiaryFallbackPhotoUrls: Partial<Record<BestiaryEntryId, string>> = {};
  private bestiaryPhotoImages: Partial<Record<BestiaryEntryId, HTMLCanvasElement | HTMLImageElement>> =
    {};
  private bestiaryPageBounds: BestiarySpreadScreenBounds | null = null;
  private scenicPolaroidPhotos: ScenicPolaroidPhoto[] = [];
  private photoCaptureRT: THREE.WebGLRenderTarget;
  private photoCapturePixels = new Uint8Array(112 * 96 * 4);
  private hasRaincoat = false;
  private wearingRaincoat = false;
  private soakedIntensity = 0;
  private coldState: ColdExposureState = createInitialColdExposureState();
  private sneezeCooldown = 0;
  private sneezeAnimTimer = 0;
  private sneezeAnimId = 0;
  private coldPersistTimer = 0;
  private wateringAnimTimer = 0;
  private gardenBeds: GardenBedStatus[] = createInitialGardenBeds();
  private leftHandItem: LeftHandItem = 'none';
  private equippedPotionId: PotionId | null = null;
  private equippedIngredientId: IngredientId | null = null;
  private emptyFlasks = 0;
  private backpackPhase: 'closed' | 'opening' | 'open' | 'closing' = 'closed';
  private backpackAnimProgress = 0;
  private backpackBasePitch = 0;
  private backpackRestPos = new THREE.Vector3();
  private backpackYaw = 0;
  private backpackHoveredEntry: BackpackItemEntry | null = null;
  private backpackEntries: BackpackItemEntry[] = [];
  private backpackSelectionMode: 'pointer' | 'keyboard' = 'pointer';
  private backpackEmpty = true;
  private backpackMouseNdc = new THREE.Vector2(0, 0);
  private cauldronIngredients: IngredientId[] = [];
  private discoveredIngredients = new Set<IngredientId>();
  private discoveredRecipes = new Set<RecipeId>();
  private packingBenchPotionId: PotionId | null = null;
  private packingSealedFlashTimer = 0;
  private cabinOilCharges = MAX_CABIN_OIL_CHARGES;
  private carryingPurchasedOilBarrel = false;
  private completedDeliveriesCount = 0;
  private tutorialCompleted = false;
  private tutorialReturnedToCabin = false;
  private tutorialRewardGranted = false;
  private activeContractOrderId: string | null = null;
  private activeContractOrderIds: string[] = [];
  private carriedParcels: CarriedParcel[] = [];
  private nextOrderSequence = 4;
  private recentlyDeliveredSpots = new Set<string>();
  private deliveries: DeliveryOrder[] = createOrdersForDay(1, 1);
  private score = 0;
  private bestScore = 0;
  private dayStartSnapshot: {
    day: number;
    score: number;
    barkCoins: number;
    upgrades: ReturnType<typeof createInitialUpgrades>;
    consumables: ReturnType<typeof createInitialConsumables>;
    oilFlasks: number;
    potionsCarried: number;
    hasWateringCan: boolean;
    hasBestiaryKit?: boolean;
    bestiaryDiscoveredIds?: BestiaryEntryId[];
    bestiaryLastSpread?: number;
    hasRaincoat?: boolean;
    wearingRaincoat?: boolean;
    coldState?: ColdExposureState;
    sneezeCooldown?: number;
    emptyFlasks: number;
    completedDeliveriesCount: number;
    tutorialCompleted: boolean;
    tutorialReturnedToCabin: boolean;
    activeContractOrderId: string | null;
    activeContractOrderIds?: string[];
    carriedParcels?: CarriedParcel[];
    nextOrderSequence?: number;
    deliveries: DeliveryOrder[];
    ingredients: ReturnType<typeof createEmptyIngredients>;
    seeds: PlantSeedInventory;
    craftedPotions: ReturnType<typeof createEmptyPotions>;
    shelfSlots: (PotionId | null)[];
    packedBoxes: PackedBoxInventory;
    gardenBeds: GardenBedStatus[];
    cauldronIngredients: IngredientId[];
    discoveredIngredients: IngredientId[];
    discoveredRecipes: RecipeId[];
    packingBenchPotionId: PotionId | null;
    cabinOilCharges: number;
    carryingPurchasedOilBarrel: boolean;
  } | null = null;

  private raincoatReminderCooldown = 0;

  private settings: GameSettings = {
    headBobEnabled: true,
    ps1JitterEnabled: true,
    muted: false,
    masterVolume: DEFAULT_AUDIO_VOLUME_SETTINGS.masterVolume,
    sfxVolume: DEFAULT_AUDIO_VOLUME_SETTINGS.sfxVolume,
    ambienceVolume: DEFAULT_AUDIO_VOLUME_SETTINGS.ambienceVolume,
    voicesVolume: DEFAULT_AUDIO_VOLUME_SETTINGS.voicesVolume,
    difficulty: 'normal',
    inputModePreference: 'auto',
  };
  private detectedControlMode: ActiveControlMode = detectInitialControlMode();

  private body: PlayerBodyState = {
    x: 0.2,
    y: 0,
    z: -0.3,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI * 0.94,
    pitch: -0.04,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };

  private keysHeld = new Set<string>();
  private touchMoveForward = 0;
  private touchMoveStrafe = 0;
  private touchSprintActive = false;
  private touchJumpHeld = false;
  private touchDescendHeld = false;
  private activeLookTouchId: number | null = null;
  private lastLookTouchX = 0;
  private lastLookTouchY = 0;
  private lookTouchStartX = 0;
  private lookTouchStartY = 0;
  private lookTouchMoved = false;
  private lastTouchEventTime = -Infinity;
  private jumpJustPressed = false;
  private struggleJustPressed = false;
  private interactJustPressed = false;
  private useOilFlaskJustPressed = false;
  private useSoundFlaskJustPressed = false;
  private useSweetJustPressed = false;
  private useSprintTonicJustPressed = false;
  private useHotTeaJustPressed = false;
  private useWarmElixirJustPressed = false;
  private isPointerLocked = false;
  private isDraggingLook = false;
  private pendingYawDelta = 0;
  private pendingPitchDelta = 0;

  private frameId = 0;
  private disposed = false;
  private uiModalBlocked = false;
  private onProgressPersist: ((progress: SerializableGameProgress, immediate?: boolean) => void) | null = null;
  private onAchievementsPersist: ((state: AchievementAccountState, immediate?: boolean) => void) | null = null;
  private achievementState: AchievementAccountState = createInitialAchievementState();
  private recentBadgeUnlock: HudSnapshot['recentBadgeUnlock'] = null;
  private recentBadgeTimer = 0;
  private recentBadgeSeq = 0;
  private townVisitCheckTimer = 0;
  private lastTimestamp = 0;
  private elapsed = 0;
  private hudEmitTimer = 0;
  private lastStepDist = 0;
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private trauma = 0;
  private hitstopTimer = 0;
  private activePrompt: { label: string; hint: string; available: boolean } | null = null;
  private activeInteractable: InteractableInfo | null = null;
  private cabinLampOn = true;
  private cabinLampBrightness = 1;
  private highlightedShelfSlot: number | null = null;
  private activeShelfTarget: {
    kind: 'place' | 'take';
    slotIndex: number;
    potionId?: PotionId;
  } | null = null;

  private readonly raycaster = new THREE.Raycaster();
  private readonly groundRaycaster = new THREE.Raycaster();
  private readonly _ndcCenter = new THREE.Vector2(0, 0);
  private readonly _tapNdc = new THREE.Vector2();
  private readonly _v1 = new THREE.Vector3();
  private readonly _v2 = new THREE.Vector3();
  private readonly _forward = new THREE.Vector3();
  private readonly _sunDir = new THREE.Vector3();
  private readonly _groundRayOrigin = new THREE.Vector3();
  private readonly _downDir = new THREE.Vector3(0, -1, 0);

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void, autostart = false) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.isSoftwareGl = detectSoftwareGl();

    try {
      const savedBest = localStorage.getItem(BEST_SCORE_KEY);
      if (savedBest) this.bestScore = Number(savedBest) || 0;
      const savedDifficulty = localStorage.getItem(DIFFICULTY_KEY);
      if (isValidDifficultyId(savedDifficulty)) {
        this.settings.difficulty = savedDifficulty;
      }
      const savedInputMode = localStorage.getItem(INPUT_MODE_KEY) as InputModePreference | null;
      if (savedInputMode && INPUT_MODE_ORDER.includes(savedInputMode)) {
        this.settings.inputModePreference = savedInputMode;
      }
      const savedCold = loadPersistedColdState();
      if (savedCold) {
        this.coldState = {
          exposure: savedCold.exposure,
          pendingCold: savedCold.pendingCold,
          hasCold: savedCold.hasCold,
        };
        this.sneezeCooldown =
          savedCold.hasCold && savedCold.sneezeCooldown <= 0
            ? rollNextSneezeDelay()
            : savedCold.sneezeCooldown;
      }
      const savedRaincoat = loadPersistedRaincoatState();
      if (savedRaincoat) {
        this.hasRaincoat = savedRaincoat.hasRaincoat;
        this.wearingRaincoat = savedRaincoat.hasRaincoat && savedRaincoat.wearingRaincoat;
      }
      const savedAudio = localStorage.getItem(AUDIO_SETTINGS_KEY);
      if (savedAudio) {
        const parsed = JSON.parse(savedAudio) as Partial<AudioVolumeSettings & { muted: boolean }>;
        const clampVol = (v: unknown, fb: number) =>
          typeof v === 'number' && Number.isFinite(v)
            ? Math.max(0, Math.min(1, Math.round(v * 100) / 100))
            : fb;
        this.settings.muted = Boolean(parsed.muted);
        this.settings.masterVolume = clampVol(
          parsed.masterVolume,
          DEFAULT_AUDIO_VOLUME_SETTINGS.masterVolume
        );
        this.settings.sfxVolume = clampVol(parsed.sfxVolume, DEFAULT_AUDIO_VOLUME_SETTINGS.sfxVolume);
        this.settings.ambienceVolume = clampVol(
          parsed.ambienceVolume,
          DEFAULT_AUDIO_VOLUME_SETTINGS.ambienceVolume
        );
        this.settings.voicesVolume = clampVol(
          parsed.voicesVolume,
          DEFAULT_AUDIO_VOLUME_SETTINGS.voicesVolume
        );
        this.audio.setMuted(this.settings.muted);
        this.audio.setVolumeSettings({
          masterVolume: this.settings.masterVolume,
          sfxVolume: this.settings.sfxVolume,
          ambienceVolume: this.settings.ambienceVolume,
          voicesVolume: this.settings.voicesVolume,
        });
      }
    } catch {
      // ignore
    }

    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.renderer.autoClear = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = false;

    const canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.imageRendering = 'pixelated';
    canvas.style.touchAction = 'none';
    canvas.setAttribute('data-testid', 'game-canvas');
    this.container.appendChild(canvas);

    this.ps1RenderTarget = new THREE.WebGLRenderTarget(426, 240, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthBuffer: true,
      type: this.renderer.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType,
    });
    this.ps1PostPass.setInputTexture(this.ps1RenderTarget.texture);

    this.photoCaptureRT = new THREE.WebGLRenderTarget(112, 96, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthBuffer: true,
      type: THREE.UnsignedByteType,
    });
    this.bestiaryPhotos = loadBestiaryPhotosCache();
    this.scenicPolaroidPhotos = loadScenicPolaroidsCache();
    this.hydrateBestiaryPhotoImages();
    this.syncPhotoGalleryBoard();

    this.scene = new THREE.Scene();
    this.fog = new THREE.Fog(0x735b46, 15, 62);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(0x695443);

    this.camera = new THREE.PerspectiveCamera(70, 16 / 9, CAMERA_NEAR_PLANE, 165);
    this.camera.rotation.order = 'YXZ';

    this.hemiLight = new THREE.HemisphereLight(0xb8966e, 0x2f3b26, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffc673, 1.5);
    this.sunLight.position.set(18, 22, -16);
    this.sunLight.castShadow = false;
    this.scene.add(this.sunLight);

    this.playerLanternLight = new THREE.PointLight(0xff9a3d, 4.0, 26, 1.45);
    this.scene.add(this.playerLanternLight);

    this.scene.add(this.world.root);
    this.scene.add(this.backpackRig.root);

    this.particleGeo = new THREE.BufferGeometry();
    for (let i = 0; i < this.particleCount; i++) {
      this.respawnParticle(i, true);
    }
    this.particleGeo.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3));
    this.particleMat = new THREE.PointsMaterial({
      color: 0xa8a29e,
      size: 0.28,
      transparent: true,
      opacity: 0.45,
    });
    this.particlePoints = new THREE.Points(this.particleGeo, this.particleMat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);

    // Pooled PS1 rain streaks (LineSegments for 1 draw call)
    for (let i = 0; i < this.rainCount; i++) {
      const idx = i * 3;
      this.rainDropWorldPos[idx] = (Math.random() - 0.5) * 36;
      this.rainDropWorldPos[idx + 1] = (Math.random() - 0.5) * 24 + 4;
      this.rainDropWorldPos[idx + 2] = (Math.random() - 0.5) * 36;
      this.rainDropSpeedScale[i] = 0.84 + Math.random() * 0.34;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainLinePositions, 3));
    this.rainGeo.setDrawRange(0, 0);
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xaec8eb,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);

    // Pooled 3D jagged lightning bolt (fog: false so distant horizon bolts shine through night fog)
    this.boltGeo = new THREE.BufferGeometry();
    this.boltGeo.setAttribute('position', new THREE.BufferAttribute(this.boltPositions, 3));
    this.boltGeo.setDrawRange(0, 0);
    this.boltMat = new THREE.LineBasicMaterial({
      color: 0xe3f2ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    });
    this.boltLines = new THREE.LineSegments(this.boltGeo, this.boltMat);
    this.boltLines.frustumCulled = false;
    this.boltLines.visible = false;
    this.scene.add(this.boltLines);

    this.syncAllGardenVisuals();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.handleResize();
    this.bindEvents();

    if (autostart) {
      this.startNewGame();
    } else {
      this.setMode('title');
    }

    this.lastTimestamp = performance.now();
    this.loop(this.lastTimestamp);
  }

  private respawnParticle(i: number, randomAge = false) {
    const idx = i * 3;
    this.particlePositions[idx] = this.world.chimneySmokeOrigin.x + (Math.random() - 0.5) * 0.4;
    this.particlePositions[idx + 1] = this.world.chimneySmokeOrigin.y + (randomAge ? Math.random() * 4 : 0);
    this.particlePositions[idx + 2] = this.world.chimneySmokeOrigin.z + (Math.random() - 0.5) * 0.4;
    this.particleVelocities[idx] = (Math.random() - 0.5) * 0.35;
    this.particleVelocities[idx + 1] = 0.8 + Math.random() * 0.5;
    this.particleVelocities[idx + 2] = (Math.random() - 0.5) * 0.35;
    this.particleAges[i] = randomAge ? Math.random() * 4 : 0;
  }

  private syncAllGardenVisuals() {
    for (const bed of this.gardenBeds) {
      this.world.plantBeds.get(bed.id)?.syncVisual(bed);
    }
    this.world.wateringCanProp.visible = !this.hasWateringCan;
    this.world.syncRaincoatRack(!this.hasRaincoat);
    this.world.syncStudyDeskKit(!this.hasBestiaryKit);
  }

  private setMode(next: GameMode) {
    this.mode = next;
    document.body.dataset.state = next;
    if (next !== 'playing') {
      this.jumpscareTimer = 0;
      this.jumpscarePendingDeath = false;
      this.audio.stopJumpscareScreamCry();
      this.activeStation = 'none';
      this.activeBedId = null;
      this.activeOrderBoardOrderId = null;
      this.activeOrderBoardSlotIndex = null;
      this.highlightedOrderBoardSlot = null;
      this.activeOrderBoardTarget = null;
      this.orderBoardFocusPhase = 'idle';
      this.orderBoardZoomProgress = 0;
      this.activeDialogue = null;
      this.activeOverlay = 'none';
      this.closePolaroidViewfinder(false);
      this.snapCloseBackpack3D();
      this.keysHeld.clear();
      this.resetTouchInputs();
      this.isDraggingLook = false;
      this.audio.silenceDragonflyFlightAudio();
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
    this.emitHud();
  }

  public startNewGame() {
    this.day = 1;
    syncTownRecipientsForDay(this.world.townResidents, this.day);
    this.score = 0;
    this.oilFlasks = 2;
    this.barkCoins = 35;
    this.upgrades = createInitialUpgrades();
    this.consumables = createInitialConsumables();
    this.sprintBoostTimer = 0;
    this.coldImmunityTimer = 0;
    this.world.shortcutMarkersGroup.visible = false;
    this.ingredients = createEmptyIngredients();
    this.seeds = createEmptySeeds();
    this.craftedPotions = createEmptyPotions();
    this.shelfSlots = createEmptyShelfSlots();
    this.packedBoxes = createEmptyPackedBoxes();
    this.carriedParcels = [];
    this.activeContractOrderIds = [];
    this.activeContractOrderId = null;
    this.nextOrderSequence = 4;
    this.recentlyDeliveredSpots.clear();
    this.droppedParcel = null;
    this.stolenParcel = null;
    this.cauldronIngredients = [];
    this.discoveredIngredients = new Set<IngredientId>();
    this.discoveredRecipes = new Set<RecipeId>();
    this.packingBenchPotionId = null;
    this.packingSealedFlashTimer = 0;
    this.cabinOilCharges = MAX_CABIN_OIL_CHARGES;
    this.carryingPurchasedOilBarrel = false;
    this.hasWateringCan = false;
    this.hasBestiaryKit = false;
    this.bestiaryDiscoveredIds = [];
    this.bestiaryLastSpread = 0;
    this.bestiaryBookPhase = 'closed';
    this.bestiaryBookOpenProgress = 0;
    this.bestiaryPendingCloseUnequip = false;
    this.bestiaryFlipProgress = 0;
    this.polaroidViewfinderActive = false;
    this.polaroidZoom = 1.0;
    this.polaroidFlashAlpha = 0;
    this.polaroidDevelopTimer = 0;
    this.pendingGalleryPinSync = false;
    this.scenicPolaroidPhotos = [];
    saveScenicPolaroidsCache(this.scenicPolaroidPhotos);
    this.studyPickupAnimTimer = 0;
    this.bestiaryAlertText = null;
    this.bestiaryAlertTimer = 0;
    this.camera.fov = 70;
    this.camera.updateProjectionMatrix();
    this.hasRaincoat = false;
    this.wearingRaincoat = false;
    this.soakedIntensity = 0;
    this.coldState = createInitialColdExposureState();
    this.sneezeCooldown = 0;
    this.sneezeAnimTimer = 0;
    this.coldPersistTimer = 0;
    this.persistColdState();
    this.persistRaincoatState();
    this.emptyFlasks = 0;
    this.completedDeliveriesCount = 0;
    this.tutorialCompleted = false;
    this.tutorialReturnedToCabin = false;
    this.tutorialRewardGranted = false;
    this.gardenBeds = createInitialGardenBeds();
    this.cabinLampOn = true;
    this.cabinLampBrightness = 1;
    this.world.cabinDecor.setDoorOpenImmediate(false);
    syncCabinDoorCollider(this.cabinDoorCollider, 0);
    this.resetForNewDay(false, false);
    this.placeBodyBesideBed();
    this.captureDayStartSnapshot();
    this.startWakeCutscene();
    this.setMode('playing');
    this.audio.startAmbience();
    this.notifyProgressChanged(true);
  }

  public startNextDay() {
    this.cancelWakeCutscene();
    const gotTutorialReward = this.tutorialRewardGranted;
    this.tutorialRewardGranted = false;
    this.day += 1;
    syncTownRecipientsForDay(this.world.townResidents, this.day);
    const coldTransition = resolveDayTransitionCold(this.coldState);
    this.sneezeCooldown = coldTransition.hasCold ? rollNextSneezeDelay() : 0;
    this.sneezeAnimTimer = 0;
    this.persistColdState();
    this.persistRaincoatState();
    this.resetForNewDay(true, true);
    this.captureDayStartSnapshot();
    this.setMode('playing');
    this.notifyProgressChanged(true);
    const matured = this.maturedBedsToastCount;
    if (coldTransition.becameCold) {
      this.showToast(
        gotTutorialReward
          ? `+${TUTORIAL_COMPLETION_COIN_REWARD} moedas de recompensa! ${COLD_WAKEUP_TOAST}`
          : COLD_WAKEUP_TOAST
      );
    } else if (gotTutorialReward) {
      this.showToast(
        matured > 0
          ? `Tutorial concluído! +${TUTORIAL_COMPLETION_COIN_REWARD} moedas de casca de recompensa! (${matured} canteiro(s) cresceu(ram))`
          : `Tutorial concluído! Você ganhou +${TUTORIAL_COMPLETION_COIN_REWARD} moedas de casca de recompensa!`
      );
    } else if (coldTransition.recovered) {
      this.showToast(
        matured > 0
          ? `Dia ${this.day}: você acordou curado do resfriado! (${matured} canteiro(s) cresceu(ram))`
          : `Dia ${this.day}: uma boa noite de sono curou seu resfriado!`
      );
    } else if (this.activeContractOrderIds.length > 0) {
      this.showToast(
        matured > 0
          ? `Dia ${this.day}: ${matured} canteiro(s) cresceu(ram)! Seus contratos ativos aguardam o anoitecer.`
          : `Dia ${this.day}: seus contratos ativos continuam salvos e aguardam o anoitecer para entrega.`
      );
    } else {
      this.showToast(
        matured > 0
          ? `Dia ${this.day}: ${matured} canteiro(s) cresceu(ram)! Colete ingredientes até o anoitecer.`
          : `Dia ${this.day}: tarde tranquila na cabana — colete ingredientes até o anoitecer!`
      );
    }
  }

  public restartCurrentDay(options?: { playWakeCutscene?: boolean; deathRespawn?: boolean }) {
    this.cancelWakeCutscene();
    this.jumpscareTimer = 0;
    this.jumpscarePendingDeath = false;
    this.audio.stopJumpscareScreamCry();
    if (!this.dayStartSnapshot) {
      this.startNewGame();
      return;
    }
    const snap = this.dayStartSnapshot;
    this.day = snap.day;
    syncTownRecipientsForDay(this.world.townResidents, this.day);
    this.score = snap.score;
    this.barkCoins = snap.barkCoins;
    this.upgrades = { ...snap.upgrades };
    this.consumables = { ...snap.consumables };
    this.oilFlasks = snap.oilFlasks;
    this.potionsCarried = snap.potionsCarried;
    this.hasWateringCan = snap.hasWateringCan;
    this.hasBestiaryKit = Boolean(snap.hasBestiaryKit);
    this.bestiaryDiscoveredIds = snap.bestiaryDiscoveredIds
      ? [...snap.bestiaryDiscoveredIds]
      : [];
    this.bestiaryLastSpread = clampBestiarySpread(snap.bestiaryLastSpread ?? 0);
    this.hydrateBestiaryPhotoImages();
    this.hasRaincoat = Boolean(snap.hasRaincoat);
    this.wearingRaincoat = Boolean(snap.wearingRaincoat) && this.hasRaincoat;
    this.soakedIntensity = 0;
    this.coldState = snap.coldState
      ? { ...snap.coldState }
      : createInitialColdExposureState();
    this.sneezeCooldown =
      snap.sneezeCooldown ?? (this.coldState.hasCold ? rollNextSneezeDelay() : 0);
    this.sneezeAnimTimer = 0;
    this.persistColdState();
    this.persistRaincoatState();
    this.emptyFlasks = snap.emptyFlasks;
    this.completedDeliveriesCount = snap.completedDeliveriesCount;
    this.tutorialCompleted = snap.tutorialCompleted;
    this.tutorialReturnedToCabin = snap.tutorialReturnedToCabin;
    this.tutorialRewardGranted = false;
    this.activeContractOrderId = snap.activeContractOrderId;
    this.deliveries = snap.deliveries.map((d) => ({ ...d }));
    this.activeContractOrderIds = snap.activeContractOrderIds
      ? [...snap.activeContractOrderIds]
      : snap.activeContractOrderId
      ? [snap.activeContractOrderId]
      : [];
    this.carriedParcels = snap.carriedParcels
      ? snap.carriedParcels.map((p) => ({ ...p }))
      : [];
    this.nextOrderSequence = snap.nextOrderSequence ?? Math.max(4, this.completedDeliveriesCount + 4);
    this.ingredients = { ...snap.ingredients };
    this.seeds = { ...snap.seeds };
    this.craftedPotions = { ...snap.craftedPotions };
    this.shelfSlots = [...snap.shelfSlots];
    this.packedBoxes = { ...snap.packedBoxes };
    this.gardenBeds = snap.gardenBeds.map((b) => ({ ...b }));
    this.cauldronIngredients = [...snap.cauldronIngredients];
    this.discoveredIngredients = new Set<IngredientId>(snap.discoveredIngredients);
    this.discoveredRecipes = new Set<RecipeId>(snap.discoveredRecipes);
    this.packingBenchPotionId = snap.packingBenchPotionId;
    this.packingSealedFlashTimer = 0;
    this.cabinOilCharges = snap.cabinOilCharges;
    this.carryingPurchasedOilBarrel = snap.carryingPurchasedOilBarrel;
    this.resetForNewDay(false, this.activeContractOrderIds.length > 0);

    const playCutscene = Boolean(options?.playWakeCutscene || options?.deathRespawn);
    if (playCutscene) {
      this.placeBodyBesideBed();
      this.wakeCutsceneToastOverride = options?.deathRespawn
        ? `Você caiu na escuridão e acordou na cama — Dia ${this.day} reiniciado!`
        : `Dia ${this.day} reiniciado — recupere o fôlego na cabana!`;
      this.startWakeCutscene();
    }

    this.setMode('playing');
    this.audio.startAmbience();
    this.notifyProgressChanged(true);
    if (!playCutscene) {
      this.showToast(`Dia ${this.day} reiniciado — recupere o fôlego na cabana!`);
    }
  }

  private handlePlayerDeath() {
    this.jumpscareTimer = 0;
    this.jumpscarePendingDeath = false;
    this.audio.stopJumpscareScreamCry();
    this.trauma = 0;
    this.hitstopTimer = 0;
    this.restartCurrentDay({ playWakeCutscene: true, deathRespawn: true });
  }

  private captureDayStartSnapshot() {
    this.dayStartSnapshot = {
      day: this.day,
      score: this.score,
      barkCoins: this.barkCoins,
      upgrades: { ...this.upgrades },
      consumables: { ...this.consumables },
      oilFlasks: this.oilFlasks,
      potionsCarried: this.potionsCarried,
      hasWateringCan: this.hasWateringCan,
      hasBestiaryKit: this.hasBestiaryKit,
      bestiaryDiscoveredIds: [...this.bestiaryDiscoveredIds],
      bestiaryLastSpread: this.bestiaryLastSpread,
      hasRaincoat: this.hasRaincoat,
      wearingRaincoat: this.wearingRaincoat,
      coldState: { ...this.coldState },
      sneezeCooldown: this.sneezeCooldown,
      emptyFlasks: this.emptyFlasks,
      completedDeliveriesCount: this.completedDeliveriesCount,
      tutorialCompleted: this.tutorialCompleted,
      tutorialReturnedToCabin: this.tutorialReturnedToCabin,
      activeContractOrderId: this.activeContractOrderId,
      activeContractOrderIds: [...this.activeContractOrderIds],
      carriedParcels: this.carriedParcels.map((p) => ({ ...p })),
      nextOrderSequence: this.nextOrderSequence,
      deliveries: this.deliveries.map((d) => ({ ...d })),
      ingredients: { ...this.ingredients },
      seeds: { ...this.seeds },
      craftedPotions: { ...this.craftedPotions },
      shelfSlots: [...this.shelfSlots],
      packedBoxes: { ...this.packedBoxes },
      gardenBeds: this.gardenBeds.map((b) => ({ ...b })),
      cauldronIngredients: [...this.cauldronIngredients],
      discoveredIngredients: [...this.discoveredIngredients],
      discoveredRecipes: [...this.discoveredRecipes],
      packingBenchPotionId: this.packingBenchPotionId,
      cabinOilCharges: this.cabinOilCharges,
      carryingPurchasedOilBarrel: this.carryingPurchasedOilBarrel,
    };
  }

  private maturedBedsToastCount = 0;

  private resetForNewDay(advanceNightGrowth: boolean, preserveActiveContract = false) {
    this.outcome = 'none';
    this.activeStation = 'none';
    this.activeBedId = null;
    this.activeOrderBoardOrderId = null;
    this.activeOrderBoardSlotIndex = null;
    this.highlightedOrderBoardSlot = null;
    this.activeOrderBoardTarget = null;
    this.orderBoardFocusPhase = 'idle';
    this.orderBoardZoomProgress = 0;
    this.activeDialogue = null;
    this.activeOverlay = 'none';
    this.snapCloseBackpack3D();
    this.hourFloat = START_HOUR;
    this.maxHealth = getMaxHealthForUpgrade(this.upgrades);
    this.health = this.maxHealth;
    this.stamina = this.maxStamina;
    this.body.staminaExhausted = false;
    this.sprintBoostTimer = 0;
    this.coldImmunityTimer = 0;
    this.pendingThunder = [];
    this.healAnimTimer = 0;
    this.wateringAnimTimer = 0;
    this.maxLanternOil = getMaxLanternOilForUpgrade(this.upgrades);
    this.maxPotions = getMaxPotionsForUpgrade(this.upgrades);
    this.maxIngredients = getMaxIngredientStockForUpgrade(this.upgrades);
    this.maxOilFlasks = getMaxOilFlasksForUpgrade(this.upgrades);
    this.lanternOil = this.maxLanternOil;
    this.lanternMode = 'off';
    this.emberAnnounced = false;
    this.oilFlasks = Math.min(this.maxOilFlasks, Math.max(2, this.oilFlasks));
    this.potionsCarried = Math.min(this.maxPotions, Math.max(1, this.potionsCarried));
    this.highlightedShelfSlot = null;
    this.activeShelfTarget = null;
    this.world.syncPotionShelf(this.shelfSlots, null);
    this.leftHandItem = 'none';
    this.equippedPotionId = null;
    this.equippedIngredientId = null;
    this.emptyFlasks = 0;
    this.polaroidViewfinderActive = false;
    this.polaroidZoom = 1.0;
    this.polaroidFlashAlpha = 0;
    this.polaroidDevelopTimer = 0;
    this.studyPickupAnimTimer = 0;
    this.bestiaryBookPhase = 'closed';
    this.bestiaryBookOpenProgress = 0;
    this.bestiaryPendingCloseUnequip = false;
    this.bestiaryFlipProgress = 0;
    this.camera.fov = 70;
    this.camera.updateProjectionMatrix();
    this.packingSealedFlashTimer = 0;
    this.syncCauldronVisuals();
    this.syncRecipePoster();
    this.refreshBestiaryView();
    this.syncPhotoGalleryBoard();
    this.world.syncPackingCrate(this.packingBenchPotionId, false);
    this.world.oilLevelMesh.scale.y = Math.max(0.06, this.cabinOilCharges / MAX_CABIN_OIL_CHARGES);
    this.world.dragonflyOilBarrelGroup.visible = this.carryingPurchasedOilBarrel;
    this.activeParcelTownId = null;
    this.takeoffGraceTimer = 0;
    this.fragileBreakCooldown = 0;
    this.isBeingDragged = false;
    this.dragIntensity = 0;
    this.activeDragStruggle = 0;
    this.activeDragMonsterName = null;
    this.droppedBoxTownId = null;
    this.droppedParcel = null;
    this.thiefStolenTownId = null;
    this.stolenParcel = null;
    this.recentlyDeliveredSpots.clear();
    this.traversalLeg = 'cabin';
    this.jumpscareTimer = 0;
    this.jumpscarePendingDeath = false;
    this.audio.stopJumpscareScreamCry();
    this.world.droppedParcelGroup.visible = false;
    if (preserveActiveContract) {
      const legacyIds =
        this.activeContractOrderIds.length > 0
          ? this.activeContractOrderIds
          : this.activeContractOrderId
          ? [this.activeContractOrderId]
          : [];
      const rolled = createOrdersPreservingActiveContracts(
        this.day,
        this.completedDeliveriesCount,
        this.deliveries,
        legacyIds
      );
      this.activeContractOrderIds = rolled.activeContractOrderIds;
      this.activeContractOrderId = this.activeContractOrderIds[0] ?? null;
      this.deliveries = rolled.deliveries;
      this.nextOrderSequence = Math.max(this.nextOrderSequence, rolled.nextOrderSequence);
    } else {
      this.activeContractOrderIds = [];
      this.activeContractOrderId = null;
      this.carriedParcels = [];
      this.deliveries = createOrdersForDay(this.day, this.completedDeliveriesCount + 1);
      this.nextOrderSequence =
        Math.max(4, this.deliveries.reduce((m, d) => Math.max(m, d.orderNumber), 0) + 1);
    }
    this.syncOrderBoardVisual();
    this.world.shortcutMarkersGroup.visible = this.upgrades.mapShortcutsUnlocked;
    this.syncActiveParcelVisual();
    this.weatherState = createInitialWeatherState();
    this.pendingThunder = [];
    this.lightningTimer = 0;
    this.activeLightningFlash = 0;
    this.rainLines.visible = false;
    this.boltLines.visible = false;
    this.soakedIntensity = 0;
    this.raincoatReminderCooldown = 0;
    this.audio.updateRainAudio(0, false, false);

    this.maturedBedsToastCount = 0;
    if (advanceNightGrowth) {
      for (const bed of this.gardenBeds) {
        if (advanceGardenBedNight(bed)) {
          this.maturedBedsToastCount += 1;
        }
      }
    }
    this.syncAllGardenVisuals();

    this.world.wildPlants.forEach((wp) => {
      wp.harvested = false;
      wp.group.visible = true;
    });

    this.syncDeliveryVisuals();
    this.world.critters.forEach((c) => {
      c.cooldown = 0;
      c.captured = false;
      c.group.visible = true;
    });
    this.world.signposts.forEach((sp) => {
      sp.revealProgress = 0;
      sp.refreshSign(sp.inFogZone, 0, 0);
    });
    this.encounterPlan = generateRouteEncounterPlan(
      this.completedDeliveriesCount + 1,
      Math.random,
      DIFFICULTY_PROFILES[this.settings.difficulty].monsterEncounterAggro,
      { day: this.day, direction: 'outbound' }
    );
    this.offRoadEncounterPlan = generateOffRoadEncounterPlan(
      this.completedDeliveriesCount + 1,
      Math.random,
      DIFFICULTY_PROFILES[this.settings.difficulty].monsterEncounterAggro,
      { day: this.day, direction: 'outbound' }
    );
    this.offRoadTravelDist = 0;
    this.lastMonsterTrackPos = null;
    this.activeEncounter = null;
    this.world.monsters.forEach((m) => {
      m.sim.x = m.sim.homeX;
      m.sim.z = m.sim.homeZ;
      m.sim.state = 'idle';
      m.sim.cooldown = 0;
      m.sim.stillTimer = 0;
      m.sim.stealProgress = 0;
      m.sim.stareTimer = 0;
      m.sim.headTilt = 0;
      m.sim.pullTimer = 0;
      m.sim.struggleProgress = 0;
      m.sim.reactionGraceTimer = 0;
      m.sim.fleeGraceTimer = 0;
      m.sim.activeTimer = 0;
      m.sim.dissolveTimer = 0;
      m.sim.hangHeight = m.sim.archetype === 'vine_hanged' ? 3.8 : 0;
      m.group.scale.setScalar(1);
      m.group.visible = false;
    });

    this.body = {
      x: 0.2,
      y: floorHeightAt(0.2, -0.3),
      z: -0.3,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.PI * 0.94,
      pitch: -0.04,
      grounded: true,
      coyoteTimer: 0.1,
      jumpBufferTimer: 0,
      walkDistance: 0,
      isMounted: false,
    };
    this.lastStepDist = 0;
    this.dragonflyBankAngle = 0;
    this.dragonflyParkBaseY = this.world.dragonflyRestPos.y;
    this.world.dragonflyGroup.visible = true;
    this.world.dragonflyGroup.scale.setScalar(1);
    this.world.dragonflyGroup.position.copy(this.world.dragonflyRestPos);
    this.world.dragonflyGroup.rotation.order = 'YXZ';
    this.world.dragonflyGroup.rotation.set(0, 0, 0);
    this.setDragonflyInteractablePos(
      this.world.dragonflyRestPos.x,
      this.world.dragonflyRestPos.y,
      this.world.dragonflyRestPos.z
    );
    this.relocateCampfiresForNight();
    this.prevNightPeriodForCampfires = isNightPeriod(this.hourFloat);
  }

  private syncCampfireWorldPositions() {
    this.campfirePositions = this.world.syncCampfireLocations(this.activeCampfireIndices);
    for (let i = 0; i < this.campfireColliders.length; i++) {
      const pos = this.campfirePositions[i];
      const col = this.campfireColliders[i];
      if (!pos || !col) continue;
      col.minX = pos.x - 0.85;
      col.maxX = pos.x + 0.85;
      col.minZ = pos.z - 0.85;
      col.maxZ = pos.z + 0.85;
      col.maxY = pos.y + 1.35;
    }
  }

  private relocateCampfiresForNight() {
    this.activeCampfireIndices = pickCampfireIndicesForNight(this.activeCampfireIndices);
    this.nearCampfireWarmth = false;
    this.syncCampfireWorldPositions();
  }

  private getVisibleOrderForBoardSlot(slotIndex: number): DeliveryOrder | null {
    const slots = getOrderBoardVisibleSlots(this.deliveries, isNightPeriod(this.hourFloat));
    return slots[slotIndex] ?? null;
  }

  private syncOrderBoardVisual() {
    const isNight = isNightPeriod(this.hourFloat);
    this.lastSyncedBoardNight = isNight;
    this.world.syncOrderBoard(
      this.deliveries,
      this.activeContractOrderIds,
      isNight,
      this.highlightedOrderBoardSlot
    );
  }

  private openOrderBoardSlip(slotIndex: number) {
    if (
      this.mode !== 'playing' ||
      this.body.isMounted ||
      this.wakeCutscene.active ||
      this.backpackPhase !== 'closed' ||
      this.activeStation !== 'none' ||
      this.orderBoardFocusPhase !== 'idle' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none'
    ) {
      return;
    }
    const order = this.getVisibleOrderForBoardSlot(slotIndex);
    if (!order) return;

    this.orderBoardBaseCamPos.copy(this.camera.position);
    this.orderBoardBaseCamQuat.copy(this.camera.quaternion);

    if (
      !this.world.getOrderBoardSlipWorldPose(slotIndex, this._slipWorldPos, this._slipWorldQuat)
    ) {
      return;
    }
    this._slipNormal.set(0, 0, 1).applyQuaternion(this._slipWorldQuat).normalize();
    const aspect = Math.max(0.5, this.camera.aspect || 1.77);
    const zoomDist = aspect < 1.0 ? 0.92 : 0.72;
    this.orderBoardTargetCamPos
      .copy(this._slipWorldPos)
      .addScaledVector(this._slipNormal, zoomDist);
    this._slipLookMat.lookAt(this.orderBoardTargetCamPos, this._slipWorldPos, this._camUp);
    this.orderBoardTargetCamQuat.setFromRotationMatrix(this._slipLookMat);

    this.keysHeld.clear();
    this.isDraggingLook = false;
    this.pendingYawDelta = 0;
    this.pendingPitchDelta = 0;
    this.activePrompt = null;
    this.highlightedOrderBoardSlot = null;
    this.activeOrderBoardTarget = null;
    this.syncOrderBoardVisual();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }

    this.activeStation = 'order_board';
    this.activeOrderBoardOrderId = order.id;
    this.activeOrderBoardSlotIndex = slotIndex;
    this.orderBoardFocusPhase = 'zooming_in';
    this.orderBoardZoomProgress = 0;
    this.audio.playParchmentScroll(true, false);
    this.emitHud();
  }

  public closeStationModal() {
    const wasOrderBoard = this.activeStation === 'order_board';
    this.activeStation = 'none';
    this.activeBedId = null;
    this.keysHeld.clear();
    if (wasOrderBoard) {
      this.audio.playParchmentScroll(false, false);
      if (this.orderBoardZoomProgress > 0.001) {
        this.orderBoardFocusPhase = 'zooming_out';
      } else {
        this.orderBoardFocusPhase = 'idle';
        this.activeOrderBoardOrderId = null;
        this.activeOrderBoardSlotIndex = null;
      }
      this.emitHud();
      return;
    }
    this.emitHud();
  }

  public closeDialogueModal() {
    this.activeDialogue = null;
    this.keysHeld.clear();
    this.emitHud();
  }

  public toggleOverlay(overlay: 'list' | 'map' | 'backpack') {
    if (
      this.mode !== 'playing' ||
      this.wakeCutscene.active ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null
    )
      return;
    if (overlay === 'backpack') {
      this.toggleBackpack3D();
      return;
    }
    if (this.backpackPhase !== 'closed') {
      this.snapCloseBackpack3D();
    }
    if (this.activeOverlay === overlay) {
      this.closeOverlay();
      return;
    }
    this.activeOverlay = overlay;
    this.keysHeld.clear();
    this.isDraggingLook = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    if (overlay === 'list') {
      this.audio.playParchmentScroll(true, false);
    } else {
      this.audio.playTone(320, 0.06, 'triangle', 0.05);
    }
    this.emitHud();
  }

  public closeOverlay(playScrollSound = true) {
    const wasList = this.activeOverlay === 'list';
    this.activeOverlay = 'none';
    this.keysHeld.clear();
    if (wasList && playScrollSound) {
      this.audio.playParchmentScroll(false, false);
    }
    this.emitHud();
  }

  private isBackpackInteractiveOrAnimating(): boolean {
    return this.backpackPhase !== 'closed';
  }

  private isPointInsideHorizontalCollider(x: number, z: number, testY: number): boolean {
    for (const col of this.colliders) {
      const minY = col.minY ?? -10;
      if (testY > col.maxY || testY + 0.35 < minY) continue;
      if (x >= col.minX - 0.32 && x <= col.maxX + 0.32 && z >= col.minZ - 0.32 && z <= col.maxZ + 0.32) {
        return true;
      }
    }
    return false;
  }

  private raycastGroundSurfaceY(x: number, z: number): number | null {
    const approxFloor = floorHeightAt(x, z);
    const originY = Math.max(this.body.y, approxFloor) + 2.2;
    this._groundRayOrigin.set(x, originY, z);
    this.groundRaycaster.set(this._groundRayOrigin, this._downDir);
    this.groundRaycaster.near = 0;
    this.groundRaycaster.far = 6.5;
    const hits = this.groundRaycaster.intersectObjects(this.world.groundSurfaceTargets, false);
    if (hits.length === 0) return null;
    const hitY = hits[0].point.y;
    return Number.isFinite(hitY) ? hitY : null;
  }

  private computeBackpackRestPlacement() {
    const baseYaw = this.body.yaw;
    const candidateOffsets: Array<{ dist: number; yawOff: number }> = [
      { dist: 0.96, yawOff: 0 },
      { dist: 0.78, yawOff: 0 },
      { dist: 0.94, yawOff: 0.42 },
      { dist: 0.94, yawOff: -0.42 },
      { dist: 0.72, yawOff: 0.65 },
      { dist: 0.72, yawOff: -0.65 },
    ];
    let chosenX = this.body.x - Math.sin(baseYaw) * 0.84;
    let chosenZ = this.body.z - Math.cos(baseYaw) * 0.84;
    let chosenYaw = baseYaw;
    for (const c of candidateOffsets) {
      const yaw = baseYaw + c.yawOff;
      const tx = this.body.x - Math.sin(yaw) * c.dist;
      const tz = this.body.z - Math.cos(yaw) * c.dist;
      if (!this.isPointInsideHorizontalCollider(tx, tz, this.body.y + 0.12)) {
        chosenX = tx;
        chosenZ = tz;
        chosenYaw = yaw;
        break;
      }
    }

    this.world.root.updateMatrixWorld(true);
    const sampleOffsets = getBackpackBaseSampleOffsets(chosenYaw);
    const sampledYs: number[] = [];
    for (const off of sampleOffsets) {
      const hitY = this.raycastGroundSurfaceY(chosenX + off.dx, chosenZ + off.dz);
      if (hitY !== null) {
        sampledYs.push(hitY);
      }
    }

    const fallbackFloorY = floorHeightAt(chosenX, chosenZ);
    const surfaceY = resolveBackpackSurfaceY(sampledYs, fallbackFloorY);
    this.backpackRestPos.set(chosenX, surfaceY, chosenZ);
    this.backpackYaw = chosenYaw;
  }

  private syncBackpackContents() {
    const entries = this.backpackRig.syncInventory({
      craftedPotions: this.craftedPotions,
      healingPotions: this.potionsCarried,
      emptyFlasks: this.emptyFlasks,
      ingredients: this.ingredients,
      hasWateringCan: this.hasWateringCan,
      hasBestiaryKit: this.hasBestiaryKit,
      hasRaincoat: this.hasRaincoat,
      wearingRaincoat: this.wearingRaincoat,
    });
    this.backpackEntries = entries;
    this.backpackEmpty = entries.length === 0;
    if (this.backpackHoveredEntry) {
      this.backpackHoveredEntry =
        entries.find((e) => e.key === this.backpackHoveredEntry?.key) ?? null;
    }
  }

  public toggleBackpack3D() {
    if (
      this.mode !== 'playing' ||
      this.wakeCutscene.active ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null
    )
      return;
    if (this.backpackPhase === 'opening' || this.backpackPhase === 'open') {
      this.closeBackpack3D();
      return;
    }
    this.openBackpack3D();
  }

  public openBackpack3D() {
    if (
      this.mode !== 'playing' ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.isBeingDragged
    ) {
      return;
    }
    if (this.body.isMounted) {
      this.audio.playHurt();
      this.showToast('Pouse e desça da libélula para abrir a mochila [1].');
      return;
    }
    if (!this.body.grounded) {
      this.audio.playHurt();
      this.showToast('Apoie os pés no chão para abrir a mochila [1].');
      return;
    }

    this.activeOverlay = 'none';
    this.keysHeld.clear();
    this.isDraggingLook = false;
    this.pendingYawDelta = 0;
    this.pendingPitchDelta = 0;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }

    if (this.backpackPhase === 'closed') {
      this.backpackBasePitch = this.body.pitch;
      this.backpackAnimProgress = 0;
      this.computeBackpackRestPlacement();
    }
    this.syncBackpackContents();
    this.backpackHoveredEntry = null;
    this.backpackSelectionMode = 'pointer';
    this.backpackPhase = 'opening';
    this.renderer.domElement.style.cursor = 'default';
    this.audio.playBackpackOpen();
    this.emitHud();
  }

  public closeBackpack3D() {
    if (this.backpackPhase === 'closed' || this.backpackPhase === 'closing') return;
    this.backpackPhase = 'closing';
    this.backpackHoveredEntry = null;
    this.renderer.domElement.style.cursor = '';
    this.audio.playBackpackClose();
    this.emitHud();
  }

  private snapCloseBackpack3D() {
    if (this.backpackPhase === 'closed') return;
    this.backpackPhase = 'closed';
    this.backpackAnimProgress = 0;
    this.backpackHoveredEntry = null;
    this.backpackRig.root.visible = false;
    this.renderer.domElement.style.cursor = '';
  }

  private updateBackpackHover() {
    if (this.backpackPhase !== 'open' || this.backpackRig.hitTargets.length === 0) {
      if (this.backpackHoveredEntry !== null) {
        this.backpackHoveredEntry = null;
        this.renderer.domElement.style.cursor = 'default';
        this.emitHud();
      }
      return;
    }
    this.raycaster.setFromCamera(this.backpackMouseNdc, this.camera);
    this.raycaster.far = 4.0;
    const hits = this.raycaster.intersectObjects(this.backpackRig.hitTargets, false);
    const nextEntry = hits.length > 0 ? this.backpackRig.getEntryByObject(hits[0].object) : null;
    if (nextEntry?.key !== this.backpackHoveredEntry?.key) {
      this.backpackHoveredEntry = nextEntry;
      this.renderer.domElement.style.cursor = nextEntry ? 'pointer' : 'default';
      if (nextEntry) {
        this.audio.playBackpackHover();
      }
      this.emitHud();
    }
  }

  private moveBackpackKeyboardSelection(dx: number, dz: number, stepLinear = 0) {
    if (this.backpackPhase !== 'open' || this.backpackEntries.length === 0) return;
    const total = this.backpackEntries.length;
    const layout = computeBackpackSlotLayout(total);
    this.backpackSelectionMode = 'keyboard';

    const currentIdx = this.backpackHoveredEntry
      ? this.backpackEntries.findIndex((e) => e.key === this.backpackHoveredEntry?.key)
      : -1;

    let nextIdx = 0;
    if (currentIdx === -1) {
      nextIdx = stepLinear < 0 ? total - 1 : 0;
    } else if (stepLinear !== 0) {
      nextIdx = (currentIdx + stepLinear + total) % total;
    } else if (dx !== 0) {
      nextIdx = (currentIdx + dx + total) % total;
    } else if (dz !== 0) {
      const cur = layout[currentIdx];
      const maxRow = layout[layout.length - 1]?.row ?? 0;
      const targetRow = (cur.row + dz + (maxRow + 1)) % (maxRow + 1);
      let bestIdx = currentIdx;
      let bestDist = Number.POSITIVE_INFINITY;
      for (const c of layout) {
        if (c.row !== targetRow) continue;
        const dist = Math.abs(c.x - cur.x);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = c.index;
        }
      }
      nextIdx = bestIdx;
    }

    const nextEntry = this.backpackEntries[nextIdx] ?? null;
    if (nextEntry?.key !== this.backpackHoveredEntry?.key) {
      this.backpackHoveredEntry = nextEntry;
      if (nextEntry) {
        this.audio.playBackpackHover();
      }
      this.emitHud();
    }
  }

  private handleBackpackClickSelection() {
    if (this.backpackPhase !== 'open' || !this.backpackHoveredEntry) return;
    const entry = this.backpackHoveredEntry;
    if (entry.kind === 'healing_potion') {
      this.useHealingPotion();
    } else if (entry.kind === 'potion' && entry.potionId) {
      this.equipPotionInHand(entry.potionId);
    } else if (entry.kind === 'ingredient' && entry.ingredientId) {
      this.equipIngredientInHand(entry.ingredientId);
    } else if (entry.kind === 'empty_flask') {
      this.equipEmptyFlaskInHand();
    } else if (entry.kind === 'raincoat') {
      this.equipRaincoatFromInventory();
    } else if (entry.kind === 'watering_can') {
      if (this.hasWateringCan) {
        this.leftHandItem = 'watering_can';
        this.equippedPotionId = null;
        this.equippedIngredientId = null;
        this.wateringAnimTimer = 0;
        this.resetBestiaryBookState();
        this.audio.playTone(390, 0.07, 'triangle', 0.055);
      }
    } else if (entry.kind === 'bestiary') {
      if (this.hasBestiaryKit) {
        this.equipBestiaryInHand();
      }
    }
    this.closeBackpack3D();
  }

  public buyShopOffer(shopId: ShopId, offerId: string) {
    const res = purchaseShopOffer(
      shopId,
      offerId,
      this.barkCoins,
      this.upgrades,
      this.consumables,
      {
        oilFlasks: this.oilFlasks,
        maxOilFlasks: this.maxOilFlasks,
        ingredientsCount: this.getTotalIngredients(),
        maxIngredients: this.maxIngredients,
        carryingPurchasedOilBarrel: this.carryingPurchasedOilBarrel,
      }
    );
    if (!res.ok) {
      this.audio.playHurt();
      this.showToast(res.message);
      this.emitHud();
      return;
    }

    this.barkCoins = res.barkCoins;
    this.upgrades = res.upgrades;
    this.polaroidZoom = clampCameraZoom(
      this.polaroidZoom,
      this.upgrades.cameraLensLevel,
      this.upgrades.cameraWideAngleLevel
    );
    this.consumables = res.consumables;
    this.maxHealth = getMaxHealthForUpgrade(this.upgrades);
    if (res.healthGain > 0) {
      this.health = Math.min(this.maxHealth, this.health + res.healthGain);
    }
    this.maxLanternOil = getMaxLanternOilForUpgrade(this.upgrades);
    this.maxPotions = getMaxPotionsForUpgrade(this.upgrades);
    this.maxIngredients = getMaxIngredientStockForUpgrade(this.upgrades);
    this.maxOilFlasks = getMaxOilFlasksForUpgrade(this.upgrades);
    this.oilFlasks = Math.min(this.maxOilFlasks, this.oilFlasks + res.oilFlasksGain);
    if (res.immediateOilFill > 0) {
      this.lanternOil = Math.min(this.maxLanternOil, this.lanternOil + res.immediateOilFill);
      this.emberAnnounced = false;
    }
    if (res.ingredientGain) {
      this.addIngredientClamped(res.ingredientGain.id, res.ingredientGain.amount);
    }
    if (res.purchasedOilBarrel) {
      this.carryingPurchasedOilBarrel = true;
      this.world.dragonflyOilBarrelGroup.visible = true;
    }
    this.world.shortcutMarkersGroup.visible = this.upgrades.mapShortcutsUnlocked;
    this.syncActiveParcelVisual();
    if (res.purchasedOilBarrel || res.ingredientGain || res.oilFlasksGain > 0) {
      this.audio.playItemCollect(res.purchasedOilBarrel ? 'parcel' : 'herb');
    } else {
      this.audio.playDelivery();
    }
    this.showToast(res.message);
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  private getTotalIngredients(): number {
    return (Object.values(this.ingredients) as number[]).reduce((a, b) => a + b, 0);
  }

  private syncRecipePoster() {
    this.world.updateRecipePoster(this.discoveredIngredients, this.discoveredRecipes);
  }

  private markIngredientDiscovered(id: IngredientId): boolean {
    const isNew = !this.discoveredIngredients.has(id);
    if (isNew) {
      this.discoveredIngredients.add(id);
      this.syncRecipePoster();
    }
    this.recordAchievementUpdate((s) => {
      if (s.discoveredIngredients.includes(id)) return false;
      s.discoveredIngredients.push(id);
      return true;
    });
    return isNew;
  }

  private markRecipeDiscovered(recipeId?: RecipeId): boolean {
    if (!recipeId) return false;
    const isNew = !this.discoveredRecipes.has(recipeId);
    if (isNew) {
      this.discoveredRecipes.add(recipeId);
      this.syncRecipePoster();
    }
    this.recordAchievementUpdate((s) => {
      if (s.discoveredRecipes.includes(recipeId)) return false;
      s.discoveredRecipes.push(recipeId);
      return true;
    });
    return isNew;
  }

  private addIngredientClamped(id: IngredientId, amount: number): number {
    const room = Math.max(0, this.maxIngredients - this.getTotalIngredients());
    const added = Math.min(room, amount);
    if (added > 0) {
      this.ingredients[id] += added;
      this.markIngredientDiscovered(id);
    }
    return added;
  }

  private addOilFlasksClamped(amount: number): number {
    const room = Math.max(0, this.maxOilFlasks - this.oilFlasks);
    const added = Math.min(room, amount);
    if (added > 0) {
      this.oilFlasks += added;
    }
    return added;
  }

  private isOnSafeShortcut(): boolean {
    if (!this.upgrades.mapShortcutsUnlocked) return false;
    return SHORTCUT_TRAIL_POINTS.some(
      ([sx, sz]) => Math.hypot(this.body.x - sx, this.body.z - sz) < 22
    );
  }

  private getOrderSpotId(order: DeliveryOrder): string {
    return order.houseId ?? getDeliverySpotById(order.townId).spotId;
  }

  private getHandParcel(): CarriedParcel | null {
    return this.carriedParcels.find((p) => p.slot === 'hand') ?? this.carriedParcels[0] ?? null;
  }

  private getRackParcel(): CarriedParcel | null {
    return this.carriedParcels.find((p) => p.slot === 'rack') ?? null;
  }

  private getOrderForDeliveryInteractable(interactableId: string): DeliveryOrder | undefined {
    const spotId = interactableId.replace(/^delivery-/, '');
    const candidates = this.deliveries.filter(
      (d) => !d.delivered && this.getOrderSpotId(d) === spotId
    );
    if (candidates.length === 0) return undefined;
    const handParcel = this.getHandParcel();
    if (handParcel) {
      const handMatch = candidates.find((d) => d.id === handParcel.orderId);
      if (handMatch) return handMatch;
    }
    const rackParcel = this.getRackParcel();
    if (rackParcel) {
      const rackMatch = candidates.find((d) => d.id === rackParcel.orderId);
      if (rackMatch) return rackMatch;
    }
    const activeMatch = candidates.find((d) => this.activeContractOrderIds.includes(d.id));
    return activeMatch ?? candidates[0];
  }

  private syncDerivedParcelState() {
    this.activeContractOrderIds = this.activeContractOrderIds.filter((id) =>
      this.deliveries.some((d) => d.id === id && !d.delivered)
    );
    this.activeContractOrderId = this.activeContractOrderIds[0] ?? null;
    if (this.carriedParcels.length === 1 && this.carriedParcels[0].slot !== 'hand') {
      this.carriedParcels = [{ ...this.carriedParcels[0], slot: 'hand' }];
    }
    this.packedBoxes = derivePackedBoxesFromParcels(this.carriedParcels);
    const hand = this.getHandParcel();
    this.activeParcelTownId = hand ? hand.townId : null;
    if (!hand && this.leftHandItem === 'parcel_box') {
      this.leftHandItem = 'none';
    }
  }

  private syncDeliveryVisuals() {
    this.world.deliveryVisuals.forEach((vis, spotId) => {
      const hasPending = this.deliveries.some(
        (d) => !d.delivered && this.getOrderSpotId(d) === spotId
      );
      vis.beacon.visible = hasPending;
      vis.parcel.visible = !hasPending && this.recentlyDeliveredSpots.has(spotId);
    });
  }

  private getPackedTownIds(): TownId[] {
    return (['mushroom_skylight', 'mirror_bridge', 'willow_root'] as TownId[]).filter(
      (tid) => this.packedBoxes[tid] > 0
    );
  }

  public isCarryingBox(): boolean {
    return this.leftHandItem === 'parcel_box' && this.getHandParcel() !== null;
  }

  public isHoldingPotion(): boolean {
    return (
      this.leftHandItem === 'potion' &&
      this.equippedPotionId !== null &&
      this.craftedPotions[this.equippedPotionId] > 0
    );
  }

  public isHoldingEmptyFlask(): boolean {
    return this.leftHandItem === 'empty_flask';
  }

  public isHoldingIngredient(): boolean {
    return (
      this.leftHandItem === 'ingredient' &&
      this.equippedIngredientId !== null &&
      this.ingredients[this.equippedIngredientId] > 0
    );
  }

  public isHoldingWateringCan(): boolean {
    return this.hasWateringCan && this.leftHandItem === 'watering_can';
  }

  private syncEquippedPotion() {
    if (this.leftHandItem === 'potion') {
      if (!this.equippedPotionId || this.craftedPotions[this.equippedPotionId] <= 0) {
        this.equippedPotionId = null;
        this.leftHandItem = 'none';
      }
      this.equippedIngredientId = null;
    } else if (this.leftHandItem === 'ingredient') {
      if (!this.equippedIngredientId || this.ingredients[this.equippedIngredientId] <= 0) {
        this.equippedIngredientId = null;
        this.leftHandItem = 'none';
      }
      this.equippedPotionId = null;
    } else if (this.leftHandItem === 'watering_can') {
      if (!this.hasWateringCan) {
        this.leftHandItem = 'none';
      }
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
    } else if (this.leftHandItem === 'bestiary') {
      if (!this.hasBestiaryKit) {
        this.leftHandItem = 'none';
        this.resetBestiaryBookState();
      }
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
    } else {
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
    }
  }

  public equipPotionInHand(potionId: PotionId) {
    if (this.craftedPotions[potionId] <= 0) {
      this.audio.playHurt();
      this.showToast(`Sem ${POTION_NAMES[potionId]} na mochila.`);
      return;
    }
    this.leftHandItem = 'potion';
    this.equippedPotionId = potionId;
    this.equippedIngredientId = null;
    this.wateringAnimTimer = 0;
    this.resetBestiaryBookState();
    this.activeOverlay = 'none';
    this.keysHeld.clear();
    this.audio.playTone(420, 0.07, 'triangle', 0.06);
    this.emitHud();
  }

  public equipIngredientInHand(ingredientId: IngredientId) {
    if (this.ingredients[ingredientId] <= 0) {
      this.audio.playHurt();
      this.showToast(`Sem ${INGREDIENT_NAMES[ingredientId]} na mochila.`);
      return;
    }
    this.leftHandItem = 'ingredient';
    this.equippedIngredientId = ingredientId;
    this.equippedPotionId = null;
    this.wateringAnimTimer = 0;
    this.resetBestiaryBookState();
    this.activeOverlay = 'none';
    this.keysHeld.clear();
    this.audio.playTone(460, 0.07, 'triangle', 0.055);
    this.emitHud();
  }

  public equipEmptyFlaskInHand() {
    this.emptyFlasks = Math.max(1, this.emptyFlasks);
    this.leftHandItem = 'empty_flask';
    this.equippedPotionId = null;
    this.equippedIngredientId = null;
    this.wateringAnimTimer = 0;
    this.resetBestiaryBookState();
    this.audio.playItemCollect('tool');
    this.emitHud();
  }

  public unequipHandItem() {
    this.leftHandItem = 'none';
    this.equippedPotionId = null;
    this.equippedIngredientId = null;
    this.wateringAnimTimer = 0;
    this.resetBestiaryBookState();
    this.audio.playTone(280, 0.05, 'triangle', 0.04);
    this.emitHud();
  }

  private syncActiveParcelVisual() {
    this.syncDerivedParcelState();
    this.world.dragonflyRearRackGroup.visible = this.upgrades.dragonflyDualCargo;

    const handParcel = this.getHandParcel();
    const rackParcel = this.getRackParcel();

    if (handParcel) {
      const reinforced = handParcel.reinforced || hasFragileProtection(this.upgrades);
      this.viewmodel.updateParcelBoxTexture(
        handParcel.townName,
        handParcel.potionName,
        reinforced
      );
      this.world.updateDragonflyParcelTexture(
        handParcel.townName,
        handParcel.potionName,
        reinforced
      );
    }

    if (rackParcel && this.upgrades.dragonflyDualCargo) {
      const reinforced = rackParcel.reinforced || hasFragileProtection(this.upgrades);
      this.world.updateDragonflyRearParcelTexture(
        rackParcel.townName,
        rackParcel.potionName,
        reinforced
      );
    }
    this.world.dragonflyRearParcelGroup.visible =
      this.upgrades.dragonflyDualCargo && rackParcel !== null;
  }

  private handleBoxImpactBreakage(reason: 'fall' | 'pull') {
    if (this.carriedParcels.length === 0) return;
    this.fragileBreakCooldown = 2.5;
    if (hasFragileProtection(this.upgrades)) {
      this.showToast('Caixa Reforçada protegeu sua encomenda contra o impacto!');
      return;
    }
    const targetParcel = this.getHandParcel() ?? this.carriedParcels[0];
    this.carriedParcels = this.carriedParcels.filter((p) => p.orderId !== targetParcel.orderId);
    this.syncActiveParcelVisual();
    this.audio.playHurt();
    this.showToast(
      reason === 'pull'
        ? 'Sua Caixa Embalada quebrou ao ser puxada! Reforce na Loja de Frascos e Rolhas.'
        : 'Sua Caixa Embalada quebrou na queda! Reforce na Loja de Frascos e Rolhas.'
    );
    this.emitHud();
  }

  private deliverOrderBox(order: DeliveryOrder, keepShopOpen = false): boolean {
    if (!isNightPeriod(this.hourFloat)) {
      this.audio.playHurt();
      this.showToast('As entregas nas cidades só podem ser concluídas à noite. Volte ao anoitecer!');
      this.emitHud();
      return false;
    }
    const exactIdx = this.carriedParcels.findIndex((p) => p.orderId === order.id);
    const parcelIdx =
      exactIdx >= 0
        ? exactIdx
        : this.carriedParcels.findIndex((p) => p.townId === order.townId);
    if (order.delivered || parcelIdx < 0) return false;

    const remainingParcels = this.carriedParcels.filter((_, i) => i !== parcelIdx);
    const hadRemaining = remainingParcels.length > 0;
    this.carriedParcels = remainingParcels.map((p, idx) =>
      idx === 0 ? { ...p, slot: 'hand' as const } : p
    );

    order.delivered = true;
    this.completedDeliveriesCount += 1;
    const spotId = this.getOrderSpotId(order);
    this.recentlyDeliveredSpots.add(spotId);
    const rainingNow = this.weatherState.kind !== 'clear';
    this.recordAchievementUpdate((s) => {
      s.totalDeliveries += 1;
      if (rainingNow) {
        s.deliveredInRain = true;
      }
      return true;
    }, true);
    this.traversalLeg = 'town';
    this.encounterPlan = generateRouteEncounterPlan(
      this.completedDeliveriesCount + 1,
      Math.random,
      DIFFICULTY_PROFILES[this.settings.difficulty].monsterEncounterAggro,
      { day: this.day, direction: 'inbound' }
    );
    this.offRoadEncounterPlan = generateOffRoadEncounterPlan(
      this.completedDeliveriesCount + 1,
      Math.random,
      DIFFICULTY_PROFILES[this.settings.difficulty].monsterEncounterAggro,
      { day: this.day, direction: 'inbound' }
    );
    this.offRoadTravelDist = 0;
    this.lastMonsterTrackPos = null;

    const reward = computeDeliveryReward(order, this.upgrades);
    if (reward.consumedSeal && this.upgrades.fragileSeals > 0) {
      this.upgrades = {
        ...this.upgrades,
        fragileSeals: this.upgrades.fragileSeals - 1,
      };
    }
    this.barkCoins += reward.coins;
    this.score += reward.score;

    this.activeContractOrderIds = this.activeContractOrderIds.filter((id) => id !== order.id);
    const replenished = replenishDeliveredOrderSlot(
      this.deliveries,
      order.id,
      this.nextOrderSequence
    );
    this.deliveries = replenished.deliveries;
    this.nextOrderSequence += 1;
    const newSpotId = this.getOrderSpotId(replenished.newOrder);
    if (newSpotId !== spotId) {
      this.recentlyDeliveredSpots.delete(newSpotId);
    }

    if (hadRemaining) {
      this.leftHandItem = 'parcel_box';
    } else if (this.leftHandItem === 'parcel_box') {
      this.leftHandItem = 'none';
    }

    this.syncDeliveryVisuals();
    this.syncActiveParcelVisual();
    this.syncOrderBoardVisual();
    this.audio.playDelivery();

    const bonusStr = reward.bonusNote ? ` (${reward.bonusNote})` : '';
    const dlgLines = getRecipientDialogue(order);
    this.showToast(
      hadRemaining
        ? `${dlgLines.deliveredLine} +${reward.coins} moedas${bonusStr}! A 2ª encomenda já está em suas mãos [5].`
        : `+${reward.coins} moedas${bonusStr}! Novo pedido #${replenished.newOrder.orderNumber} (${replenished.newOrder.townName}) disponível no Mural!`
    );
    if (!keepShopOpen) {
      this.activeDialogue = null;
      this.keysHeld.clear();
    }
    this.notifyProgressChanged(true);
    this.emitHud();
    return true;
  }

  public confirmRecipientDelivery() {
    const dlg = this.activeDialogue;
    if (!dlg) return;

    if (!isNightPeriod(this.hourFloat)) {
      this.audio.playHurt();
      this.showToast('As entregas nas cidades só podem ser concluídas à noite. Volte ao anoitecer!');
      this.emitHud();
      return;
    }

    let order: DeliveryOrder | undefined;
    if (dlg.kind === 'recipient') {
      order = this.deliveries.find((d) => d.id === dlg.orderId);
    } else {
      const shopTownId = SHOP_CATALOG[dlg.shopId]?.townId;
      if (shopTownId) {
        const carriedForTown =
          this.carriedParcels.find((p) => p.slot === 'hand' && p.townId === shopTownId) ??
          this.carriedParcels.find((p) => p.townId === shopTownId);
        order =
          (carriedForTown &&
            this.deliveries.find((d) => !d.delivered && d.id === carriedForTown.orderId)) ||
          this.deliveries.find((d) => !d.delivered && d.townId === shopTownId);
      }
    }

    if (!order || order.delivered) {
      if (dlg.kind === 'recipient') {
        this.closeDialogueModal();
      }
      return;
    }
    const hasMatchingParcel = this.carriedParcels.some((p) => p.orderId === order.id);
    if (!hasMatchingParcel) {
      this.audio.playHurt();
      const boxName = getPackedBoxLabel(order.townName);
      if (this.craftedPotions[order.potionId] > 0) {
        this.showToast(
          `Poção solta não é aceita! Vá à Estação de Embalagem para gerar ${boxName}.`
        );
      } else {
        this.showToast(
          `Falta misturar ${order.potionName} no Caldeirão e lacrar ${boxName} na Estação de Embalagem!`
        );
      }
      return;
    }
    this.deliverOrderBox(order, dlg.kind === 'shop');
  }

  public selectActiveOrder(orderId: string): { ok: boolean; message: string } {
    const res = selectOrderContracts(
      orderId,
      this.activeContractOrderIds,
      this.deliveries,
      this.carriedParcels,
      this.droppedBoxTownId,
      isNightPeriod(this.hourFloat),
      getMaxActiveParcels(this.upgrades)
    );
    this.activeContractOrderIds = res.activeContractOrderIds;
    this.activeContractOrderId = this.activeContractOrderIds[0] ?? null;
    if (!res.ok) {
      this.audio.playHurt();
    } else {
      this.audio.playInteract();
    }
    this.showToast(res.message);
    this.syncOrderBoardVisual();
    this.notifyProgressChanged(false);
    this.emitHud();
    return { ok: res.ok, message: res.message };
  }

  public abandonActiveOrder(orderId?: string) {
    const res = abandonOrderContract(
      orderId ?? null,
      this.activeContractOrderIds,
      this.deliveries,
      this.craftedPotions,
      this.carriedParcels,
      this.droppedBoxTownId
    );
    if (!res.ok) {
      this.audio.playHurt();
      this.showToast(res.message);
      this.emitHud();
      return;
    }
    this.activeContractOrderIds = res.activeContractOrderIds;
    this.activeContractOrderId = this.activeContractOrderIds[0] ?? null;
    this.craftedPotions = res.craftedPotions;
    this.carriedParcels = res.carriedParcels;
    this.packedBoxes = res.packedBoxes;
    this.droppedBoxTownId = res.droppedBoxTownId;
    if (this.droppedBoxTownId === null) {
      this.droppedParcel = null;
      this.world.droppedParcelGroup.visible = false;
    }
    this.syncActiveParcelVisual();
    this.syncEquippedPotion();
    this.syncOrderBoardVisual();
    this.audio.playInteract();
    this.showToast(res.message);
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  public packOrderBox(orderId: string) {
    const order = this.deliveries.find((d) => d.id === orderId);
    if (!order) return;
    const res = packOrderIntoCarriedParcels(
      order,
      this.craftedPotions,
      this.carriedParcels,
      this.activeContractOrderIds,
      getMaxActiveParcels(this.upgrades),
      hasFragileProtection(this.upgrades)
    );
    if (!res.ok) {
      this.audio.playHurt();
      this.showToast(res.message);
      this.emitHud();
      return;
    }
    this.craftedPotions = res.craftedPotions;
    this.carriedParcels = res.carriedParcels;
    this.packedBoxes = res.packedBoxes;
    if (res.packedSlot === 'hand') {
      this.leftHandItem = 'parcel_box';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
    }
    this.syncActiveParcelVisual();
    this.audio.playDelivery();
    this.showToast(
      res.packedSlot === 'rack'
        ? `${res.message} Alterne entre mão e traseira com [5].`
        : `${res.message} Caixa Embalada visível [5].`
    );
    this.emitHud();
  }

  public plantSeedInActiveBed(seedId: PlantIngredientId) {
    if (!this.activeBedId) return;
    const bed = this.gardenBeds.find((b) => b.id === this.activeBedId);
    if (!bed) return;
    if (this.seeds[seedId] <= 0) {
      return;
    }
    const res = plantSeedInBed(bed, seedId);
    if (!res.ok) {
      return;
    }
    this.seeds[seedId] -= 1;
    this.syncAllGardenVisuals();
    this.audio.playInteract();
    this.emitHud();
    this.closeStationModal();
  }

  public useSoundFlask() {
    if (this.consumables.soundFlasks <= 0) {
      this.showToast('Sem Frasco de Suspiro/Som (compre na Loja de Frascos e Rolhas).');
      return;
    }
    this.consumables = {
      ...this.consumables,
      soundFlasks: this.consumables.soundFlasks - 1,
    };
    let repelled = 0;
    for (const m of this.world.monsters) {
      if (!m.group.visible) continue;
      const dist = Math.hypot(m.sim.x - this.body.x, m.sim.z - this.body.z);
      if (dist < 24) {
        if (m.sim.archetype === 'parcel_thief' && m.sim.state === 'fleeing' && this.thiefStolenTownId) {
          this.restoreStolenParcelSafe();
        }
        m.sim.cooldown = 6.5;
        m.sim.state = m.sim.archetype === 'magpie_fairy' ? 'scared' : 'passing';
        m.sim.timer = 4.5;
        repelled += 1;
      }
    }
    this.audio.playPotionConsume('sound');
    this.showToast(
      repelled > 0
        ? `Frasco de Suspiro aberto! ${repelled} criatura(s) recuaram pelo eco!`
        : 'Frasco de Suspiro aberto: o som ressoou pela floresta!'
    );
    this.emitHud();
  }

  public useFairySweet() {
    if (this.consumables.fairySweets <= 0) {
      this.showToast('Sem Doces Brilhantes (compre na Botica de Viagem).');
      return;
    }
    this.consumables = {
      ...this.consumables,
      fairySweets: this.consumables.fairySweets - 1,
    };
    for (const m of this.world.monsters) {
      if (m.group.visible && m.sim.archetype === 'magpie_fairy') {
        m.sim.state = 'scared';
        m.sim.cooldown = 14.0;
        m.sim.timer = 4.0;
        m.sim.stealProgress = 0;
      }
    }
    this.audio.playPotionConsume('sweet');
    this.showToast('Doce Brilhante lançado! As Fadas-Gralha estão distraídas com o açúcar.');
    this.emitHud();
  }

  public useSprintTonic() {
    if (this.consumables.sprintTonics <= 0) {
      this.showToast('Sem Tônico de Corrida (compre na Botica de Viagem).');
      return;
    }
    this.consumables = {
      ...this.consumables,
      sprintTonics: this.consumables.sprintTonics - 1,
    };
    this.sprintBoostTimer = 20;
    this.stamina = this.maxStamina;
    this.body.staminaExhausted = false;
    this.audio.playPotionConsume('sprint');
    this.showToast('Tônico de Corrida ativado: velocidade e vigor máximos por 20s!');
    this.emitHud();
  }

  public useWarmElixir() {
    if (this.mode !== 'playing') return;
    if (this.consumables.warmElixirs <= 0) {
      this.audio.playHurt();
      this.showToast(
        'Sem Elixir Térmico (misture Óleo Luminoso + Folha de Cinza + Flor-de-Orvalho no Caldeirão).'
      );
      return;
    }
    this.consumables = {
      ...this.consumables,
      warmElixirs: this.consumables.warmElixirs - 1,
    };
    this.coldImmunityTimer = WARM_ELIXIR_DURATION;
    if (!this.coldState.pendingCold) {
      this.coldState.exposure = Math.max(0, this.coldState.exposure - 40);
    }
    this.persistColdState();
    this.audio.playPotionConsume('tea');
    this.showToast('Elixir Térmico bebido! Imunidade temporária ao frio na floresta por 2 min.');
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  private persistColdState() {
    savePersistedColdState(this.coldState, this.sneezeCooldown);
  }

  private persistRaincoatState() {
    savePersistedRaincoatState(this.hasRaincoat, this.wearingRaincoat);
  }

  private triggerSneeze() {
    this.sneezeCooldown = rollNextSneezeDelay();
    this.sneezeAnimTimer = SNEEZE_ANIM_DURATION;
    this.sneezeAnimId += 1;
    this.trauma = Math.min(1, this.trauma + 0.16);
    this.audio.playSneeze();
    scareFaunaOnSneeze(this.world.critters, this.body.x, this.body.z, 12.5);
    this.persistColdState();
    this.emitHud();
  }

  public useHotTea() {
    if (this.mode !== 'playing') return;
    if (this.consumables.hotTeas <= 0) {
      this.audio.playHurt();
      this.showToast('Sem Chá Quente na bolsa (compre na Botica de Viagem ou Loja de Frascos).');
      return;
    }
    this.consumables = {
      ...this.consumables,
      hotTeas: this.consumables.hotTeas - 1,
    };
    const hadCold = this.coldState.hasCold || this.coldState.pendingCold;
    this.coldState.hasCold = false;
    this.coldState.pendingCold = false;
    this.coldState.exposure = Math.max(0, this.coldState.exposure - 50);
    this.sneezeCooldown = 0;
    this.sneezeAnimTimer = 0;
    this.stamina = Math.min(this.maxStamina, this.stamina + 30);
    this.body.staminaExhausted = false;
    this.persistColdState();
    if (hadCold) {
      this.recordAchievementUpdate((s) => {
        if (s.curedColdWithTea) return false;
        s.curedColdWithTea = true;
        return true;
      }, true);
    }
    this.audio.playHotTeaDrink();
    this.showToast(
      hadCold
        ? 'Chá Quente bebido! Seu resfriado foi curado na hora (+30 energia).'
        : 'Chá Quente bebido! Corpo aquecido (+30 energia).'
    );
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  public useHealingPotion() {
    const check = canStartHealPotion(
      this.potionsCarried,
      this.health,
      this.maxHealth,
      this.healAnimTimer
    );
    if (!check.ok) {
      if (check.reason === 'empty') {
        this.showToast('Sem poções de cura na bolsa! Misture no Caldeirão.');
      } else if (check.reason === 'full') {
        this.showToast('Sua vitalidade já está cheia.');
      }
      return;
    }

    this.healAnimTimer = HEAL_ANIM_DURATION;
    this.healAnimId += 1;
    this.audio.playHealPotionDrink();
    this.emitHud();
  }

  public toggleLanternMode() {
    this.lanternMode = nextLanternMode(this.lanternMode);
    this.audio.playLanternSwitch(this.lanternMode === 'strong');
    this.emitHud();
  }

  public equipRaincoatFromInventory() {
    if (this.mode !== 'playing' || !this.hasRaincoat || this.wearingRaincoat) return;
    this.wearingRaincoat = true;
    this.persistRaincoatState();
    this.syncBackpackContents();
    this.audio.playRaincoatToggle(true);
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  public unequipRaincoat() {
    if (this.mode !== 'playing' || !this.hasRaincoat || !this.wearingRaincoat) return;
    this.wearingRaincoat = false;
    this.persistRaincoatState();
    this.syncBackpackContents();
    this.audio.playRaincoatToggle(false);
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  public useOilFlask() {
    if (this.oilFlasks <= 0) {
      this.showToast('Sem frascos de óleo! Misture no Caldeirão ou use o Barril da cabana.');
      return;
    }
    if (this.lanternOil >= this.maxLanternOil - 1) {
      return;
    }
    this.oilFlasks -= 1;
    this.lanternOil = Math.min(this.maxLanternOil, this.lanternOil + 45);
    this.emberAnnounced = false;
    if (this.lanternMode === 'off') this.lanternMode = 'low';
    this.audio.playPotionConsume('oil');
    this.emitHud();
  }

  private syncCauldronVisuals() {
    const evalMix = evaluateCauldronMix(this.cauldronIngredients);
    this.world.syncCauldronVisual(
      evalMix.brewHex,
      evalMix.emissiveHex,
      evalMix.state,
      this.cauldronIngredients.length
    );
  }

  private addIngredientToCauldron(id: IngredientId) {
    if (this.ingredients[id] <= 0) {
      this.syncEquippedPotion();
      this.audio.playHurt();
      this.showToast(`Sem ${INGREDIENT_NAMES[id]} na mochila.`);
      this.emitHud();
      return;
    }
    if (this.cauldronIngredients.length >= MAX_CAULDRON_INGREDIENTS) {
      this.audio.playHurt();
      this.showToast('Caldeirão cheio (3/3). Aperte [F] para esvaziar ou engarrafe com Frasco Vazio!');
      return;
    }

    this.ingredients[id] -= 1;
    if (this.ingredients[id] <= 0) {
      this.leftHandItem = 'none';
      this.equippedIngredientId = null;
    }

    this.cauldronIngredients.push(id);
    const evalMix = evaluateCauldronMix(this.cauldronIngredients);
    this.syncCauldronVisuals();
    this.world.spawnCauldronSplash(evalMix.brewHex, evalMix.state === 'ready');
    this.audio.playCauldronBubble(evalMix.state === 'ready', evalMix.state === 'spoiled');

    if (evalMix.state === 'ready' && evalMix.craftResult) {
      const newlyDiscovered = this.markRecipeDiscovered(evalMix.craftResult.recipeId);
      this.showToast(
        newlyDiscovered
          ? `Nova receita descoberta no Mural: ${evalMix.craftResult.title}! Engarrafe com Frasco Vazio [E].`
          : `${evalMix.craftResult.title} pronto no caldeirão! Engarrafe com Frasco Vazio [E].`
      );
    } else if (evalMix.state === 'spoiled') {
      this.showToast(
        `${INGREDIENT_NAMES[id]} estragou a mistura! Aperte [F] olhando para o caldeirão para esvaziar.`
      );
    }
    this.emitHud();
  }

  private emptyCauldron() {
    if (this.cauldronIngredients.length === 0) return;
    this.cauldronIngredients = [];
    this.syncCauldronVisuals();
    this.audio.playCauldronEmpty();
    this.emitHud();
  }

  private bottleReadyCauldron() {
    const evalMix = evaluateCauldronMix(this.cauldronIngredients);
    if (evalMix.state !== 'ready' || !evalMix.craftResult) return;
    if (!this.isHoldingEmptyFlask()) {
      this.audio.playHurt();
      this.showToast('Pegue um Frasco Vazio no Cesto ao lado do caldeirão [E] para engarrafar!');
      return;
    }

    const res = evalMix.craftResult;
    this.markRecipeDiscovered(res.recipeId);
    this.recordAchievementUpdate((s) => {
      s.potionsBrewed += 1;
      return true;
    });
    const readyHex = evalMix.brewHex;
    this.emptyFlasks = Math.max(0, this.emptyFlasks - 1);
    this.cauldronIngredients = [];
    this.syncCauldronVisuals();
    this.world.spawnCauldronSplash(readyHex, true);
    this.audio.playBottlingPotion();

    if (res.kind === 'order_potion' && res.potionId) {
      this.craftedPotions[res.potionId] += 1;
      // Empty flask in hand turns directly into the bottled ready potion in hand
      this.leftHandItem = 'potion';
      this.equippedPotionId = res.potionId;
      this.equippedIngredientId = null;

      let bonusTotal = evalMix.bonusExtraBottle ? 1 : 0;
      const extraChance = getCauldronExtraBottleChance(this.upgrades);
      if (extraChance > 0 && Math.random() < extraChance) {
        bonusTotal += 1;
      }
      let bonusOnShelf = 0;
      let bonusInBag = 0;
      for (let i = 0; i < bonusTotal; i++) {
        const emptySlot = findFirstEmptyShelfSlot(this.shelfSlots);
        if (emptySlot >= 0) {
          this.shelfSlots[emptySlot] = res.potionId;
          bonusOnShelf += 1;
        } else {
          this.craftedPotions[res.potionId] += 1;
          bonusInBag += 1;
        }
      }
      if (bonusOnShelf > 0) {
        this.world.syncPotionShelf(this.shelfSlots, this.highlightedShelfSlot);
      }
      const bonusParts: string[] = [];
      if (bonusOnShelf > 0) bonusParts.push(`+${bonusOnShelf} extra na Estante`);
      if (bonusInBag > 0) bonusParts.push(`+${bonusInBag} extra na Mochila`);
      this.showToast(
        bonusParts.length > 0
          ? `${res.title} engarrafado em mãos! (${bonusParts.join(' · ')})`
          : `${res.title} engarrafado diretamente na mão! Leve à Estante ou Caixa de Embalagem.`
      );
    } else if (res.kind === 'lantern_oil') {
      this.leftHandItem = 'none';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
      if (res.oilGain) {
        this.lanternOil = Math.min(this.maxLanternOil, this.lanternOil + res.oilGain);
        this.emberAnnounced = false;
      }
      if (res.healthGain) {
        this.health = Math.min(this.maxHealth, this.health + res.healthGain);
      }
      if (res.fairySweetGain) {
        this.consumables.fairySweets += res.fairySweetGain;
      }
      if (res.sprintTonicGain) {
        this.consumables.sprintTonics += res.sprintTonicGain;
      }
      if (res.warmElixirGain) {
        this.consumables.warmElixirs = Math.min(
          4,
          this.consumables.warmElixirs + res.warmElixirGain
        );
      }
      if (res.soundFlaskGain) {
        this.consumables.soundFlasks += res.soundFlaskGain;
      }
      let addedFlasks = 0;
      if (res.oilFlaskGain) {
        addedFlasks = this.addOilFlasksClamped(res.oilFlaskGain);
      }
      this.showToast(
        res.oilFlaskGain && addedFlasks < res.oilFlaskGain
          ? `${res.title} engarrafado! (+${addedFlasks} frasco; bolsa em ${this.oilFlasks}/${this.maxOilFlasks})`
          : `${res.title} engarrafado! (${res.description})`
      );
    } else {
      this.leftHandItem = 'none';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
      if (res.healthPotionGain) {
        this.potionsCarried = Math.min(this.maxPotions, this.potionsCarried + res.healthPotionGain);
      }
      if (res.healthGain) {
        this.health = Math.min(this.maxHealth, this.health + res.healthGain);
      }
      if (res.oilGain) {
        this.lanternOil = Math.min(this.maxLanternOil, this.lanternOil + res.oilGain);
        this.emberAnnounced = false;
      }
      if (res.soundFlaskGain) {
        this.consumables.soundFlasks += res.soundFlaskGain;
      }
      if (res.fairySweetGain) {
        this.consumables.fairySweets += res.fairySweetGain;
      }
      if (res.sprintTonicGain) {
        this.consumables.sprintTonics += res.sprintTonicGain;
      }
      if (res.warmElixirGain) {
        this.consumables.warmElixirs = Math.min(
          4,
          this.consumables.warmElixirs + res.warmElixirGain
        );
      }
      this.showToast(`${res.title} engarrafado! (${res.description})`);
    }
    this.syncBackpackContents();
    this.emitHud();
  }

  private retrievePotionFromPackingCrate() {
    if (!this.packingBenchPotionId) return;
    const pid = this.packingBenchPotionId;
    this.packingBenchPotionId = null;
    this.packingSealedFlashTimer = 0;
    this.craftedPotions[pid] += 1;
    this.world.syncPackingCrate(null, false);
    if (this.leftHandItem === 'none') {
      this.leftHandItem = 'potion';
      this.equippedPotionId = pid;
      this.equippedIngredientId = null;
    }
    this.audio.playInteract();
    this.emitHud();
  }

  private handlePackingBenchInteract() {
    if (this.packingBenchPotionId === null) {
      if (!this.isHoldingPotion() || !this.equippedPotionId) {
        this.audio.playHurt();
        this.showToast('Segure uma poção pela Mochila [1] ou Estante para colocar na caixa aberta.');
        return;
      }
      const pid = this.equippedPotionId;
      this.craftedPotions[pid] -= 1;
      this.packingBenchPotionId = pid;
      this.packingSealedFlashTimer = 0;
      this.leftHandItem = 'none';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
      this.world.syncPackingCrate(pid, false);
      this.audio.playBoxPack();
      this.emitHud();
      return;
    }

    const benchPid = this.packingBenchPotionId;
    const activeOrders = this.activeContractOrderIds
      .map((id) => this.deliveries.find((d) => d.id === id && !d.delivered))
      .filter((o): o is DeliveryOrder => Boolean(o));
    const matchingOrder = activeOrders.find(
      (o) =>
        o.potionId === benchPid &&
        !this.carriedParcels.some((p) => p.orderId === o.id)
    );
    const maxParcels = getMaxActiveParcels(this.upgrades);

    if (!matchingOrder || this.carriedParcels.length >= maxParcels) {
      this.retrievePotionFromPackingCrate();
      if (activeOrders.length === 0) {
        this.showToast(
          `${POTION_NAMES[benchPid]} retirada. Aceite um pedido no Mural antes de lacrar!`
        );
      } else if (!matchingOrder) {
        const expectedNames = activeOrders.map((o) => o.potionName).join(' ou ');
        this.showToast(
          `${POTION_NAMES[benchPid]} retirada — contrato(s) ativo(s) pedem ${expectedNames}.`
        );
      }
      return;
    }

    const tempPotions = {
      ...this.craftedPotions,
      [benchPid]: this.craftedPotions[benchPid] + 1,
    };
    const res = packOrderIntoCarriedParcels(
      matchingOrder,
      tempPotions,
      this.carriedParcels,
      this.activeContractOrderIds,
      maxParcels,
      hasFragileProtection(this.upgrades)
    );
    if (!res.ok) {
      this.audio.playHurt();
      this.showToast(res.message);
      this.emitHud();
      return;
    }
    this.craftedPotions = res.craftedPotions;
    this.carriedParcels = res.carriedParcels;
    this.packedBoxes = res.packedBoxes;
    this.packingBenchPotionId = null;
    this.packingSealedFlashTimer = 1.05;
    this.world.syncPackingCrate(null, true);
    if (res.packedSlot === 'hand') {
      this.leftHandItem = 'parcel_box';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
    }
    this.syncActiveParcelVisual();
    this.audio.playBoxSeal();
    this.showToast(
      res.packedSlot === 'rack'
        ? `${res.message} Use [5] para alternar com a caixa das mãos.`
        : `${res.message} Caixa Embalada em mãos [5]!`
    );
    this.emitHud();
  }

  public setUiModalBlocked(blocked: boolean) {
    this.uiModalBlocked = blocked;
    if (blocked) {
      this.keysHeld.clear();
      this.resetTouchInputs();
      this.isDraggingLook = false;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
  }

  public setProgressPersistHandler(
    cb: ((progress: SerializableGameProgress, immediate?: boolean) => void) | null
  ) {
    this.onProgressPersist = cb;
  }

  public setAchievementsPersistHandler(
    cb: ((state: AchievementAccountState, immediate?: boolean) => void) | null
  ) {
    this.onAchievementsPersist = cb;
  }

  public exportAchievementsState(): AchievementAccountState {
    return {
      unlockedIds: [...this.achievementState.unlockedIds],
      unlockedAt: { ...this.achievementState.unlockedAt },
      stats: {
        ...this.achievementState.stats,
        visitedTowns: [...this.achievementState.stats.visitedTowns],
        capturedSpecies: [...this.achievementState.stats.capturedSpecies],
        discoveredRecipes: [...this.achievementState.stats.discoveredRecipes],
        discoveredIngredients: [...this.achievementState.stats.discoveredIngredients],
      },
    };
  }

  public applyAchievementsState(raw: AchievementAccountState | null) {
    this.achievementState = sanitizeAchievementState(raw ?? createInitialAchievementState());
    this.recentBadgeUnlock = null;
    this.recentBadgeTimer = 0;
    this.emitHud();
  }

  private recordAchievementUpdate(
    mutator: (stats: AchievementStats) => boolean,
    immediate = false
  ): boolean {
    const candidate: AchievementAccountState = {
      unlockedIds: [...this.achievementState.unlockedIds],
      unlockedAt: { ...this.achievementState.unlockedAt },
      stats: {
        ...this.achievementState.stats,
        visitedTowns: [...this.achievementState.stats.visitedTowns],
        capturedSpecies: [...this.achievementState.stats.capturedSpecies],
        discoveredRecipes: [...this.achievementState.stats.discoveredRecipes],
        discoveredIngredients: [...this.achievementState.stats.discoveredIngredients],
      },
    };
    const changed = mutator(candidate.stats);
    if (!changed) return false;

    const evaluated = evaluateAchievementUnlocks(candidate);
    this.achievementState = evaluated.state;

    if (evaluated.newlyUnlocked.length > 0) {
      const newest = evaluated.newlyUnlocked[evaluated.newlyUnlocked.length - 1];
      this.recentBadgeSeq += 1;
      this.recentBadgeUnlock = {
        id: newest.id,
        title: newest.title,
        accentHex: newest.accentHex,
        unlockSeq: this.recentBadgeSeq,
      };
      this.recentBadgeTimer = 4.6;
      this.audio.playBadgeUnlock();
    }

    this.onAchievementsPersist?.(
      this.exportAchievementsState(),
      immediate || evaluated.newlyUnlocked.length > 0
    );
    return true;
  }

  private notifyProgressChanged(immediate = false) {
    if (!this.onProgressPersist) return;
    this.onProgressPersist(this.exportAccountProgress(), immediate);
  }

  public exportAccountProgress(): SerializableGameProgress {
    return {
      day: this.day,
      hourFloat: Number(this.hourFloat.toFixed(3)),
      score: Math.max(0, Math.round(this.score)),
      bestScore: Math.max(Math.round(this.bestScore), Math.round(this.score)),
      barkCoins: Math.max(0, Math.round(this.barkCoins)),
      upgrades: { ...this.upgrades },
      consumables: { ...this.consumables },
      oilFlasks: this.oilFlasks,
      potionsCarried: this.potionsCarried,
      hasWateringCan: this.hasWateringCan,
      hasRaincoat: this.hasRaincoat,
      wearingRaincoat: this.hasRaincoat && this.wearingRaincoat,
      coldState: { ...this.coldState },
      sneezeCooldown: Number(Math.max(0, this.sneezeCooldown).toFixed(2)),
      emptyFlasks: this.emptyFlasks,
      completedDeliveriesCount: this.completedDeliveriesCount,
      tutorialCompleted: this.tutorialCompleted,
      tutorialReturnedToCabin: this.tutorialReturnedToCabin,
      activeContractOrderId: this.activeContractOrderId,
      activeContractOrderIds: [...this.activeContractOrderIds],
      carriedParcels: this.carriedParcels.map((p) => ({ ...p })),
      nextOrderSequence: this.nextOrderSequence,
      deliveries: this.deliveries.map((d) => ({ ...d })),
      ingredients: { ...this.ingredients },
      seeds: { ...this.seeds },
      craftedPotions: { ...this.craftedPotions },
      shelfSlots: [...this.shelfSlots],
      packedBoxes: { ...this.packedBoxes },
      gardenBeds: this.gardenBeds.map((b) => ({ ...b })),
      cauldronIngredients: [...this.cauldronIngredients],
      discoveredIngredients: [...this.discoveredIngredients],
      discoveredRecipes: [...this.discoveredRecipes],
      packingBenchPotionId: this.packingBenchPotionId,
      cabinOilCharges: this.cabinOilCharges,
      carryingPurchasedOilBarrel: this.carryingPurchasedOilBarrel,
      settings: { ...this.settings },
      bestiary: {
        unlocked: this.hasBestiaryKit,
        discoveredIds: [...this.bestiaryDiscoveredIds],
        lastPage: this.bestiaryLastSpread,
      },
    };
  }

  public applySavedProgress(
    raw: SerializableGameProgress,
    options?: { enterGame?: boolean; toast?: string }
  ) {
    this.cancelWakeCutscene();
    const snap = sanitizeSerializableProgress(raw);
    if (!snap) return;

    this.day = snap.day;
    syncTownRecipientsForDay(this.world.townResidents, this.day);
    this.score = snap.score;
    this.bestScore = Math.max(this.bestScore, snap.bestScore);
    try {
      localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
    } catch {
      // ignore
    }
    this.barkCoins = snap.barkCoins;
    this.upgrades = { ...snap.upgrades };
    this.consumables = { ...snap.consumables };
    this.oilFlasks = snap.oilFlasks;
    this.potionsCarried = snap.potionsCarried;
    this.hasWateringCan = snap.hasWateringCan;
    this.hasBestiaryKit = Boolean(snap.bestiary?.unlocked);
    this.bestiaryDiscoveredIds = snap.bestiary ? [...snap.bestiary.discoveredIds] : [];
    this.bestiaryLastSpread = snap.bestiary ? clampBestiarySpread(snap.bestiary.lastPage) : 0;
    this.hydrateBestiaryPhotoImages();
    this.hasRaincoat = snap.hasRaincoat;
    this.wearingRaincoat = snap.hasRaincoat && snap.wearingRaincoat;
    this.soakedIntensity = 0;
    this.coldState = { ...snap.coldState };
    this.sneezeCooldown =
      this.coldState.hasCold && snap.sneezeCooldown <= 0
        ? rollNextSneezeDelay()
        : snap.sneezeCooldown;
    this.sneezeAnimTimer = 0;
    this.persistColdState();
    this.persistRaincoatState();
    this.emptyFlasks = snap.emptyFlasks;
    this.completedDeliveriesCount = snap.completedDeliveriesCount;
    this.tutorialCompleted = snap.tutorialCompleted;
    this.tutorialReturnedToCabin = snap.tutorialReturnedToCabin;
    this.tutorialRewardGranted = false;
    this.ingredients = { ...snap.ingredients };
    this.seeds = { ...snap.seeds };
    this.craftedPotions = { ...snap.craftedPotions };
    this.shelfSlots = [...snap.shelfSlots];
    this.packedBoxes = { ...snap.packedBoxes };
    this.gardenBeds = snap.gardenBeds.map((b) => ({ ...b }));
    this.cauldronIngredients = [...snap.cauldronIngredients];
    this.discoveredIngredients = new Set<IngredientId>(snap.discoveredIngredients);
    this.discoveredRecipes = new Set<RecipeId>(snap.discoveredRecipes);
    this.packingBenchPotionId = snap.packingBenchPotionId;
    this.packingSealedFlashTimer = 0;
    this.cabinOilCharges = snap.cabinOilCharges;
    this.carryingPurchasedOilBarrel = snap.carryingPurchasedOilBarrel;
    this.settings = { ...snap.settings };
    this.audio.setMuted(this.settings.muted);
    this.audio.setVolumeSettings({
      masterVolume: this.settings.masterVolume,
      sfxVolume: this.settings.sfxVolume,
      ambienceVolume: this.settings.ambienceVolume,
      voicesVolume: this.settings.voicesVolume,
    });
    this.persistAudioSettings();
    const jitterVal = this.settings.ps1JitterEnabled ? 1.0 : 0.0;
    this.ps1Uniforms.uPs1Jitter.value = jitterVal;
    this.viewmodel.uniforms.uPs1Jitter.value = jitterVal;

    this.resetForNewDay(false, true);

    // Restore exact saved hour, deliveries, and active contracts without overwriting them
    this.hourFloat = snap.hourFloat;
    this.deliveries = snap.deliveries.map((d) => ({ ...d }));
    this.activeContractOrderIds = snap.activeContractOrderIds
      ? [...snap.activeContractOrderIds]
      : snap.activeContractOrderId
      ? [snap.activeContractOrderId]
      : [];
    this.activeContractOrderId = this.activeContractOrderIds[0] ?? null;
    this.carriedParcels = snap.carriedParcels
      ? snap.carriedParcels.map((p) => ({ ...p }))
      : [];
    this.nextOrderSequence =
      snap.nextOrderSequence ??
      Math.max(4, this.deliveries.reduce((m, d) => Math.max(m, d.orderNumber), 0) + 1);
    this.syncDeliveryVisuals();
    this.syncActiveParcelVisual();
    this.syncOrderBoardVisual();
    this.captureDayStartSnapshot();

    if (options?.enterGame) {
      this.setMode('playing');
      this.audio.startAmbience();
      this.showToast(
        options.toast ?? `Progresso da conta restaurado (Dia ${this.day})!`
      );
    } else {
      this.emitHud();
    }
  }

  public resumeGame() {
    if (this.mode === 'paused') {
      this.setMode('playing');
    }
  }

  public returnToTitle() {
    this.cancelWakeCutscene();
    this.notifyProgressChanged(true);
    this.setMode('title');
  }

  public togglePause() {
    if (this.wakeCutscene.active || this.jumpscareTimer > 0) return;
    if (this.activeOverlay !== 'none') {
      this.closeOverlay();
      return;
    }
    if (this.activeStation !== 'none') {
      this.closeStationModal();
      return;
    }
    if (this.mode === 'playing') {
      this.notifyProgressChanged(true);
      this.setMode('paused');
    } else if (this.mode === 'paused') {
      this.setMode('playing');
    }
  }

  public toggleHeadBob() {
    this.settings.headBobEnabled = !this.settings.headBobEnabled;
    this.emitHud();
  }

  public togglePs1Jitter() {
    this.settings.ps1JitterEnabled = !this.settings.ps1JitterEnabled;
    const v = this.settings.ps1JitterEnabled ? 1.0 : 0.0;
    this.ps1Uniforms.uPs1Jitter.value = v;
    this.viewmodel.uniforms.uPs1Jitter.value = v;
    this.emitHud();
  }

  private persistAudioSettings() {
    try {
      localStorage.setItem(
        AUDIO_SETTINGS_KEY,
        JSON.stringify({
          muted: this.settings.muted,
          masterVolume: this.settings.masterVolume,
          sfxVolume: this.settings.sfxVolume,
          ambienceVolume: this.settings.ambienceVolume,
          voicesVolume: this.settings.voicesVolume,
        })
      );
    } catch {
      // ignore
    }
  }

  public toggleMute() {
    this.settings.muted = !this.settings.muted;
    this.audio.setMuted(this.settings.muted);
    this.persistAudioSettings();
    this.emitHud();
  }

  public setVolumeSettings(
    partial: Partial<AudioVolumeSettings>,
    previewCategory?: AudioCategory | 'master'
  ) {
    const clampVol = (val: unknown, fb: number) =>
      typeof val === 'number' && Number.isFinite(val)
        ? Math.max(0, Math.min(1, Math.round(val * 100) / 100))
        : fb;
    this.settings.masterVolume = clampVol(partial.masterVolume, this.settings.masterVolume);
    this.settings.sfxVolume = clampVol(partial.sfxVolume, this.settings.sfxVolume);
    this.settings.ambienceVolume = clampVol(partial.ambienceVolume, this.settings.ambienceVolume);
    this.settings.voicesVolume = clampVol(partial.voicesVolume, this.settings.voicesVolume);
    this.audio.setVolumeSettings({
      masterVolume: this.settings.masterVolume,
      sfxVolume: this.settings.sfxVolume,
      ambienceVolume: this.settings.ambienceVolume,
      voicesVolume: this.settings.voicesVolume,
    });
    if (previewCategory) {
      this.audio.playVolumePreview(previewCategory);
    }
    this.persistAudioSettings();
    this.emitHud();
  }

  public resetVolumeSettings() {
    this.settings.muted = false;
    this.audio.setMuted(false);
    this.setVolumeSettings({ ...DEFAULT_AUDIO_VOLUME_SETTINGS }, 'master');
  }

  public setDifficulty(difficulty: DifficultyId) {
    if (!isValidDifficultyId(difficulty) || this.settings.difficulty === difficulty) return;
    this.settings.difficulty = difficulty;
    try {
      localStorage.setItem(DIFFICULTY_KEY, difficulty);
    } catch {
      // ignore
    }
    this.emitHud();
  }

  public getActiveControlMode(): ActiveControlMode {
    return resolveActiveControlMode(this.settings.inputModePreference, this.detectedControlMode);
  }

  public setInputModePreference(preference: InputModePreference) {
    if (this.settings.inputModePreference === preference) return;
    this.settings.inputModePreference = preference;
    try {
      localStorage.setItem(INPUT_MODE_KEY, preference);
    } catch {
      // ignore
    }
    if (this.getActiveControlMode() === 'touch') {
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
      this.isDraggingLook = false;
    } else {
      this.resetTouchInputs();
    }
    this.emitHud();
  }

  public cycleInputModePreference() {
    this.setInputModePreference(nextInputModePreference(this.settings.inputModePreference));
  }

  private notifyControlActivity(mode: ActiveControlMode) {
    if (this.detectedControlMode === mode) return;
    const prevResolved = this.getActiveControlMode();
    this.detectedControlMode = mode;
    const nextResolved = this.getActiveControlMode();
    if (prevResolved !== nextResolved) {
      if (nextResolved === 'touch') {
        if (document.pointerLockElement === this.renderer.domElement) {
          document.exitPointerLock?.();
        }
        this.isDraggingLook = false;
      } else {
        this.resetTouchInputs();
      }
      this.emitHud();
    }
  }

  private resetTouchInputs() {
    this.touchMoveForward = 0;
    this.touchMoveStrafe = 0;
    this.touchSprintActive = false;
    this.touchJumpHeld = false;
    this.touchDescendHeld = false;
    this.activeLookTouchId = null;
  }

  public triggerPrimaryAction() {
    if (this.mode !== 'playing' || this.jumpscareTimer > 0) return;
    if (this.wakeCutscene.active) {
      this.skipWakeCutscene();
      return;
    }
    if (this.isBeingDragged) {
      this.struggleJustPressed = true;
    } else {
      this.interactJustPressed = true;
    }
  }

  public triggerSecondaryEmptyAction() {
    if (this.mode !== 'playing' || this.wakeCutscene.active) return;
    if (
      !this.body.isMounted &&
      this.activeInteractable?.kind === 'cauldron' &&
      this.cauldronIngredients.length > 0
    ) {
      this.emptyCauldron();
    } else if (
      !this.body.isMounted &&
      this.activeInteractable?.kind === 'packing_station' &&
      this.packingBenchPotionId !== null
    ) {
      this.retrievePotionFromPackingCrate();
    }
  }

  public setTouchMovement(strafe: number, forward: number, sprintActive = false) {
    this.lastTouchEventTime = performance.now();
    this.notifyControlActivity('touch');
    this.audio.startAmbience();
    this.touchMoveStrafe = Math.max(-1, Math.min(1, strafe));
    this.touchMoveForward = Math.max(-1, Math.min(1, forward));
    this.touchSprintActive = Boolean(sprintActive);
  }

  public setTouchJumpHeld(held: boolean) {
    this.lastTouchEventTime = performance.now();
    this.notifyControlActivity('touch');
    this.audio.startAmbience();
    if (held && !this.touchJumpHeld) {
      this.jumpJustPressed = true;
      if (this.isBeingDragged) {
        this.struggleJustPressed = true;
      }
    }
    this.touchJumpHeld = held;
  }

  public setTouchDescendHeld(held: boolean) {
    this.lastTouchEventTime = performance.now();
    this.notifyControlActivity('touch');
    this.audio.startAmbience();
    this.touchDescendHeld = held;
  }

  public triggerTouchPrimaryAction() {
    this.lastTouchEventTime = performance.now();
    this.notifyControlActivity('touch');
    this.audio.startAmbience();
    this.triggerPrimaryAction();
  }

  public triggerTouchSecondaryAction() {
    this.lastTouchEventTime = performance.now();
    this.notifyControlActivity('touch');
    this.audio.startAmbience();
    this.triggerSecondaryEmptyAction();
  }

  public equipLeftHand(item: LeftHandItem) {
    if (item === 'none') {
      this.leftHandItem = 'none';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
      this.wateringAnimTimer = 0;
      this.emitHud();
      return;
    }
    if (item === 'potion' || item === 'ingredient') {
      this.toggleOverlay('backpack');
      return;
    }
    if (item === 'empty_flask') {
      this.equipEmptyFlaskInHand();
      return;
    }
    if (item === 'watering_can') {
      if (!this.hasWateringCan) {
        this.audio.playHurt();
        this.showToast('Pegue o Regador ao lado da porta da cabana.');
        return;
      }
      if (this.leftHandItem === 'watering_can') {
        this.leftHandItem = 'none';
        this.wateringAnimTimer = 0;
        this.audio.playTone(280, 0.05, 'triangle', 0.04);
      } else {
        this.leftHandItem = 'watering_can';
        this.equippedPotionId = null;
        this.equippedIngredientId = null;
        this.wateringAnimTimer = 0;
        this.resetBestiaryBookState();
        this.audio.playTone(390, 0.07, 'triangle', 0.055);
      }
      this.emitHud();
      return;
    }
    if (item === 'bestiary') {
      this.toggleBestiaryInHand();
      return;
    }
    if (this.carriedParcels.length === 0) {
      this.showToast('Nenhuma Caixa Embalada na bolsa. Embale na Mesa de Embalagem!');
      return;
    }
    if (this.leftHandItem === 'parcel_box') {
      if (this.carriedParcels.length > 1) {
        const swapped = swapCarriedParcelSlots(this.carriedParcels);
        if (swapped.ok) {
          this.carriedParcels = swapped.parcels;
          this.syncActiveParcelVisual();
          this.showToast(swapped.message);
        }
      } else {
        this.leftHandItem = 'none';
      }
    } else {
      if (this.activeInteractable?.kind === 'delivery_box' && this.carriedParcels.length > 1) {
        const spotId = this.activeInteractable.id.replace(/^delivery-/, '');
        const matchingRack = this.carriedParcels.find(
          (p) => p.slot === 'rack' && (p.houseId === spotId || p.townId === this.activeInteractable?.townId)
        );
        if (matchingRack) {
          const swapped = swapCarriedParcelSlots(this.carriedParcels);
          if (swapped.ok) this.carriedParcels = swapped.parcels;
        }
      }
      this.leftHandItem = 'parcel_box';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
      this.wateringAnimTimer = 0;
      this.resetBestiaryBookState();
      this.syncActiveParcelVisual();
    }
    this.audio.playTone(320, 0.06, 'triangle', 0.05);
    this.emitHud();
  }

  private resetBestiaryBookState() {
    this.bestiaryBookPhase = 'closed';
    this.bestiaryBookOpenProgress = 0;
    this.bestiaryPendingCloseUnequip = false;
    this.bestiaryFlipProgress = 0;
    this.bestiaryPageBounds = null;
  }

  private areBestiaryBoundsEqual(
    a: BestiarySpreadScreenBounds | null,
    b: BestiarySpreadScreenBounds | null
  ): boolean {
    if (a === b) return true;
    if (!a || !b) return false;
    return (
      a.left.leftPct === b.left.leftPct &&
      a.left.topPct === b.left.topPct &&
      a.left.widthPct === b.left.widthPct &&
      a.left.heightPct === b.left.heightPct &&
      a.right.leftPct === b.right.leftPct &&
      a.right.topPct === b.right.topPct &&
      a.right.widthPct === b.right.widthPct &&
      a.right.heightPct === b.right.heightPct
    );
  }

  private syncBestiaryPageBounds(emitIfChanged = true) {
    const canShowDom =
      this.mode === 'playing' &&
      !this.wakeCutscene.active &&
      this.backpackPhase === 'closed' &&
      !this.polaroidViewfinderActive &&
      this.leftHandItem === 'bestiary' &&
      this.bestiaryBookPhase === 'open';
    const nextBounds = canShowDom ? this.viewmodel.getBestiaryOpenPageBounds() : null;
    if (!this.areBestiaryBoundsEqual(this.bestiaryPageBounds, nextBounds)) {
      this.bestiaryPageBounds = nextBounds;
      if (emitIfChanged) {
        this.emitHud();
      }
    }
  }

  private hydrateBestiaryPhotoImages() {
    for (const id of Object.keys(this.bestiaryPhotos) as BestiaryEntryId[]) {
      const dataUrl = this.bestiaryPhotos[id];
      if (!dataUrl || this.bestiaryPhotoImages[id]) continue;
      const img = new Image();
      img.onload = () => {
        this.bestiaryPhotoImages[id] = img;
        this.refreshBestiaryView();
        this.syncPhotoGalleryBoard();
      };
      img.src = dataUrl;
    }
    for (const id of this.bestiaryDiscoveredIds) {
      if (this.bestiaryPhotoImages[id] || this.bestiaryPhotos[id]) continue;
      const entry = BESTIARY_ENTRY_BY_ID[id];
      if (!entry) continue;
      const fallbackUrl = buildFallbackBestiaryPortraitDataUrl(entry);
      if (!fallbackUrl) continue;
      const img = new Image();
      img.onload = () => {
        if (!this.bestiaryPhotoImages[id]) {
          this.bestiaryPhotoImages[id] = img;
          this.refreshBestiaryView();
          this.syncPhotoGalleryBoard();
        }
      };
      img.src = fallbackUrl;
    }
    for (const scenic of this.scenicPolaroidPhotos) {
      if (scenic.image || !scenic.dataUrl) continue;
      const img = new Image();
      img.onload = () => {
        scenic.image = img;
        this.syncPhotoGalleryBoard();
      };
      img.src = scenic.dataUrl;
    }
  }

  private refreshBestiaryView() {
    this.viewmodel.refreshBestiarySpread(
      this.bestiaryLastSpread,
      this.bestiaryDiscoveredIds,
      this.bestiaryPhotoImages
    );
  }

  private syncPhotoGalleryBoard() {
    this.pendingGalleryPinSync = false;
    this.world.syncPhotoGalleryBoard(
      this.bestiaryDiscoveredIds,
      this.bestiaryPhotoImages,
      this.scenicPolaroidPhotos
    );
  }

  private inspectPhotoGalleryBoard() {
    const creatures = this.bestiaryDiscoveredIds.length;
    const scenic = this.scenicPolaroidPhotos.length;
    this.audio.playTone(480, 0.045, 'triangle', 0.04);
    if (creatures === 0 && scenic === 0) {
      this.showToast(
        'Mural de Fotos: nenhuma Polaroid revelada ainda. Use a Câmera [X] na floresta!'
      );
      return;
    }
    const scenicPart = scenic > 0 ? ` e ${scenic} foto(s) da floresta` : '';
    this.showToast(
      `Mural de Fotos: ${creatures}/${BESTIARY_TOTAL_ENTRIES} seres${scenicPart} fixados na parede!`
    );
  }

  public equipBestiaryInHand() {
    if (!this.hasBestiaryKit) {
      this.audio.playHurt();
      this.showToast('Colete a Câmera e o Bestiário na escrivaninha da cabana.');
      return;
    }
    if (this.polaroidViewfinderActive) {
      this.closePolaroidViewfinder(false);
    }
    this.leftHandItem = 'bestiary';
    this.equippedPotionId = null;
    this.equippedIngredientId = null;
    this.wateringAnimTimer = 0;
    this.bestiaryBookPhase = 'closed';
    this.bestiaryBookOpenProgress = 0;
    this.bestiaryPendingCloseUnequip = false;
    this.bestiaryFlipProgress = 0;
    this.refreshBestiaryView();
    this.activeOverlay = 'none';
    this.keysHeld.clear();
    this.audio.playTone(360, 0.06, 'triangle', 0.05);
    this.emitHud();
  }

  public toggleBestiaryInHand(directOpen = true) {
    if (this.mode !== 'playing' || this.wakeCutscene.active) return;
    if (!this.hasBestiaryKit) {
      this.audio.playHurt();
      this.showToast('Colete a Câmera e o Bestiário na escrivaninha da cabana.');
      return;
    }
    if (this.leftHandItem !== 'bestiary') {
      this.equipBestiaryInHand();
      if (directOpen) {
        this.openBestiaryBook();
      }
      return;
    }
    if (this.bestiaryBookPhase === 'open' || this.bestiaryBookPhase === 'opening') {
      this.closeBestiaryBook(true);
    } else if (this.bestiaryBookPhase === 'closing') {
      this.bestiaryPendingCloseUnequip = !this.bestiaryPendingCloseUnequip;
      this.emitHud();
    } else if (directOpen) {
      this.openBestiaryBook();
    } else {
      this.leftHandItem = 'none';
      this.audio.playTone(280, 0.05, 'triangle', 0.04);
      this.emitHud();
    }
  }

  public openBestiaryBook() {
    if (!this.hasBestiaryKit || this.leftHandItem !== 'bestiary') return;
    if (this.bestiaryBookPhase === 'open' || this.bestiaryBookPhase === 'opening') return;
    if (this.polaroidViewfinderActive) {
      this.closePolaroidViewfinder(false);
    }
    this.bestiaryPendingCloseUnequip = false;
    this.bestiaryBookPhase = 'opening';
    this.refreshBestiaryView();
    void ensureBestiaryPixelFontLoaded().then(() => {
      if (!this.disposed) {
        this.refreshBestiaryView();
      }
    });
    this.isDraggingLook = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.audio.playBestiaryBookToggle(true);
    this.emitHud();
  }

  public closeBestiaryBook(unequipAfterClose = false) {
    if (this.leftHandItem !== 'bestiary') return;
    if (this.bestiaryBookPhase === 'closed') {
      if (unequipAfterClose) {
        this.leftHandItem = 'none';
        this.emitHud();
      }
      return;
    }
    this.bestiaryPendingCloseUnequip = unequipAfterClose;
    this.bestiaryPageBounds = null;
    if (this.bestiaryBookPhase !== 'closing') {
      this.bestiaryBookPhase = 'closing';
      this.audio.playBestiaryBookToggle(false);
      this.emitHud();
    }
  }

  public stepBestiaryPage(delta: 1 | -1) {
    if (this.leftHandItem !== 'bestiary' || this.bestiaryBookPhase !== 'open') return;
    const next = clampBestiarySpread(this.bestiaryLastSpread + delta);
    if (next === this.bestiaryLastSpread) {
      if (delta < 0 && this.bestiaryLastSpread === 0) {
        this.closeBestiaryBook(false);
      }
      return;
    }
    this.bestiaryLastSpread = next;
    this.bestiaryFlipDirection = delta;
    this.bestiaryFlipProgress = 0.01;
    this.refreshBestiaryView();
    this.audio.playBestiaryPageFlip();
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  public jumpBestiaryToSpread(spread: number) {
    if (this.leftHandItem !== 'bestiary' || this.bestiaryBookPhase !== 'open') return;
    const target = clampBestiarySpread(spread);
    if (target === this.bestiaryLastSpread) return;
    this.bestiaryFlipDirection = target > this.bestiaryLastSpread ? 1 : -1;
    this.bestiaryLastSpread = target;
    this.bestiaryFlipProgress = 0.01;
    this.refreshBestiaryView();
    this.audio.playBestiaryPageFlip();
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  public togglePolaroidViewfinder() {
    if (
      this.mode !== 'playing' ||
      this.wakeCutscene.active ||
      this.jumpscareTimer > 0 ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none' ||
      this.backpackPhase !== 'closed'
    ) {
      return;
    }
    if (!this.hasBestiaryKit) {
      this.audio.playHurt();
      this.showToast('Colete a Câmera Polaroid e o Bestiário na escrivaninha da cabana.');
      return;
    }
    if (this.polaroidDevelopTimer > 0.25) {
      this.audio.playHurt();
      this.showToast('Aguarde a foto terminar de revelar na câmera!');
      return;
    }
    if (this.polaroidViewfinderActive) {
      this.closePolaroidViewfinder(true);
      return;
    }
    if (this.leftHandItem === 'bestiary' && this.bestiaryBookPhase !== 'closed') {
      this.resetBestiaryBookState();
    }
    this.polaroidZoom = clampCameraZoom(
      this.polaroidZoom,
      this.upgrades.cameraLensLevel,
      this.upgrades.cameraWideAngleLevel
    );
    this.polaroidViewfinderActive = true;
    this.camera.fov = getCameraFovForZoom(this.polaroidZoom);
    this.camera.updateProjectionMatrix();
    this.audio.playTone(540, 0.045, 'triangle', 0.05);
    this.emitHud();
  }

  public closePolaroidViewfinder(playSound = false) {
    if (!this.polaroidViewfinderActive && this.camera.fov === 70) return;
    this.polaroidViewfinderActive = false;
    this.camera.fov = 70;
    this.camera.updateProjectionMatrix();
    if (playSound) {
      this.audio.playTone(340, 0.045, 'triangle', 0.045);
    }
    this.emitHud();
  }

  public adjustPolaroidZoom(deltaSteps: number) {
    if (!this.polaroidViewfinderActive) return;
    const nextZoom = stepCameraZoom(
      this.polaroidZoom,
      deltaSteps,
      this.upgrades.cameraLensLevel,
      this.upgrades.cameraWideAngleLevel
    );
    if (nextZoom === this.polaroidZoom) return;
    this.polaroidZoom = nextZoom;
    this.camera.fov = getCameraFovForZoom(this.polaroidZoom);
    this.camera.updateProjectionMatrix();
    this.audio.playTone(nextZoom > 1 ? 660 : nextZoom < 1 ? 440 : 520, 0.025, 'sine', 0.03);
    this.emitHud();
  }

  public capturePolaroidPhoto() {
    if (
      this.mode !== 'playing' ||
      !this.hasBestiaryKit ||
      !this.polaroidViewfinderActive ||
      this.polaroidDevelopTimer > 0.25
    ) {
      return;
    }

    // Gather visible creatures (monsters + wildlife critters) framed by camera
    this.camera.updateMatrixWorld(true);
    this.camera.getWorldDirection(this._forward);
    const candidates: CameraSubjectCandidate[] = [];

    for (const m of this.world.monsters) {
      if (!m.group.visible) continue;
      candidates.push({
        id: m.sim.archetype,
        x: m.group.position.x,
        y: m.group.position.y + (m.sim.archetype === 'vine_hanged' ? 1.15 : 1.1),
        z: m.group.position.z,
        radius: 1.2,
        priorityWeight: 1.45,
      });
    }

    for (const c of this.world.critters) {
      if (!c.group.visible || c.captured) continue;
      c.group.getWorldPosition(this._v1);
      candidates.push({
        id: c.kind,
        x: this._v1.x,
        y: this._v1.y + 0.42,
        z: this._v1.z,
        radius: 0.72,
        priorityWeight: 1.05,
      });
    }

    for (const res of this.world.townResidents) {
      if (!res.group.visible) continue;
      res.group.getWorldPosition(this._v1);
      candidates.push({
        id: res.id,
        x: this._v1.x,
        y: this._v1.y + 1.05,
        z: this._v1.z,
        radius: 0.9,
        priorityWeight: 1.3,
        maxDistanceOverride: 20,
      });
    }

    for (const landmark of this.world.townPhotoLandmarks) {
      candidates.push({
        id: landmark.id,
        x: landmark.x,
        y: landmark.y,
        z: landmark.z,
        radius: landmark.radius,
        priorityWeight: 1.05,
        maxDistanceOverride: 58,
      });
    }

    const shotEval = evaluateCameraShotTargets(
      this.camera.position,
      this._forward,
      70,
      this.polaroidZoom,
      candidates
    );

    // Offscreen 112x96 snapshot with subtle flash lift so night silhouettes stay legible
    const prevAspect = this.camera.aspect;
    const prevFov = this.camera.fov;
    const prevTarget = this.renderer.getRenderTarget();
    const prevLanternIntensity = this.playerLanternLight.intensity;
    const prevLanternDist = this.playerLanternLight.distance;

    this.playerLanternLight.intensity = Math.max(prevLanternIntensity, 4.2);
    this.playerLanternLight.distance = Math.max(
      prevLanternDist,
      28 * Math.max(1, this.polaroidZoom)
    );
    this.syncPs1LightUniforms();

    this.camera.aspect = 112 / 96;
    this.camera.fov = getCameraFovForZoom(this.polaroidZoom);
    this.camera.updateProjectionMatrix();

    this.renderer.setRenderTarget(this.photoCaptureRT);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    this.renderer.readRenderTargetPixels(
      this.photoCaptureRT,
      0,
      0,
      112,
      96,
      this.photoCapturePixels
    );

    this.renderer.setRenderTarget(prevTarget);
    this.camera.aspect = prevAspect;
    this.camera.fov = prevFov;
    this.camera.updateProjectionMatrix();
    this.playerLanternLight.intensity = prevLanternIntensity;
    this.playerLanternLight.distance = prevLanternDist;
    this.syncPs1LightUniforms();

    const snapCanvas = document.createElement('canvas');
    snapCanvas.width = 112;
    snapCanvas.height = 96;
    const snapCtx = snapCanvas.getContext('2d');
    let dataUrl = '';
    if (snapCtx) {
      const imgData = snapCtx.createImageData(112, 96);
      const dst = imgData.data;
      const src = this.photoCapturePixels;
      for (let y = 0; y < 96; y++) {
        const srcRow = (95 - y) * 112 * 4;
        const dstRow = y * 112 * 4;
        for (let x = 0; x < 112; x++) {
          const si = srcRow + x * 4;
          const di = dstRow + x * 4;
          // Linear -> sRGB gamma + slight warm Polaroid exposure boost + 15-bit PS1 snap
          const r = Math.min(255, Math.round(Math.pow(src[si] / 255, 1 / 2.2) * 265) & 0xf8);
          const g = Math.min(255, Math.round(Math.pow(src[si + 1] / 255, 1 / 2.2) * 262) & 0xf8);
          const b = Math.min(255, Math.round(Math.pow(src[si + 2] / 255, 1 / 2.2) * 255) & 0xf8);
          dst[di] = r;
          dst[di + 1] = g;
          dst[di + 2] = b;
          dst[di + 3] = 255;
        }
      }
      snapCtx.putImageData(imgData, 0, 0);
      try {
        dataUrl = snapCanvas.toDataURL('image/png');
      } catch {
        dataUrl = '';
      }
    }

    this.viewmodel.setPolaroidCapturedImage(snapCanvas);

    const capturedIds = selectBestiaryCaptureTargets(shotEval);
    if (capturedIds.length > 0) {
      const reg = registerBestiaryPhotoSubjects(this.bestiaryDiscoveredIds, capturedIds);
      this.bestiaryDiscoveredIds = reg.nextIds;
      for (const id of reg.updatedPhotoIds) {
        this.bestiaryPhotoImages[id] = snapCanvas;
        if (dataUrl) {
          this.bestiaryPhotos[id] = dataUrl;
        }
      }
      saveBestiaryPhotosCache(this.bestiaryPhotos);
      this.refreshBestiaryView();
      this.bestiaryAlertText = reg.alertMessage ?? 'Foto adicionada ao Bestiário';
      this.bestiaryAlertTimer = 3.2;
      this.notifyProgressChanged(false);
    } else {
      const locLabel = this.isCameraInsideCabin()
        ? `Cabana · Dia ${this.day}`
        : `Floresta · Dia ${this.day}`;
      this.scenicPolaroidPhotos = [
        ...this.scenicPolaroidPhotos,
        {
          id: `scenic_${this.day}_${Date.now()}`,
          label: locLabel,
          day: this.day,
          dataUrl,
          image: snapCanvas,
        },
      ].slice(-MAX_SCENIC_POLAROID_PHOTOS);
      saveScenicPolaroidsCache(this.scenicPolaroidPhotos);
    }

    this.polaroidViewfinderActive = false;
    this.camera.fov = 70;
    this.camera.updateProjectionMatrix();
    this.polaroidFlashAlpha = 1.0;
    this.polaroidDevelopTimer = POLAROID_DEVELOP_ANIM_DURATION;
    this.pendingGalleryPinSync = true;
    this.audio.playPolaroidShutter();
    window.setTimeout(() => {
      if (!this.disposed) {
        this.audio.playPolaroidDevelop();
      }
    }, 150);
    this.emitHud();
  }

  private collectStudyKit() {
    if (this.hasBestiaryKit) return;
    this.hasBestiaryKit = true;
    this.world.syncStudyDeskKit(false);
    this.studyPickupAnimTimer = STUDY_PICKUP_ANIM_DURATION;
    this.syncBackpackContents();
    this.audio.playStudyPickupClothAndStrap();
    this.showToast('Câmera Polaroid [X] e Bestiário [Z] coletados!');
    this.notifyProgressChanged(true);
    this.emitHud();
  }

  private handleBestiaryBookClick(clientX: number, clientY: number): boolean {
    if (this.leftHandItem !== 'bestiary') return false;
    let ndcX = 0;
    let ndcY = 0;
    if (!this.isPointerLocked) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
        ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
      }
    }
    if (this.bestiaryBookPhase === 'closed') {
      if (!this.isPointerLocked) {
        const hitCover = this.viewmodel.raycastBestiaryClick(
          ndcX,
          ndcY,
          this.bestiaryLastSpread,
          this.bestiaryDiscoveredIds,
          false
        );
        if (!hitCover) {
          return false;
        }
      }
      this.openBestiaryBook();
      return true;
    }
    if (this.bestiaryBookPhase !== 'open' || this.bestiaryFlipProgress > 0) {
      return true;
    }
    const hit = this.viewmodel.raycastBestiaryClick(
      ndcX,
      ndcY,
      this.bestiaryLastSpread,
      this.bestiaryDiscoveredIds,
      true
    );
    if (!hit) {
      // Fallback: left half navigates back, right half turns page forward
      if (ndcX < -0.05) {
        this.stepBestiaryPage(-1);
      } else {
        this.stepBestiaryPage(1);
      }
      return true;
    }
    if (hit.kind === 'index_row' && hit.spread !== undefined) {
      this.jumpBestiaryToSpread(hit.spread);
      return true;
    }
    if (hit.kind === 'left_page') {
      this.stepBestiaryPage(-1);
      return true;
    }
    if (hit.kind === 'right_page') {
      this.stepBestiaryPage(1);
      return true;
    }
    this.openBestiaryBook();
    return true;
  }

  public requestPointerLock() {
    if (
      this.mode !== 'playing' ||
      this.wakeCutscene.active ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none' ||
      this.backpackPhase !== 'closed' ||
      (this.leftHandItem === 'bestiary' && this.bestiaryBookPhase === 'open')
    )
      return;
    const canvas = this.renderer.domElement;
    if (document.pointerLockElement !== canvas) {
      try {
        const res = canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {
        // fallback drag look still works
      }
    }
  }

  private showToast(msg: string) {
    this.toastMessage = msg;
    this.toastTimer = 4.2;
    this.emitHud();
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('pointerdown', this.handleGlobalPointerDown, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibility);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('mousedown', this.handleMouseDown);
    canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    canvas.addEventListener('contextmenu', this.handleContextMenu);
    canvas.addEventListener('touchstart', this.handleCanvasTouchStart, { passive: false });
    canvas.addEventListener('touchmove', this.handleCanvasTouchMove, { passive: false });
    canvas.addEventListener('touchend', this.handleCanvasTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', this.handleCanvasTouchEnd, { passive: false });
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleResize = () => {
    const w = Math.max(320, this.container.clientWidth || window.innerWidth);
    const h = Math.max(200, this.container.clientHeight || window.innerHeight);
    const ps1 = computePs1InternalSize(w, h);
    this.renderer.setSize(ps1.width, ps1.height, false);
    this.ps1RenderTarget.setSize(ps1.width, ps1.height);
    this.ps1Uniforms.uSnapResolution.value.set(ps1.width, ps1.height);
    this.viewmodel.uniforms.uSnapResolution.value.set(ps1.width, ps1.height);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.viewmodel.camera.aspect = w / h;
    this.viewmodel.camera.updateProjectionMatrix();
    this.syncBestiaryPageBounds(true);
  };

  private handleGlobalPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch') {
      this.lastTouchEventTime = performance.now();
      this.notifyControlActivity('touch');
    } else if (e.pointerType === 'mouse' && performance.now() - this.lastTouchEventTime > 700) {
      this.notifyControlActivity('pc');
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const target = e.target;
    if (
      this.uiModalBlocked ||
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLElement && target.isContentEditable)
    ) {
      return;
    }
    this.notifyControlActivity('pc');
    const code = e.code;
    if (this.mode === 'title') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startNewGame();
      }
      return;
    }

    if (this.mode === 'playing' && this.wakeCutscene.active) {
      if (!e.repeat && (code === 'Space' || code === 'KeyE' || code === 'Enter' || code === 'Escape')) {
        e.preventDefault();
        this.skipWakeCutscene();
      }
      return;
    }

    if (this.activeDialogue !== null) {
      if (code === 'Escape' || code === 'KeyE') {
        e.preventDefault();
        this.closeDialogueModal();
      }
      return;
    }

    if (this.activeStation !== 'none') {
      if (code === 'Escape' || code === 'KeyE') {
        e.preventDefault();
        this.closeStationModal();
      }
      return;
    }

    if (this.backpackPhase === 'opening' || this.backpackPhase === 'open') {
      if (code === 'Escape' || code === 'Digit1') {
        e.preventDefault();
        this.closeBackpack3D();
      } else if (code === 'Digit2') {
        e.preventDefault();
        this.snapCloseBackpack3D();
        this.toggleOverlay('list');
      } else if (code === 'Digit3') {
        e.preventDefault();
        this.snapCloseBackpack3D();
        this.toggleOverlay('map');
      } else if (code === 'KeyZ' && !e.repeat) {
        e.preventDefault();
        this.snapCloseBackpack3D();
        this.toggleBestiaryInHand(true);
      } else if (this.backpackPhase === 'open') {
        if (code === 'ArrowLeft' || code === 'KeyA') {
          e.preventDefault();
          this.moveBackpackKeyboardSelection(-1, 0);
        } else if (code === 'ArrowRight' || code === 'KeyD') {
          e.preventDefault();
          this.moveBackpackKeyboardSelection(1, 0);
        } else if (code === 'ArrowUp' || code === 'KeyW') {
          e.preventDefault();
          this.moveBackpackKeyboardSelection(0, -1);
        } else if (code === 'ArrowDown' || code === 'KeyS') {
          e.preventDefault();
          this.moveBackpackKeyboardSelection(0, 1);
        } else if (code === 'Tab') {
          e.preventDefault();
          this.moveBackpackKeyboardSelection(0, 0, e.shiftKey ? -1 : 1);
        } else if ((code === 'Enter' || code === 'Space' || code === 'KeyE') && !e.repeat) {
          e.preventDefault();
          if (this.backpackHoveredEntry) {
            this.handleBackpackClickSelection();
          } else {
            this.moveBackpackKeyboardSelection(0, 0, 1);
          }
        }
      }
      return;
    }

    if (this.backpackPhase === 'closing') {
      if (code === 'Digit1') {
        e.preventDefault();
        this.openBackpack3D();
      }
      return;
    }

    if (this.activeOverlay !== 'none') {
      if (code === 'Escape' || code === 'KeyE') {
        if (!e.repeat) {
          e.preventDefault();
          this.closeOverlay(true);
        }
      } else if (code === 'Digit1') {
        if (!e.repeat) {
          e.preventDefault();
          this.closeOverlay(false);
          this.toggleBackpack3D();
        }
      } else if (code === 'Digit2') {
        if (!e.repeat) {
          e.preventDefault();
          this.toggleOverlay('list');
        }
      } else if (code === 'Digit3') {
        if (!e.repeat) {
          e.preventDefault();
          this.toggleOverlay('map');
        }
      } else if (code === 'KeyZ') {
        if (!e.repeat) {
          e.preventDefault();
          this.closeOverlay(false);
          this.toggleBestiaryInHand(true);
        }
      }
      return;
    }

    if (code === 'Escape' && !this.isPointerLocked) {
      if (this.polaroidViewfinderActive) {
        e.preventDefault();
        this.closePolaroidViewfinder(true);
        return;
      }
      if (this.leftHandItem === 'bestiary' && this.bestiaryBookPhase === 'open') {
        e.preventDefault();
        this.closeBestiaryBook(false);
        return;
      }
    }

    if (code === 'KeyP' || (code === 'Escape' && !this.isPointerLocked)) {
      if (this.mode === 'playing' || this.mode === 'paused') {
        e.preventDefault();
        this.togglePause();
        return;
      }
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (code === 'KeyB') {
      if (this.mode === 'playing' || this.mode === 'paused') {
        this.toggleHeadBob();
      }
      return;
    }

    if (this.mode !== 'playing') return;

    if (!this.keysHeld.has(code)) {
      if (code === 'Space') this.jumpJustPressed = true;
      if (code === 'KeyE') this.triggerPrimaryAction();
      if (code === 'KeyF') this.triggerSecondaryEmptyAction();
      if (code === 'KeyR') this.useOilFlaskJustPressed = true;
      if (code === 'Digit1') this.toggleBackpack3D();
      if (code === 'KeyG') this.useSoundFlaskJustPressed = true;
      if (code === 'KeyT') this.useSweetJustPressed = true;
      if (code === 'KeyK') this.useSprintTonicJustPressed = true;
      if (code === 'KeyZ') this.toggleBestiaryInHand(true);
      if (code === 'KeyX') this.togglePolaroidViewfinder();
      if (code === 'Equal' || code === 'NumpadAdd') this.adjustPolaroidZoom(1);
      if (code === 'Minus' || code === 'NumpadSubtract') this.adjustPolaroidZoom(-1);
      if (code === 'KeyH') this.useHotTeaJustPressed = true;
      if (code === 'KeyJ') this.useWarmElixirJustPressed = true;
      if (code === 'KeyV' && this.hasRaincoat && this.wearingRaincoat) this.unequipRaincoat();
      if (code === 'Digit2') this.toggleOverlay('list');
      if (code === 'Digit3') this.toggleOverlay('map');
      if (code === 'Digit4') this.equipLeftHand('watering_can');
      if (code === 'Digit5') this.equipLeftHand('parcel_box');
    }
    this.keysHeld.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private handleWindowBlur = () => {
    this.keysHeld.clear();
    this.resetTouchInputs();
    this.isDraggingLook = false;
  };

  private handleVisibility = () => {
    if (document.hidden) {
      this.keysHeld.clear();
      this.resetTouchInputs();
      this.isDraggingLook = false;
    }
  };

  private handlePointerLockChange = () => {
    this.isPointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private updateBackpackNdcFromClient(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.backpackMouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.backpackMouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handleCanvasTouchStart = (e: TouchEvent) => {
    this.lastTouchEventTime = performance.now();
    this.notifyControlActivity('touch');
    if (
      this.mode !== 'playing' ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none'
    ) {
      return;
    }
    e.preventDefault();
    this.audio.startAmbience();

    if (this.wakeCutscene.active) {
      this.skipWakeCutscene();
      return;
    }

    const touch = e.changedTouches[0];
    if (!touch) return;

    if (this.backpackPhase !== 'closed') {
      this.backpackSelectionMode = 'pointer';
      this.activeLookTouchId = touch.identifier;
      this.lookTouchStartX = touch.clientX;
      this.lookTouchStartY = touch.clientY;
      this.lookTouchMoved = false;
      this.updateBackpackNdcFromClient(touch.clientX, touch.clientY);
      if (this.backpackPhase === 'open') {
        this.updateBackpackHover();
      }
      return;
    }

    if (this.activeLookTouchId === null) {
      this.activeLookTouchId = touch.identifier;
      this.lastLookTouchX = touch.clientX;
      this.lastLookTouchY = touch.clientY;
      this.lookTouchStartX = touch.clientX;
      this.lookTouchStartY = touch.clientY;
      this.lookTouchMoved = false;
    }
  };

  private handleCanvasTouchMove = (e: TouchEvent) => {
    this.lastTouchEventTime = performance.now();
    if (this.activeLookTouchId === null) return;
    let tracked: Touch | null = null;
    for (let i = 0; i < e.touches.length; i++) {
      if (e.touches[i].identifier === this.activeLookTouchId) {
        tracked = e.touches[i];
        break;
      }
    }
    if (!tracked) return;
    e.preventDefault();

    if (Math.hypot(tracked.clientX - this.lookTouchStartX, tracked.clientY - this.lookTouchStartY) > 10) {
      this.lookTouchMoved = true;
    }

    if (this.backpackPhase !== 'closed') {
      this.updateBackpackNdcFromClient(tracked.clientX, tracked.clientY);
      if (this.backpackPhase === 'open') {
        this.updateBackpackHover();
      }
      return;
    }

    const dx = tracked.clientX - this.lastLookTouchX;
    const dy = tracked.clientY - this.lastLookTouchY;
    this.lastLookTouchX = tracked.clientX;
    this.lastLookTouchY = tracked.clientY;
    const sens = 0.0042;
    this.pendingYawDelta -= dx * sens;
    this.pendingPitchDelta -= dy * sens;
  };

  private handleCanvasTouchEnd = (e: TouchEvent) => {
    this.lastTouchEventTime = performance.now();
    if (this.activeLookTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === this.activeLookTouchId) {
        if (this.backpackPhase === 'open' && !this.lookTouchMoved) {
          this.updateBackpackNdcFromClient(t.clientX, t.clientY);
          this.updateBackpackHover();
          this.handleBackpackClickSelection();
        } else if (
          this.backpackPhase === 'closed' &&
          !this.lookTouchMoved &&
          !this.wakeCutscene.active
        ) {
          if (this.polaroidViewfinderActive) {
            this.capturePolaroidPhoto();
          } else if (
            this.leftHandItem === 'bestiary' &&
            (this.bestiaryBookPhase === 'open' || this.bestiaryBookPhase === 'closed') &&
            this.handleBestiaryBookClick(t.clientX, t.clientY)
          ) {
            // handled bestiary 3D touch click
          } else {
            this.tryDirectTapOnCabinProp(t.clientX, t.clientY);
          }
        }
        this.activeLookTouchId = null;
        break;
      }
    }
  };

  private handleWheel = (e: WheelEvent) => {
    if (
      this.mode !== 'playing' ||
      this.wakeCutscene.active ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none' ||
      this.backpackPhase !== 'closed'
    ) {
      return;
    }
    if (this.polaroidViewfinderActive) {
      e.preventDefault();
      this.adjustPolaroidZoom(e.deltaY < 0 ? 1 : -1);
      return;
    }
    if (
      this.leftHandItem === 'bestiary' &&
      this.bestiaryBookPhase === 'open' &&
      this.bestiaryFlipProgress <= 0
    ) {
      e.preventDefault();
      this.stepBestiaryPage(e.deltaY > 0 ? 1 : -1);
    }
  };

  private handleMouseDown = (e: MouseEvent) => {
    if (performance.now() - this.lastTouchEventTime < 700) return;
    this.notifyControlActivity('pc');
    if (
      this.mode !== 'playing' ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none'
    )
      return;
    if (this.backpackPhase !== 'closed') {
      if (e.button === 0 && this.backpackPhase === 'open') {
        this.backpackSelectionMode = 'pointer';
        this.updateBackpackNdcFromClient(e.clientX, e.clientY);
        this.updateBackpackHover();
        this.handleBackpackClickSelection();
      }
      return;
    }
    this.audio.startAmbience();
    if (this.wakeCutscene.active) {
      if (e.button === 0) {
        e.preventDefault();
        this.skipWakeCutscene();
      }
      return;
    }
    if (this.polaroidViewfinderActive) {
      if (e.button === 0) {
        e.preventDefault();
        this.capturePolaroidPhoto();
      } else if (e.button === 2) {
        e.preventDefault();
        this.closePolaroidViewfinder(true);
      }
      return;
    }
    if (e.button === 2) {
      e.preventDefault();
      if (
        this.leftHandItem === 'bestiary' &&
        (this.bestiaryBookPhase === 'open' || this.bestiaryBookPhase === 'opening')
      ) {
        if (this.bestiaryLastSpread > 0 && this.bestiaryBookPhase === 'open') {
          this.jumpBestiaryToSpread(0);
        } else {
          this.closeBestiaryBook(false);
        }
        return;
      }
      this.toggleLanternMode();
      return;
    }
    if (e.button === 0 && !this.isPointerLocked && this.tryDirectOrderBoardClick(e.clientX, e.clientY)) {
      return;
    }
    if (e.button === 0 && this.activeOrderBoardTarget?.orderId) {
      this.openOrderBoardSlip(this.activeOrderBoardTarget.slotIndex);
      return;
    }
    if (
      e.button === 0 &&
      (this.activeInteractable?.kind === 'lamp_cord' ||
        this.activeInteractable?.kind === 'window_curtain' ||
        this.activeInteractable?.kind === 'cabin_door')
    ) {
      this.handleInteract();
      return;
    }
    if (
      e.button === 0 &&
      this.leftHandItem === 'bestiary' &&
      (this.bestiaryBookPhase === 'closed' || this.bestiaryBookPhase === 'open')
    ) {
      if (this.handleBestiaryBookClick(e.clientX, e.clientY)) {
        return;
      }
    }
    this.isDraggingLook = true;
    if (this.getActiveControlMode() === 'pc') {
      this.requestPointerLock();
    }
  };

  private handleMouseUp = () => {
    this.isDraggingLook = false;
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (performance.now() - this.lastTouchEventTime < 700) return;
    if (
      this.mode !== 'playing' ||
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none'
    )
      return;
    if (this.backpackPhase !== 'closed') {
      this.backpackSelectionMode = 'pointer';
      this.updateBackpackNdcFromClient(e.clientX, e.clientY);
      if (this.backpackPhase === 'open') {
        this.updateBackpackHover();
      }
      return;
    }
    if (this.isPointerLocked || this.isDraggingLook) {
      const sens = 0.0024;
      this.pendingYawDelta -= e.movementX * sens;
      this.pendingPitchDelta -= e.movementY * sens;
    }
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private isCameraInsideCabin(): boolean {
    if (this.mode !== 'playing') return false;
    const baseY = groundHeightAt(CABIN_CENTER.x, CABIN_CENTER.z);
    return (
      Math.abs(this.camera.position.x - CABIN_CENTER.x) < 3.4 &&
      Math.abs(this.camera.position.z - CABIN_CENTER.z) < 3.4 &&
      this.camera.position.y >= baseY &&
      this.camera.position.y < baseY + 4.5
    );
  }

  private syncPs1LightUniforms() {
    const viewMatrix = this.camera.matrixWorldInverse;

    this._v1.set(0, 1, 0).transformDirection(viewMatrix).normalize();
    this.ps1Uniforms.uHemiViewDir.value.copy(this._v1);
    this.ps1Uniforms.uHemiSkyColor.value.copy(this.hemiLight.color);
    this.ps1Uniforms.uHemiGroundColor.value.copy(this.hemiLight.groundColor);
    this.ps1Uniforms.uHemiIntensity.value = this.hemiLight.intensity;

    this._sunDir.copy(this.sunLight.position).normalize().transformDirection(viewMatrix).normalize();
    this.ps1Uniforms.uSunViewDir.value.copy(this._sunDir);
    this.ps1Uniforms.uSunColor.value.copy(this.sunLight.color);
    this.ps1Uniforms.uSunIntensity.value = this.sunLight.intensity;

    this._v1.copy(this.playerLanternLight.position).applyMatrix4(viewMatrix);
    this.ps1Uniforms.uLanternViewPos.value.copy(this._v1);
    this.ps1Uniforms.uLanternColor.value.copy(this.playerLanternLight.color);
    this.ps1Uniforms.uLanternIntensity.value = this.playerLanternLight.intensity;
    this.ps1Uniforms.uLanternRadius.value = this.playerLanternLight.distance;

    // Inside cabin: central ceiling lamp + warm hearth, candles & window sky bounce lights illuminate PS1 Gouraud interior
    const activeLightPool = this.isCameraInsideCabin()
      ? this.world.cabinLights
      : this.world.ambientLights;

    // Sort ambient world lights by squared distance to camera so all 3 towns' low streetlamps light up smoothly
    const sortedLights = activeLightPool
      .map((pl) => {
        pl.getWorldPosition(this._v2);
        return { pl, distSq: this._v2.distanceToSquared(this.camera.position) };
      })
      .sort((a, b) => a.distSq - b.distSq);

    for (let i = 0; i < PS1_WORLD_LIGHT_COUNT; i++) {
      if (i < sortedLights.length) {
        const pl = sortedLights[i].pl;
        pl.getWorldPosition(this._v2).applyMatrix4(viewMatrix);
        this.ps1Uniforms.uWorldLightViewPos.value[i].copy(this._v2);
        this.ps1Uniforms.uWorldLightColors.value[i].copy(pl.color);
        this.ps1Uniforms.uWorldLightIntensities.value[i] = pl.intensity;
        this.ps1Uniforms.uWorldLightRadii.value[i] = pl.distance;
      } else {
        this.ps1Uniforms.uWorldLightIntensities.value[i] = 0;
        this.ps1Uniforms.uWorldLightRadii.value[i] = 0;
      }
    }
  }

  private loop = (timestamp: number) => {
    if (this.disposed) return;

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;
    this.ps1Uniforms.uTime.value = this.elapsed;

    this.updateWorldAnimations(dt);
    this.updateParticles(dt);

    if (this.mode === 'title') {
      const angle = this.elapsed * 0.14;
      this.camera.position.set(
        Math.sin(angle) * 14,
        5.2 + Math.sin(this.elapsed * 0.4) * 0.4,
        10 + Math.cos(angle) * 9
      );
      this.camera.lookAt(0, 1.8, 7.5);
      this.camera.updateMatrixWorld();
      this.playerLanternLight.position.set(0, 2.2, 5.2);
      this.playerLanternLight.intensity = 2.6;
      this.activeLightningFlash = 0;
      this.rainLines.visible = false;
      this.boltLines.visible = false;
      this.audio.silenceDragonflyFlightAudio();
    } else if (this.mode === 'playing') {
      this.stepGameplay(dt);
    } else {
      this.activeLightningFlash = 0;
      this.audio.silenceDragonflyFlightAudio();
    }

    this.updateAtmosphere(dt);
    this.syncPs1LightUniforms();

    const readingOpenBestiary =
      this.mode === 'playing' &&
      !this.wakeCutscene.active &&
      this.backpackPhase === 'closed' &&
      !this.polaroidViewfinderActive &&
      this.leftHandItem === 'bestiary' &&
      (this.bestiaryBookPhase !== 'closed' || this.bestiaryBookOpenProgress > 0.02);

    const hasViewmodelInPass1 =
      this.mode === 'playing' &&
      !this.wakeCutscene.active &&
      this.backpackPhase !== 'opening' &&
      this.backpackPhase !== 'open' &&
      !readingOpenBestiary &&
      !this.polaroidViewfinderActive &&
      (this.studyPickupAnimTimer > 0 ||
        this.polaroidDevelopTimer > 0 ||
        this.wearingRaincoat ||
        (!this.body.isMounted &&
          (this.isCarryingBox() ||
            this.isHoldingPotion() ||
            this.isHoldingEmptyFlask() ||
            this.isHoldingIngredient() ||
            this.isHoldingWateringCan() ||
            this.leftHandItem === 'bestiary')));

    // Pass 1: Render low-res PS1 3D world + carried item viewmodel
    this.renderer.setRenderTarget(this.ps1RenderTarget);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    if (hasViewmodelInPass1) {
      this.renderer.clearDepth();
      this.renderer.render(this.viewmodel.scene, this.viewmodel.camera);
    }

    // Pass 2: Fullscreen Bayer 4x4 ordered dithering + 15-bit RGB quantization to screen
    this.renderer.setRenderTarget(null);
    this.renderer.clear();
    this.renderer.render(this.ps1PostPass.scene, this.ps1PostPass.camera);

    // Pass 3: Render opened 3D Bestiary book directly at viewport sharpness so bitmap text & Polaroids remain readable
    if (readingOpenBestiary) {
      this.renderer.clearDepth();
      this.renderer.render(this.viewmodel.scene, this.viewmodel.camera);
    }

    if (this.isSoftwareGl) {
      this.scheduleAfterDraw();
    } else {
      this.frameId = requestAnimationFrame(this.loop);
    }
  };

  private scheduleAfterDraw() {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(() => {
          this.loop(performance.now());
        }, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateAtmosphere(dt: number) {
    const atmo = computeAtmosphere(this.hourFloat);
    const inFog = this.mode === 'playing' && isInCrossroadsFog(this.body.x, this.body.z);
    const stormDarken = this.mode === 'playing' ? this.weatherState.rainIntensity * 0.25 : 0;
    const flash = this.mode === 'playing' ? this.activeLightningFlash : 0;
    const isNearFlash = this.lightningKind === 'near';

    this.fog.color.setHex(inFog ? 0x222947 : atmo.fogHex);
    if (stormDarken > 0.01) {
      this._flashColor.setHex(0x060a16);
      this.fog.color.lerp(this._flashColor, stormDarken);
    }
    this.fog.near = inFog ? 3.5 : Math.max(1.8, atmo.fogNear - stormDarken * 0.6);
    this.fog.far = (inFog ? 19.0 : Math.max(14.5, atmo.fogFar - stormDarken * 4.5)) + flash * (isNearFlash ? 28 : 11);

    (this.scene.background as THREE.Color).setHex(atmo.skyHex);
    if (stormDarken > 0.01) {
      this._flashColor.setHex(0x040712);
      (this.scene.background as THREE.Color).lerp(this._flashColor, stormDarken);
    }

    if (flash > 0.005) {
      this._flashColor.setHex(isNearFlash ? 0xd9edff : 0x8aa8f0);
      this.fog.color.lerp(this._flashColor, Math.min(0.82, flash * (isNearFlash ? 0.78 : 0.48)));
      (this.scene.background as THREE.Color).lerp(
        this._flashColor,
        Math.min(0.92, flash * (isNearFlash ? 0.88 : 0.56))
      );
    }

    const celestial = computeCelestialSkyPositions(this.hourFloat, 122);
    const activeSkyDir = celestial.sunPos.y >= 0 ? celestial.sunPos : celestial.moonPos;

    this.sunLight.color.setHex(atmo.sunColorHex);
    this.sunLight.intensity = atmo.sunIntensity;
    this.sunLight.position.set(
      activeSkyDir.x * 0.28,
      Math.max(8, activeSkyDir.y * 0.28),
      activeSkyDir.z * 0.28
    );

    this.hemiLight.color.setHex(atmo.hemiSkyHex);
    this.hemiLight.groundColor.setHex(atmo.hemiGroundHex);
    this.hemiLight.intensity = atmo.hemiIntensity;

    if (flash > 0.005) {
      this._flashColor.setHex(isNearFlash ? 0xdff2ff : 0x99b8ff);
      this.sunLight.color.lerp(this._flashColor, Math.min(1, flash * 1.1));
      this.sunLight.intensity += flash * (isNearFlash ? 2.65 : 0.92);
      this.sunLight.position.copy(this.lightningDir).multiplyScalar(32);

      this.hemiLight.color.lerp(this._flashColor, Math.min(1, flash * 0.9));
      this.hemiLight.intensity += flash * (isNearFlash ? 0.95 : 0.42);
    }

    const insideCabin = this.isCameraInsideCabin();
    const rainVal = this.mode === 'playing' ? this.weatherState.rainIntensity : 0;
    const targetLampBrightness = this.cabinLampOn ? 1 : 0;
    this.cabinLampBrightness +=
      (targetLampBrightness - this.cabinLampBrightness) * (1 - Math.exp(-6.2 * dt));
    if (Math.abs(targetLampBrightness - this.cabinLampBrightness) < 0.004) {
      this.cabinLampBrightness = targetLampBrightness;
    }

    const cabinLighting = computeCabinLightingProfile(
      insideCabin,
      this.sunLight.intensity,
      this.hemiLight.intensity,
      rainVal,
      true
    );
    const cabinLampFlicker = 0.96 + Math.sin(this.elapsed * 7.5) * 0.04;
    this.world.cabinLight.intensity =
      cabinLighting.cabinLampIntensity * this.cabinLampBrightness * cabinLampFlicker +
      (this.wakeCutscene.active ? this.wakeCutsceneHud.wakeLightBoost * 0.85 : 0);
    this.sunLight.intensity = cabinLighting.sunIntensity;
    this.hemiLight.intensity = cabinLighting.hemiIntensity;
    if (insideCabin) {
      this.fog.near = Math.max(this.fog.near, 7.5);
    }

    const nearCabin =
      insideCabin ||
      Math.hypot(this.camera.position.x - CABIN_CENTER.x, this.camera.position.z - CABIN_CENTER.z) < 8.5;
    this.world.cabinDecor.updateCabinAtmosphere({
      dt,
      elapsed: this.elapsed,
      hourFloat: this.hourFloat,
      rainIntensity: rainVal,
      lightningFlash: flash,
      isInCabin: nearCabin,
      lampBrightness: this.cabinLampBrightness,
      cauldronActive: this.cauldronIngredients.length > 0,
    });
    syncCabinDoorCollider(
      this.cabinDoorCollider,
      this.world.cabinDecor.getDoorOpenProgress()
    );

    const starMat = this.world.starsPoints.material as THREE.PointsMaterial;
    starMat.opacity = atmo.starAlpha * Math.max(0.08, 1 - this.weatherState.rainIntensity * 0.92);
    this.world.starsPoints.position.set(this.camera.position.x, 0, this.camera.position.z);

    // Position & billboard artisanal pixel-art Sun & Moon around the camera sky dome
    this.world.syncCelestialSprites({
      sunElevationY: celestial.sunPos.y,
      day: this.day,
      elapsed: this.elapsed,
      rainIntensity: this.mode === 'playing' ? this.weatherState.rainIntensity : 0,
    });

    this.world.sunGroup.position.set(
      this.camera.position.x + celestial.sunPos.x,
      celestial.sunPos.y,
      this.camera.position.z + celestial.sunPos.z
    );
    this.world.sunGroup.visible = celestial.sunVisible;
    if (celestial.sunVisible) {
      this.world.sunGroup.lookAt(this.camera.position);
    }

    this.world.moonGroup.position.set(
      this.camera.position.x + celestial.moonPos.x,
      celestial.moonPos.y,
      this.camera.position.z + celestial.moonPos.z
    );
    this.world.moonGroup.visible = celestial.moonVisible;
    if (celestial.moonVisible) {
      this.world.moonGroup.lookAt(this.camera.position);
    }

    const nightFactor = Math.min(1, Math.max(atmo.starAlpha, computeNightEscalation(this.hourFloat, 1)));
    this.world.firefliesUniforms.uTime.value = this.elapsed;
    this.world.firefliesUniforms.uNightFactor.value = nightFactor;
    this.world.firefliesUniforms.uPixelRatio.value = 1;

    const signTick = Math.floor(this.elapsed * 2.5);
    const lanternProfile =
      this.mode === 'playing'
        ? getLanternLightProfile(
            this.lanternMode,
            this.lanternOil,
            atmo.lanternWarmth,
            false,
            getLanternDrainMultiplier(this.upgrades),
            this.upgrades.lanternLevel
          )
        : null;

    for (const sp of this.world.signposts) {
      const distToSign =
        this.mode === 'playing'
          ? Math.hypot(
              this.playerLanternLight.position.x - sp.x,
              this.playerLanternLight.position.y - sp.interactable.y,
              this.playerLanternLight.position.z - sp.z
            )
          : 999;
      const { targetReveal, revealSpeed } = lanternProfile
        ? computeSignLanternRevealTarget(
            distToSign,
            lanternProfile.effectiveState,
            lanternProfile.radius
          )
        : { targetReveal: 0, revealSpeed: 3.2 };
      sp.revealProgress = stepSignRevealProgress(sp.revealProgress, targetReveal, dt, revealSpeed);
      sp.refreshSign(sp.inFogZone || inFog, signTick, sp.revealProgress);
    }
  }

  private updateWorldAnimations(dt: number) {
    const wingSpeed = this.body.isMounted ? 38 : 11;
    const wingAmp = this.body.isMounted ? 0.34 : 0.08;
    const wingBias = this.body.isMounted ? 0.16 : 0;
    this.world.dragonflyWings.forEach((wing, i) => {
      const sign = i % 2 === 0 ? 1 : -1;
      wing.rotation.z = (wingBias + Math.sin(this.elapsed * wingSpeed + i * 0.4) * wingAmp) * sign;
    });

    if (!this.body.isMounted) {
      this.world.dragonflyGroup.position.y =
        this.dragonflyParkBaseY + Math.sin(this.elapsed * 2.4) * 0.14;
    }

    // Forest wildlife roaming, hopping, owl head-swivels, and zone respawn lifecycle
    updateForestFaunaAnimations(
      this.world.critters,
      this.elapsed,
      dt,
      isDragonflyFlightWindow(this.hourFloat),
      groundHeightAt,
      this.body.x,
      this.body.z
    );

    this.world.deliveryVisuals.forEach((vis) => {
      vis.beacon.rotation.y += dt * 1.8;
    });
    this.world.npcGroups.forEach((npc) => {
      npc.group.position.y = npc.baseY + Math.sin(this.elapsed * 2.1 + npc.phase) * 0.04;
    });
    const cauldronEval = evaluateCauldronMix(this.cauldronIngredients);
    const baseBrewY = this.cauldronIngredients.length === 0 ? 1.44 : 1.54;
    this.world.cauldronBrew.position.y = baseBrewY + Math.sin(this.elapsed * 3.0) * 0.015;
    this.world.updateCauldronParticles(dt, cauldronEval.state, cauldronEval.brewHex);
    const atmoForCampfires = computeAtmosphere(this.hourFloat);
    this.world.updateCampfiresAnimation(
      dt,
      this.elapsed,
      Math.min(1, Math.max(0, atmoForCampfires.starAlpha))
    );
    if (this.packingSealedFlashTimer > 0) {
      this.packingSealedFlashTimer = Math.max(0, this.packingSealedFlashTimer - dt);
      if (this.packingSealedFlashTimer === 0) {
        this.world.syncPackingCrate(this.packingBenchPotionId, false);
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = 0; i < this.particleCount; i++) {
      this.particleAges[i] += dt;
      const idx = i * 3;
      this.particlePositions[idx] += this.particleVelocities[idx] * dt;
      this.particlePositions[idx + 1] += this.particleVelocities[idx + 1] * dt;
      this.particlePositions[idx + 2] += this.particleVelocities[idx + 2] * dt;

      if (this.particleAges[i] > 5.0) {
        this.respawnParticle(i, false);
      }
    }
    this.particleGeo.attributes.position.needsUpdate = true;
  }

  private placeBodyBesideBed() {
    this.body = {
      x: WAKE_STAND_POS.x,
      y: floorHeightAt(WAKE_STAND_POS.x, WAKE_STAND_POS.z),
      z: WAKE_STAND_POS.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: WAKE_STAND_POS.yaw,
      pitch: WAKE_STAND_POS.pitch,
      grounded: true,
      coyoteTimer: 0.1,
      jumpBufferTimer: 0,
      walkDistance: 0,
      isMounted: false,
    };
    this.lastStepDist = 0;
  }

  private startWakeCutscene() {
    this.wakeCutscene = {
      active: true,
      elapsed: 0,
      phase: 'sleeping',
      blinkCueCount: 0,
      standFootstepPlayed: false,
    };
    this.keysHeld.clear();
    this.jumpJustPressed = false;
    this.interactJustPressed = false;
    this.pendingYawDelta = 0;
    this.pendingPitchDelta = 0;
    this.resetTouchInputs();
    this.isDraggingLook = false;
    this.activePrompt = null;
    this.toastMessage = null;
    this.toastTimer = 0;
    this.hudEmitTimer = 0;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }

    const initialPose = evaluateWakeCutscenePose(0);
    this.camera.position.set(
      initialPose.cameraPos.x,
      initialPose.cameraPos.y,
      initialPose.cameraPos.z
    );
    this.camera.rotation.set(
      initialPose.cameraEuler.pitch,
      initialPose.cameraEuler.yaw,
      initialPose.cameraEuler.roll,
      'YXZ'
    );
    this.camera.updateMatrixWorld();
    this.wakeCutsceneHud = {
      active: true,
      phase: initialPose.phase,
      eyelidOpen: initialPose.eyelidOpen,
      wakeLightBoost: initialPose.wakeLightBoost,
      fadeInAlpha: initialPose.fadeInAlpha,
      breathingOffset: initialPose.breathingOffset,
    };
  }

  private cancelWakeCutscene() {
    this.wakeCutscene = createInitialWakeCutsceneState();
    this.wakeCutsceneHud = createInactiveWakeCutsceneHud();
  }

  private finishWakeCutscene(skipped: boolean) {
    this.cancelWakeCutscene();
    this.placeBodyBesideBed();
    this.camera.position.set(
      this.body.x,
      this.body.y + PLAYER_EYE_HEIGHT,
      this.body.z
    );
    this.camera.rotation.set(this.body.pitch, this.body.yaw, 0, 'YXZ');
    this.camera.updateMatrixWorld();

    this.keysHeld.clear();
    this.jumpJustPressed = false;
    this.interactJustPressed = false;
    this.useOilFlaskJustPressed = false;
    this.useSoundFlaskJustPressed = false;
    this.useSweetJustPressed = false;
    this.useSprintTonicJustPressed = false;
    this.useHotTeaJustPressed = false;
    this.useWarmElixirJustPressed = false;
    this.pendingYawDelta = 0;
    this.pendingPitchDelta = 0;
    this.resetTouchInputs();
    this.isDraggingLook = false;

    if (skipped) {
      this.audio.playFootstep('wood', 0.85);
    }

    const toast =
      this.wakeCutsceneToastOverride ??
      'Início da Tarde: colete ingredientes, cuide dos canteiros e descanse na cama ao anoitecer para aceitar pedidos.';
    this.wakeCutsceneToastOverride = null;
    this.showToast(toast);
    this.emitHud();
  }

  public skipWakeCutscene() {
    if (this.mode !== 'playing' || !this.wakeCutscene.active) return;
    this.finishWakeCutscene(true);
  }

  private stepWakeCutsceneFrame(dt: number) {
    const step = stepWakeCutscene(this.wakeCutscene, dt);
    if (step.finished) {
      this.finishWakeCutscene(false);
      return;
    }

    const pose = evaluateWakeCutscenePose(this.wakeCutscene.elapsed);
    if (pose.blinkCountCompleted >= 1 && this.wakeCutscene.blinkCueCount === 0) {
      this.wakeCutscene.blinkCueCount = 1;
      this.audio.playWakeUpChime();
    }
    if (
      pose.phase === 'standing' &&
      pose.standProgress >= 0.45 &&
      !this.wakeCutscene.standFootstepPlayed
    ) {
      this.wakeCutscene.standFootstepPlayed = true;
      this.audio.playFootstep('wood', 0.85);
    }

    this.camera.position.set(pose.cameraPos.x, pose.cameraPos.y, pose.cameraPos.z);
    this.camera.rotation.set(
      pose.cameraEuler.pitch,
      pose.cameraEuler.yaw,
      pose.cameraEuler.roll,
      'YXZ'
    );
    this.camera.updateMatrixWorld();

    const atmo = computeAtmosphere(this.hourFloat);
    const cabinProfile = getLanternLightProfile(
      this.lanternMode,
      this.lanternOil,
      atmo.lanternWarmth,
      true,
      getLanternDrainMultiplier(this.upgrades),
      this.upgrades.lanternLevel
    );
    this.playerLanternLight.position.set(WAKE_STAND_POS.x, 1.25, WAKE_STAND_POS.z);
    this.playerLanternLight.distance = cabinProfile.radius;
    this.playerLanternLight.intensity =
      cabinProfile.intensity * (0.94 + Math.sin(this.elapsed * 7.5) * 0.04) +
      pose.wakeLightBoost * 0.55;
    this.playerLanternLight.color.setHex(0xffa64d);

    this.camera.getWorldDirection(this._forward);
    this._v1.set(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();
    this.audio.updateListenerPose(
      this.camera.position.x,
      this.camera.position.y,
      this.camera.position.z,
      this._forward.x,
      this._forward.y,
      this._forward.z,
      this._v1.x,
      this._v1.y,
      this._v1.z
    );
    this.audio.updateAmbience(dt, 0, false, true, false);
    this.audio.silenceDragonflyFlightAudio();

    this.wakeCutsceneHud = {
      active: true,
      phase: pose.phase,
      eyelidOpen: pose.eyelidOpen,
      wakeLightBoost: pose.wakeLightBoost,
      fadeInAlpha: pose.fadeInAlpha,
      breathingOffset: pose.breathingOffset,
    };

    this.hudEmitTimer += dt;
    if (step.phaseChanged || this.hudEmitTimer >= 0.032) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private stepGameplay(dt: number) {
    if (this.wakeCutscene.active) {
      this.stepWakeCutsceneFrame(dt);
      return;
    }
    if (this.jumpscareTimer > 0) {
      this.audio.silenceDragonflyFlightAudio();
      this.keysHeld.clear();
      this.jumpJustPressed = false;
      this.interactJustPressed = false;
      this.struggleJustPressed = false;
      this.pendingYawDelta = 0;
      this.pendingPitchDelta = 0;
      this.activePrompt = null;
      this.body.vx = 0;
      this.body.vz = 0;

      this.jumpscareTimer = Math.max(0, this.jumpscareTimer - dt);
      const jitterYaw = (Math.random() - 0.5) * 0.085;
      const jitterPitch = (Math.random() - 0.5) * 0.085;
      this.camera.position.set(
        this.body.x,
        this.body.y + (this.body.isMounted ? PLAYER_MOUNT_EYE_HEIGHT : PLAYER_EYE_HEIGHT),
        this.body.z
      );
      this.camera.rotation.set(
        this.body.pitch + jitterPitch,
        this.body.yaw + jitterYaw,
        (Math.random() - 0.5) * 0.06,
        'YXZ'
      );
      this.camera.updateMatrixWorld();

      if (this.jumpscareTimer <= 0) {
        this.audio.stopJumpscareScreamCry();
        if (this.jumpscarePendingDeath || this.health <= 0) {
          this.handlePlayerDeath();
          return;
        }
        this.emitHud();
        return;
      }

      this.hudEmitTimer += dt;
      if (this.hudEmitTimer >= 0.032) {
        this.hudEmitTimer = 0;
        this.emitHud();
      }
      return;
    }
    if (this.activeStation === 'order_board' || this.orderBoardFocusPhase !== 'idle') {
      this.audio.silenceDragonflyFlightAudio();
      this.body.vx = 0;
      this.body.vz = 0;
      this.jumpJustPressed = false;
      this.interactJustPressed = false;
      this.pendingYawDelta = 0;
      this.pendingPitchDelta = 0;
      this.activePrompt = null;

      if (this.orderBoardFocusPhase === 'zooming_in') {
        this.orderBoardZoomProgress = Math.min(1, this.orderBoardZoomProgress + dt / 0.28);
        if (this.orderBoardZoomProgress >= 1) {
          this.orderBoardFocusPhase = 'reading';
        }
      } else if (this.orderBoardFocusPhase === 'zooming_out') {
        this.orderBoardZoomProgress = Math.max(0, this.orderBoardZoomProgress - dt / 0.28);
        if (this.orderBoardZoomProgress <= 0) {
          this.orderBoardFocusPhase = 'idle';
          this.activeOrderBoardOrderId = null;
          this.activeOrderBoardSlotIndex = null;
          this.camera.position.copy(this.orderBoardBaseCamPos);
          this.camera.quaternion.copy(this.orderBoardBaseCamQuat);
          this.camera.updateMatrixWorld();
          this.emitHud();
          return;
        }
      }

      const zoomT = THREE.MathUtils.smoothstep(this.orderBoardZoomProgress, 0, 1);
      this.camera.position.lerpVectors(
        this.orderBoardBaseCamPos,
        this.orderBoardTargetCamPos,
        zoomT
      );
      this.camera.quaternion.slerpQuaternions(
        this.orderBoardBaseCamQuat,
        this.orderBoardTargetCamQuat,
        zoomT
      );
      this.camera.updateMatrixWorld();

      const sinCamY = Math.sin(this.body.yaw);
      const cosCamY = Math.cos(this.body.yaw);
      const atmoBoard = computeAtmosphere(this.hourFloat);
      const lightProfileBoard = getLanternLightProfile(
        this.lanternMode,
        this.lanternOil,
        atmoBoard.lanternWarmth,
        true,
        getLanternDrainMultiplier(this.upgrades),
        this.upgrades.lanternLevel
      );
      const flickerBoard = 0.92 + Math.sin(this.elapsed * 14) * 0.08;
      this.playerLanternLight.position.set(
        this.camera.position.x - sinCamY * 0.35 + cosCamY * 0.22,
        Math.max(this.body.y + 0.42, this.camera.position.y - 0.55),
        this.camera.position.z - cosCamY * 0.35 - sinCamY * 0.22
      );
      this.playerLanternLight.distance = lightProfileBoard.radius;
      this.playerLanternLight.intensity = lightProfileBoard.intensity * flickerBoard;
      this.playerLanternLight.color.setHex(
        lightProfileBoard.effectiveState === 'ember' ? 0xff5a22 : 0xff9a3d
      );
      this.viewmodel.uniforms.uLanternColor.value.copy(this.playerLanternLight.color);
      this.viewmodel.uniforms.uLanternIntensity.value =
        lightProfileBoard.effectiveState === 'off'
          ? 0.08
          : Math.min(2.2, lightProfileBoard.intensity * 0.45) * flickerBoard;
      this.viewmodel.update(
        this.elapsed,
        this.body.walkDistance,
        0,
        false,
        this.settings.headBobEnabled,
        false,
        null,
        false,
        null,
        false,
        0,
        this.settings.ps1JitterEnabled,
        this.wearingRaincoat,
        0,
        0
      );
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.toastMessage = null;
          this.emitHud();
        }
      }
      return;
    }

    if (
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none'
    ) {
      // Freeze player movement while reading 2D overlays, Mural, or Town/Shop dialogue
      this.audio.silenceDragonflyFlightAudio();
      if (this.activeOverlay === 'map') {
        this.hudEmitTimer += dt;
        if (this.hudEmitTimer >= 0.2) {
          this.hudEmitTimer = 0;
          this.emitHud();
        }
      }
      return;
    }

    if (this.backpackPhase !== 'closed') {
      this.audio.silenceDragonflyFlightAudio();
      this.body.vx = 0;
      this.body.vz = 0;
      this.jumpJustPressed = false;
      this.interactJustPressed = false;
      this.pendingYawDelta = 0;
      this.pendingPitchDelta = 0;
      this.activePrompt = null;

      if (this.backpackPhase === 'opening') {
        this.backpackAnimProgress = Math.min(
          1,
          this.backpackAnimProgress + dt / BACKPACK_OPEN_DURATION
        );
        if (this.backpackAnimProgress >= 1) {
          this.backpackPhase = 'open';
          this.updateBackpackHover();
          this.emitHud();
        }
      } else if (this.backpackPhase === 'closing') {
        this.backpackAnimProgress = Math.max(
          0,
          this.backpackAnimProgress - dt / BACKPACK_CLOSE_DURATION
        );
        if (this.backpackAnimProgress <= 0) {
          this.backpackPhase = 'closed';
          this.backpackRig.root.visible = false;
          this.body.pitch = this.backpackBasePitch;
          this.renderer.domElement.style.cursor = '';
          this.emitHud();
        }
      }

      const p = this.backpackAnimProgress;
      const crouchT = THREE.MathUtils.smoothstep(p, 0, 0.85);
      const aspect = Math.max(0.45, this.camera.aspect || 1.77);
      const narrowFactor = aspect < 1.05 ? THREE.MathUtils.clamp(1.05 / aspect, 1.0, 1.52) : 1.0;
      const targetCrouchEyeY = Math.max(
        this.body.y + 1.06 + (narrowFactor - 1) * 0.34,
        this.backpackRestPos.y + 0.92 + (narrowFactor - 1) * 0.34
      );
      const cameraY = THREE.MathUtils.lerp(
        this.body.y + PLAYER_EYE_HEIGHT,
        targetCrouchEyeY,
        crouchT
      );
      const stepBack = crouchT * (narrowFactor - 1) * 0.32;
      const leanFwd = crouchT * 0.04 - stepBack;
      const horizDist = Math.max(
        0.42,
        Math.hypot(this.backpackRestPos.x - this.body.x, this.backpackRestPos.z - this.body.z) - leanFwd
      );
      const targetPitch = THREE.MathUtils.clamp(
        Math.atan2(this.backpackRestPos.y + 0.16 - targetCrouchEyeY, horizDist) + 0.03,
        -0.96,
        -0.24
      );
      const curPitch = THREE.MathUtils.lerp(this.backpackBasePitch, targetPitch, crouchT);
      const sinY = Math.sin(this.body.yaw);
      const cosY = Math.cos(this.body.yaw);

      this.camera.position.set(
        this.body.x - sinY * leanFwd,
        cameraY,
        this.body.z - cosY * leanFwd
      );
      this.camera.rotation.set(curPitch, this.body.yaw, 0, 'YXZ');
      this.camera.updateMatrixWorld();

      this.backpackRig.setPose(
        this.backpackRestPos,
        this.backpackYaw,
        p,
        this.backpackHoveredEntry?.key ?? null,
        this.elapsed
      );

      if (this.backpackPhase === 'open' && this.backpackSelectionMode === 'pointer') {
        this.updateBackpackHover();
      }

      const inCabinBag =
        Math.hypot(this.body.x - CABIN_CENTER.x, this.body.z - CABIN_CENTER.z) < 4.5;
      const atmoBag = computeAtmosphere(this.hourFloat);
      const lightProfileBag = getLanternLightProfile(
        this.lanternMode,
        this.lanternOil,
        atmoBag.lanternWarmth,
        inCabinBag,
        getLanternDrainMultiplier(this.upgrades),
        this.upgrades.lanternLevel
      );
      const flickerBag = 0.92 + Math.sin(this.elapsed * 14) * 0.08;
      this.playerLanternLight.position.set(
        this.camera.position.x - sinY * 0.35 + cosY * 0.22,
        Math.max(this.body.y + 0.42, this.camera.position.y - 0.55),
        this.camera.position.z - cosY * 0.35 - sinY * 0.22
      );
      this.playerLanternLight.distance = lightProfileBag.radius;
      this.playerLanternLight.intensity = lightProfileBag.intensity * flickerBag;
      this.playerLanternLight.color.setHex(
        lightProfileBag.effectiveState === 'ember' ? 0xff5a22 : 0xff9a3d
      );

      this.viewmodel.uniforms.uLanternColor.value.copy(this.playerLanternLight.color);
      this.viewmodel.uniforms.uLanternIntensity.value =
        lightProfileBag.effectiveState === 'off'
          ? 0.08
          : Math.min(2.2, lightProfileBag.intensity * 0.45) * flickerBag;
      const bagSneezeProgress =
        this.sneezeAnimTimer > 0
          ? Math.min(1, Math.max(0, 1 - this.sneezeAnimTimer / SNEEZE_ANIM_DURATION))
          : 0;
      this.viewmodel.update(
        this.elapsed,
        this.body.walkDistance,
        0,
        false,
        this.settings.headBobEnabled,
        this.isCarryingBox(),
        this.isHoldingPotion() ? this.equippedPotionId : null,
        this.isHoldingEmptyFlask(),
        this.isHoldingIngredient() ? this.equippedIngredientId : null,
        this.isHoldingWateringCan(),
        0,
        this.settings.ps1JitterEnabled,
        this.wearingRaincoat,
        0,
        bagSneezeProgress
      );

      this.hudEmitTimer += dt;
      if (this.hudEmitTimer >= 0.08) {
        this.hudEmitTimer = 0;
        this.emitHud();
      }
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.audio.silenceDragonflyFlightAudio();
      return;
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastMessage = null;
      }
    }

    if (this.polaroidFlashAlpha > 0) {
      this.polaroidFlashAlpha = Math.max(0, this.polaroidFlashAlpha - dt * 3.8);
    }
    if (this.polaroidDevelopTimer > 0) {
      this.polaroidDevelopTimer = Math.max(0, this.polaroidDevelopTimer - dt);
      if (this.polaroidDevelopTimer <= 0 && this.pendingGalleryPinSync) {
        this.syncPhotoGalleryBoard();
      }
    }
    if (this.studyPickupAnimTimer > 0) {
      this.studyPickupAnimTimer = Math.max(0, this.studyPickupAnimTimer - dt);
    }
    if (this.bestiaryAlertTimer > 0) {
      this.bestiaryAlertTimer = Math.max(0, this.bestiaryAlertTimer - dt);
      if (this.bestiaryAlertTimer <= 0) {
        this.bestiaryAlertText = null;
      }
    }

    if (this.leftHandItem === 'bestiary' && !this.polaroidViewfinderActive) {
      if (this.bestiaryBookPhase === 'opening') {
        this.bestiaryBookOpenProgress = Math.min(
          1,
          this.bestiaryBookOpenProgress + dt / BESTIARY_COVER_OPEN_DURATION
        );
        if (this.bestiaryBookOpenProgress >= 1) {
          this.bestiaryBookPhase = 'open';
          this.emitHud();
        }
      } else if (this.bestiaryBookPhase === 'closing') {
        this.bestiaryBookOpenProgress = Math.max(
          0,
          this.bestiaryBookOpenProgress - dt / BESTIARY_COVER_CLOSE_DURATION
        );
        if (this.bestiaryBookOpenProgress <= 0) {
          this.bestiaryBookPhase = 'closed';
          if (this.bestiaryPendingCloseUnequip) {
            this.bestiaryPendingCloseUnequip = false;
            this.leftHandItem = 'none';
          }
          this.emitHud();
        }
      }
      if (this.bestiaryFlipProgress > 0) {
        this.bestiaryFlipProgress = Math.min(
          1,
          this.bestiaryFlipProgress + dt / BESTIARY_PAGE_FLIP_DURATION
        );
        if (this.bestiaryFlipProgress >= 1) {
          this.bestiaryFlipProgress = 0;
          this.emitHud();
        }
      }
    }

    if (this.recentBadgeTimer > 0) {
      this.recentBadgeTimer -= dt;
      if (this.recentBadgeTimer <= 0) {
        this.recentBadgeTimer = 0;
        this.recentBadgeUnlock = null;
      }
    }

    this.townVisitCheckTimer += dt;
    if (this.townVisitCheckTimer >= 0.5) {
      this.townVisitCheckTimer = 0;
      for (const town of TOWN_METADATA) {
        if (
          !this.achievementState.stats.visitedTowns.includes(town.id) &&
          Math.hypot(this.body.x - town.center.x, this.body.z - town.center.z) <= 35
        ) {
          this.recordAchievementUpdate((s) => {
            if (s.visitedTowns.includes(town.id)) return false;
            s.visitedTowns.push(town.id);
            return true;
          });
        }
      }
    }

    const prevPhase = computeAtmosphere(this.hourFloat).phase;
    const cycleRate =
      GAME_HOURS_PER_SECOND * DIFFICULTY_PROFILES[this.settings.difficulty].cycleSpeedMult;
    const stepped = advanceGameHour(this.hourFloat, dt, cycleRate);
    this.hourFloat = stepped.hourFloat;
    const nextAtmo = computeAtmosphere(this.hourFloat);
    if (nextAtmo.phase !== prevPhase) {
      if (nextAtmo.phase === 'Anoitecer') {
        this.showToast(
          this.activeContractOrderIds.length > 0
            ? 'Anoitecer chegou! Seus contratos ativos já podem ser entregues nas cidades!'
            : 'Anoitecer chegou! Novos contratos estão disponíveis no Mural de Pedidos.'
        );
      } else if (nextAtmo.phase === 'Noite') {
        this.showToast('Noite densa na floresta. Mantenha seu lampião aceso!');
      } else if (nextAtmo.phase === 'Madrugada') {
        this.showToast('Madrugada: volte à cabana para dormir até o próximo dia.');
      } else if (nextAtmo.phase === 'Manhã' && prevPhase === 'Madrugada') {
        this.day += 1;
        syncTownRecipientsForDay(this.world.townResidents, this.day);
        this.recordAchievementUpdate((s) => {
          s.daysCompleted += 1;
          return true;
        }, true);
        const coldTransition = resolveDayTransitionCold(this.coldState);
        this.sneezeCooldown = coldTransition.hasCold ? rollNextSneezeDelay() : 0;
        this.sneezeAnimTimer = 0;
        this.persistColdState();
        for (const bed of this.gardenBeds) {
          advanceGardenBedNight(bed);
        }
        this.syncAllGardenVisuals();
        const rolled = createOrdersPreservingActiveContracts(
          this.day,
          this.completedDeliveriesCount,
          this.deliveries,
          this.activeContractOrderIds
        );
        this.activeContractOrderIds = rolled.activeContractOrderIds;
        this.activeContractOrderId = this.activeContractOrderIds[0] ?? null;
        this.deliveries = rolled.deliveries;
        this.nextOrderSequence = Math.max(this.nextOrderSequence, rolled.nextOrderSequence);
        this.recentlyDeliveredSpots.clear();
        this.syncDeliveryVisuals();
        this.showToast(
          coldTransition.becameCold
            ? COLD_WAKEUP_TOAST
            : coldTransition.recovered
            ? `Dia ${this.day} amanheceu! Seu resfriado passou com o amanhecer.`
            : this.activeContractOrderIds.length > 0
            ? `Dia ${this.day} amanheceu! Seus contratos ativos aguardam o próximo anoitecer.`
            : `Dia ${this.day} amanheceu! Aproveite o dia para coletar ingredientes na floresta.`
        );
        this.persistRaincoatState();
        this.notifyProgressChanged(true);
      }
    }
    const curNightPeriod = isNightPeriod(this.hourFloat);
    if (this.lastSyncedBoardNight !== curNightPeriod) {
      this.syncOrderBoardVisual();
    }
    if (!this.prevNightPeriodForCampfires && curNightPeriod) {
      this.relocateCampfiresForNight();
    }
    this.prevNightPeriodForCampfires = curNightPeriod;

    let yawDelta = this.pendingYawDelta;
    this.pendingYawDelta = 0;
    const pitchDelta = this.pendingPitchDelta;
    this.pendingPitchDelta = 0;

    if (this.keysHeld.has('ArrowLeft')) yawDelta += 1.9 * dt;
    if (this.keysHeld.has('ArrowRight')) yawDelta -= 1.9 * dt;

    this.body.yaw += yawDelta;
    this.body.pitch = THREE.MathUtils.clamp(this.body.pitch + pitchDelta, -1.25, 1.25);

    const kbForward =
      (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp') ? 1 : 0) -
      (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown') ? 1 : 0);
    const kbStrafe =
      (this.keysHeld.has('KeyD') ? 1 : 0) - (this.keysHeld.has('KeyA') ? 1 : 0);
    const forward = Math.max(-1, Math.min(1, kbForward + this.touchMoveForward));
    const strafe = Math.max(-1, Math.min(1, kbStrafe + this.touchMoveStrafe));
    const sprint =
      this.keysHeld.has('ShiftLeft') ||
      this.keysHeld.has('ShiftRight') ||
      this.touchSprintActive;
    const kbAscend =
      (this.keysHeld.has('Space') ? 1 : 0) -
      (this.keysHeld.has('ControlLeft') ||
      this.keysHeld.has('ControlRight') ||
      this.keysHeld.has('KeyC')
        ? 1
        : 0);
    const touchAscend = (this.touchJumpHeld ? 1 : 0) - (this.touchDescendHeld ? 1 : 0);
    const ascend = Math.max(-1, Math.min(1, kbAscend + touchAscend));

    this.sprintBoostTimer = Math.max(0, this.sprintBoostTimer - dt);
    this.coldImmunityTimer = Math.max(0, this.coldImmunityTimer - dt);
    this.campfireToastCooldown = Math.max(0, this.campfireToastCooldown - dt);
    this.takeoffGraceTimer = Math.max(0, this.takeoffGraceTimer - dt);
    this.fragileBreakCooldown = Math.max(0, this.fragileBreakCooldown - dt);
    this.ceilingToastCooldown = Math.max(0, this.ceilingToastCooldown - dt);
    const flightMods = getDragonflyFlightModifiers(this.upgrades);

    const struggleInput = this.struggleJustPressed || this.jumpJustPressed;
    this.struggleJustPressed = false;
    const preStepVy = this.body.vy;
    const inCabinBefore =
      Math.hypot(this.body.x - CABIN_CENTER.x, this.body.z - CABIN_CENTER.z) < 4.5;
    const rainExposurePre = computeRainExposureModifiers(
      this.weatherState.rainIntensity,
      inCabinBefore,
      this.wearingRaincoat
    );
    syncCabinDoorCollider(
      this.cabinDoorCollider,
      this.world.cabinDecor.getDoorOpenProgress()
    );
    const moveRes = stepPlayerMovement(
      this.body,
      {
        forward,
        strafe,
        sprint,
        jumpJustPressed: this.jumpJustPressed,
        jumpHeld: this.keysHeld.has('Space') || this.touchJumpHeld,
        ascend,
        sprintBoostActive: this.sprintBoostTimer > 0,
        dragonflySpeedMult: flightMods.speedMult,
        dragonflyAgilityMult: flightMods.agilityMult,
        dragonflyMaxAltitude: flightMods.maxAltitude,
        walkSpeedMult:
          rainExposurePre.walkSpeedMult * (this.coldState.hasCold ? COLD_WALK_SPEED_MULT : 1),
        staminaRegenMult:
          (this.coldState.hasCold ? COLD_STAMINA_REGEN_MULT : 1) *
          (this.nearCampfireWarmth ? 1.35 : 1),
      },
      dt,
      this.colliders,
      this.stamina
    );
    this.stamina = moveRes.stamina;
    this.jumpJustPressed = false;

    if (moveRes.hitCeiling) {
      if (
        this.ceilingToastCooldown <= 0 ||
        this.toastMessage !== 'Você não consegue voar mais que isso'
      ) {
        this.showToast('Você não consegue voar mais que isso');
        this.ceilingToastCooldown = 1.6;
      }
    }

    if (moveRes.jumped) this.audio.playJump();
    if (moveRes.landed) {
      const surface = detectFootstepSurface(this.body.x, this.body.z);
      this.audio.playFootstep(surface, 1.35);
      this.trauma = Math.min(1, this.trauma + 0.14);
      if (!this.body.isMounted && preStepVy < -10.5 && this.fragileBreakCooldown <= 0) {
        this.handleBoxImpactBreakage('fall');
      }
    }

    if (this.body.walkDistance < this.lastStepDist) {
      this.lastStepDist = this.body.walkDistance;
    }
    if (
      this.body.grounded &&
      !this.body.isMounted &&
      this.body.walkDistance - this.lastStepDist > 1.08
    ) {
      this.lastStepDist = this.body.walkDistance;
      const surface = detectFootstepSurface(this.body.x, this.body.z);
      const speedRatio = Math.hypot(this.body.vx, this.body.vz) / WALK_SPEED;
      this.audio.playFootstep(surface, Math.max(0.78, Math.min(1.22, speedRatio)));
    }

    const inCabin = Math.hypot(this.body.x - CABIN_CENTER.x, this.body.z - CABIN_CENTER.z) < 4.5;
    if (
      !this.tutorialCompleted &&
      !this.tutorialReturnedToCabin &&
      !this.body.isMounted &&
      inCabin &&
      (this.completedDeliveriesCount > 0 || this.deliveries.some((d) => d.delivered))
    ) {
      this.tutorialReturnedToCabin = true;
    }
    const inTownSanctuary = TOWN_METADATA.some(
      (t) => Math.hypot(this.body.x - t.center.x, this.body.z - t.center.z) < 35.0
    );
    const nightFactor = Math.min(1, Math.max(nextAtmo.starAlpha, computeNightEscalation(this.hourFloat, 1)));
    this.audio.updateAmbience(
      dt,
      nightFactor,
      !inCabin && !inTownSanctuary,
      inCabin,
      this.cauldronIngredients.length > 0
    );

    this.updateWeather(dt, isDragonflyFlightWindow(this.hourFloat), !inCabin);

    const rainExposure = computeRainExposureModifiers(
      this.weatherState.rainIntensity,
      inCabin,
      this.wearingRaincoat
    );
    const targetSoaked = rainExposure.soakedIntensity;
    this.soakedIntensity +=
      (targetSoaked - this.soakedIntensity) * (1 - Math.exp(-(targetSoaked > 0 ? 4.5 : 2.8) * dt));
    if (this.soakedIntensity < 0.01) this.soakedIntensity = 0;

    let nearestCampfirePos: { x: number; y: number; z: number } | null = null;
    let nearestCampfireDist = Infinity;
    let nearestCampfireAudioDist = Infinity;
    for (const pos of this.campfirePositions) {
      const horiz = Math.hypot(this.body.x - pos.x, this.body.z - pos.z);
      const vert = Math.abs(this.body.y - pos.y);
      const dist3d = Math.hypot(horiz, vert);
      if (dist3d < nearestCampfireAudioDist) {
        nearestCampfireAudioDist = dist3d;
        nearestCampfirePos = pos;
      }
      if (vert <= 4.2 && horiz < nearestCampfireDist) {
        nearestCampfireDist = horiz;
      }
    }
    this.audio.updateCampfireAudio(dt, nearestCampfirePos, nearestCampfireAudioDist, inCabin);

    const wasNearCampfire = this.nearCampfireWarmth;
    const campfireWarmth = stepCampfireProximityWarmth({
      distToNearest: inCabin ? Infinity : nearestCampfireDist,
      currentImmunity: this.coldImmunityTimer,
      coldState: this.coldState,
      soakedIntensity: this.soakedIntensity,
      dt,
    });
    this.nearCampfireWarmth = campfireWarmth.inWarmthZone;
    this.coldImmunityTimer = campfireWarmth.nextImmunity;
    this.soakedIntensity = campfireWarmth.nextSoaked;
    if (campfireWarmth.inWarmthZone && !wasNearCampfire && this.campfireToastCooldown <= 0) {
      this.campfireToastCooldown = 10;
      this.audio.playCampfireWarmthBoost();
      this.showToast('Fogueira da floresta: o calor aquece você e restaura a imunidade ao frio!');
    }

    const coldStep = stepRainColdExposure(
      this.coldState,
      {
        rainIntensity: this.weatherState.rainIntensity,
        isInsideCabin: inCabin,
        wearingRaincoat: this.wearingRaincoat,
        coldImmune: this.coldImmunityTimer > 0,
      },
      dt
    );
    if (coldStep.justCrossedThreshold) {
      this.persistColdState();
      this.showToast(
        this.wearingRaincoat
          ? 'Mesmo com a capa, você pegou frio e umidade demais na chuva...'
          : 'Você ficou tempo demais na chuva sem proteção e pegou friagem...'
      );
    } else if (Math.abs(coldStep.ratePerSec) > 0) {
      this.coldPersistTimer += dt;
      if (this.coldPersistTimer >= 2.0) {
        this.coldPersistTimer = 0;
        this.persistColdState();
      }
    }

    if (this.sneezeAnimTimer > 0) {
      this.sneezeAnimTimer = Math.max(0, this.sneezeAnimTimer - dt);
    }
    if (this.coldState.hasCold) {
      if (this.sneezeCooldown <= 0) {
        this.sneezeCooldown = rollNextSneezeDelay();
      }
      this.sneezeCooldown -= dt;
      if (this.sneezeCooldown <= 0) {
        this.triggerSneeze();
      }
    }

    const effectiveOilMult =
      getLanternDrainMultiplier(this.upgrades) *
      rainExposure.lanternDrainMult *
      (this.body.isMounted ? flightMods.flightOilEfficiencyMult : 1);
    const lightProfile = getLanternLightProfile(
      this.lanternMode,
      this.lanternOil,
      nextAtmo.lanternWarmth,
      inCabin,
      effectiveOilMult,
      this.upgrades.lanternLevel
    );

    this.lanternOil = Math.max(0, this.lanternOil - lightProfile.oilDrainPerSec * dt);
    if (this.lanternOil <= 0 && !this.emberAnnounced) {
      this.emberAnnounced = true;
      this.showToast('Óleo do lampião zerado! Recarregue com [R].');
    }

    if (this.useOilFlaskJustPressed) {
      this.useOilFlaskJustPressed = false;
      this.useOilFlask();
    }

    if (this.useSoundFlaskJustPressed) {
      this.useSoundFlaskJustPressed = false;
      if (this.canReturnWateringCanAtSpot()) {
        this.returnWateringCan();
      } else {
        this.useSoundFlask();
      }
    }

    if (this.useSweetJustPressed) {
      this.useSweetJustPressed = false;
      this.useFairySweet();
    }

    if (this.useSprintTonicJustPressed) {
      this.useSprintTonicJustPressed = false;
      this.useSprintTonic();
    }

    if (this.useHotTeaJustPressed) {
      this.useHotTeaJustPressed = false;
      this.useHotTea();
    }

    if (this.useWarmElixirJustPressed) {
      this.useWarmElixirJustPressed = false;
      this.useWarmElixir();
    }

    if (this.healAnimTimer > 0) {
      const prevHealth = this.health;
      const healStep = stepHealingPotionAnim(
        this.healAnimTimer,
        dt,
        this.potionsCarried,
        this.health,
        this.maxHealth
      );
      this.healAnimTimer = healStep.nextTimer;
      if (healStep.completed) {
        this.potionsCarried = healStep.nextPotions;
        this.health = healStep.nextHealth;
        const gained = Math.max(0, Math.round(this.health - prevHealth));
        this.syncBackpackContents();
        this.showToast(`Poção de cura bebida (+${gained} Vitalidade · restam ${this.potionsCarried})!`);
        this.emitHud();
      }
    }

    if (this.wateringAnimTimer > 0) {
      this.wateringAnimTimer = Math.max(0, this.wateringAnimTimer - dt);
    }

    this.world.dragonflyGroup.visible = true;

    const speed = Math.hypot(this.body.vx, this.body.vz);
    const lookDelta = Math.abs(yawDelta) + Math.abs(pitchDelta);
    this.updateNightMonsters(
      dt,
      speed,
      lookDelta,
      inCabin || inTownSanctuary,
      lightProfile.effectiveState,
      struggleInput
    );

    const bobFactor = this.settings.headBobEnabled && this.body.grounded ? Math.min(1, speed / 6.5) : 0;
    const bobY = Math.sin(this.body.walkDistance * 2.9) * 0.055 * bobFactor;
    const bobX = Math.cos(this.body.walkDistance * 1.45) * 0.03 * bobFactor;

    this.trauma = Math.max(0, this.trauma - dt * 1.8);
    const shake = this.trauma * this.trauma * 0.05;
    const shakeYaw = (Math.random() - 0.5) * shake;
    const shakePitch = (Math.random() - 0.5) * shake;
    const sneezeProgress =
      this.sneezeAnimTimer > 0
        ? Math.min(1, Math.max(0, 1 - this.sneezeAnimTimer / SNEEZE_ANIM_DURATION))
        : 0;
    const sneezeCamPitch =
      sneezeProgress <= 0 || sneezeProgress >= 1
        ? 0
        : sneezeProgress < 0.26
        ? 0.045 * (sneezeProgress / 0.26)
        : -0.095 *
          Math.exp(-3.8 * ((sneezeProgress - 0.26) / 0.74)) *
          Math.sin(((sneezeProgress - 0.26) / 0.74) * Math.PI);

    this.camera.position.set(
      this.body.x + bobX,
      this.body.y + (this.body.isMounted ? PLAYER_MOUNT_EYE_HEIGHT : PLAYER_EYE_HEIGHT) + bobY,
      this.body.z
    );
    this.camera.rotation.set(
      this.body.pitch + shakePitch + sneezeCamPitch,
      this.body.yaw + shakeYaw,
      0,
      'YXZ'
    );
    this.camera.updateMatrixWorld();

    if (this.body.isMounted) {
      this.syncMountedDragonflyTransform(dt, strafe, yawDelta);
    } else {
      this.world.dragonflyGroup.scale.setScalar(1);
      this.world.dragonflyParcelGroup.visible = false;
      this.world.dragonflyRearRackGroup.visible = this.upgrades.dragonflyDualCargo;
      this.world.dragonflyRearParcelGroup.visible =
        this.upgrades.dragonflyDualCargo && this.getRackParcel() !== null;
      this.world.dragonflyReinsGroup.visible = false;
    }

    this.updateGazeInteractables();
    if (this.interactJustPressed) {
      this.interactJustPressed = false;
      this.handleInteract();
    }

    const uiModalOpened =
      this.activeStation !== 'none' ||
      this.activeDialogue !== null ||
      this.activeOverlay !== 'none' ||
      this.mode !== 'playing';
    this.camera.getWorldDirection(this._forward);
    this._v1.set(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();
    this.audio.updateListenerPose(
      this.camera.position.x,
      this.camera.position.y,
      this.camera.position.z,
      this._forward.x,
      this._forward.y,
      this._forward.z,
      this._v1.x,
      this._v1.y,
      this._v1.z
    );
    const speed3d = Math.hypot(this.body.vx, this.body.vy, this.body.vz);
    const altitude = Math.max(0, this.body.y - floorHeightAt(this.body.x, this.body.z));
    this.audio.updateDragonflyFlightAudio({
      active: !uiModalOpened,
      mounted: this.body.isMounted,
      speed3d,
      verticalSpeed: this.body.vy,
      bankAngle: this.dragonflyBankAngle,
      boostActive: this.sprintBoostTimer > 0,
      altitude,
      dfX: this.world.dragonflyGroup.position.x,
      dfY: this.world.dragonflyGroup.position.y,
      dfZ: this.world.dragonflyGroup.position.z,
      listenerX: this.camera.position.x,
      listenerY: this.camera.position.y,
      listenerZ: this.camera.position.z,
    });

    const sinY = Math.sin(this.body.yaw);
    const cosY = Math.cos(this.body.yaw);
    // Waist-height lantern PointLight only (no 3D lantern viewmodel mesh)
    this.playerLanternLight.position.set(
      this.camera.position.x - sinY * 0.35 + cosY * 0.22,
      this.camera.position.y - 0.65,
      this.camera.position.z - cosY * 0.35 - sinY * 0.22
    );
    const activeProfile = getLanternLightProfile(
      this.lanternMode,
      this.lanternOil,
      nextAtmo.lanternWarmth,
      inCabin,
      getLanternDrainMultiplier(this.upgrades),
      this.upgrades.lanternLevel
    );
    const oilRatio = this.lanternOil / this.maxLanternOil;
    const flicker = 0.92 + Math.sin(this.elapsed * 14) * 0.08;
    this.playerLanternLight.distance = activeProfile.radius;
    this.playerLanternLight.intensity = activeProfile.intensity * flicker;
    this.playerLanternLight.color.setHex(
      activeProfile.effectiveState === 'ember' ? 0xff5a22 : 0xff9a3d
    );

    const carryingBox = this.isCarryingBox();
    const heldPotion = this.isHoldingPotion() ? this.equippedPotionId : null;
    const heldEmptyFlask = this.isHoldingEmptyFlask();
    const heldIngredient = this.isHoldingIngredient() ? this.equippedIngredientId : null;
    const heldWateringCan = this.isHoldingWateringCan();
    const wateringPourProgress =
      this.wateringAnimTimer > 0
        ? Math.min(1, Math.max(0, 1 - this.wateringAnimTimer / WATERING_ANIM_DURATION))
        : 0;
    const polaroidDevelopProgress =
      this.polaroidDevelopTimer > 0
        ? Math.min(0.998, Math.max(0.002, 1 - this.polaroidDevelopTimer / POLAROID_DEVELOP_ANIM_DURATION))
        : 0;
    const studyPickupProgress =
      this.studyPickupAnimTimer > 0
        ? Math.min(0.998, Math.max(0.002, 1 - this.studyPickupAnimTimer / STUDY_PICKUP_ANIM_DURATION))
        : 0;

    this.viewmodel.uniforms.uLanternColor.value.copy(this.playerLanternLight.color);
    this.viewmodel.uniforms.uLanternIntensity.value =
      activeProfile.effectiveState === 'off'
        ? 0.08
        : Math.min(2.2, activeProfile.intensity * 0.45) * flicker;
    this.viewmodel.update(
      this.elapsed,
      this.body.walkDistance,
      speed,
      this.body.isMounted,
      this.settings.headBobEnabled,
      carryingBox,
      heldPotion,
      heldEmptyFlask,
      heldIngredient,
      heldWateringCan,
      wateringPourProgress,
      this.settings.ps1JitterEnabled,
      this.wearingRaincoat,
      strafe,
      sneezeProgress,
      this.leftHandItem === 'bestiary' && !this.polaroidViewfinderActive,
      this.bestiaryBookOpenProgress,
      this.bestiaryFlipProgress,
      this.bestiaryFlipDirection,
      polaroidDevelopProgress,
      studyPickupProgress
    );
    this.syncBestiaryPageBounds(true);

    this.world.oilLevelMesh.scale.y = Math.max(0.06, this.cabinOilCharges / MAX_CABIN_OIL_CHARGES);
    this.world.dragonflyOilBarrelGroup.visible = this.carryingPurchasedOilBarrel;

    this.hudEmitTimer += dt;
    const hudInterval = this.isBeingDragged ? 0.045 : 0.12;
    if (this.hudEmitTimer >= hudInterval) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updateWeather(dt: number, isNight: boolean, outdoors: boolean) {
    const res = stepWeatherDirector(
      this.weatherState,
      { isNight, isMounted: this.body.isMounted },
      dt
    );

    if (res.transitionedTo && isNight && this.body.isMounted && res.transitionedTo === 'heavy_rain') {
      this.showToast('Chuva forte e relâmpagos se aproximam na escuridão!');
    }

    this.raincoatReminderCooldown = Math.max(0, this.raincoatReminderCooldown - dt);
    const raincoatCheck = computeRaincoatReminderMessage({
      rainIntensity: this.weatherState.rainIntensity,
      inCabin: !outdoors,
      wearingRaincoat: this.wearingRaincoat || this.coldImmunityTimer > 0,
      hasRaincoat: this.hasRaincoat,
      isTouchControl: this.getActiveControlMode() === 'touch',
      cooldownRemaining: this.raincoatReminderCooldown,
    });
    if (raincoatCheck.resetCooldown) {
      this.raincoatReminderCooldown = 0;
    } else if (raincoatCheck.message) {
      this.raincoatReminderCooldown = 38;
      this.showToast(raincoatCheck.message);
    }

    for (const ev of res.lightningEvents) {
      const relAngle =
        Math.random() < 0.78
          ? (Math.random() - 0.5) * 1.9
          : (Math.random() - 0.5) * Math.PI * 2;
      const worldAngle = this.body.yaw + relAngle;
      const dirX = -Math.sin(worldAngle);
      const dirZ = -Math.cos(worldAngle);
      const pan = Math.max(-1, Math.min(1, -Math.sin(relAngle)));

      const boltX = this.body.x + dirX * ev.distance;
      const boltZ = this.body.z + dirZ * ev.distance;
      const groundY = floorHeightAt(boltX, boltZ);
      const bottomY = Math.max(groundY + (ev.kind === 'near' ? 2.5 : 4.5), this.body.y - 4);
      const topY = Math.max(bottomY + 34, this.body.y + (ev.kind === 'near' ? 42 : 58));

      const vertCount = writeLightningBoltSegments(
        this.boltPositions,
        this.maxBoltSegments,
        boltX,
        boltZ,
        bottomY,
        topY,
        ev.kind
      );
      this.boltGeo.setDrawRange(0, vertCount);
      this.boltGeo.attributes.position.needsUpdate = true;

      this.lightningKind = ev.kind;
      this.lightningDuration = ev.kind === 'near' ? 0.52 : 0.42;
      this.lightningTimer = 0.0001;
      this.lightningPeak = ev.peakIntensity;
      this.lightningDir.set(dirX, 0.55, dirZ).normalize();
      this.boltMat.color.setHex(ev.kind === 'near' ? 0xeaf6ff : 0x9cbcff);
      this.boltLines.visible = true;

      const strikeY = (bottomY + topY) * 0.5;
      this.audio.playLightningStrike3D(ev.kind, boltX, strikeY, boltZ, outdoors);

      this.pendingThunder.push({
        delay: ev.thunderDelay,
        kind: ev.kind,
        pan,
        x: boltX,
        y: strikeY,
        z: boltZ,
      });

      if (ev.kind === 'near') {
        this.trauma = Math.min(1, this.trauma + 0.24);
        if (this.body.isMounted) {
          this.body.vx += (Math.random() - 0.5) * 2.2;
          this.body.vz += (Math.random() - 0.5) * 2.2;
        }
      }
    }

    // Update active lightning flash curve
    if (this.lightningTimer > 0) {
      this.lightningTimer += dt;
      if (this.lightningTimer >= this.lightningDuration) {
        this.lightningTimer = 0;
        this.activeLightningFlash = 0;
        this.boltLines.visible = false;
      } else {
        this.activeLightningFlash = computeLightningFlashEnvelope(
          this.lightningTimer,
          this.lightningDuration,
          this.lightningPeak
        );
        this.boltMat.opacity = Math.min(
          1,
          this.activeLightningFlash * (this.lightningKind === 'near' ? 1.1 : 0.72)
        );
      }
    } else {
      this.activeLightningFlash = 0;
      this.boltLines.visible = false;
    }

    // Deliver delayed 3D thunderclaps at exact strike coordinates
    if (this.pendingThunder.length > 0) {
      for (let i = this.pendingThunder.length - 1; i >= 0; i--) {
        const t = this.pendingThunder[i];
        t.delay -= dt;
        if (t.delay <= 0) {
          this.audio.playThunder3D(t.kind, t.x, t.y, t.z, outdoors);
          this.pendingThunder.splice(i, 1);
        }
      }
    }

    // Update rain audio
    this.audio.updateRainAudio(this.weatherState.rainIntensity, outdoors, true);

    // Update pooled 3D rain streaks around the camera
    const r = this.weatherState.rainIntensity;
    if (r <= 0.02) {
      this.rainLines.visible = false;
      return;
    }

    this.rainLines.visible = true;
    const activeDrops = Math.max(24, Math.round(r * this.rainCount));
    this.rainGeo.setDrawRange(0, activeDrops * 2);

    this.rainMat.opacity = 0.22 + r * 0.46;
    this._flashColor.setHex(0x8fa9cf);
    this.rainMat.color.copy(this._flashColor);
    if (this.activeLightningFlash > 0.02) {
      this.rainMat.color.lerp(
        this._flashColor.setHex(0xebf6ff),
        Math.min(0.85, this.activeLightningFlash * 0.9)
      );
    }

    const camX = this.camera.position.x;
    const camY = this.camera.position.y;
    const camZ = this.camera.position.z;
    const halfXZ = 18;
    const spanXZ = 36;
    const halfY = 12;
    const spanY = 24;

    const windX = (0.8 + r * 2.8) * Math.sin(this.elapsed * 0.15 + 0.6);
    const windZ = 1.2 + r * 3.4;
    const baseFallY = -(16 + r * 12);
    const streakTime = 0.036 + r * 0.018;

    const wrap = (val: number, min: number, span: number) => {
      const m = ((val - min) % span + span) % span;
      return min + m;
    };

    for (let i = 0; i < activeDrops; i++) {
      const idx = i * 3;
      const sp = this.rainDropSpeedScale[i];
      const vy = baseFallY * sp;
      const vx = windX * sp;
      const vz = windZ * sp;

      let wx = wrap(this.rainDropWorldPos[idx] + vx * dt, camX - halfXZ, spanXZ);
      let wy = wrap(this.rainDropWorldPos[idx + 1] + vy * dt, camY - halfY, spanY);
      let wz = wrap(this.rainDropWorldPos[idx + 2] + vz * dt, camZ - halfXZ, spanXZ);

      this.rainDropWorldPos[idx] = wx;
      this.rainDropWorldPos[idx + 1] = wy;
      this.rainDropWorldPos[idx + 2] = wz;

      const lineBase = i * 6;
      const insideCabinRoof = Math.abs(wx) < 3.85 && Math.abs(wz) < 3.85 && wy < 5.6;
      if (insideCabinRoof) {
        this.rainLinePositions[lineBase] = wx;
        this.rainLinePositions[lineBase + 1] = wy;
        this.rainLinePositions[lineBase + 2] = wz;
        this.rainLinePositions[lineBase + 3] = wx;
        this.rainLinePositions[lineBase + 4] = wy;
        this.rainLinePositions[lineBase + 5] = wz;
      } else {
        const sdx = (vx - this.body.vx * 0.22) * streakTime;
        const sdy = (vy - this.body.vy * 0.15) * streakTime;
        const sdz = (vz - this.body.vz * 0.22) * streakTime;
        this.rainLinePositions[lineBase] = wx;
        this.rainLinePositions[lineBase + 1] = wy;
        this.rainLinePositions[lineBase + 2] = wz;
        this.rainLinePositions[lineBase + 3] = wx + sdx;
        this.rainLinePositions[lineBase + 4] = wy + sdy;
        this.rainLinePositions[lineBase + 5] = wz + sdz;
      }
    }
    this.rainGeo.attributes.position.needsUpdate = true;
  }

  private setDragonflyInteractablePos(x: number, y: number, z: number) {
    const info = this.world.interactables.find((it) => it.id === 'dragonfly');
    if (info) {
      info.x = x;
      info.y = y;
      info.z = z;
    }
  }

  private syncMountedDragonflyTransform(dt = 0, strafe = 0, yawDelta = 0) {
    const targetBank = THREE.MathUtils.clamp(strafe * 0.11 - yawDelta * 2.4, -0.14, 0.14);
    if (dt > 0) {
      const alpha = 1 - Math.exp(-8.5 * Math.min(dt, 0.05));
      this.dragonflyBankAngle += (targetBank - this.dragonflyBankAngle) * alpha;
    } else {
      this.dragonflyBankAngle = targetBank;
    }
    const pose = computeMountedDragonflyPose(this.body, this.elapsed, this.dragonflyBankAngle);
    this.world.dragonflyGroup.visible = true;
    this.world.dragonflyGroup.scale.setScalar(pose.scale);
    this.world.dragonflyGroup.position.set(pose.x, pose.y, pose.z);
    this.world.dragonflyGroup.rotation.order = 'YXZ';
    this.world.dragonflyGroup.rotation.set(pose.rotX, pose.rotY, pose.rotZ);
    this.world.dragonflyParcelGroup.visible = this.isCarryingBox();
    this.world.dragonflyRearRackGroup.visible = this.upgrades.dragonflyDualCargo;
    this.world.dragonflyRearParcelGroup.visible =
      this.upgrades.dragonflyDualCargo && this.getRackParcel() !== null;
    this.world.dragonflyGroup.updateMatrixWorld(true);

    // Update stretched low-poly rope reins from neck harness rings to lower camera edges (zero hands)
    this.world.dragonflyReinsGroup.visible = true;
    const upAxis = new THREE.Vector3(0, 1, 0);
    const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion).normalize();
    const updateReinChain = (
      anchor: THREE.Object3D,
      segments: THREE.Mesh[],
      side: -1 | 1
    ) => {
      const startPt = new THREE.Vector3();
      anchor.getWorldPosition(startPt);
      const steerPull = Math.max(-0.04, Math.min(0.04, this.dragonflyBankAngle * side * 0.28));
      const endPt = new THREE.Vector3(
        side * 0.19,
        -0.25 - steerPull * 0.4,
        -0.18 + steerPull
      ).applyMatrix4(this.camera.matrixWorld);

      const sagAmp = Math.max(0.02, 0.055 - steerPull * 0.5);
      const wingFlutter = Math.sin(this.elapsed * 38 + side * 0.7) * 0.008;
      const turnSway = -this.dragonflyBankAngle * 0.24;

      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= segments.length; i++) {
        const t = i / segments.length;
        const p = new THREE.Vector3().lerpVectors(startPt, endPt, t);
        const arc = Math.sin(t * Math.PI);
        p.y += (-sagAmp + wingFlutter) * arc;
        p.addScaledVector(camRight, turnSway * arc);
        pts.push(p);
      }
      for (let i = 0; i < segments.length; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const diff = new THREE.Vector3().subVectors(b, a);
        const len = Math.max(0.001, diff.length());
        const seg = segments[i];
        seg.position.copy(a).addScaledVector(diff, 0.5);
        seg.scale.set(1, len + 0.012, 1);
        seg.quaternion.setFromUnitVectors(upAxis, diff.divideScalar(len));
      }
    };

    updateReinChain(this.world.dragonflyReinAnchorL, this.world.dragonflyReinSegmentsL, -1);
    updateReinChain(this.world.dragonflyReinAnchorR, this.world.dragonflyReinSegmentsR, 1);
  }

  private dismountDragonfly(reason?: string) {
    const resolved = resolveHorizontalCollision(
      this.body.x,
      this.body.y,
      this.body.z,
      PLAYER_RADIUS,
      this.colliders
    );
    this.body.x = resolved.x;
    this.body.z = resolved.z;

    const groundY = floorHeightAt(this.body.x, this.body.z);
    this.body.isMounted = false;
    this.body.y = groundY;
    this.body.vy = 0;
    this.body.grounded = true;
    this.dragonflyBankAngle = 0;
    this.world.dragonflyGroup.visible = true;
    this.world.dragonflyGroup.scale.setScalar(1);
    this.world.dragonflyParcelGroup.visible = false;
    this.world.dragonflyRearRackGroup.visible = this.upgrades.dragonflyDualCargo;
    this.world.dragonflyRearParcelGroup.visible =
      this.upgrades.dragonflyDualCargo && this.getRackParcel() !== null;
    this.world.dragonflyReinsGroup.visible = false;
    this.world.dragonflyGroup.rotation.order = 'YXZ';

    if (Math.hypot(this.body.x - PIER_CENTER.x, this.body.z - PIER_CENTER.z) < 8) {
      this.dragonflyParkBaseY = this.world.dragonflyRestPos.y;
      this.world.dragonflyGroup.position.copy(this.world.dragonflyRestPos);
      this.world.dragonflyGroup.rotation.set(0, 0, 0);
      this.setDragonflyInteractablePos(
        this.world.dragonflyRestPos.x,
        this.world.dragonflyRestPos.y,
        this.world.dragonflyRestPos.z
      );
    } else {
      // Park dragonfly right beside the player, resolved safely outside buildings and tree trunks
      const sinY = Math.sin(this.body.yaw);
      const cosY = Math.cos(this.body.yaw);
      const parked = resolveHorizontalCollision(
        this.body.x + sinY * 3.0,
        groundY,
        this.body.z + cosY * 3.0,
        1.0,
        this.colliders
      );
      const parkedY = floorHeightAt(parked.x, parked.z) + 1.25;
      this.dragonflyParkBaseY = parkedY;
      this.world.dragonflyGroup.position.set(parked.x, parkedY, parked.z);
      this.world.dragonflyGroup.rotation.set(0, this.body.yaw + Math.PI, 0);
      this.setDragonflyInteractablePos(parked.x, parkedY, parked.z);
    }
    this.audio.playDragonflyLand();
    if (reason) {
      this.showToast(reason);
    }
    this.emitHud();
  }

  private stealOneBagItem(): string | null {
    if (this.oilFlasks > 0) {
      this.oilFlasks -= 1;
      return '1 Frasco de Óleo';
    }
    const keys = Object.keys(this.ingredients) as IngredientId[];
    for (const k of keys) {
      if (this.ingredients[k] > 0) {
        this.ingredients[k] -= 1;
        return INGREDIENT_NAMES[k];
      }
    }
    return null;
  }

  private restoreStolenParcelSafe(toast?: string) {
    if (!this.thiefStolenTownId && !this.stolenParcel) return;
    if (this.stolenParcel) {
      const slot = this.getHandParcel() ? ('rack' as const) : ('hand' as const);
      this.carriedParcels = [...this.carriedParcels, { ...this.stolenParcel, slot }];
      this.stolenParcel = null;
      this.thiefStolenTownId = null;
      if (slot === 'hand') {
        this.leftHandItem = 'parcel_box';
        this.equippedPotionId = null;
        this.equippedIngredientId = null;
      }
      this.syncActiveParcelVisual();
    } else {
      this.thiefStolenTownId = null;
    }
    if (toast) {
      this.showToast(toast);
    }
  }

  private completeThiefParcelRecovery(m: (typeof this.world.monsters)[number]) {
    if (this.thiefStolenTownId) {
      this.restoreStolenParcelSafe('Encomenda recuperada intacta em mãos [5]!');
    } else {
      this.showToast('Ladrão interceptado!');
    }
    this.audio.playItemCollect('parcel');
    m.sim.state = 'idle';
    m.sim.fleeGraceTimer = 0;
    m.group.visible = false;
    m.group.scale.setScalar(1);
    if (this.activeEncounter) {
      this.activeEncounter.slot.resolved = true;
      this.activeEncounter = null;
    }
    this.emitHud();
  }

  private updateNightMonsters(
    dt: number,
    speed: number,
    lookDelta: number,
    inSanctuary: boolean,
    lanternState: 'strong' | 'low' | 'off' | 'ember',
    struggleInput = false
  ) {
    const isNightDanger = isDragonflyFlightWindow(this.hourFloat);
    const diff = DIFFICULTY_PROFILES[this.settings.difficulty];
    const escalation = computeNightEscalation(this.hourFloat, this.day);
    const deliveryNumber = this.completedDeliveriesCount + 1;
    const speedMult = getMonsterSpeedMultiplier(
      escalation,
      deliveryNumber,
      diff.monsterSpeedMult
    );
    const reactionMult = getReactionTimeMultiplier(
      deliveryNumber,
      diff.monsterReactionMult
    );
    const forwardX = -Math.sin(this.body.yaw);
    const forwardZ = -Math.cos(this.body.yaw);

    const nearCabinZone =
      Math.hypot(this.body.x - CABIN_CENTER.x, this.body.z - CABIN_CENTER.z) < 9.5;
    const inTownZone = TOWN_METADATA.some(
      (t) => Math.hypot(this.body.x - t.center.x, this.body.z - t.center.z) < 35.0
    );

    if (nearCabinZone) {
      this.traversalLeg = 'cabin';
    } else if (inTownZone) {
      this.traversalLeg = 'town';
    } else if (isNightDanger && (this.traversalLeg === 'cabin' || this.traversalLeg === 'town')) {
      const nextDirection = this.traversalLeg === 'cabin' ? 'outbound' : 'inbound';
      this.traversalLeg = nextDirection;
      this.encounterPlan = generateRouteEncounterPlan(
        deliveryNumber,
        Math.random,
        diff.monsterEncounterAggro,
        { day: this.day, direction: nextDirection }
      );
      this.offRoadEncounterPlan = generateOffRoadEncounterPlan(
        deliveryNumber,
        Math.random,
        diff.monsterEncounterAggro,
        { day: this.day, direction: nextDirection }
      );
      this.offRoadTravelDist = 0;
      this.lastMonsterTrackPos = { x: this.body.x, z: this.body.z };
      if (this.activeEncounter) {
        const oldM = this.world.monsters[this.activeEncounter.monsterIdx];
        if (oldM) {
          oldM.group.visible = false;
          oldM.group.scale.setScalar(1);
        }
        this.activeEncounter = null;
      }
    }

    const onSafeShortcut = this.isOnSafeShortcut();
    if (!isNightDanger || inSanctuary || onSafeShortcut) {
      this.isBeingDragged = false;
      this.activeDragStruggle = 0;
      this.activeDragMonsterName = null;
      this.dragIntensity = Math.max(0, this.dragIntensity - dt * 2.5);
      this.lastMonsterTrackPos = null;
      if (this.thiefStolenTownId) {
        this.restoreStolenParcelSafe('Encomenda recuperada ao alcançar segurança!');
      }
      if (this.activeEncounter) {
        const activeM = this.world.monsters[this.activeEncounter.monsterIdx];
        if (activeM) {
          activeM.group.visible = false;
          activeM.group.scale.setScalar(1);
        }
        this.activeEncounter.slot.resolved = true;
        this.activeEncounter = null;
      }
      for (const m of this.world.monsters) {
        m.group.visible = false;
      }
      return;
    }

    const stepDist = this.lastMonsterTrackPos
      ? Math.min(
          18,
          Math.hypot(this.body.x - this.lastMonsterTrackPos.x, this.body.z - this.lastMonsterTrackPos.z)
        )
      : 0;
    this.lastMonsterTrackPos = { x: this.body.x, z: this.body.z };

    if (!this.activeEncounter) {
      const zoneMode = getEncounterZoneMode(this.body.x, this.body.z);
      if (zoneMode === 'off_road') {
        this.offRoadTravelDist += stepDist + dt * 0.9;
        const candidate = this.offRoadEncounterPlan.find(
          (s) => !s.triggered && !s.resolved && this.offRoadTravelDist >= s.triggerTravelDist
        );
        if (candidate) {
          let chosenArchetype =
            candidate.archetype === 'magpie_fairy' && this.body.isMounted
              ? 'parcel_thief'
              : candidate.archetype;
          if (
            chosenArchetype === 'spore_crawler' ||
            chosenArchetype === 'drowned_reflection' ||
            chosenArchetype === 'vine_hanged'
          ) {
            chosenArchetype = ROUTE_EXCLUSIVE_MONSTER[getNearestTownSector(this.body.x, this.body.z)];
          }
          if (chosenArchetype === 'jumpscare_stalker' && (deliveryNumber < 3 || this.day <= 1)) {
            chosenArchetype = 'shadow_puller';
          }
          const monsterIdx = this.world.monsters.findIndex((m) => m.sim.archetype === chosenArchetype);
          if (monsterIdx >= 0) {
            const m = this.world.monsters[monsterIdx];
            const horizSpeed = Math.hypot(this.body.vx, this.body.vz);
            const moveDirX = horizSpeed > 0.6 ? this.body.vx / horizSpeed : forwardX;
            const moveDirZ = horizSpeed > 0.6 ? this.body.vz / horizSpeed : forwardZ;

            const sideSign = Math.random() > 0.5 ? 1 : -1;
            let forwardDist = 17;
            let lateralOffset = 2.0 * sideSign;
            if (chosenArchetype === 'distant_silhouette') {
              forwardDist = 25;
              lateralOffset = 4.6 * sideSign;
            } else if (chosenArchetype === 'peeking_gnome') {
              forwardDist = 18;
              lateralOffset = 4.4 * sideSign;
            } else if (chosenArchetype === 'tall_big_eyes') {
              forwardDist = 21;
              lateralOffset = 9.0 * sideSign;
            } else if (chosenArchetype === 'smooth_watcher') {
              forwardDist = 17;
              lateralOffset = 3.8 * sideSign;
            } else if (chosenArchetype === 'spore_crawler') {
              forwardDist = 16;
              lateralOffset = 2.2 * sideSign;
            } else if (chosenArchetype === 'parcel_thief') {
              forwardDist = 16;
              lateralOffset = 2.0 * sideSign;
            } else if (chosenArchetype === 'jumpscare_stalker') {
              forwardDist = 18;
              lateralOffset = 2.5 * sideSign;
            } else if (chosenArchetype === 'vine_hanged') {
              forwardDist = 16;
              lateralOffset = 1.4 * sideSign;
            }

            const rawSpawn = computeForwardMonsterSpawn({
              playerX: this.body.x,
              playerZ: this.body.z,
              moveDirX,
              moveDirZ,
              forwardDist,
              lateralOffset,
              archetype: chosenArchetype,
            });
            const { x: spawnX, z: spawnZ } = clampOffRoadMonsterSpawn(
              rawSpawn.x,
              rawSpawn.z,
              this.body.x,
              this.body.z
            );

            m.sim.homeX = spawnX;
            m.sim.homeZ = spawnZ;
            m.sim.x = spawnX;
            m.sim.z = spawnZ;
            m.sim.yaw = Math.atan2(this.body.x - spawnX, this.body.z - spawnZ);
            m.sim.state = 'idle';
            m.sim.timer = 0;
            m.sim.cooldown = 0;
            m.sim.stillTimer = 0;
            m.sim.stealProgress = 0;
            m.sim.chargeVx = 0;
            m.sim.chargeVz = 0;
            m.sim.stareTimer = 0;
            m.sim.headTilt = 0;
            m.sim.pullTimer = 0;
            m.sim.struggleProgress = 0;
            m.sim.reactionGraceTimer = 0;
            m.sim.fleeGraceTimer = 0;
            m.sim.activeTimer = 0;
            m.sim.dissolveTimer = 0;
            m.sim.hangHeight = chosenArchetype === 'vine_hanged' ? 3.8 : 0;
            m.group.scale.setScalar(1);
            m.group.visible = true;

            candidate.triggered = true;
            this.activeEncounter = {
              slot: candidate,
              monsterIdx,
              timeActive: 0,
            };
          }
        }
      } else {
        const routePos = getPlayerRouteProgress(this.body.x, this.body.z);
        if (routePos) {
          const slots = this.encounterPlan[routePos.townId];
          const candidate = slots.find(
            (s) => !s.triggered && !s.resolved && Math.abs(routePos.progress - s.triggerProgress) < 0.032
          );
          if (candidate) {
            let chosenArchetype =
              candidate.archetype === 'magpie_fairy' && this.body.isMounted
                ? 'parcel_thief'
                : candidate.archetype;
            if (chosenArchetype === 'jumpscare_stalker' && (deliveryNumber < 3 || this.day <= 1)) {
              chosenArchetype = 'shadow_puller';
            }
            const monsterIdx = this.world.monsters.findIndex((m) => m.sim.archetype === chosenArchetype);
            if (monsterIdx >= 0) {
              const m = this.world.monsters[monsterIdx];
              const horizSpeed = Math.hypot(this.body.vx, this.body.vz);
              const moveDirX = horizSpeed > 0.6 ? this.body.vx / horizSpeed : forwardX;
              const moveDirZ = horizSpeed > 0.6 ? this.body.vz / horizSpeed : forwardZ;

              const tOffset =
                chosenArchetype === 'distant_silhouette'
                  ? 0.055
                  : chosenArchetype === 'tall_big_eyes'
                  ? 0.036
                  : 0.028;
              const ptPlus = sampleRoutePoint(routePos.townId, Math.min(0.95, routePos.progress + tOffset));
              const ptMinus = sampleRoutePoint(routePos.townId, Math.max(0.05, routePos.progress - tOffset));
              const dotPlus =
                (ptPlus.x - this.body.x) * moveDirX + (ptPlus.z - this.body.z) * moveDirZ;
              const dotMinus =
                (ptMinus.x - this.body.x) * moveDirX + (ptMinus.z - this.body.z) * moveDirZ;
              const aheadRoutePt =
                dotPlus >= dotMinus && dotPlus > 8
                  ? ptPlus
                  : dotMinus > 8
                  ? ptMinus
                  : undefined;

              const sideSign = Math.random() > 0.5 ? 1 : -1;
              let forwardDist = 16;
              let lateralOffset = 1.6 * sideSign;
              if (chosenArchetype === 'distant_silhouette') {
                forwardDist = 24;
                lateralOffset = 4.2 * sideSign;
              } else if (chosenArchetype === 'peeking_gnome') {
                forwardDist = 17;
                lateralOffset = 4.2 * sideSign;
              } else if (chosenArchetype === 'tall_big_eyes') {
                forwardDist = 20;
                lateralOffset = 9.5 * sideSign;
              } else if (chosenArchetype === 'smooth_watcher') {
                forwardDist = 16;
                lateralOffset = 3.6 * sideSign;
              } else if (chosenArchetype === 'spore_crawler') {
                forwardDist = 15;
                lateralOffset = 2.0 * sideSign;
              } else if (chosenArchetype === 'parcel_thief') {
                forwardDist = 16;
                lateralOffset = 1.8 * sideSign;
              } else if (chosenArchetype === 'jumpscare_stalker') {
                forwardDist = 18;
                lateralOffset = 2.4 * sideSign;
              } else if (chosenArchetype === 'vine_hanged') {
                forwardDist = 15;
                lateralOffset = 1.1 * sideSign;
              }

              let { x: spawnX, z: spawnZ } = computeForwardMonsterSpawn({
                playerX: this.body.x,
                playerZ: this.body.z,
                moveDirX,
                moveDirZ,
                forwardDist,
                lateralOffset,
                routePointAhead: aheadRoutePt,
              });

              if (chosenArchetype === 'drowned_reflection') {
                const puddle = MIRROR_PUDDLES.find((p) => {
                  const pd = Math.hypot(p.x - this.body.x, p.z - this.body.z);
                  const pDot =
                    ((p.x - this.body.x) * moveDirX + (p.z - this.body.z) * moveDirZ) /
                    Math.max(0.001, pd);
                  return pd >= 8 && pd <= 42 && pDot >= 0.68;
                });
                if (puddle) {
                  spawnX = puddle.x;
                  spawnZ = puddle.z;
                }
              }

              m.sim.homeX = spawnX;
              m.sim.homeZ = spawnZ;
              m.sim.x = spawnX;
              m.sim.z = spawnZ;
              m.sim.yaw = Math.atan2(this.body.x - spawnX, this.body.z - spawnZ);
              m.sim.state = 'idle';
              m.sim.timer = 0;
              m.sim.cooldown = 0;
              m.sim.stillTimer = 0;
              m.sim.stealProgress = 0;
              m.sim.chargeVx = 0;
              m.sim.chargeVz = 0;
              m.sim.stareTimer = 0;
              m.sim.headTilt = 0;
              m.sim.pullTimer = 0;
              m.sim.struggleProgress = 0;
              m.sim.reactionGraceTimer = 0;
              m.sim.fleeGraceTimer = 0;
              m.sim.activeTimer = 0;
              m.sim.dissolveTimer = 0;
              m.sim.hangHeight = chosenArchetype === 'vine_hanged' ? 3.8 : 0;
              m.group.scale.setScalar(1);
              m.group.visible = true;

              candidate.triggered = true;
              this.activeEncounter = {
                slot: candidate,
                monsterIdx,
                timeActive: 0,
              };
            }
          }
        }
      }
    }

    if (!this.activeEncounter) {
      this.isBeingDragged = false;
      this.activeDragStruggle = 0;
      this.activeDragMonsterName = null;
      this.dragIntensity = Math.max(0, this.dragIntensity - dt * 1.6);
      for (const m of this.world.monsters) {
        m.group.visible = false;
      }
      return;
    }

    this.activeEncounter.timeActive += dt;
    const m = this.world.monsters[this.activeEncounter.monsterIdx];
    this.world.monsters.forEach((other, idx) => {
      if (idx !== this.activeEncounter?.monsterIdx) {
        other.group.visible = false;
      }
    });

    m.phase += dt;
    m.group.visible = true;

    const roadInfo = nearestRoadPoint(this.body.x, this.body.z);
    const inPuddle = isPointInMirrorPuddle(this.body.x, this.body.z);
    const playerAltitude = Math.max(0, this.body.y - floorHeightAt(this.body.x, this.body.z));

    const ev = stepMonsterAI(
      m.sim,
      {
        x: this.body.x,
        z: this.body.z,
        forwardX,
        forwardZ,
        speed,
        lookDelta,
        lanternState,
        isMounted: this.body.isMounted,
        inCabin: inSanctuary,
        speedMult,
        reactionMult,
        damageMult: DIFFICULTY_PROFILES[this.settings.difficulty].monsterDamageMult,
        roadNearestX: roadInfo.x,
        roadNearestZ: roadInfo.z,
        roadDist: roadInfo.dist,
        inPuddle,
        struggleInput,
        hasParcelBox: this.getPackedTownIds().length > 0 && !this.thiefStolenTownId,
        recoverParcelInput: false,
        playerAltitude,
      },
      dt
    );

    const playerEyeY =
      this.body.y + (this.body.isMounted ? PLAYER_MOUNT_EYE_HEIGHT : PLAYER_EYE_HEIGHT);
    animateNightMonsterVisual(
      m,
      floorHeightAt(m.sim.x, m.sim.z),
      this.body.x,
      playerEyeY,
      this.body.z,
      this.elapsed
    );

    const monsterLabel =
      m.sim.archetype === 'shadow_puller'
        ? 'Puxador das Sombras'
        : m.sim.archetype === 'moss_statue'
        ? 'Estátua de Musgo'
        : m.sim.archetype === 'drowned_reflection'
        ? 'Reflexo Afogado'
        : m.sim.archetype === 'vine_hanged'
        ? 'Enforcado de Cipó'
        : m.sim.archetype === 'thorn_runner'
        ? 'Corredor de Espinhos'
        : m.sim.archetype === 'spore_crawler'
        ? 'Esporo-Rastejante'
        : m.sim.archetype === 'parcel_thief'
        ? 'Ladrão das Sombras'
        : m.sim.archetype === 'jumpscare_stalker'
        ? 'Perseguidor Sombrio'
        : 'Rastreador de Orvalho';

    if (ev.triggeredJumpscare) {
      const dmg = Math.round(52 * diff.monsterDamageMult);
      this.health = Math.max(0, this.health - dmg);
      this.jumpscarePendingDeath = this.health <= 0;
      this.jumpscareTimer = this.jumpscareDuration;
      this.jumpscareSeq += 1;
      m.group.visible = false;
      m.group.scale.setScalar(1);
      this.activeEncounter.slot.resolved = true;
      this.activeEncounter = null;
      this.audio.startJumpscareScreamCry();
      this.emitHud();
      return;
    }

    if (ev.stoleParcelBox) {
      const targetParcel = this.getHandParcel() ?? this.carriedParcels[0] ?? null;
      if (targetParcel) {
        this.carriedParcels = this.carriedParcels.filter(
          (p) => p.orderId !== targetParcel.orderId
        );
        if (this.carriedParcels.length === 1 && this.carriedParcels[0].slot === 'rack') {
          this.carriedParcels = [{ ...this.carriedParcels[0], slot: 'hand' }];
        }
        this.stolenParcel = targetParcel;
        this.thiefStolenTownId = targetParcel.townId;
        this.syncActiveParcelVisual();
        this.audio.playFairyScreech();
        this.trauma = Math.max(this.trauma, 0.35);
        this.showToast(
          'Um Ladrão das Sombras roubou sua Caixa Embalada! Corra atrás dele e aperte [E] ou encoste para recuperar!'
        );
        this.emitHud();
      }
    }

    if (ev.recoveredParcelBox) {
      this.completeThiefParcelRecovery(m);
      return;
    }

    // Active drag-into-forest physics & damage loop
    if (m.sim.state === 'pulling') {
      if (this.body.isMounted) {
        this.dismountDragonfly('Arrancado da libélula para dentro da floresta escura!');
      }
      const dragSpeed = 6.2;
      const dirX = m.sim.pullDirX ?? 1;
      const dirZ = m.sim.pullDirZ ?? 0;
      const resolvedDrag = resolveHorizontalCollision(
        this.body.x + dirX * dragSpeed * dt,
        this.body.y,
        this.body.z + dirZ * dragSpeed * dt,
        PLAYER_RADIUS,
        this.colliders
      );
      this.body.x = resolvedDrag.x;
      this.body.z = resolvedDrag.z;
      this.body.y = floorHeightAt(this.body.x, this.body.z);
      this.health = Math.max(0, this.health - (ev.pullDamage ?? 0));
      if (struggleInput) {
        this.stamina = Math.max(0, this.stamina - 4);
        if (this.stamina <= 0) {
          this.body.staminaExhausted = true;
        }
      }
      this.isBeingDragged = true;
      this.activeDragStruggle = m.sim.struggleProgress ?? 0;
      this.activeDragMonsterName = monsterLabel;
      this.dragIntensity = Math.min(1, 0.65 + (1 - this.health / Math.max(1, this.maxHealth)) * 0.35);
      this.trauma = Math.max(this.trauma, 0.32);

      if (this.health <= 0) {
        this.handlePlayerDeath();
        return;
      }
    } else {
      this.isBeingDragged = false;
      this.activeDragStruggle = 0;
      this.activeDragMonsterName = null;
      this.dragIntensity = Math.max(0, this.dragIntensity - dt * 1.4);
    }

    if (ev.startedPull) {
      this.audio.playPullGrab();
      this.showToast(
        `${monsterLabel} agarrou você! Aperte [E] repetidamente para se soltar!`
      );
    }
    if (ev.brokeFree) {
      const pushX = ev.pushBackDirX ?? 0;
      const pushZ = ev.pushBackDirZ ?? 0;
      const pushed = resolveHorizontalCollision(
        this.body.x + pushX * 1.85,
        this.body.y,
        this.body.z + pushZ * 1.85,
        PLAYER_RADIUS,
        this.colliders
      );
      this.body.x = pushed.x;
      this.body.z = pushed.z;
      this.body.y = floorHeightAt(this.body.x, this.body.z);
      this.trauma = 0.55;
      this.audio.playJump();
      this.showToast('Você se soltou com um empurrão! Corra de volta para a estrada ou para a Libélula!');
    }
    if (ev.startedDissolve) {
      this.audio.playUncannyRustle();
      this.showToast('Após 2 minutos na escuridão, a criatura começou a recuar na névoa...');
    }
    if (ev.dissolvedTimeout) {
      if (this.thiefStolenTownId) {
        this.restoreStolenParcelSafe('O ladrão desapareceu na névoa e deixou sua encomenda intacta!');
      } else {
        this.showToast('A criatura desapareceu na névoa — passagem livre!');
      }
    }
    if (ev.leaptAtPlayer) {
      this.audio.playSporeLeap();
      this.showToast('Esporo-Rastejante saltou da beira da estrada!');
    }
    if (ev.vanishedEerie) {
      this.audio.playUncannyRustle();
    }
    if (ev.telegraphPan !== null) {
      this.audio.playDirectionalAlert(ev.telegraphPan);
      this.showToast(
        m.sim.archetype === 'spore_crawler'
          ? 'Um cogumelo na estrada tremeu! Reduza a velocidade!'
          : 'Rugido de Corredor de Espinhos! Corra para os lados ou decole!'
      );
    }
    if (ev.dewPassedHarmlessly) {
      this.showToast('Você ficou imóvel na luz baixa — o Rastreador de Orvalho foi embora.');
    }
    if (ev.fairyScared) {
      this.audio.playFairyScreech();
      this.showToast('A luz forte espantou a Fada-Gralha!');
    }
    if (ev.stoleItem) {
      if (this.consumables.fairySweets > 0) {
        this.consumables = {
          ...this.consumables,
          fairySweets: this.consumables.fairySweets - 1,
        };
        this.audio.playInteract();
        this.showToast('Uma Fada-Gralha se distraiu com seu Doce Brilhante e deixou sua bolsa intacta!');
      } else {
        const dropTarget = this.getHandParcel() ?? this.carriedParcels[0] ?? null;
        if (dropTarget && !this.droppedBoxTownId) {
          this.carriedParcels = this.carriedParcels.filter(
            (p) => p.orderId !== dropTarget.orderId
          );
          if (this.carriedParcels.length === 1 && this.carriedParcels[0].slot === 'rack') {
            this.carriedParcels = [{ ...this.carriedParcels[0], slot: 'hand' }];
          }
          this.droppedParcel = dropTarget;
          this.droppedBoxTownId = dropTarget.townId;
          this.syncActiveParcelVisual();
          const dx = this.body.x + (Math.random() - 0.5) * 4.5;
          const dz = this.body.z + (Math.random() - 0.5) * 4.5;
          const dy = floorHeightAt(dx, dz);
          this.world.droppedParcelGroup.position.set(dx, dy, dz);
          this.world.droppedParcelGroup.visible = true;
          this.world.droppedParcelInteractable.x = dx;
          this.world.droppedParcelInteractable.y = dy + 0.35;
          this.world.droppedParcelInteractable.z = dz;
          this.audio.playFairyScreech();
          this.showToast('Fada-Gralha derrubou sua Caixa Embalada no chão! Recupere [E] antes de partir!');
        } else {
          const stolen = this.stealOneBagItem();
          this.audio.playFairyScreech();
          this.showToast(
            stolen
              ? `Uma Fada-Gralha roubou ${stolen} no escuro! Aponte luz forte [F/Botão Dir.]!`
              : 'Uma Fada-Gralha tentou mexer na sua bolsa no escuro!'
          );
        }
      }
      this.emitHud();
    }
    if (ev.hitPlayer && !ev.startedPull) {
      this.health = Math.max(0, this.health - 22);
      const oilLoss = hasFragileProtection(this.upgrades) ? 3 : 8;
      this.lanternOil = Math.max(0, this.lanternOil - oilLoss);
      this.trauma = 0.85;
      this.hitstopTimer = 0.045;
      this.audio.playHurt();
      const name =
        m.sim.archetype === 'moss_statue'
          ? 'Estátua de Musgo (mantenha no seu campo de visão!)'
          : m.sim.archetype === 'shadow_puller'
          ? 'Puxador das Sombras (não desvie o olhar!)'
          : m.sim.archetype === 'dew_tracker'
          ? 'Rastreador de Orvalho (fique imóvel na luz baixa por 1,5s!)'
          : m.sim.archetype === 'spore_crawler'
          ? 'Esporo-Rastejante (passe devagar perto dos cogumelos!)'
          : m.sim.archetype === 'drowned_reflection'
          ? 'Reflexo Afogado (evite poças e mantenha no olhar!)'
          : m.sim.archetype === 'vine_hanged'
          ? 'Enforcado de Cipó (apague o lampião [F] sob os galhos!)'
          : 'Corredor de Espinhos';
      this.showToast(`Atingido por ${name}!`);
      if (this.health <= 0) {
        this.handlePlayerDeath();
        return;
      }
      this.emitHud();
    }

    const distToPlayer = Math.hypot(m.sim.x - this.body.x, m.sim.z - this.body.z);
    const finishedPassive =
      (m.sim.state === 'passing' || m.sim.state === 'scared') && m.sim.timer <= 0.15;
    const despawnLimit = m.sim.state === 'fleeing' ? 88 : 54;
    if (
      finishedPassive ||
      ev.dissolvedTimeout ||
      (distToPlayer > despawnLimit && m.sim.state !== 'pulling' && m.sim.state !== 'dissolving')
    ) {
      if (this.thiefStolenTownId) {
        this.restoreStolenParcelSafe('Sua encomenda perdida voltou em segurança para a bolsa!');
      }
      m.group.visible = false;
      m.group.scale.setScalar(1);
      this.activeEncounter.slot.resolved = true;
      this.activeEncounter = null;
    }
  }

  private updateGazeInteractables() {
    if (this.thiefStolenTownId !== null && this.activeEncounter) {
      const m = this.world.monsters[this.activeEncounter.monsterIdx];
      if (m && m.sim.archetype === 'parcel_thief' && m.sim.state === 'fleeing') {
        const dist = Math.hypot(m.sim.x - this.body.x, m.sim.z - this.body.z);
        if (dist <= 4.3) {
          this.activeInteractable = null;
          this.activeShelfTarget = null;
          this.activePrompt = {
            label: 'Ladrão das Sombras',
            hint: '[E] Recuperar Encomenda Roubada',
            available: true,
          };
          return;
        }
      }
    }

    // 1. Direct center-crosshair raycast against tagged interactable meshes (including per-slot shelf bottles)
    this.raycaster.setFromCamera(this._ndcCenter, this.camera);
    this.raycaster.far = 5.5;
    const hits = this.raycaster.intersectObjects(this.world.interactableTargets, true);

    this.activeShelfTarget = null;
    this.activeOrderBoardTarget = null;
    let nextHighlightedSlot: number | null = null;
    let nextHighlightedBoardSlot: number | null = null;
    let best: InteractableInfo | null = null;

    for (const hit of hits) {
      const id = hit.object.userData.interactableId as string | undefined;
      if (!id) continue;

      if (id.startsWith('order_board_slip_') || id === 'order_board_frame') {
        if (hit.distance > 3.8 || this.body.isMounted) continue;
        const slotIdx = hit.object.userData.orderBoardSlotIndex as number | undefined;
        if (id.startsWith('order_board_slip_') && slotIdx !== undefined) {
          const order = this.getVisibleOrderForBoardSlot(slotIdx);
          if (order) {
            nextHighlightedBoardSlot = slotIdx;
            this.activeOrderBoardTarget = { slotIndex: slotIdx, orderId: order.id };
            break;
          }
          continue;
        }
        this.activeOrderBoardTarget = { slotIndex: -1, orderId: null };
        break;
      }

      if (id.startsWith('potion_shelf_slot_') || id === 'potion_shelf_frame') {
        if (hit.distance > 3.6 || this.body.isMounted) continue;

        if (this.isHoldingPotion() && this.equippedPotionId) {
          const slotIdx = hit.object.userData.shelfSlotIndex as number | undefined;
          if (id.startsWith('potion_shelf_slot_') && slotIdx !== undefined) {
            if (this.shelfSlots[slotIdx] === null) {
              this.activeShelfTarget = { kind: 'place', slotIndex: slotIdx };
              break;
            }
            // Looking straight at an already occupied bottle: stop raycast without placing over it
            break;
          }
          const preferredTier = hit.object.userData.shelfTier as number | undefined;
          const freeSlot = this.world.getNearestFreeShelfSlotForHit(
            hit.point,
            this.shelfSlots,
            preferredTier
          );
          this.activeShelfTarget = {
            kind: 'place',
            slotIndex: freeSlot !== null ? freeSlot : -1,
          };
          break;
        }

        if (this.leftHandItem === 'none') {
          const slotIdx = hit.object.userData.shelfSlotIndex as number | undefined;
          if (id.startsWith('potion_shelf_slot_') && slotIdx !== undefined) {
            const pid = this.shelfSlots[slotIdx];
            if (pid !== null) {
              nextHighlightedSlot = slotIdx;
              this.activeShelfTarget = { kind: 'take', slotIndex: slotIdx, potionId: pid };
              break;
            }
            continue;
          }
          // Hit wooden frame/plank while empty-handed -> prevent outdoor targets behind wall from leaking
          break;
        }

        // Holding parcel box while looking at shelf
        break;
      }

      const candidate = this.world.interactables.find((it) => it.id === id);
      if (!candidate) continue;
      if (this.isInteractableSkipped(candidate)) continue;
      const hitReachBonus = candidate.kind === 'lamp_cord' ? 0.1 : 1.4;
      if (hit.distance <= candidate.radius + hitReachBonus) {
        best = candidate;
        break;
      }
    }

    if (nextHighlightedSlot !== this.highlightedShelfSlot) {
      this.highlightedShelfSlot = nextHighlightedSlot;
      this.world.syncPotionShelf(this.shelfSlots, this.highlightedShelfSlot);
    }

    if (nextHighlightedBoardSlot !== this.highlightedOrderBoardSlot) {
      this.highlightedOrderBoardSlot = nextHighlightedBoardSlot;
      this.syncOrderBoardVisual();
    }

    if (this.activeOrderBoardTarget) {
      this.activeInteractable = null;
      if (this.activeOrderBoardTarget.orderId) {
        const order = this.deliveries.find((d) => d.id === this.activeOrderBoardTarget!.orderId);
        if (order) {
          const isContract = this.activeContractOrderIds.includes(order.id);
          this.activePrompt = {
            label: `Pedido #${order.orderNumber} · ${order.townName}`,
            hint: isContract ? '[E] Ler Contrato Ativo' : '[E] Ler Pergaminho',
            available: true,
          };
          return;
        }
      }
      const isNight = isNightPeriod(this.hourFloat);
      const hasOpen = this.deliveries.some((d) => !d.delivered);
      this.activePrompt = {
        label: 'Mural de Pedidos',
        hint: !isNight
          ? 'Vazio durante o dia · Volte ao anoitecer'
          : !hasOpen
          ? 'Todos os pedidos da noite foram entregues'
          : 'Aponte para uma folha pregada para ler',
        available: false,
      };
      return;
    }

    if (this.activeShelfTarget) {
      this.activeInteractable = null;
      if (this.activeShelfTarget.kind === 'place' && this.equippedPotionId) {
        const potionName = POTION_NAMES[this.equippedPotionId];
        this.activePrompt =
          this.activeShelfTarget.slotIndex >= 0
            ? {
                label: '',
                hint: `[E] Guardar ${potionName}`,
                available: true,
              }
            : {
                label: 'Estante de Poções',
                hint: 'Estante cheia (15/15 frascos)',
                available: false,
              };
        return;
      }
      if (this.activeShelfTarget.kind === 'take' && this.activeShelfTarget.potionId) {
        const potionName = POTION_NAMES[this.activeShelfTarget.potionId];
        this.activePrompt = {
          label: '',
          hint: `[E] Pegar ${potionName}`,
          available: true,
        };
        return;
      }
    }

    // 2. Gentle gaze-cone fallback for low floor objects (plants/critters/dragonfly/posts)
    if (!best) {
      this.camera.getWorldDirection(this._forward);
      let bestScore = -1;
      for (const item of this.world.interactables) {
        if (this.isInteractableSkipped(item)) continue;
        this._v1.set(
          item.x - this.camera.position.x,
          item.y - this.camera.position.y,
          item.z - this.camera.position.z
        );
        const dist = this._v1.length();
        const horizDist = Math.hypot(this._v1.x, this._v1.z);
        const maxConeDist = item.kind === 'lamp_cord' ? item.radius : item.radius + 0.5;
        if (dist > maxConeDist || dist < 0.15) continue;
        this._v1.divideScalar(dist);
        const dot3d = this._forward.dot(this._v1);
        let effectiveDot = dot3d;
        if (horizDist > 0.15 && Math.abs(item.y - this.camera.position.y) < 1.8) {
          const fHorizLen = Math.hypot(this._forward.x, this._forward.z);
          if (fHorizLen > 0.01) {
            const dot2d =
              ((this._forward.x / fHorizLen) * (item.x - this.camera.position.x) +
                (this._forward.z / fHorizLen) * (item.z - this.camera.position.z)) /
              horizDist;
            effectiveDot = Math.max(dot3d, dot2d * 0.94);
          }
        }
        const minDot = item.kind === 'lamp_cord' ? 0.84 : 0.74;
        if (effectiveDot > minDot && effectiveDot > bestScore) {
          bestScore = effectiveDot;
          best = item;
        }
      }
    }

    if (this.body.isMounted && !best) {
      this.activeInteractable = null;
      this.activePrompt = null;
      return;
    }

    this.activeInteractable = best;
    if (best) {
      if (best.kind === 'plant_bed') {
        const bed = this.gardenBeds.find((b) => b.id === best!.id);
        if (bed) {
          if (bed.stage === 'ready' && bed.ingredientId) {
            this.activePrompt = {
              label: `Canteiro · ${INGREDIENT_NAMES[bed.ingredientId]}`,
              hint: `[E] Colher ${INGREDIENT_NAMES[bed.ingredientId]}`,
              available: true,
            };
            return;
          }
          if (bed.stage === 'empty') {
            const totalSeeds =
              this.seeds.flor_orvalho + this.seeds.cogumelo_vidro + this.seeds.folha_cinza;
            this.activePrompt = {
              label: 'Canteiro Vazio',
              hint:
                totalSeeds > 0
                  ? '[E] Plantar Muda da Floresta'
                  : 'Vazio · Colete mudas silvestres na floresta',
              available: totalSeeds > 0,
            };
            return;
          }
          if (bed.stage === 'planted_dry' && bed.ingredientId) {
            this.activePrompt = {
              label: `Muda de ${INGREDIENT_NAMES[bed.ingredientId]} (Seca · ${bed.nightsRemaining}d)`,
              hint: this.hasWateringCan
                ? `[E] Regar para reduzir para 2 dias (sem regar: ${bed.nightsRemaining}d)`
                : `Sem regar: falta(m) ${bed.nightsRemaining} dia(s) · Regador na porta reduz para 2d`,
              available: this.hasWateringCan,
            };
            return;
          }
          if (bed.stage === 'growing' && bed.ingredientId) {
            this.activePrompt = {
              label: `${INGREDIENT_NAMES[bed.ingredientId]} Crescendo`,
              hint: `Regado · Falta(m) ${bed.nightsRemaining} dia(s)`,
              available: false,
            };
            return;
          }
        }
      }
      if (best.kind === 'critter') {
        const crit = this.world.critters.find((c) => c.id === best!.id);
        if (crit && crit.scaredTimer > 0) {
          this.activePrompt = {
            label: best.label,
            hint: 'Assustado pelo espirro!',
            available: false,
          };
          return;
        }
        if (crit && (crit.captured || crit.cooldown > 0)) {
          this.activePrompt = {
            label: best.label,
            hint: 'Descansando após coleta...',
            available: false,
          };
          return;
        }
      }
      if (best.kind === 'delivery_box' && best.townId) {
        const order = this.getOrderForDeliveryInteractable(best.id);
        if (order) {
          const isNight = isNightPeriod(this.hourFloat);
          const handParcel = this.getHandParcel();
          const hasMatchingBox = this.carriedParcels.some((p) => p.orderId === order.id);
          const holdingRightBox =
            this.leftHandItem === 'parcel_box' &&
            handParcel !== null &&
            handParcel.orderId === order.id;
          const inRack =
            this.carriedParcels.some((p) => p.slot === 'rack' && p.orderId === order.id);
          this.activePrompt = {
            label: `Destinatário · ${order.recipient} (${order.houseLabel ?? order.townName})`,
            hint: !isNight
              ? 'Entregas bloqueadas durante o dia · Volte ao anoitecer'
              : holdingRightBox
              ? '[E] Entregar Caixa Embalada visível & Receber moedas'
              : inRack
              ? '[5] Trazer Caixa da Traseira para as Mãos ou [E] Falar'
              : hasMatchingBox
              ? '[5] Segurar Caixa Embalada ou [E] Falar'
              : `[E] Falar (exige encomenda #${order.orderNumber} de ${order.townName})`,
            available: true,
          };
          return;
        }
      }
      if (best.kind === 'bed') {
        const isNight = isNightPeriod(this.hourFloat);
        this.activePrompt = {
          label: best.label,
          hint: isNight
            ? '[E] Dormir até a Tarde Seguinte'
            : '[E] Descansar até o Anoitecer',
          available: true,
        };
        return;
      }
      if (best.kind === 'photo_gallery') {
        const totalPinned = Math.min(
          24,
          this.bestiaryDiscoveredIds.length + this.scenicPolaroidPhotos.length
        );
        this.activePrompt = {
          label: best.label,
          hint:
            totalPinned > 0
              ? `${totalPinned} Polaroid(s) fixada(s) · [E] Ver Resumo`
              : '[E] Ver Mural (fotografe com [X])',
          available: true,
        };
        return;
      }
      if (best.kind === 'empty_flask_basket') {
        this.activePrompt = this.isHoldingEmptyFlask()
          ? {
              label: 'Cesto de Frascos Vazios',
              hint: 'Frasco vazio já em mãos · Leve ao Caldeirão',
              available: false,
            }
          : {
              label: 'Cesto de Frascos Vazios',
              hint: '[E] Pegar Frasco Vazio',
              available: true,
            };
        return;
      }
      if (best.kind === 'cauldron') {
        const evalMix = evaluateCauldronMix(this.cauldronIngredients);
        const count = this.cauldronIngredients.length;
        if (evalMix.state === 'spoiled') {
          this.activePrompt = {
            label: 'Caldeirão · Mistura Estragada',
            hint: '[F] Esvaziar Caldeirão',
            available: true,
          };
          return;
        }
        if (evalMix.state === 'ready' && evalMix.craftResult) {
          if (this.isHoldingEmptyFlask()) {
            this.activePrompt = {
              label: `Pronto: ${evalMix.craftResult.title}`,
              hint: `[E] Engarrafar ${evalMix.craftResult.title} · [F] Esvaziar`,
              available: true,
            };
            return;
          }
          if (
            this.isHoldingIngredient() &&
            this.equippedIngredientId &&
            count < MAX_CAULDRON_INGREDIENTS
          ) {
            this.activePrompt = {
              label: `Pronto: ${evalMix.craftResult.title} (${count}/3)`,
              hint: `[E] Adicionar ${INGREDIENT_NAMES[this.equippedIngredientId]} · Ou pegue Frasco Vazio [E]`,
              available: true,
            };
            return;
          }
          this.activePrompt = {
            label: `Pronto: ${evalMix.craftResult.title}`,
            hint: 'Pegue um Frasco Vazio no Cesto [E] para engarrafar · [F] Esvaziar',
            available: false,
          };
          return;
        }
        if (
          this.isHoldingIngredient() &&
          this.equippedIngredientId &&
          count < MAX_CAULDRON_INGREDIENTS
        ) {
          this.activePrompt = {
            label: `Caldeirão (${count}/3)`,
            hint: `[E] Adicionar ${INGREDIENT_NAMES[this.equippedIngredientId]}${count > 0 ? ' · [F] Esvaziar' : ''}`,
            available: true,
          };
          return;
        }
        this.activePrompt = {
          label: `Caldeirão do Alquimista (${count}/3)`,
          hint: `Equipe um ingrediente na Mochila [1]${count > 0 ? ' · [F] Esvaziar Caldeirão' : ''}`,
          available: false,
        };
        return;
      }
      if (best.kind === 'packing_station') {
        if (this.packingBenchPotionId === null) {
          if (this.isHoldingPotion() && this.equippedPotionId) {
            this.activePrompt = {
              label: 'Caixa Aberta na Bancada',
              hint: `[E] Colocar ${POTION_NAMES[this.equippedPotionId]} na Caixa`,
              available: true,
            };
            return;
          }
          this.activePrompt = {
            label: 'Mesa de Embalagem',
            hint: 'Segure uma poção [1] ou pegue na Estante para colocar na caixa',
            available: false,
          };
          return;
        }
        const benchPid = this.packingBenchPotionId;
        const activeOrders = this.activeContractOrderIds
          .map((id) => this.deliveries.find((d) => d.id === id && !d.delivered))
          .filter((o): o is DeliveryOrder => Boolean(o));
        const matchingOrder = activeOrders.find(
          (o) =>
            o.potionId === benchPid &&
            !this.carriedParcels.some((p) => p.orderId === o.id)
        );
        const maxParcels = getMaxActiveParcels(this.upgrades);
        const canSeal = Boolean(matchingOrder) && this.carriedParcels.length < maxParcels;
        if (canSeal && matchingOrder) {
          const slotLabel = this.carriedParcels.some((p) => p.slot === 'hand')
            ? ' → Traseira da Libélula'
            : '';
          this.activePrompt = {
            label: `Caixa com ${POTION_NAMES[benchPid]} (${matchingOrder.townName})`,
            hint: `[E] Lacrar Caixa${slotLabel} · [F] Retirar Poção`,
            available: true,
          };
          return;
        }
        this.activePrompt = {
          label: `Caixa com ${POTION_NAMES[benchPid]}`,
          hint:
            activeOrders.length === 0
              ? `[E] Retirar ${POTION_NAMES[benchPid]} (Aceite um contrato no Mural para lacrar)`
              : `[E] Retirar ${POTION_NAMES[benchPid]} (Contratos pedem ${activeOrders.map((o) => o.potionName).join(' ou ')})`,
          available: true,
        };
        return;
      }
      if (best.kind === 'oil_barrel') {
        if (this.carryingPurchasedOilBarrel) {
          this.activePrompt = {
            label: `Barril de Óleo Solar (${this.cabinOilCharges}/${MAX_CABIN_OIL_CHARGES})`,
            hint: '[E] Reabastecer Barril da Cabana (Encher 10/10)',
            available: true,
          };
          return;
        }
        if (this.cabinOilCharges > 0) {
          this.activePrompt = {
            label: 'Barril de Óleo Solar',
            hint: `[E] Encher Lampião / Pegar Óleo (${this.cabinOilCharges}/${MAX_CABIN_OIL_CHARGES} cargas)`,
            available: true,
          };
          return;
        }
        this.activePrompt = {
          label: `Barril de Óleo Solar (0/${MAX_CABIN_OIL_CHARGES})`,
          hint: 'Barril vazio — compre óleo nas cidades',
          available: false,
        };
        return;
      }
      if (best.kind === 'watering_can') {
        this.activePrompt = this.hasWateringCan
          ? {
              label: 'Suporte do Regador (Vazio)',
              hint: '[E / G] Guardar regador',
              available: true,
            }
          : {
              label: best.label,
              hint: best.hint,
              available: true,
            };
        return;
      }
      if (best.kind === 'coat_rack') {
        this.activePrompt = this.hasRaincoat
          ? {
              label: 'Cabideiro da Cabana',
              hint: this.wearingRaincoat
                ? '[E] Tirar e pendurar Capa de Chuva'
                : '[E] Pendurar Capa de Chuva no cabideiro',
              available: true,
            }
          : {
              label: best.label,
              hint: best.hint,
              available: true,
            };
        return;
      }
      if (best.kind === 'lamp_cord') {
        this.activePrompt = {
          label: best.label,
          hint: this.cabinLampOn
            ? '[E] Puxar Cordão (Apagar Luminária)'
            : '[E] Puxar Cordão (Acender Luminária)',
          available: true,
        };
        return;
      }
      if (best.kind === 'window_curtain') {
        const ctrl = this.world.cabinDecor.windowControllers.get(best.id);
        const isOpen = ctrl ? ctrl.isOpen : true;
        this.activePrompt = {
          label: best.label,
          hint: isOpen ? '[E] Fechar Cortina' : '[E] Abrir Cortina',
          available: true,
        };
        return;
      }
      if (best.kind === 'cabin_door') {
        const isOpen = this.world.cabinDecor.isDoorOpen();
        this.activePrompt = {
          label: best.label,
          hint: isOpen
            ? '[E] Fechar Porta da Cabana'
            : '[E] Abrir Porta da Cabana',
          available: true,
        };
        return;
      }
      if (best.kind === 'campfire') {
        this.activePrompt = {
          label: 'Fogueira da Floresta',
          hint: '[E] Aquecer as Mãos (Imunidade ao Frio 90s)',
          available: true,
        };
        return;
      }
      this.activePrompt = {
        label: best.label,
        hint: best.hint,
        available: true,
      };
    } else {
      this.activePrompt = null;
    }
  }

  private canReturnWateringCanAtSpot(): boolean {
    if (!this.hasWateringCan || this.body.isMounted) return false;
    if (this.activeInteractable?.kind === 'watering_can') return true;
    const spot = this.world.interactables.find((it) => it.kind === 'watering_can');
    if (!spot) return false;
    return Math.hypot(this.body.x - spot.x, this.body.z - spot.z) <= spot.radius;
  }

  private toggleWateringCanAtSpot() {
    const res = interactWateringCanSpot(this.hasWateringCan);
    this.hasWateringCan = res.hasWateringCan;
    if (this.hasWateringCan) {
      this.leftHandItem = 'watering_can';
      this.equippedPotionId = null;
      this.equippedIngredientId = null;
      this.wateringAnimTimer = 0;
    } else if (this.leftHandItem === 'watering_can') {
      this.leftHandItem = 'none';
      this.wateringAnimTimer = 0;
    }
    this.syncAllGardenVisuals();
    if (this.hasWateringCan) {
      this.audio.playItemCollect('tool');
    } else {
      this.audio.playInteract();
    }
    this.emitHud();
  }

  private returnWateringCan() {
    if (!this.hasWateringCan) return;
    const res = interactWateringCanSpot(true);
    this.hasWateringCan = res.hasWateringCan;
    if (this.leftHandItem === 'watering_can') {
      this.leftHandItem = 'none';
      this.wateringAnimTimer = 0;
    }
    this.syncAllGardenVisuals();
    this.audio.playInteract();
    this.emitHud();
  }

  private isInteractableSkipped(item: InteractableInfo): boolean {
    if (item.kind === 'delivery_box') {
      const order = this.getOrderForDeliveryInteractable(item.id);
      if (!order || order.delivered) return true;
    }
    if (item.kind === 'wild_plant') {
      const wp = this.world.wildPlants.get(item.id);
      if (!wp || wp.harvested) return true;
    }
    if (item.kind === 'critter') {
      const crit = this.world.critters.find((c) => c.id === item.id);
      if (!crit || crit.captured || crit.cooldown > 0) return true;
    }
    if (item.kind === 'dragonfly' && this.body.isMounted) return true;
    if (item.kind === 'cabin_door' && this.body.isMounted) return true;
    if (item.kind === 'campfire' && this.body.isMounted) return true;
    if (item.kind === 'study_desk' && this.hasBestiaryKit) return true;
    if (item.kind === 'dropped_parcel' && !this.droppedBoxTownId) return true;
    return false;
  }

  private toggleCabinCentralLamp() {
    this.cabinLampOn = !this.cabinLampOn;
    this.world.cabinDecor.triggerLampPull();
    this.audio.playLampCordPull(this.cabinLampOn);
    this.emitHud();
  }

  private toggleCabinCurtain(windowId: string) {
    const isOpen = this.world.cabinDecor.toggleWindowCurtain(windowId);
    if (isOpen === null) return;
    this.audio.playCurtainSlide(isOpen);
    this.emitHud();
  }

  private toggleCabinDoor() {
    const isOpen = this.world.cabinDecor.toggleDoor();
    syncCabinDoorCollider(
      this.cabinDoorCollider,
      this.world.cabinDecor.getDoorOpenProgress()
    );
    this.audio.playCabinDoorToggle(isOpen);
    this.emitHud();
  }

  private tryDirectOrderBoardClick(clientX: number, clientY: number): boolean {
    if (this.body.isMounted || !this.isCameraInsideCabin()) return false;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    this._tapNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(this._tapNdc, this.camera);
    this.raycaster.far = 3.9;
    const hits = this.raycaster.intersectObjects(this.world.interactableTargets, true);
    for (const hit of hits) {
      const id = hit.object.userData.interactableId as string | undefined;
      if (!id) continue;
      if (id.startsWith('order_board_slip_') && hit.distance <= 3.8) {
        const slotIdx = hit.object.userData.orderBoardSlotIndex as number | undefined;
        if (slotIdx !== undefined && this.getVisibleOrderForBoardSlot(slotIdx)) {
          this.openOrderBoardSlip(slotIdx);
          return true;
        }
        continue;
      }
      if (id === 'order_board_frame' && hit.distance <= 3.8) {
        return false;
      }
      break;
    }
    return false;
  }

  private tryDirectTapOnCabinProp(clientX: number, clientY: number) {
    if (this.body.isMounted) return;
    const insideCabin = this.isCameraInsideCabin();
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this._tapNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(this._tapNdc, this.camera);
    this.raycaster.far = 3.9;
    const hits = this.raycaster.intersectObjects(this.world.interactableTargets, true);
    for (const hit of hits) {
      const id = hit.object.userData.interactableId as string | undefined;
      if (!id) continue;
      if (id === 'cabin_door' && hit.distance <= 3.1) {
        this.toggleCabinDoor();
        return;
      }
      if (!insideCabin) break;
      if (id.startsWith('order_board_slip_') && hit.distance <= 3.8) {
        const slotIdx = hit.object.userData.orderBoardSlotIndex as number | undefined;
        if (slotIdx !== undefined && this.getVisibleOrderForBoardSlot(slotIdx)) {
          this.openOrderBoardSlip(slotIdx);
          return;
        }
        continue;
      }
      if (id === 'order_board_frame' && hit.distance <= 3.8) {
        return;
      }
      if (id === 'cabin_study_desk' && !this.hasBestiaryKit && hit.distance <= 3.1) {
        this.collectStudyKit();
        return;
      }
      if (id === 'cabin_lamp_cord' && hit.distance <= 2.35) {
        this.toggleCabinCentralLamp();
        return;
      }
      if (id.startsWith('window_curtain_') && hit.distance <= 3.1) {
        this.toggleCabinCurtain(id);
        return;
      }
      if (id === 'photo_gallery_board' && hit.distance <= 3.1) {
        this.inspectPhotoGalleryBoard();
        return;
      }
      break;
    }
  }

  private handleInteract() {
    if (this.thiefStolenTownId !== null && this.activeEncounter) {
      const m = this.world.monsters[this.activeEncounter.monsterIdx];
      if (m && m.sim.archetype === 'parcel_thief' && m.sim.state === 'fleeing') {
        const dist = Math.hypot(m.sim.x - this.body.x, m.sim.z - this.body.z);
        if (dist <= 4.3) {
          this.completeThiefParcelRecovery(m);
          this.notifyProgressChanged(false);
          return;
        }
      }
    }

    if (this.activeInteractable?.kind === 'delivery_box') {
      const order = this.getOrderForDeliveryInteractable(this.activeInteractable.id);
      if (order && !order.delivered) {
        const isNight = isNightPeriod(this.hourFloat);
        const handParcel = this.getHandParcel();
        const holdingRightBox =
          this.leftHandItem === 'parcel_box' &&
          handParcel !== null &&
          handParcel.orderId === order.id;
        if (holdingRightBox) {
          if (!isNight) {
            this.audio.playHurt();
            this.showToast(
              'As entregas nas cidades só podem ser concluídas à noite. Volte ao anoitecer!'
            );
            return;
          }
          this.deliverOrderBox(order);
          return;
        }
        const lines = getRecipientDialogue(order);
        this.openDialogue({
          kind: 'recipient',
          orderId: order.id,
          townName: order.townName,
          recipientName: order.recipient,
          greeting: lines.greeting,
          deliveredLine: lines.deliveredLine,
        });
      }
      return;
    }

    if (this.activeInteractable?.kind === 'shop_counter' && this.activeInteractable.shopId) {
      const shop = SHOP_CATALOG[this.activeInteractable.shopId];
      if (shop) {
        this.openDialogue({
          kind: 'shop',
          shopId: shop.id,
          townName: shop.townName,
          shopName: shop.name,
          keeperName: shop.keeperName,
          greeting: shop.greeting,
        });
      }
      return;
    }

    if (this.body.isMounted) {
      if (!canSafelyDismount(this.body.x, this.body.y, this.body.z)) {
        const alt = Math.round(this.body.y - floorHeightAt(this.body.x, this.body.z));
        this.audio.playHurt();
        this.showToast(
          `Muito alto para desmontar (${alt}m)! Desça com [C / Ctrl] até perto do chão para pousar [E].`
        );
        return;
      }
      this.dismountDragonfly();
      return;
    }

    if (this.activeOrderBoardTarget && !this.body.isMounted) {
      if (this.activeOrderBoardTarget.orderId && this.activeOrderBoardTarget.slotIndex >= 0) {
        this.openOrderBoardSlip(this.activeOrderBoardTarget.slotIndex);
      } else {
        this.audio.playTone(220, 0.05, 'triangle', 0.04);
      }
      return;
    }

    if (this.activeShelfTarget && !this.body.isMounted) {
      if (this.activeShelfTarget.kind === 'place' && this.equippedPotionId) {
        const slotIndex = this.activeShelfTarget.slotIndex;
        if (slotIndex < 0) {
          this.audio.playHurt();
          this.showToast('A Estante de Poções está cheia (15/15 frascos).');
          return;
        }
        const res = placePotionInShelfSlot(
          slotIndex,
          this.equippedPotionId,
          this.craftedPotions,
          this.shelfSlots
        );
        if (!res.ok) {
          this.audio.playHurt();
          this.showToast(res.message);
          this.emitHud();
          return;
        }
        this.craftedPotions = res.craftedPotions;
        this.shelfSlots = res.shelfSlots;
        this.leftHandItem = 'none';
        this.equippedPotionId = null;
        this.activeShelfTarget = null;
        this.highlightedShelfSlot = null;
        this.world.syncPotionShelf(this.shelfSlots, null);
        this.audio.playInteract();
        this.emitHud();
        return;
      }

      if (this.activeShelfTarget.kind === 'take') {
        const res = takePotionFromShelfSlot(
          this.activeShelfTarget.slotIndex,
          this.craftedPotions,
          this.shelfSlots
        );
        if (!res.ok || !res.potionId) {
          this.audio.playHurt();
          this.showToast(res.message);
          this.emitHud();
          return;
        }
        this.craftedPotions = res.craftedPotions;
        this.shelfSlots = res.shelfSlots;
        this.leftHandItem = 'potion';
        this.equippedPotionId = res.potionId;
        this.activeShelfTarget = null;
        this.highlightedShelfSlot = null;
        this.world.syncPotionShelf(this.shelfSlots, null);
        this.audio.playItemCollect('tool');
        this.emitHud();
        return;
      }
    }

    if (!this.activeInteractable) return;
    const item = this.activeInteractable;

    switch (item.kind) {
      case 'watering_can': {
        this.toggleWateringCanAtSpot();
        break;
      }
      case 'study_desk': {
        this.collectStudyKit();
        break;
      }
      case 'photo_gallery': {
        this.inspectPhotoGalleryBoard();
        break;
      }
      case 'coat_rack': {
        const res = interactRaincoatRack(this.hasRaincoat, this.wearingRaincoat);
        this.hasRaincoat = res.hasRaincoat;
        this.wearingRaincoat = res.wearingRaincoat;
        this.world.syncRaincoatRack(res.rackHasRaincoat);
        this.persistRaincoatState();
        this.syncBackpackContents();
        if (res.action === 'picked_up') {
          this.audio.playItemCollect('tool');
          this.showToast(res.message);
        } else {
          this.audio.playRaincoatToggle(false);
        }
        break;
      }
      case 'lamp_cord': {
        this.toggleCabinCentralLamp();
        break;
      }
      case 'window_curtain': {
        this.toggleCabinCurtain(item.id);
        break;
      }
      case 'cabin_door': {
        this.toggleCabinDoor();
        break;
      }
      case 'campfire': {
        this.coldImmunityTimer = Math.max(
          this.coldImmunityTimer,
          CAMPFIRE_INTERACT_IMMUNITY_DURATION
        );
        if (!this.coldState.pendingCold) {
          this.coldState.exposure = 0;
        }
        this.soakedIntensity = 0;
        this.stamina = Math.min(this.maxStamina, this.stamina + 24);
        this.body.staminaExhausted = false;
        this.persistColdState();
        this.campfireToastCooldown = 8;
        this.audio.playCampfireWarmthBoost();
        this.showToast(
          `Você se aqueceu na fogueira! Imunidade ao frio restaurada (${Math.ceil(this.coldImmunityTimer)}s).`
        );
        break;
      }
      case 'wild_plant': {
        const wp = this.world.wildPlants.get(item.id);
        if (!wp || wp.harvested) return;
        const added = this.addIngredientClamped(wp.ingredientId, 1);
        if (added <= 0) {
          this.audio.playHurt();
          this.showToast(
            `Bolsa de ingredientes cheia (${this.getTotalIngredients()}/${this.maxIngredients})! Amplie no Armazém de Bolsos.`
          );
          break;
        }
        wp.harvested = true;
        wp.group.visible = false;
        this.seeds[wp.ingredientId] += 1;
        this.stamina = Math.max(0, this.stamina - 6);
        if (this.stamina <= 0) {
          this.body.staminaExhausted = true;
        }
        this.audio.playItemCollect('herb');
        break;
      }
      case 'plant_bed': {
        const bed = this.gardenBeds.find((b) => b.id === item.id);
        if (!bed) return;
        if (bed.stage === 'ready') {
          if (this.getTotalIngredients() >= this.maxIngredients) {
            this.audio.playHurt();
            this.showToast(
              `Bolsa de ingredientes cheia (${this.getTotalIngredients()}/${this.maxIngredients})! Misture no Caldeirão ou amplie no Armazém de Bolsos.`
            );
            break;
          }
          const res = harvestGardenBed(bed);
          if (res.ok && res.ingredientId) {
            const added = this.addIngredientClamped(res.ingredientId, 2);
            this.recordAchievementUpdate((s) => {
              s.gardenHarvests += 1;
              return true;
            });
            this.syncAllGardenVisuals();
            this.audio.playItemCollect('herb');
            if (added < 2) {
              this.showToast(`${res.message} (+${added} couberam na bolsa)`);
            }
          }
        } else if (bed.stage === 'empty') {
          const totalSeeds =
            this.seeds.flor_orvalho + this.seeds.cogumelo_vidro + this.seeds.folha_cinza;
          if (totalSeeds <= 0) {
            this.showToast(
              'Canteiro vazio! Colete plantas na floresta para pegar mudas e replantar aqui.'
            );
          } else {
            this.activeBedId = bed.id;
            this.openStationModal('plant_bed');
            return;
          }
        } else if (bed.stage === 'planted_dry') {
          const res = waterGardenBed(bed, this.hasWateringCan);
          if (res.ok) {
            this.leftHandItem = 'watering_can';
            this.equippedPotionId = null;
            this.equippedIngredientId = null;
            this.wateringAnimTimer = WATERING_ANIM_DURATION;
            this.syncAllGardenVisuals();
            this.audio.playWateringPour();
            this.emitHud();
          } else {
            this.audio.playHurt();
          }
        }
        break;
      }
      case 'critter': {
        const crit = this.world.critters.find((c) => c.id === item.id);
        if (!crit || crit.captured || crit.cooldown > 0) return;
        if (crit.scaredTimer > 0) {
          this.audio.playHurt();
          this.showToast('O animal se assustou com seu espirro! Aguarde ele se acalmar.');
          break;
        }
        const added = this.addIngredientClamped(crit.ingredientId, crit.amount);
        let gotBonus = false;
        if (crit.bonusSeed) {
          this.seeds[crit.bonusSeed] += 1;
          gotBonus = true;
        }
        if (crit.bonusLanternOil) {
          this.lanternOil = Math.min(this.maxLanternOil, this.lanternOil + crit.bonusLanternOil);
          this.emberAnnounced = false;
          gotBonus = true;
        }
        if (added <= 0 && !gotBonus) {
          this.audio.playHurt();
          this.showToast(
            `Bolsa de ingredientes cheia (${this.getTotalIngredients()}/${this.maxIngredients})!`
          );
          break;
        }
        crit.captured = true;
        crit.cooldown = 32;
        crit.group.visible = false;
        this.recordAchievementUpdate((s) => {
          if (s.capturedSpecies.includes(crit.kind)) return false;
          s.capturedSpecies.push(crit.kind);
          return true;
        });
        this.audio.playItemCollect('critter');
        this.emitHud();
        break;
      }
      case 'order_board': {
        return;
      }
      case 'empty_flask_basket': {
        if (this.isHoldingEmptyFlask()) {
          break;
        }
        this.equipEmptyFlaskInHand();
        return;
      }
      case 'cauldron': {
        const evalMix = evaluateCauldronMix(this.cauldronIngredients);
        if (evalMix.state === 'spoiled') {
          this.emptyCauldron();
          return;
        }
        if (evalMix.state === 'ready' && this.isHoldingEmptyFlask()) {
          this.bottleReadyCauldron();
          return;
        }
        if (
          this.isHoldingIngredient() &&
          this.equippedIngredientId &&
          this.cauldronIngredients.length < MAX_CAULDRON_INGREDIENTS
        ) {
          this.addIngredientToCauldron(this.equippedIngredientId);
          return;
        }
        if (evalMix.state === 'ready' && evalMix.craftResult) {
          this.audio.playHurt();
          this.showToast(
            `${evalMix.craftResult.title} está pronto! Pegue um Frasco Vazio no cesto [E] para engarrafar.`
          );
          break;
        }
        this.audio.playHurt();
        this.showToast('Abra a Mochila [1] e equipe um ingrediente para jogar no caldeirão!');
        break;
      }
      case 'packing_station': {
        this.handlePackingBenchInteract();
        return;
      }
      case 'oil_barrel': {
        if (this.carryingPurchasedOilBarrel) {
          this.carryingPurchasedOilBarrel = false;
          this.cabinOilCharges = MAX_CABIN_OIL_CHARGES;
          this.world.dragonflyOilBarrelGroup.visible = false;
          this.world.oilLevelMesh.scale.y = 1;
          this.audio.playOilBarrelRefill();
          this.showToast(
            `Barril da cabana reabastecido completamente (${this.cabinOilCharges}/${MAX_CABIN_OIL_CHARGES} cargas)!`
          );
          break;
        }
        if (this.cabinOilCharges <= 0) {
          this.audio.playHurt();
          this.showToast('Barril vazio (0/10) — compre um Barril de Óleo nas cidades!');
          break;
        }
        const needsLanternOil = this.lanternOil < this.maxLanternOil - 0.5;
        const needsFlasks = this.oilFlasks < this.maxOilFlasks;
        if (!needsLanternOil && !needsFlasks) {
          this.audio.playTone(340, 0.06, 'sine', 0.045);
          break;
        }
        this.cabinOilCharges -= 1;
        this.lanternOil = this.maxLanternOil;
        this.emberAnnounced = false;
        this.oilFlasks = Math.min(this.maxOilFlasks, Math.max(2, this.oilFlasks + 1));
        this.world.oilLevelMesh.scale.y = Math.max(
          0.06,
          this.cabinOilCharges / MAX_CABIN_OIL_CHARGES
        );
        this.audio.playInteract();
        break;
      }
      case 'dragonfly': {
        const mods = getDragonflyFlightModifiers(this.upgrades);
        sanitizeMountedTakeoffState(this.body, this.colliders, mods.takeoffBoost, mods.maxAltitude);
        this.takeoffGraceTimer = 1.65;
        this.dragonflyBankAngle = 0;
        this.activeInteractable = null;
        this.activePrompt = null;
        this.syncMountedDragonflyTransform();
        this.recordAchievementUpdate((s) => {
          if (s.flewDragonfly) return false;
          s.flewDragonfly = true;
          return true;
        });
        this.audio.playDragonflyTakeoff();
        break;
      }
      case 'signpost': {
        this.audio.playInteract();
        this.showToast(`${item.label}: ${item.hint}`);
        break;
      }
      case 'dropped_parcel': {
        if (!this.droppedBoxTownId && !this.droppedParcel) break;
        if (this.droppedParcel) {
          const slot = this.getHandParcel() ? ('rack' as const) : ('hand' as const);
          this.carriedParcels = [...this.carriedParcels, { ...this.droppedParcel, slot }];
          if (slot === 'hand') {
            this.leftHandItem = 'parcel_box';
            this.equippedPotionId = null;
            this.equippedIngredientId = null;
          }
        }
        this.droppedParcel = null;
        this.droppedBoxTownId = null;
        this.world.droppedParcelGroup.visible = false;
        this.syncActiveParcelVisual();
        this.audio.playItemCollect('parcel');
        this.showToast('Caixa Embalada recuperada [5]!');
        break;
      }
      case 'bed': {
        const transition = computeBedTransition(this.hourFloat);
        this.stamina = this.maxStamina;
        this.body.staminaExhausted = false;
        if (transition.kind === 'to_night') {
          this.hourFloat = transition.nextHourFloat;
          this.relocateCampfiresForNight();
          this.prevNightPeriodForCampfires = true;
          this.syncOrderBoardVisual();
          this.health = Math.min(this.maxHealth, this.health + 25);
          this.audio.playDelivery();
          this.showToast(
            this.activeContractOrderIds.length > 0
              ? 'Anoitecer chegou! Seus contratos ativos já podem ser entregues nas cidades!'
              : 'Anoitecer chegou! Os pedidos da noite já estão disponíveis no Mural.'
          );
        } else {
          const deliveredCount = this.deliveries.filter((d) => d.delivered).length;
          const bonus = deliveredCount * 100 + Math.round(this.lanternOil * 0.5);
          this.score += bonus;
          const completedFirstDelivery =
            this.completedDeliveriesCount > 0 || deliveredCount > 0;
          if (!this.tutorialCompleted && completedFirstDelivery) {
            this.tutorialCompleted = true;
            this.tutorialRewardGranted = true;
            this.barkCoins += TUTORIAL_COMPLETION_COIN_REWARD;
          }
          this.recordAchievementUpdate((s) => {
            s.daysCompleted += 1;
            return true;
          }, true);
          this.audio.playDelivery();
          this.endGame('day_complete');
        }
        break;
      }
    }
    this.notifyProgressChanged(false);
    this.emitHud();
  }

  private openStationModal(station: ActiveStationModal) {
    this.activeStation = station;
    this.keysHeld.clear();
    this.isDraggingLook = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    const hasOrderBoardScrolls =
      station === 'order_board' &&
      isNightPeriod(this.hourFloat) &&
      this.deliveries.some((d) => !d.delivered);
    if (hasOrderBoardScrolls) {
      this.audio.playParchmentScroll(true, true);
    } else {
      this.audio.playInteract();
    }
    this.emitHud();
  }

  private openDialogue(dialogue: ActiveDialogue) {
    this.activeDialogue = dialogue;
    this.keysHeld.clear();
    this.isDraggingLook = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.audio.playInteract();
    this.emitHud();
  }

  private endGame(outcome: GameOutcome) {
    this.healAnimTimer = 0;
    this.wateringAnimTimer = 0;
    this.outcome = outcome;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      try {
        localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
      } catch {
        // ignore
      }
    }
    this.notifyProgressChanged(true);
    this.setMode('gameover');
  }

  private emitHud() {
    const atmo = computeAtmosphere(this.hourFloat);
    const escalation = computeNightEscalation(this.hourFloat, this.day);
    const inCrossroadsFog = isInCrossroadsFog(this.body.x, this.body.z);
    const nextOrder = this.deliveries.find((d) => !d.delivered) ?? this.deliveries[0];
    let backpackHoveredItem: HudSnapshot['backpackHoveredItem'] = null;
    if (this.backpackPhase === 'open' && this.backpackHoveredEntry) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const pos = this.backpackRig.getItemScreenPos(
        this.backpackHoveredEntry.key,
        this.camera,
        rect.width || window.innerWidth,
        rect.height || window.innerHeight
      );
      if (pos) {
        const k = this.backpackHoveredEntry.kind;
        backpackHoveredItem = {
          name: this.backpackHoveredEntry.name,
          count: this.backpackHoveredEntry.count,
          showCount: k !== 'raincoat' && k !== 'watering_can' && k !== 'bestiary',
          screenX: Math.round(rect.left + pos.x),
          screenY: Math.round(rect.top + pos.y),
        };
      }
    }

    const jumpscareProgress =
      this.jumpscareTimer > 0
        ? Math.min(1, Math.max(0, 1 - this.jumpscareTimer / this.jumpscareDuration))
        : 0;

    const activeBestiaryEntry =
      this.leftHandItem === 'bestiary' && this.bestiaryBookPhase === 'open'
        ? getBestiaryEntryForSpread(this.bestiaryLastSpread)
        : null;
    const activeBestiaryDiscovered =
      activeBestiaryEntry !== null && this.bestiaryDiscoveredIds.includes(activeBestiaryEntry.id);
    let bestiaryCurrentPhotoDataUrl: string | null = null;
    if (activeBestiaryEntry && activeBestiaryDiscovered) {
      bestiaryCurrentPhotoDataUrl = this.bestiaryPhotos[activeBestiaryEntry.id] ?? null;
      if (!bestiaryCurrentPhotoDataUrl) {
        let cachedFallback = this.bestiaryFallbackPhotoUrls[activeBestiaryEntry.id];
        if (!cachedFallback) {
          cachedFallback = buildFallbackBestiaryPortraitDataUrl(activeBestiaryEntry);
          if (cachedFallback) {
            this.bestiaryFallbackPhotoUrls[activeBestiaryEntry.id] = cachedFallback;
          }
        }
        bestiaryCurrentPhotoDataUrl = cachedFallback || null;
      }
    }

    this.onHudUpdate({
      mode: this.mode,
      outcome: this.outcome,
      activeStation: this.activeStation,
      activeBedId: this.activeBedId,
      activeOrderBoardOrderId: this.activeOrderBoardOrderId,
      activeDialogue: this.activeDialogue,
      activeOverlay: this.activeOverlay,
      day: this.day,
      hourFloat: this.hourFloat,
      clockText: formatClock(this.hourFloat),
      phase: atmo.phase,
      health: Math.round(this.health),
      maxHealth: this.maxHealth,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      lanternOil: Math.round(this.lanternOil),
      maxLanternOil: this.maxLanternOil,
      lanternMode: this.lanternMode,
      lanternEmber: this.lanternOil <= 0.01,
      oilFlasks: this.oilFlasks,
      potionsCarried: this.potionsCarried,
      maxPotions: this.maxPotions,
      maxIngredients: this.maxIngredients,
      maxOilFlasks: this.maxOilFlasks,
      barkCoins: this.barkCoins,
      upgrades: { ...this.upgrades },
      consumables: { ...this.consumables },
      sprintBoostTimer: Math.ceil(this.sprintBoostTimer),
      ingredients: { ...this.ingredients },
      seeds: { ...this.seeds },
      craftedPotions: { ...this.craftedPotions },
      shelfPotions: countShelfPotions(this.shelfSlots),
      packedBoxes: { ...this.packedBoxes },
      activeParcelTownId: this.activeParcelTownId,
      hasWateringCan: this.hasWateringCan,
      hasBestiaryKit: this.hasBestiaryKit,
      hasRaincoat: this.hasRaincoat,
      wearingRaincoat: this.wearingRaincoat,
      hasCold: this.coldState.hasCold,
      pendingCold: this.coldState.pendingCold,
      rainExposure: Math.round(this.coldState.exposure),
      coldImmunityTimer: Math.ceil(this.coldImmunityTimer),
      nearCampfire: this.nearCampfireWarmth,
      sneezeAnimActive: this.sneezeAnimTimer > 0,
      sneezeAnimId: this.sneezeAnimId,
      gardenBeds: this.gardenBeds.map((b) => ({ ...b })),
      leftHandItem: this.leftHandItem,
      equippedPotionId: this.isHoldingPotion() ? this.equippedPotionId : null,
      equippedIngredientId: this.isHoldingIngredient() ? this.equippedIngredientId : null,
      holdingEmptyFlask: this.isHoldingEmptyFlask(),
      holdingWateringCan: this.isHoldingWateringCan(),
      holdingBestiary: this.hasBestiaryKit && this.leftHandItem === 'bestiary',
      polaroidViewfinderActive: this.polaroidViewfinderActive,
      polaroidZoom: Number(this.polaroidZoom.toFixed(2)),
      polaroidMinZoom: getCameraZoomBounds(
        this.upgrades.cameraLensLevel,
        this.upgrades.cameraWideAngleLevel
      ).minZoom,
      polaroidMaxZoom: getCameraZoomBounds(
        this.upgrades.cameraLensLevel,
        this.upgrades.cameraWideAngleLevel
      ).maxZoom,
      polaroidFlashAlpha: Number(this.polaroidFlashAlpha.toFixed(3)),
      polaroidDeveloping: this.polaroidDevelopTimer > 0,
      bestiaryBookPhase: this.bestiaryBookPhase,
      bestiaryBookSpread: this.bestiaryLastSpread,
      bestiaryBookTotalSpreads: BESTIARY_TOTAL_SPREADS,
      bestiaryDiscoveredCount: this.bestiaryDiscoveredIds.length,
      bestiaryTotalCount: BESTIARY_TOTAL_ENTRIES,
      bestiaryDiscoveredIds: [...this.bestiaryDiscoveredIds],
      bestiaryPageBounds: this.bestiaryPageBounds,
      bestiaryFlipping: this.bestiaryFlipProgress > 0,
      bestiaryCurrentPhotoDataUrl,
      bestiaryAlertText: this.bestiaryAlertText,
      backpackOpen: this.backpackPhase === 'opening' || this.backpackPhase === 'open',
      backpackEmpty: this.backpackEmpty,
      backpackHoveredItem,
      cauldronIngredients: [...this.cauldronIngredients],
      cauldronState: evaluateCauldronMix(this.cauldronIngredients).state,
      cauldronReadyPotionId:
        evaluateCauldronMix(this.cauldronIngredients).craftResult?.potionId ?? null,
      packingBenchPotionId: this.packingBenchPotionId,
      cabinOilCharges: this.cabinOilCharges,
      maxCabinOilCharges: MAX_CABIN_OIL_CHARGES,
      carryingPurchasedOilBarrel: this.carryingPurchasedOilBarrel,
      isCarryingBox: this.isCarryingBox(),
      isMounted: this.body.isMounted,
      isRidingDragonfly: this.body.isMounted,
      isPointerLocked: this.isPointerLocked,
      isBeingDragged: this.isBeingDragged,
      dragIntensity: this.dragIntensity,
      struggleProgress: this.activeDragStruggle,
      dragMonsterName: this.activeDragMonsterName,
      nightEscalation: escalation,
      weatherState: this.weatherState.kind,
      rainIntensity: this.weatherState.rainIntensity,
      soakedIntensity: Number(this.soakedIntensity.toFixed(3)),
      inCrossroadsFog,
      onSafeShortcut: this.isOnSafeShortcut(),
      playerX: Math.round(this.body.x),
      playerZ: Math.round(this.body.z),
      playerYaw: this.body.yaw,
      dragonflyX: Math.round(this.world.dragonflyGroup.position.x),
      dragonflyZ: Math.round(this.world.dragonflyGroup.position.z),
      dragonflyYaw: this.world.dragonflyGroup.rotation.y,
      altitude: Math.max(0, Math.round(this.body.y - floorHeightAt(this.body.x, this.body.z))),
      completedDeliveriesCount: this.completedDeliveriesCount,
      currentDeliveryNumber: nextOrder?.orderNumber ?? this.completedDeliveriesCount + 1,
      tutorialCompleted: this.tutorialCompleted,
      tutorialReturnedToCabin: this.tutorialReturnedToCabin,
      tutorialRewardGranted: this.tutorialRewardGranted,
      activeContractOrderId: this.activeContractOrderId,
      activeContractOrderIds: [...this.activeContractOrderIds],
      carriedParcels: this.carriedParcels.map((p) => ({ ...p })),
      activeHandParcelOrderId: this.getHandParcel()?.orderId ?? null,
      deliveries: this.deliveries.map((d) => ({ ...d })),
      faunaMarkers: this.world.critters.map((c) => ({
        id: c.id,
        zoneId: c.zoneId,
        species: c.kind,
        label: c.interactable.label,
        dropLabel: c.dropLabel,
        x: Math.round(c.group.position.x),
        z: Math.round(c.group.position.z),
        active: c.group.visible && !c.captured,
        onCooldown: c.captured || c.cooldown > 0,
      })),
      activePrompt: this.activePrompt,
      toastMessage: this.toastMessage,
      healAnimActive: this.healAnimTimer > 0,
      healAnimId: this.healAnimId,
      settings: { ...this.settings },
      activeControlMode: this.getActiveControlMode(),
      score: Math.round(this.score),
      bestScore: Math.round(this.bestScore),
      achievements: this.exportAchievementsState(),
      recentBadgeUnlock: this.recentBadgeUnlock ? { ...this.recentBadgeUnlock } : null,
      wakeCutscene: { ...this.wakeCutsceneHud },
      jumpscare: {
        active: this.jumpscareTimer > 0,
        seq: this.jumpscareSeq,
        progress: Number(jumpscareProgress.toFixed(3)),
        phraseCount:
          this.jumpscareTimer > 0
            ? Math.min(28, 2 + Math.floor(jumpscareProgress * 26))
            : 0,
      },
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('pointerdown', this.handleGlobalPointerDown);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('mousedown', this.handleMouseDown);
    canvas.removeEventListener('wheel', this.handleWheel);
    canvas.removeEventListener('contextmenu', this.handleContextMenu);
    canvas.removeEventListener('touchstart', this.handleCanvasTouchStart);
    canvas.removeEventListener('touchmove', this.handleCanvasTouchMove);
    canvas.removeEventListener('touchend', this.handleCanvasTouchEnd);
    canvas.removeEventListener('touchcancel', this.handleCanvasTouchEnd);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);

    if (document.pointerLockElement === canvas) {
      document.exitPointerLock?.();
    }

    this.particleGeo.dispose();
    this.particleMat.dispose();
    this.rainGeo.dispose();
    this.rainMat.dispose();
    this.boltGeo.dispose();
    this.boltMat.dispose();
    this.photoCaptureRT.dispose();
    this.ps1RenderTarget.dispose();
    this.ps1PostPass.dispose();
    this.world.dispose();
    this.backpackRig.dispose();
    this.viewmodel.dispose();
    this.materials.dispose();
    this.audio.dispose();
    this.renderer.dispose();

    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
