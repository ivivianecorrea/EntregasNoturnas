import test from 'node:test';
import assert from 'node:assert/strict';
import { animateNightMonsterVisual, buildNightMonsters, type NightMonsterVisual } from './monsterBuilder';
import {
  abandonActiveOrder,
  abandonOrderContract,
  canStartHealPotion,
  CAULDRON_RECIPE_BOOK,
  countShelfPotions,
  createEmptyIngredients,
  createEmptyPackedBoxes,
  createEmptyPotions,
  createEmptySeeds,
  createEmptyShelfSlots,
  createIndependentOrdersForNight,
  createOrdersForDay,
  createOrdersPreservingActiveContract,
  createOrdersPreservingActiveContracts,
  evaluateCauldronMix,
  findFirstEmptyShelfSlot,
  formatDayDeliveriesHudLine,
  generateRandomDeliveryOrder,
  getDeliveryHudStatus,
  getFirstDeliveryTutorialStep,
  getOrderBoardVisibleSlots,
  getPackedBoxLabel,
  getRecipePosterEntries,
  HEAL_ANIM_DURATION,
  HEAL_POTION_AMOUNT,
  MAX_CAULDRON_INGREDIENTS,
  packOrderIntoCarriedParcels,
  packPotionIntoBox,
  pickIndependentRandomTownId,
  placePotionInShelfSlot,
  previewCraft,
  replenishDeliveredOrderSlot,
  selectOrderContract,
  selectOrderContracts,
  SHELF_SLOT_COUNT,
  stepHealingPotionAnim,
  storePotionInShelf,
  swapCarriedParcelSlots,
  takePotionFromShelfInventory,
  takePotionFromShelfSlot,
  TOWN_IDS,
  TUTORIAL_COMPLETION_COIN_REWARD,
} from './alchemy';
import {
  getDeliverySpotById,
  isPointInsideShopInterior,
  isPointOnMirrorCityBridge,
  MIRROR_BRIDGE_Z_CENTERS,
  SHOP_INTERIOR_LAYOUTS,
  TOWN_BLOCK_SLOTS,
  TOWN_CENTER_BY_ID,
  TOWN_DELIVERY_SPOTS,
  TOWN_HALF_EXTENT,
} from './townLayout';
import {
  CAMPFIRE_COUNT,
  CAMPFIRE_PROXIMITY_IMMUNITY_CAP,
  CAMPFIRE_WARMTH_RADIUS,
  FOREST_CAMPFIRE_SPOTS,
  normalizeCampfireIndices,
  pickCampfireIndicesForNight,
  stepCampfireProximityWarmth,
} from './campfires';
import { RECIPE_RESULT_SPRITES } from './ingredientSprites';
import type { IngredientId, RecipeId } from './types';
import {
  advanceGardenBedNight,
  createInitialGardenBeds,
  GARDEN_DRY_GROWTH_DAYS,
  GARDEN_GROWTH_NIGHTS,
  GARDEN_WATERED_GROWTH_DAYS,
  harvestGardenBed,
  interactWateringCanSpot,
  plantSeedInBed,
  waterGardenBed,
} from './garden';
import {
  buildCanopyArchSide,
  buildTwistedTreeGeometries,
} from './treeBuilder';
import { computePs1InternalSize } from './ps1Config';
import {
  advanceGameHour,
  canPlayerSleep,
  computeAtmosphere,
  computeBedTransition,
  computeCabinLightingProfile,
  computeCabinWindowAppearance,
  computeCelestialSkyPositions,
  formatClock,
  getTimePhase,
  isDragonflyFlightWindow,
  isNightPeriod,
  REST_TO_DUSK_HOUR,
  START_HOUR,
} from './timeCycle';
import {
  createCabinDoorAndKeychainPhysics,
  createCabinLampPullPhysics,
  impulseCabinLampPull,
  stepCabinDoorAndKeychainPhysics,
  stepCabinLampPullPhysics,
} from './cabinDecorBuilder';
import {
  checkForcedLandingZone,
  computeForwardMonsterSpawn,
  computeNightEscalation,
  computeSignLanternRevealTarget,
  createMonsterSimState,
  generateRouteEncounterPlan,
  getActiveMonsterCount,
  getDeliveryStage,
  getLanternLightProfile,
  getMonsterSpeedMultiplier,
  getReactionTimeMultiplier,
  isHostileArchetype,
  isInCrossroadsFog,
  MONSTER_MAX_ACTIVE_SECONDS,
  nextLanternMode,
  rollSingleTripEncounterCount,
  ROUTE_EXCLUSIVE_MONSTER,
  scrambleSignText,
  stepMonsterAI,
  stepSignRevealProgress,
  UNCANNY_ARCHETYPES,
  type MonsterSimState,
} from './nightMonsters';
import {
  CABIN_CENTER,
  cabinCeilingMaxYAt,
  CAMERA_NEAR_PLANE,
  canSafelyDismount,
  computeMountedDragonflyPose,
  createCabinDoorCollider,
  createInitialDeliveries,
  createStaticColliders,
  DRAGONFLY_MAX_FLY_HEIGHT,
  DRAGONFLY_MOUNT_FORWARD_OFFSET,
  DRAGONFLY_MOUNT_SCALE,
  DRAGONFLY_MOUNT_Y_OFFSET,
  EXHAUSTED_WALK_SPEED,
  floorHeightAt,
  groundHeightAt,
  PIER_CENTER,
  PLAYER_MOUNT_EYE_HEIGHT,
  PLAYER_RADIUS,
  resolveHorizontalCollision,
  SAFE_DISMOUNT_ALTITUDE,
  sanitizeMountedTakeoffState,
  SPRINT_SPEED,
  STAMINA_RECOVERY_THRESHOLD,
  stepPlayerMovement,
  syncCabinDoorCollider,
  WALK_SPEED,
  type PlayerBodyState,
  WORLD_RADIUS,
} from './physics';
import {
  BOARD_SCROLL_CLOSE_MS,
  BOARD_SCROLL_OPEN_MS,
  BOARD_SCROLL_STAGGER_MS,
  computeCascadeScrollsState,
  computeScrollRollPositions,
  computeSingleScrollState,
  LIST_SCROLL_CLOSE_MS,
  LIST_SCROLL_OPEN_MS,
} from './parchmentAnim';
import {
  CANOPY_LANDING_ZONES,
  computeForestMapActorMarkers,
  distanceToAnyRoad,
  getRouteLength,
  NARROW_BRIDGES,
  TOWN_ROUTES,
  TRUNK_PATH,
} from './routes';
import {
  computeSquirrelClimbPose,
  FAUNA_BIOME_BY_SPECIES,
  FAUNA_HABITAT_ZONES,
  FAUNA_SPECIES_META,
  generateForestFaunaPlacements,
  getWaterProximity,
  scareFaunaOnSneeze,
  stepFaunaRespawns,
  type FaunaSneezeTarget,
  type FaunaSpecies,
} from './faunaBuilder';
import {
  CABIN_HEARTH_POS,
  computeAudioBusGains,
  computeCabinHearthAudioProfile,
  computeDayNatureAudioProfile,
  computeDragonflyFlightAudioParams,
  computeDragonflyWingBeatParams,
  computeNightAmbienceProfile,
  computeRainAudioProfile,
  computeScatteredNaturePosition,
  computeThunder3DAudioParams,
  DAY_NATURE_SOUND_VARIANTS,
  detectFootstepSurface,
  GameAudio,
  getRetroDragonflyBurstSequence,
  getRetroItemCollectSequence,
  getRetroPotionConsumeSequence,
  getRetroSneezeSequence,
  MASTER_HEADROOM_BOOST,
  NIGHT_FOREST_SOUND_VARIANTS,
  selectNextAmbientVariant,
} from './audio';
import { computeRaincoatReminderMessage } from './engine';
import * as THREE from 'three';
import {
  BACKPACK_BASE_BACK_EXTENT,
  BACKPACK_BASE_FRONT_EXTENT,
  BACKPACK_BASE_HALF_WIDTH,
  BACKPACK_GROUND_CLEARANCE,
  buildBackpackInventoryEntries,
  computeBackpackSlotLayout,
  getBackpackBaseSampleOffsets,
  resolveBackpackSurfaceY,
} from './backpack3d';
import {
  COLD_EXPOSURE_THRESHOLD,
  COLD_STAMINA_REGEN_MULT,
  COLD_WALK_SPEED_MULT,
  COLD_WAKEUP_TOAST,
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
  SNEEZE_MAX_INTERVAL_SEC,
  SNEEZE_MIN_INTERVAL_SEC,
  stepRainColdExposure,
  stepWeatherDirector,
  writeLightningBoltSegments,
  type StorageLike,
} from './weather';
import { DIFFICULTY_ORDER, DIFFICULTY_PROFILES, isValidDifficultyId } from './difficulty';
import { GAME_HOURS_PER_SECOND } from './timeCycle';
import {
  BADGE_DEFINITIONS,
  buildFirestoreAchievementsPayload,
  createInitialAchievementState,
  evaluateAchievementUnlocks,
  GUEST_ACHIEVEMENTS_KEY,
  loadLocalAchievementsBackup,
  sanitizeAchievementState,
  saveLocalAchievementsBackup,
} from './achievements';
import {
  CELESTIAL_GRID_SIZE,
  LUNAR_PHASE_COUNT,
  paintPixelMoonBody,
  paintPixelMoonHalo,
  paintPixelSunBody,
  paintPixelSunHalo,
  resolveLunarPhaseForDay,
  resolveSunToneForElevation,
} from './celestialArt';
import {
  createInitialWakeCutsceneState,
  evaluateWakeCutscenePose,
  getWakeCutscenePhase,
  stepWakeCutscene,
  WAKE_BLINK_END,
  WAKE_CUTSCENE_TOTAL_DURATION,
  WAKE_SLEEP_DURATION,
  WAKE_STAND_POS,
} from './wakeCutscene';
import {
  BESTIARY_CATEGORIES,
  BESTIARY_ENTRIES,
  BESTIARY_ENTRY_BY_ID,
  BESTIARY_PAGE_CANVAS_HEIGHT,
  BESTIARY_PAGE_CANVAS_WIDTH,
  BESTIARY_PIXEL_FONT_FAMILY,
  BESTIARY_TOTAL_ENTRIES,
  BESTIARY_TOTAL_SPREADS,
  buildPhotoGalleryPinEntries,
  CAMERA_LENS_UPGRADES,
  CAMERA_WIDE_ANGLE_UPGRADES,
  clampBestiarySpread,
  clampCameraZoom,
  computePhotoGallerySlotLayouts,
  drawBestiarySpreadPages,
  drawCabinPhotoGalleryCanvas,
  ensureBestiaryPixelFontLoaded,
  evaluateCameraShotTargets,
  getBestiaryCategoryIndexRows,
  getBestiaryEntryForSpread,
  getBestiarySpreadForEntry,
  getCameraFovForZoom,
  getCameraZoomBounds,
  MAX_SCENIC_POLAROID_PHOTOS,
  PHOTO_GALLERY_CANVAS_HEIGHT,
  PHOTO_GALLERY_CANVAS_WIDTH,
  PHOTO_GALLERY_MAX_SLOTS,
  RECIPIENT_BESTIARY_ID_BY_NAME,
  registerBestiaryPhotoSubjects,
  resolveIndexCategoryClick,
  selectBestiaryCaptureTargets,
  SHOPKEEPER_BESTIARY_ID_BY_SHOP,
  stepCameraZoom,
  TOWN_BESTIARY_ID_BY_TOWN,
} from './bestiary';
import { evaluateStudyPickupChoreography } from './viewmodel';

test('time cycle transitions across all 4 phases (Tarde, Anoitecer, Noite, Madrugada)', () => {
  assert.equal(getTimePhase(13.5), 'Tarde');
  assert.equal(getTimePhase(18.0), 'Anoitecer');
  assert.equal(getTimePhase(22.5), 'Noite');
  assert.equal(getTimePhase(1.5), 'Noite');
  assert.equal(getTimePhase(4.0), 'Madrugada');
  assert.equal(formatClock(13.5), '13:30');
  assert.equal(formatClock(24.5), '00:30');
});

test('dragonfly flight window opens at Anoitecer through Madrugada', () => {
  assert.equal(isDragonflyFlightWindow(START_HOUR), false);
  assert.equal(isDragonflyFlightWindow(17.6), true);
  assert.equal(isDragonflyFlightWindow(23.0), true);
  assert.equal(isDragonflyFlightWindow(4.5), true);
});

test('sleeping is allowed in late night / madrugada and atmosphere darkens at night', () => {
  assert.equal(canPlayerSleep(14.0), false);
  assert.equal(canPlayerSleep(22.5), true);
  assert.equal(canPlayerSleep(4.5), true);

  const tarde = computeAtmosphere(14.0);
  const noite = computeAtmosphere(23.0);
  assert.ok(noite.fogDensity > tarde.fogDensity);
  assert.ok(noite.lanternWarmth > tarde.lanternWarmth);
  assert.ok(noite.sunIntensity < tarde.sunIntensity);

  const stepped = advanceGameHour(23.9, 10, 0.1);
  assert.equal(stepped.wrappedDay, true);
  assert.ok(stepped.hourFloat < 2.0);
});

test('player spawns on flat cabin floor and walks unobstructed through front doorway (+Z)', () => {
  const colliders = createStaticColliders();
  const body: PlayerBodyState = {
    x: 0,
    y: groundHeightAt(0, 0),
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };

  for (let i = 0; i < 60; i++) {
    stepPlayerMovement(
      body,
      { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      1 / 60,
      colliders,
      100
    );
  }
  assert.ok(body.z > 4.0, `Expected player to exit doorway cleanly (+Z), got z=${body.z}`);
});

test('cabin side wall blocks player penetration while jump elevates player', () => {
  const colliders = createStaticColliders();
  const body: PlayerBodyState = {
    x: -2.8,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI / 2,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };

  let maxY = 0;
  for (let i = 0; i < 40; i++) {
    stepPlayerMovement(
      body,
      { forward: 1, strafe: 0, sprint: false, jumpJustPressed: i === 0, jumpHeld: i < 15, ascend: 0 },
      1 / 60,
      colliders,
      100
    );
    if (body.y > maxY) maxY = body.y;
  }

  assert.ok(body.x >= -3.25, `Player penetrated cabin left wall: x=${body.x}`);
  assert.ok(maxY > 0.8, `Expected jump to lift player off ground, got maxY=${maxY}`);
});

test('dragonfly mount flight raises altitude and moves smoothly', () => {
  const colliders = createStaticColliders();
  const body: PlayerBodyState = {
    x: 0,
    y: 1.5,
    z: 14,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    pitch: 0,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: true,
  };

  for (let i = 0; i < 30; i++) {
    stepPlayerMovement(
      body,
      { forward: 1, strafe: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, ascend: 1 },
      1 / 60,
      colliders,
      100
    );
  }

  assert.ok(body.y > 3.0, `Expected mounted dragonfly altitude climb, got y=${body.y}`);
  assert.ok(body.z > 16.0, `Expected mounted dragonfly forward travel, got z=${body.z}`);
});

test('daily order board generates 3 distinct town orders and renews tags/recipients across days', () => {
  const day1 = createInitialDeliveries(1);
  const day2 = createOrdersForDay(2);
  assert.equal(day1.length, 3);
  assert.equal(day2.length, 3);
  assert.notEqual(day1[0].recipient, day2[0].recipient);
  assert.notEqual(day1[0].tag, day2[0].tag);
});

test('cauldron alchemy mixes 2 ingredients into requested potions or lantern oil', () => {
  const elixir = previewCraft('flor_orvalho', 'cogumelo_vidro');
  assert.equal(elixir.kind, 'order_potion');
  assert.equal(elixir.potionId, 'elixir_orvalho');

  const tonico = previewCraft('folha_cinza', 'cogumelo_vidro');
  assert.equal(tonico.kind, 'order_potion');
  assert.equal(tonico.potionId, 'tonico_nevoa');

  const essencia = previewCraft('flor_orvalho', 'folha_cinza');
  assert.equal(essencia.kind, 'order_potion');
  assert.equal(essencia.potionId, 'essencia_cinzas');

  const solarOil = previewCraft('oleo_luminoso', 'resina');
  assert.equal(solarOil.kind, 'lantern_oil');
  assert.ok((solarOil.oilFlaskGain ?? 0) >= 2);
});

test('lantern cycles strong -> low -> off and leaves faint ember when oil hits zero', () => {
  assert.equal(nextLanternMode('strong'), 'low');
  assert.equal(nextLanternMode('low'), 'off');
  assert.equal(nextLanternMode('off'), 'strong');

  const strong = getLanternLightProfile('strong', 80, 1.2, false);
  const low = getLanternLightProfile('low', 80, 1.2, false);
  const off = getLanternLightProfile('off', 80, 1.2, false);
  const ember = getLanternLightProfile('strong', 0, 1.2, false);

  assert.ok(strong.radius > low.radius && low.radius > off.radius);
  assert.ok(strong.oilDrainPerSec > low.oilDrainPerSec && off.oilDrainPerSec === 0);
  assert.equal(ember.effectiveState, 'ember');
  assert.ok(ember.intensity > 0 && ember.intensity < low.intensity);
});

test('forced dragonfly landing zones & crossroads fog scrambling work deterministically', () => {
  assert.equal(checkForcedLandingZone(0, 20), null);
  const townZone = checkForcedLandingZone(TOWN_A.x + 2, TOWN_A.z - 1);
  assert.ok(townZone !== null);
  const canopyZone = checkForcedLandingZone(-168, 162);
  assert.ok(canopyZone !== null);
  const fogZone = checkForcedLandingZone(0, 32);
  assert.ok(fogZone !== null);

  assert.equal(isInCrossroadsFog(0, 32), true);
  assert.equal(isInCrossroadsFog(0, 0), false);
  const scrambled = scrambleSignText('VILA DO MUSGO', 3);
  assert.notEqual(scrambled, 'VILA DO MUSGO');
});

test('night escalation increases monster count and speed as night deepens', () => {
  const dusk = computeNightEscalation(17.6, 1);
  const midnight = computeNightEscalation(24.0, 1);
  const dawn = computeNightEscalation(4.0, 1);
  assert.ok(midnight > dusk);
  assert.ok(dawn >= midnight);
  assert.ok(getActiveMonsterCount(dawn, 10) > getActiveMonsterCount(dusk, 10));
  assert.ok(getMonsterSpeedMultiplier(dawn) > getMonsterSpeedMultiplier(dusk));
});

test('Estátua de Musgo freezes in view cone and advances when unseen; Rastreador de Orvalho passes after 1.5s stillness', () => {
  const statue: MonsterSimState = {
    id: 'ms-1',
    archetype: 'moss_statue',
    homeX: 0,
    homeZ: 10,
    x: 0,
    z: 10,
    yaw: 0,
    state: 'idle',
    timer: 0,
    cooldown: 0,
    stillTimer: 0,
    stealProgress: 0,
    chargeVx: 0,
    chargeVz: 0,
  };

  // Player at (0, 0) looking directly at (0, 10) -> forward (0, 1)
  stepMonsterAI(
    statue,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 2, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
    0.5
  );
  assert.equal(statue.state, 'frozen');
  assert.equal(statue.z, 10);

  // Player looks away -> forward (0, -1) -> statue advances toward z=0
  stepMonsterAI(
    statue,
    { x: 0, z: 0, forwardX: 0, forwardZ: -1, speed: 2, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
    0.5
  );
  assert.equal(statue.state, 'stalking');
  assert.ok(statue.z < 10);

  // Rastreador de Orvalho: stay still with low light for >= 1.5s -> passes harmlessly
  const dew: MonsterSimState = {
    ...statue,
    id: 'dt-1',
    archetype: 'dew_tracker',
    x: 0,
    z: 12,
  };
  let passed = false;
  for (let i = 0; i < 18; i++) {
    const ev = stepMonsterAI(
      dew,
      { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: 1 },
      0.1
    );
    if (ev.dewPassedHarmlessly) passed = true;
  }
  assert.equal(passed, true);
  assert.equal(dew.state, 'passing');
});

test('Corredor de Espinhos telegraphs then dashes; Fada-Gralha steals in darkness and flees under strong light', () => {
  const runner: MonsterSimState = {
    id: 'tr-1',
    archetype: 'thorn_runner',
    homeX: 0,
    homeZ: 14,
    x: 0,
    z: 14,
    yaw: 0,
    state: 'idle',
    timer: 0,
    cooldown: 0,
    stillTimer: 0,
    stealProgress: 0,
    chargeVx: 0,
    chargeVz: 0,
  };

  const ev0 = stepMonsterAI(
    runner,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
    0.1
  );
  assert.equal(runner.state, 'telegraph');
  assert.ok(ev0.telegraphPan !== null);

  for (let i = 0; i < 15; i++) {
    stepMonsterAI(
      runner,
      { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
      0.1
    );
  }
  assert.equal(runner.state, 'charging');
  assert.ok(runner.z < 14);

  const fairy: MonsterSimState = {
    ...runner,
    id: 'mf-1',
    archetype: 'magpie_fairy',
    x: 4,
    z: 4,
    state: 'idle',
    timer: 0,
  };
  let stole = false;
  for (let i = 0; i < 45; i++) {
    const ev = stepMonsterAI(
      fairy,
      { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 1, lookDelta: 0, lanternState: 'off', isMounted: false, inCabin: false, speedMult: 1 },
      0.1
    );
    if (ev.stoleItem) stole = true;
  }
  assert.equal(stole, true);

  // Reset and shine strong light directly at fairy -> flees
  fairy.cooldown = 0;
  fairy.state = 'stalking';
  fairy.x = 0;
  fairy.z = 5;
  const scareEv = stepMonsterAI(
    fairy,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
    0.1
  );
  assert.equal(scareEv.fairyScared, true);
  assert.equal(fairy.state, 'scared');
});

import { TOWN_A, TOWN_B, TOWN_C } from './alchemy';
import {
  computeDeliveryReward,
  createInitialConsumables,
  createInitialUpgrades,
  getCauldronBrewDurationMs,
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
  MAX_UPGRADE_LEVEL,
  OIL_BARREL_CARGO_COST,
  purchaseShopOffer,
  SHOP_CATALOG,
} from './townCatalog';

test('6 town shops deduct barkCoins, apply persistent upgrades, and reject invalid purchases', () => {
  assert.equal(Object.keys(SHOP_CATALOG).length, 6);
  let coins = 120;
  let upgrades = createInitialUpgrades();
  let consumables = createInitialConsumables();

  // Atelie de Lanternas -> lantern_capacity (cost 30)
  const r1 = purchaseShopOffer('lantern_atelier', 'lantern_capacity', coins, upgrades, consumables);
  assert.equal(r1.ok, true);
  coins = r1.barkCoins;
  upgrades = r1.upgrades;
  assert.equal(coins, 90);
  assert.equal(getMaxLanternOilForUpgrade(upgrades), 135);
  assert.ok(getLanternDrainMultiplier(upgrades) < 1);

  // Armazem de Bolsos -> bag_expansion (cost 35)
  const r2 = purchaseShopOffer('pocket_warehouse', 'bag_expansion', coins, upgrades, consumables);
  assert.equal(r2.ok, true);
  coins = r2.barkCoins;
  upgrades = r2.upgrades;
  assert.equal(getMaxIngredientStockForUpgrade(upgrades), 28);
  assert.equal(getMaxPotionsForUpgrade(upgrades), 6);

  // Banca de Mapas -> shortcut_chart (cost 30)
  const r3 = purchaseShopOffer('map_stall', 'shortcut_chart', coins, upgrades, consumables);
  assert.equal(r3.ok, true);
  coins = r3.barkCoins;
  upgrades = r3.upgrades;
  assert.equal(upgrades.mapShortcutsUnlocked, true);

  // Duplicate single-tier shortcut purchase rejected
  const r3Dup = purchaseShopOffer('map_stall', 'shortcut_chart', 100, upgrades, consumables);
  assert.equal(r3Dup.ok, false);

  // Insufficient funds rejected for Oficina da Libelula (cost 35, remaining coins 25)
  const rFail = purchaseShopOffer('dragonfly_workshop', 'wing_tuning', coins, upgrades, consumables);
  assert.equal(rFail.ok, false);

  // Succeeds with enough coins and increases flight modifiers
  const r4 = purchaseShopOffer('dragonfly_workshop', 'wing_tuning', 50, upgrades, consumables);
  assert.equal(r4.ok, true);
  const flightMods = getDragonflyFlightModifiers(r4.upgrades);
  assert.ok(flightMods.speedMult > 1 && flightMods.agilityMult > 1);

  // Botica de Viagem & Frascos e Rolhas consumables
  const r5 = purchaseShopOffer('flask_cork_shop', 'sound_flask', 50, r4.upgrades, consumables);
  assert.equal(r5.ok, true);
  assert.equal(r5.consumables.soundFlasks, 1);

  const r6 = purchaseShopOffer('travel_apothecary', 'fairy_sweets', 50, r5.upgrades, r5.consumables);
  assert.equal(r6.ok, true);
  assert.equal(r6.consumables.fairySweets, 1);
});

test('deliveries pay barkCoins with fragile seal bonus and dark-cute dialogue', () => {
  const orders = createOrdersForDay(1);
  const fragileOrder = orders.find((o) => o.tag === 'frasco frágil') ?? { ...orders[0], tag: 'frasco frágil' as const };
  const upgrades = { ...createInitialUpgrades(), fragileSeals: 1 };

  const reward = computeDeliveryReward(fragileOrder, upgrades);
  assert.equal(reward.consumedSeal, true);
  assert.equal(reward.coins, 80);

  for (const order of orders) {
    const dlg = getRecipientDialogue(order);
    assert.ok(dlg.greeting.length > 10 && dlg.deliveredLine.length > 10);
  }
});

test('all 3 modular 4-block towns have unobstructed central streets and blocks repel collision', () => {
  const colliders = createStaticColliders();
  for (const town of [TOWN_A, TOWN_B, TOWN_C]) {
    // Walk straight north across central avenue x = town.x from z = town.z - 12 to town.z + 12
    const walker: PlayerBodyState = {
      x: town.x,
      y: groundHeightAt(town.x, town.z - 12),
      z: town.z - 12,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.PI,
      pitch: 0,
      grounded: true,
      coyoteTimer: 0.1,
      jumpBufferTimer: 0,
      walkDistance: 0,
      isMounted: false,
    };
    for (let i = 0; i < 180; i++) {
      stepPlayerMovement(
        walker,
        { forward: 1, strafe: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
        1 / 60,
        colliders,
        100
      );
    }
    assert.ok(
      walker.z > town.z + 10,
      `Expected central street at (${town.x}, ${town.z}) to allow walking across, stopped at z=${walker.z}`
    );
  }
});

test('PS1 internal resolution & linear short-distance night fog parameters', () => {
  assert.deepEqual(computePs1InternalSize(1280, 720), { width: 426, height: 240 });
  assert.deepEqual(computePs1InternalSize(1440, 900), { width: 426, height: 240 });
  assert.deepEqual(computePs1InternalSize(1024, 768), { width: 320, height: 240 });
  assert.equal(computePs1InternalSize(390, 844).width, 240);

  const tarde = computeAtmosphere(14.0);
  const noite = computeAtmosphere(23.0);
  assert.ok(noite.fogNear < tarde.fogNear);
  assert.ok(noite.fogFar < tarde.fogFar);
  assert.ok(noite.fogFar <= 40);
});

test('4 yard beds take 3 days unwatered and watering reduces total growth time to 2 days', () => {
  const beds = createInitialGardenBeds();
  assert.equal(beds.length, 4);
  assert.equal(beds[3].stage, 'empty');
  assert.equal(GARDEN_DRY_GROWTH_DAYS, 3);
  assert.equal(GARDEN_WATERED_GROWTH_DAYS, 2);

  // Harvest bed 0 -> becomes empty
  const h = harvestGardenBed(beds[0]);
  assert.equal(h.ok, true);
  assert.equal(h.ingredientId, 'flor_orvalho');
  assert.equal(beds[0].stage, 'empty');

  // Plant a forest seed -> starts dry with 3 days remaining
  const p = plantSeedInBed(beds[0], 'cogumelo_vidro');
  assert.equal(p.ok, true);
  assert.equal(beds[0].stage, 'planted_dry');
  assert.equal(beds[0].nightsRemaining, 3);

  // Cannot water without the door watering can
  const wFail = waterGardenBed(beds[0], false);
  assert.equal(wFail.ok, false);
  assert.equal(beds[0].stage, 'planted_dry');

  // Unwatered path on bed[3]: takes 3 full days to mature
  assert.equal(plantSeedInBed(beds[3], 'folha_cinza').ok, true);
  assert.equal(advanceGardenBedNight(beds[3]), false);
  assert.equal(beds[3].stage, 'planted_dry');
  assert.equal(beds[3].nightsRemaining, 2);
  assert.equal(advanceGardenBedNight(beds[3]), false);
  assert.equal(beds[3].nightsRemaining, 1);
  assert.equal(advanceGardenBedNight(beds[3]), true);
  assert.equal(beds[3].stage, 'ready');
  assert.equal(beds[3].ingredientId, 'folha_cinza');

  // Watering bed[0] right after planting reduces wait from 3 days to 2 days
  const wOk = waterGardenBed(beds[0], true);
  assert.equal(wOk.ok, true);
  assert.equal(beds[0].stage, 'growing');
  assert.equal(beds[0].nightsRemaining, GARDEN_GROWTH_NIGHTS);

  // Night 1: still growing (1 day left)
  assert.equal(advanceGardenBedNight(beds[0]), false);
  assert.equal(beds[0].stage, 'growing');
  assert.equal(beds[0].nightsRemaining, 1);

  // Night 2: matures ready to harvest!
  assert.equal(advanceGardenBedNight(beds[0]), true);
  assert.equal(beds[0].stage, 'ready');
  assert.equal(beds[0].ingredientId, 'cogumelo_vidro');
});

test('mandatory packing bench converts loose potion into Caixa Embalada [Destino] and numbers deliveries', () => {
  const day1 = createOrdersForDay(1, 1);
  assert.deepEqual(day1.map((o) => o.orderNumber), [1, 2, 3]);
  const day2 = createOrdersForDay(2, 4);
  assert.deepEqual(day2.map((o) => o.orderNumber), [4, 5, 6]);

  const loose = createEmptyPotions();
  const boxes = createEmptyPackedBoxes();

  // Packing without loose potion fails
  const failPack = packPotionIntoBox(day1[0], loose, boxes);
  assert.equal(failPack.ok, false);

  // Pack loose Elixir de Orvalho -> Caixa Embalada [Clarabóia dos Cogumelos]
  loose.elixir_orvalho = 1;
  const okPack = packPotionIntoBox(day1[0], loose, boxes);
  assert.equal(okPack.ok, true);
  assert.equal(okPack.craftedPotions.elixir_orvalho, 0);
  assert.equal(okPack.packedBoxes.mushroom_skylight, 1);
  assert.equal(getPackedBoxLabel(day1[0].townName), 'Caixa Embalada [Clarabóia dos Cogumelos]');
});

test('oppressive night darkness enforces near-pitch-black ambient and close dark fog', () => {
  const noite = computeAtmosphere(23.5);
  assert.ok(noite.sunIntensity <= 0.08, `Expected oppressive night sunIntensity <= 0.08, got ${noite.sunIntensity}`);
  assert.ok(noite.hemiIntensity <= 0.08, `Expected oppressive night hemiIntensity <= 0.08, got ${noite.hemiIntensity}`);
  assert.ok(noite.fogFar <= 22, `Expected close dense night fogFar <= 22, got ${noite.fogFar}`);
  assert.ok(noite.fogNear <= 3.5);
});

test('long town routes span 600m+ and narrow bridges support foot crossing above ravines', () => {
  for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
    const len = getRouteLength(townId);
    assert.ok(len >= 600, `Expected long winding route for ${townId} (>= 600m), got ${len.toFixed(1)}m`);
  }

  assert.equal(NARROW_BRIDGES.length, 6);
  const bridge = NARROW_BRIDGES[0];
  const ravineY = groundHeightAt(bridge.x, bridge.z);
  const deckY = floorHeightAt(bridge.x, bridge.z);
  assert.ok(ravineY < -0.5, `Expected ravine dip under bridge, got ${ravineY}`);
  assert.ok(deckY > ravineY + 0.8, `Expected bridge deck (${deckY}) well above ravine (${ravineY})`);

  const colliders = createStaticColliders();
  const dirX = Math.sin(bridge.yaw);
  const dirZ = Math.cos(bridge.yaw);
  const startX = bridge.x - dirX * 7;
  const startZ = bridge.z - dirZ * 7;
  const walker: PlayerBodyState = {
    x: startX,
    y: floorHeightAt(startX, startZ),
    z: startZ,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.atan2(-dirX, -dirZ),
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  for (let i = 0; i < 180; i++) {
    stepPlayerMovement(
      walker,
      { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      1 / 60,
      colliders,
      100
    );
  }
  const distFromStart = Math.hypot(walker.x - startX, walker.z - startZ);
  assert.ok(distFromStart > 10, `Expected unobstructed crossing over narrow bridge, moved ${distFromStart.toFixed(2)}m`);
  assert.ok(walker.y >= -0.2, `Expected walker to stay on bridge deck, got y=${walker.y}`);
});

test('route encounter director rolls 0 to 3 encounters per trip with silent suspense gaps', () => {
  let seed = 1337;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const countsSeen = new Set<number>();
  for (let i = 0; i < 200; i++) {
    const c = rollSingleTripEncounterCount(3, rng);
    assert.ok(c >= 0 && c <= 3, `Encounter count must be between 0 and 3, got ${c}`);
    countsSeen.add(c);

    const plan = generateRouteEncounterPlan(3, rng);
    for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
      const slots = plan[townId];
      assert.ok(slots.length >= 0 && slots.length <= 3);
      for (let k = 1; k < slots.length; k++) {
        const gap = slots[k].triggerProgress - slots[k - 1].triggerProgress;
        assert.ok(gap >= 0.11, `Expected silent stretch between encounters (>=0.11), got ${gap.toFixed(3)}`);
      }
    }
  }
  assert.deepEqual([...countsSeen].sort(), [0, 1, 2, 3]);
});

test('progressive delivery scaling separates Entrega 1 (tutorial), Entrega 2 (uncanny), and Entrega 3+ (hostile + route exclusives)', () => {
  let seed = 9001;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  assert.equal(getDeliveryStage(1), 'tutorial');
  assert.equal(getDeliveryStage(2), 'uncanny');
  assert.equal(getDeliveryStage(3), 'hostile');

  // Entrega 1: zero hostile archetypes
  for (let i = 0; i < 40; i++) {
    const plan1 = generateRouteEncounterPlan(1, rng);
    for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
      assert.ok(plan1[townId].length <= 1);
      for (const s of plan1[townId]) {
        assert.equal(isHostileArchetype(s.archetype), false);
        assert.equal(s.archetype, 'distant_silhouette');
      }
    }
  }

  // Entrega 2: strictly uncanny harmless archetypes, zero hostiles
  for (let i = 0; i < 40; i++) {
    const plan2 = generateRouteEncounterPlan(2, rng);
    for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
      for (const s of plan2[townId]) {
        assert.equal(isHostileArchetype(s.archetype), false);
        assert.ok(UNCANNY_ARCHETYPES.includes(s.archetype));
      }
    }
  }

  // Entrega 3+: exclusive monsters only spawn on their corresponding town routes
  const seenExclusives = new Set<string>();
  for (let i = 0; i < 80; i++) {
    const plan3 = generateRouteEncounterPlan(4, rng);
    for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
      assert.ok(plan3[townId].length <= 3);
      for (const s of plan3[townId]) {
        if (s.archetype === 'spore_crawler' || s.archetype === 'drowned_reflection' || s.archetype === 'vine_hanged') {
          assert.equal(s.archetype, ROUTE_EXCLUSIVE_MONSTER[townId]);
          seenExclusives.add(s.archetype);
        }
      }
    }
  }
  assert.deepEqual([...seenExclusives].sort(), ['drowned_reflection', 'spore_crawler', 'vine_hanged']);

  // Speed increases & reaction window shortens on deliveries 4-6
  assert.ok(getMonsterSpeedMultiplier(0.6, 6) > getMonsterSpeedMultiplier(0.6, 3));
  assert.ok(getReactionTimeMultiplier(6) < getReactionTimeMultiplier(3));
});

test('uncanny creatures react without dealing damage (gnome hides on gaze, tall eyes sink on stare, smooth watcher tilts head)', () => {
  const gnome = createMonsterSimState('gnome-1', 'peeking_gnome', 2, 14);
  const gEv = stepMonsterAI(
    gnome,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 1, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
    0.1
  );
  assert.equal(gnome.state, 'hiding');
  assert.equal(gEv.vanishedEerie, true);
  assert.equal(gEv.hitPlayer, false);

  const tall = createMonsterSimState('tall-1', 'tall_big_eyes', 0, 18);
  for (let i = 0; i < 28; i++) {
    const tEv = stepMonsterAI(
      tall,
      { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: 1 },
      0.1
    );
    assert.equal(tEv.hitPlayer, false);
  }
  assert.equal(tall.state, 'sinking');

  const watcher = createMonsterSimState('watch-1', 'smooth_watcher', 4, 8);
  const wEv = stepMonsterAI(
    watcher,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 2, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
    0.4
  );
  assert.equal(wEv.hitPlayer, false);
  assert.notEqual(watcher.headTilt, 0);
});

test('shadow_puller freezes under gaze, grabs & drags into forest when looked away, and releases on strong light / struggle', () => {
  const puller = createMonsterSimState('sp-1', 'shadow_puller', 0, 5);
  // Looking directly at monster keeps it frozen
  stepMonsterAI(
    puller,
    {
      x: 0,
      z: 3,
      forwardX: 0,
      forwardZ: 1,
      speed: 2,
      lookDelta: 0,
      lanternState: 'low',
      isMounted: false,
      inCabin: false,
      speedMult: 1,
      reactionMult: 1,
      roadNearestX: 0,
      roadNearestZ: 3,
    },
    0.2
  );
  assert.equal(puller.state, 'frozen');

  // Turn away -> rushes & initiates pull into forest
  let startedPull = false;
  for (let i = 0; i < 16; i++) {
    const ev = stepMonsterAI(
      puller,
      {
        x: 0,
        z: 3,
        forwardX: 0,
        forwardZ: -1,
        speed: 1,
        lookDelta: 0,
        lanternState: 'low',
        isMounted: false,
        inCabin: false,
        speedMult: 1,
        reactionMult: 1,
        roadNearestX: -1,
        roadNearestZ: 3,
      },
      0.1
    );
    if (ev.startedPull) startedPull = true;
  }
  assert.equal(startedPull, true);
  assert.equal(puller.state, 'pulling');

  // Continuous drag damage + breaking free via strong light & struggle inputs
  let sawDamage = false;
  let brokeFree = false;
  for (let i = 0; i < 12; i++) {
    const ev = stepMonsterAI(
      puller,
      {
        x: 4,
        z: 3,
        forwardX: 1,
        forwardZ: 0,
        speed: 0,
        lookDelta: 0,
        lanternState: 'strong',
        isMounted: false,
        inCabin: false,
        speedMult: 1,
        struggleInput: i % 2 === 0,
      },
      0.1
    );
    if ((ev.pullDamage ?? 0) > 0) sawDamage = true;
    if (ev.brokeFree) brokeFree = true;
  }
  assert.equal(sawDamage, true);
  assert.equal(brokeFree, true);
});

test('route-exclusive monsters enforce mushroom slow-pass, mirror puddle/gaze pull, and willow lantern-off stealth', () => {
  // 1. Esporo-Rastejante stays idle when walking slowly, leaps when running fast nearby
  const spore = createMonsterSimState('sc-1', 'spore_crawler', 0, 5);
  stepMonsterAI(
    spore,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 2.5, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
    0.2
  );
  assert.equal(spore.state, 'idle');

  for (let i = 0; i < 6; i++) {
    stepMonsterAI(
      spore,
      { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 6.5, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
      0.1
    );
  }
  assert.equal(spore.state, 'leaping');

  // 2. Reflexo Afogado pulls if player steps in puddle
  const drowned = createMonsterSimState('dr-1', 'drowned_reflection', 0, 6);
  const drEv = stepMonsterAI(
    drowned,
    {
      x: 0,
      z: 2,
      forwardX: 0,
      forwardZ: 1,
      speed: 3,
      lookDelta: 0,
      lanternState: 'strong',
      isMounted: false,
      inCabin: false,
      speedMult: 1,
      inPuddle: true,
      roadNearestX: -1,
      roadNearestZ: 2,
    },
    0.1
  );
  assert.equal(drEv.startedPull, true);
  assert.equal(drowned.state, 'pulling');

  // 3. Enforcado de Cipó descends & leaves player alone if lantern is off, pulls if lit
  const vine = createMonsterSimState('vh-1', 'vine_hanged', 0, 6);
  for (let i = 0; i < 12; i++) {
    const ev = stepMonsterAI(
      vine,
      { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 3, lookDelta: 0, lanternState: 'off', isMounted: false, inCabin: false, speedMult: 1 },
      0.1
    );
    assert.equal(ev.startedPull ?? false, false);
  }
  assert.ok((vine.hangHeight ?? 4) < 3.8);

  let vinePulled = false;
  for (let i = 0; i < 10; i++) {
    const ev = stepMonsterAI(
      vine,
      { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 3, lookDelta: 0, lanternState: 'strong', isMounted: false, inCabin: false, speedMult: 1 },
      0.1
    );
    if (ev.startedPull) vinePulled = true;
  }
  assert.equal(vinePulled, true);
});

test('MAX_OIL_FLASKS caps oil at 2/2 in shops; all 5 town upgrades level 1-3 and hit MÁXIMO; rare city ingredients work', () => {
  let upgrades = createInitialUpgrades();
  const consumables = createInitialConsumables();

  assert.equal(MAX_OIL_FLASKS, 2);
  assert.equal(MAX_UPGRADE_LEVEL, 3);
  assert.equal(getMaxIngredientStockForUpgrade(upgrades), 18);
  assert.equal(getMaxOilFlasksForUpgrade(upgrades), 2);
  assert.equal(getMaxHealthForUpgrade(upgrades), 100);
  assert.equal(getCauldronBrewDurationMs(upgrades), 1800);
  assert.equal(getCauldronExtraBottleChance(upgrades), 0);
  assert.equal(hasFragileProtection(upgrades), false);

  // Buying oil succeeds at 1/2 and is blocked at 2/2 across cities
  const oilOk = purchaseShopOffer('lantern_atelier', 'atelier_oil_refill', 100, upgrades, consumables, {
    oilFlasks: 1,
    maxOilFlasks: MAX_OIL_FLASKS,
  });
  assert.equal(oilOk.ok, true);
  assert.equal(oilOk.oilFlasksGain, 1);

  for (const [shopId, offerId] of [
    ['lantern_atelier', 'atelier_oil_refill'],
    ['flask_cork_shop', 'mirror_oil_refill'],
    ['travel_apothecary', 'willow_oil_refill'],
  ] as const) {
    const oilBlocked = purchaseShopOffer(shopId, offerId, 100, upgrades, consumables, {
      oilFlasks: 2,
      maxOilFlasks: MAX_OIL_FLASKS,
    });
    assert.equal(oilBlocked.ok, false);
    assert.match(oilBlocked.message, /2\/2/);
  }

  // All 5 upgrades reach level 3 (MÁXIMO) and reject level 4
  const upgradePurchases: Array<[keyof typeof SHOP_CATALOG, string]> = [
    ['lantern_atelier', 'lantern_capacity'],
    ['pocket_warehouse', 'bag_expansion'],
    ['dragonfly_workshop', 'wing_tuning'],
    ['pocket_warehouse', 'reinforced_cloak'],
    ['flask_cork_shop', 'copper_cauldron'],
  ];
  let coins = 2000;
  for (const [shopId, offerId] of upgradePurchases) {
    for (let lvl = 1; lvl <= 3; lvl++) {
      const res = purchaseShopOffer(shopId, offerId, coins, upgrades, consumables);
      assert.equal(res.ok, true, `Expected ${offerId} lv ${lvl} to succeed`);
      coins = res.barkCoins;
      upgrades = res.upgrades;
    }
    const maxCheck = purchaseShopOffer(shopId, offerId, coins, upgrades, consumables);
    assert.equal(maxCheck.ok, false, `Expected ${offerId} lv 4 to reject at MÁXIMO`);
    const offer = SHOP_CATALOG[shopId].offers.find((o) => o.id === offerId)!;
    assert.equal(offer.statusLabel(upgrades, consumables), 'MÁXIMO');
  }

  // Verify max-level benefits across all 5 upgrades
  assert.equal(getMaxOilFlasksForUpgrade(upgrades), 2);
  assert.equal(getMaxIngredientStockForUpgrade(upgrades), 48);
  assert.equal(getMaxHealthForUpgrade(upgrades), 175);
  assert.equal(getCauldronBrewDurationMs(upgrades), 600);
  assert.equal(getCauldronExtraBottleChance(upgrades), 0.6);

  const baseLantern = getLanternLightProfile('strong', 100, 1, false, 1, 0);
  const maxLantern = getLanternLightProfile('strong', 100, 1, false, 1, 3);
  assert.ok(maxLantern.radius > baseLantern.radius);
  assert.ok(getLanternDrainMultiplier(upgrades) < 0.6);

  const tunedMods = getDragonflyFlightModifiers(upgrades);
  assert.ok(tunedMods.speedMult >= 1.75);
  assert.equal(tunedMods.maxAltitude, DRAGONFLY_MAX_FLY_HEIGHT);

  // Exclusive rare ingredients (1 per city) + cauldron catalyst recipes
  for (const [shopId, offerId, ingId] of [
    ['lantern_atelier', 'rare_esporo_dourado', 'esporo_dourado'],
    ['flask_cork_shop', 'rare_lagrima_espelho', 'lagrima_espelho'],
    ['travel_apothecary', 'rare_seiva_salgueiro', 'seiva_salgueiro'],
  ] as const) {
    const rareBuy = purchaseShopOffer(shopId, offerId, 200, upgrades, consumables, {
      ingredientsCount: 10,
      maxIngredients: 48,
    });
    assert.equal(rareBuy.ok, true);
    assert.equal(rareBuy.ingredientGain?.id, ingId);
  }
  assert.equal(previewCraft('esporo_dourado', 'flor_orvalho').potionId, 'elixir_orvalho');
  assert.equal(previewCraft('lagrima_espelho', 'cogumelo_vidro').potionId, 'tonico_nevoa');
  assert.equal(previewCraft('seiva_salgueiro', 'folha_cinza').potionId, 'essencia_cinzas');

  // Loja de Frascos e Rolhas: sturdy_seal -> reinforced boxes prevent fall/pull breakage
  const sealRes = purchaseShopOffer('flask_cork_shop', 'sturdy_seal', 100, upgrades, consumables);
  assert.equal(sealRes.ok, true);
  assert.equal(hasFragileProtection(sealRes.upgrades), true);

  // Canopy-bounded altitude cap works smoothly in stepPlayerMovement
  const colliders = createStaticColliders();
  const baseFloor = floorHeightAt(0, 20);
  const flyer: PlayerBodyState = {
    x: 0,
    y: baseFloor + 2.0,
    z: 20,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    pitch: 0,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: true,
  };
  let sawCeilingHit = false;
  for (let i = 0; i < 120; i++) {
    const stepRes = stepPlayerMovement(
      flyer,
      {
        forward: 0,
        strafe: 0,
        sprint: false,
        jumpJustPressed: false,
        jumpHeld: false,
        ascend: 1,
        dragonflySpeedMult: tunedMods.speedMult,
        dragonflyAgilityMult: tunedMods.agilityMult,
        dragonflyMaxAltitude: tunedMods.maxAltitude,
      },
      1 / 60,
      colliders,
      100
    );
    if (stepRes.hitCeiling) sawCeilingHit = true;
  }
  const relAlt = flyer.y - floorHeightAt(flyer.x, flyer.z);
  assert.equal(sawCeilingHit, true);
  assert.ok(
    relAlt <= DRAGONFLY_MAX_FLY_HEIGHT + 0.05 && relAlt >= DRAGONFLY_MAX_FLY_HEIGHT - 0.3,
    `Expected dragonfly to level out smoothly at maxFlyHeight (~${DRAGONFLY_MAX_FLY_HEIGHT}m), got ${relAlt.toFixed(2)}m`
  );
  assert.ok(flyer.vy <= 0.5, `Expected upward velocity to taper smoothly near ceiling, got vy=${flyer.vy}`);
});

test('cabin potion shelf stores and retrieves potions between backpack and shelf inventory', () => {
  let backpack = { ...createEmptyPotions(), elixir_orvalho: 2, tonico_nevoa: 1 };
  let shelf = createEmptyPotions();

  const s1 = storePotionInShelf('elixir_orvalho', backpack, shelf);
  assert.equal(s1.ok, true);
  backpack = s1.craftedPotions;
  shelf = s1.shelfPotions;
  assert.equal(backpack.elixir_orvalho, 1);
  assert.equal(shelf.elixir_orvalho, 1);

  const sFail = storePotionInShelf('essencia_cinzas', backpack, shelf);
  assert.equal(sFail.ok, false);

  const t1 = takePotionFromShelfInventory('elixir_orvalho', backpack, shelf);
  assert.equal(t1.ok, true);
  assert.equal(t1.craftedPotions.elixir_orvalho, 2);
  assert.equal(t1.shelfPotions.elixir_orvalho, 0);

  const tFail = takePotionFromShelfInventory('elixir_orvalho', t1.craftedPotions, t1.shelfPotions);
  assert.equal(tFail.ok, false);
});

test('grab escape resistance bar decays without mashing, releases with pushback on rapid presses, and monsters dissolve after 120s', () => {
  // 1. Grabbed by Estátua de Musgo -> bar decays down toward 0 when player stops pressing E/Space
  const statue = createMonsterSimState('ms-grab', 'moss_statue', 0, 1.2);
  const grabEv = stepMonsterAI(
    statue,
    { x: 0, z: 0, forwardX: 0, forwardZ: -1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: 1 },
    0.1
  );
  assert.equal(grabEv.startedPull, true);
  assert.equal(statue.state, 'pulling');

  // Stop pressing -> bar decays to 0 and never auto-releases
  for (let i = 0; i < 20; i++) {
    const ev = stepMonsterAI(
      statue,
      { x: 0, z: 0, forwardX: 0, forwardZ: -1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: 1, struggleInput: false },
      0.1
    );
    assert.equal(ev.brokeFree ?? false, false);
  }
  assert.equal(statue.struggleProgress, 0);

  // Rapid button mashing [E]/[Space] fills resistance bar and pushes monster back
  let escaped = false;
  let pushDirX = 0;
  for (let i = 0; i < 8; i++) {
    const ev = stepMonsterAI(
      statue,
      { x: 0, z: 0, forwardX: 0, forwardZ: -1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: 1, struggleInput: true },
      0.05
    );
    if (ev.brokeFree) {
      escaped = true;
      pushDirX = ev.pushBackDirX ?? 0;
    }
  }
  assert.equal(escaped, true);
  assert.equal(statue.state, 'recover');
  assert.ok(Math.hypot(statue.x, statue.z) > 4.5, 'Monster should be pushed back on break free');
  assert.notEqual(pushDirX, 0);

  // 2. Active monster dissolves into fog after MONSTER_MAX_ACTIVE_SECONDS (120s)
  assert.equal(MONSTER_MAX_ACTIVE_SECONDS, 120);
  const runner = createMonsterSimState('tr-timeout', 'thorn_runner', 0, 40);
  const preEv = stepMonsterAI(
    runner,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: 1 },
    119.5
  );
  assert.equal(preEv.startedDissolve ?? false, false);

  const dissolveEv = stepMonsterAI(
    runner,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: 1 },
    0.6
  );
  assert.equal(dissolveEv.startedDissolve, true);
  assert.equal(runner.state, 'dissolving');

  const endEv = stepMonsterAI(
    runner,
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: 1 },
    1.7
  );
  assert.equal(endEv.dissolvedTimeout, true);
  assert.equal(runner.state, 'passing');
});

test('daytime forest wildlife spawns all 7 species safely in forest clearings away from cabin and tree trunks', () => {
  let seed = 77;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const obstacles = [
    { x: -18, z: 18, radius: 1.1 },
    { x: 22, z: 24, radius: 1.0 },
    { x: 0, z: 42, radius: 1.2 },
  ];
  const placements = generateForestFaunaPlacements(obstacles, rng);
  assert.ok(placements.length >= 45, `Expected enriched wildlife population >= 45, got ${placements.length}`);

  const seenSpecies = new Set<FaunaSpecies>();
  for (const p of placements) {
    seenSpecies.add(p.species);
    assert.equal(p.biome, FAUNA_BIOME_BY_SPECIES[p.species]);
    const distCabin = Math.hypot(p.x - CABIN_CENTER.x, p.z - CABIN_CENTER.z);
    const distPier = Math.hypot(p.x - PIER_CENTER.x, p.z - PIER_CENTER.z);
    assert.ok(distCabin >= 17.0, `Animal ${p.id} spawned too close to cabin (${distCabin.toFixed(1)}m)`);
    assert.ok(distPier >= 11.0, `Animal ${p.id} spawned too close to pier (${distPier.toFixed(1)}m)`);
    assert.ok(distanceToAnyRoad(p.x, p.z) >= 3.1, `Animal ${p.id} spawned too close to dry trail`);

    const water = getWaterProximity(p.x, p.z);
    if (p.species === 'frog') {
      assert.equal(p.biome, 'water_bank');
      assert.equal(water.insideWater, false, `Frog ${p.id} spawned submerged in water`);
      assert.ok(
        water.edgeDist >= 0.6 && water.edgeDist <= 4.3,
        `Frog ${p.id} spawned far from water bank (${water.edgeDist.toFixed(2)}m)`
      );
    } else {
      assert.equal(water.insideWater, false, `Animal ${p.id} spawned inside water`);
      assert.ok(water.edgeDist >= 2.0, `Animal ${p.id} spawned too close to deep water`);
    }

    for (const ob of obstacles) {
      const distOb = Math.hypot(p.x - ob.x, p.z - ob.z);
      assert.ok(distOb >= ob.radius + 1.8, `Animal ${p.id} clipped obstacle (${distOb.toFixed(2)}m)`);
    }
    assert.ok(FAUNA_SPECIES_META[p.species].label.length > 0);
  }

  for (const required of ['fox', 'deer', 'owl', 'boar', 'beetle', 'frog', 'rabbit', 'squirrel'] as FaunaSpecies[]) {
    assert.ok(seenSpecies.has(required), `Missing forest fauna species: ${required}`);
  }
});

test('mounted dragonfly slides smoothly on trunk/wall colliders, ceiling, and ground skim without auto-dismounting, and enforces safe dismount altitude', () => {
  const colliders = [
    ...createStaticColliders(),
    { minX: -1, maxX: 1, minZ: 28, maxZ: 30, maxY: 12 }, // Simulated tree trunk directly ahead
  ];
  const body: PlayerBodyState = {
    x: 0.2,
    y: floorHeightAt(0.2, 24) + 3.0,
    z: 24,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI, // Facing +Z toward trunk
    pitch: 0,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: true,
  };

  // Fly straight into trunk collider & climb into ceiling: must stay mounted, slide around trunk, and stay below canopy
  for (let i = 0; i < 180; i++) {
    stepPlayerMovement(
      body,
      { forward: 1, strafe: 0.2, sprint: true, jumpJustPressed: false, jumpHeld: false, ascend: 1, dragonflyMaxAltitude: DRAGONFLY_MAX_FLY_HEIGHT },
      1 / 60,
      colliders,
      100
    );
    assert.equal(body.isMounted, true);
  }
  assert.equal(canSafelyDismount(body.x, body.y, body.z), false);
  assert.ok(body.y <= floorHeightAt(body.x, body.z) + DRAGONFLY_MAX_FLY_HEIGHT + 0.05);

  // Dive down into ground skim: must stay mounted, clamp safely above ground, and allow safe dismount
  for (let i = 0; i < 180; i++) {
    stepPlayerMovement(
      body,
      { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: -1, dragonflyMaxAltitude: 26 },
      1 / 60,
      colliders,
      100
    );
    assert.equal(body.isMounted, true);
  }
  const alt = body.y - floorHeightAt(body.x, body.z);
  assert.ok(alt >= 0.85 && alt <= SAFE_DISMOUNT_ALTITUDE);
  assert.equal(canSafelyDismount(body.x, body.y, body.z), true);
});

test('Mural de Pedidos allows only 1 active contract at a time and packing bench locks to selected order', () => {
  const day1 = createOrdersForDay(1, 1);
  const loose = {
    ...createEmptyPotions(),
    elixir_orvalho: 1,
    tonico_nevoa: 1,
  };
  let boxes = createEmptyPackedBoxes();

  // Cannot pack before choosing an active contract on the Mural
  const packWithoutContract = packPotionIntoBox(day1[0], loose, boxes, null);
  assert.equal(packWithoutContract.ok, false);

  // Select 1st order as active contract
  const sel1 = selectOrderContract(day1[0].id, null, day1, boxes, null);
  assert.equal(sel1.ok, true);
  assert.equal(sel1.activeContractOrderId, day1[0].id);

  // Attempting to select a 2nd order while 1st contract is active is blocked with warning
  const sel2Blocked = selectOrderContract(day1[1].id, sel1.activeContractOrderId, day1, boxes, null);
  assert.equal(sel2Blocked.ok, false);
  assert.equal(sel2Blocked.activeContractOrderId, day1[0].id);
  assert.equal(sel2Blocked.message, 'Conclua ou embale sua entrega atual primeiro.');

  // Packing a non-selected order potion is rejected even if potion exists
  const packWrongOrder = packPotionIntoBox(day1[1], loose, boxes, sel1.activeContractOrderId);
  assert.equal(packWrongOrder.ok, false);

  // Packing the active contract potion succeeds
  const packActive = packPotionIntoBox(day1[0], loose, boxes, sel1.activeContractOrderId);
  assert.equal(packActive.ok, true);
  boxes = packActive.packedBoxes;
  assert.equal(boxes.mushroom_skylight, 1);

  // Even if activeContractOrderId were cleared while a packed box exists, accepting another contract stays blocked
  const selWhileBoxPacked = selectOrderContract(day1[1].id, null, day1, boxes, null);
  assert.equal(selWhileBoxPacked.ok, false);
  assert.equal(selWhileBoxPacked.message, 'Conclua ou embale sua entrega atual primeiro.');
});

test('twisted trees and canopy arches chain trunk segments, branches, and canopies without floating gaps', () => {
  const tree = buildTwistedTreeGeometries();
  const { seg1, seg2, seg3, limbL, limbR, limbBack } = tree.segments;

  // Trunk chain: each next segment starts embedded into the previous segment's real tip
  assert.ok(seg2.start.distanceTo(seg1.tip) <= 0.25, 'seg2 base must connect to seg1 tip');
  assert.ok(seg3.start.distanceTo(seg2.tip) <= 0.25, 'seg3 base must connect to seg2 tip');

  // Helper: distance from point p to segment centerline [a, b]
  const distToSegmentAxis = (p: { x: number; y: number; z: number }, a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => {
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const abz = b.z - a.z;
    const lenSq = abx * abx + aby * aby + abz * abz;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / lenSq));
    return {
      t,
      dist: Math.hypot(p.x - (a.x + abx * t), p.y - (a.y + aby * t), p.z - (a.z + abz * t)),
    };
  };

  // Branches must start strictly inside their parent trunk segment's radius
  const lCheck = distToSegmentAxis(limbL.start, seg2.start, seg2.tip);
  assert.ok(lCheck.t > 0.2 && lCheck.t < 0.95);
  assert.ok(lCheck.dist < seg2.radiusAt(lCheck.t), 'limbL base must sit inside seg2');

  const rCheck = distToSegmentAxis(limbR.start, seg3.start, seg3.tip);
  assert.ok(rCheck.t > 0.1 && rCheck.t < 0.95);
  assert.ok(rCheck.dist < seg3.radiusAt(rCheck.t), 'limbR base must sit inside seg3');

  const bCheck = distToSegmentAxis(limbBack.start, seg3.start, seg3.tip);
  assert.ok(bCheck.t > 0.2 && bCheck.t < 0.95);
  assert.ok(bCheck.dist < seg3.radiusAt(bCheck.t), 'limbBack base must sit inside seg3');

  // Every canopy crown must anchor right onto its segment/branch tip with slight overlap
  assert.equal(tree.canopies.length, 4);
  for (const c of tree.canopies) {
    assert.ok(c.center.distanceTo(c.sourceTip) <= 0.65, 'Canopy crown must anchor onto branch/trunk tip');
  }

  Object.values(tree.segments).forEach((s) => s.geometry.dispose());
  tree.trunkGeometry.dispose();
  tree.foliageGeometry.dispose();

  // Canopy arch side connects limb inside trunk and anchors foliage on both tips
  const arch = buildCanopyArchSide(1, 0.2);
  const archLimbCheck = distToSegmentAxis(arch.archLimb.start, arch.trunk.start, arch.trunk.tip);
  assert.ok(archLimbCheck.dist < arch.trunk.radiusAt(archLimbCheck.t));
  assert.ok(arch.trunkCrownCenter.distanceTo(arch.trunk.tip) <= 0.45);
  assert.ok(arch.limbCrownCenter.distanceTo(arch.archLimb.tip) <= 0.5);
  arch.trunk.geometry.dispose();
  arch.archLimb.geometry.dispose();
});

test('watering can can be picked up, returned to its porch stand, and picked up again anytime', () => {
  const pickup1 = interactWateringCanSpot(false);
  assert.equal(pickup1.action, 'picked_up');
  assert.equal(pickup1.hasWateringCan, true);

  const returned = interactWateringCanSpot(pickup1.hasWateringCan);
  assert.equal(returned.action, 'returned');
  assert.equal(returned.hasWateringCan, false);

  const pickup2 = interactWateringCanSpot(returned.hasWateringCan);
  assert.equal(pickup2.action, 'picked_up');
  assert.equal(pickup2.hasWateringCan, true);
});

test('wide open wooden bridges allow unobstructed mounted dragonfly flight along all 3 town routes', () => {
  assert.equal(
    CANOPY_LANDING_ZONES.some((z) => z.id.startsWith('canopy-bridge-')),
    false,
    'Bridges must not have closed-canopy landing blocks'
  );

  for (const b of NARROW_BRIDGES) {
    assert.ok(b.width >= 6.4, `Expected wide open bridge (>= 6.4m) for ${b.id}, got ${b.width}`);
    assert.ok(b.length >= 18, `Expected full-span bridge (>= 18m) for ${b.id}, got ${b.length}`);
    const perpX = Math.cos(b.yaw);
    const perpZ = -Math.sin(b.yaw);
    for (const lat of [-2.8, 0, 2.8]) {
      const y = floorHeightAt(b.x + perpX * lat, b.z + perpZ * lat);
      assert.ok(y >= b.deckY - 0.05, `Bridge ${b.id} deck must support lateral offset ${lat}`);
    }
  }

  // Canopy arch overhead limbs sit high enough not to clip low-flying dragonfly (~4-5m)
  const arch = buildCanopyArchSide(1, 0);
  assert.ok(arch.archLimb.tip.y >= 7.0, `Expected high canopy arch limb (>= 7m), got ${arch.archLimb.tip.y}`);
  arch.trunk.geometry.dispose();
  arch.archLimb.geometry.dispose();

  // Simulate mounted dragonfly flight along trunk + all 3 town routes into town centers without static collider obstruction
  const colliders = createStaticColliders();
  const townCenters = {
    mushroom_skylight: TOWN_A,
    mirror_bridge: TOWN_B,
    willow_root: TOWN_C,
  } as const;
  for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
    const fullPath = [...TRUNK_PATH.slice(1), ...TOWN_ROUTES[townId], townCenters[townId]];
    const rider: PlayerBodyState = {
      x: fullPath[0].x,
      y: floorHeightAt(fullPath[0].x, fullPath[0].z) + 3.2,
      z: fullPath[0].z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      pitch: 0,
      grounded: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      walkDistance: 0,
      isMounted: true,
    };

    for (let i = 1; i < fullPath.length; i++) {
      const target = fullPath[i];
      let reached = false;
      for (let step = 0; step < 360; step++) {
        const dx = target.x - rider.x;
        const dz = target.z - rider.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 2.2) {
          reached = true;
          break;
        }
        rider.yaw = Math.atan2(-dx, -dz);
        stepPlayerMovement(
          rider,
          { forward: 1, strafe: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
          1 / 60,
          colliders,
          100
        );
      }
      assert.ok(reached, `Dragonfly got blocked before waypoint ${i} (${target.x}, ${target.z}) on ${townId}`);
    }
  }
});

test('mounted dragonfly pose stays ahead/below FPP camera without near-plane clipping and takeoff sanitizes invalid coordinates', () => {
  const colliders = createStaticColliders();

  // 1. Corrupted / out-of-bounds / underground takeoff state is sanitized into valid playable coordinates
  const badBody: PlayerBodyState = {
    x: Number.NaN,
    y: -50,
    z: 9999,
    vx: Number.NaN,
    vy: Number.NEGATIVE_INFINITY,
    vz: Number.NaN,
    yaw: Number.NaN,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  sanitizeMountedTakeoffState(badBody, colliders, 1.15, 26);

  assert.equal(badBody.isMounted, true);
  assert.equal(badBody.grounded, false);
  assert.ok(Number.isFinite(badBody.x) && Number.isFinite(badBody.y) && Number.isFinite(badBody.z));
  assert.ok(Number.isFinite(badBody.vx) && Number.isFinite(badBody.vy) && Number.isFinite(badBody.vz));
  assert.ok(Math.hypot(badBody.x, badBody.z) <= WORLD_RADIUS - 6 + 0.001);
  assert.ok(badBody.y >= floorHeightAt(badBody.x, badBody.z) + 2.0);

  // 2. Mounted dragonfly pose positions the model ahead/below camera with safe near-plane clearance
  const body: PlayerBodyState = {
    x: PIER_CENTER.x,
    y: floorHeightAt(PIER_CENTER.x, PIER_CENTER.z) + 3.0,
    z: PIER_CENTER.z,
    vx: 0,
    vy: 3.0,
    vz: -10,
    yaw: Math.PI * 0.25,
    pitch: 0,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: true,
  };
  const pose = computeMountedDragonflyPose(body, 1.25, 0.08);
  assert.ok(Number.isFinite(pose.x) && Number.isFinite(pose.y) && Number.isFinite(pose.z));
  assert.equal(pose.scale, DRAGONFLY_MOUNT_SCALE);
  assert.ok(pose.scale >= 1.0, 'Dragonfly model must stay at full size without shrinking');

  const camY = body.y + PLAYER_MOUNT_EYE_HEIGHT;
  const forwardX = -Math.sin(body.yaw);
  const forwardZ = -Math.cos(body.yaw);
  const relForward = (pose.x - body.x) * forwardX + (pose.z - body.z) * forwardZ;
  const relY = pose.y - camY;

  assert.ok(Math.abs(relForward - DRAGONFLY_MOUNT_FORWARD_OFFSET) < 0.001);
  assert.ok(relY < 0, 'Dragonfly origin must sit below first-person eye level');
  assert.ok(Math.abs(relY - (DRAGONFLY_MOUNT_Y_OFFSET - PLAYER_MOUNT_EYE_HEIGHT)) <= 0.05);

  // Camera sits forward over the thorax/saddle behind the neck, keeping the head in the lower viewport border
  const headForward = relForward + 0.85 * pose.scale;
  const headTopRelY = relY + 0.6 * pose.scale;
  assert.ok(headForward > 0.8, 'Dragonfly head must stay ahead of camera');
  assert.ok(
    headTopRelY / headForward < -0.35,
    'Dragonfly head must sit low below the center sightline so the road ahead stays clear'
  );

  // Saddle top-back edge (~z=-0.575, y=+0.57 scaled) must clear CAMERA_NEAR_PLANE safely
  const closestSaddleForward = relForward - 0.575 * pose.scale;
  const closestSaddleDy = relY + 0.57 * pose.scale;
  const distToCamera = Math.hypot(closestSaddleForward, closestSaddleDy);
  assert.ok(
    distToCamera > CAMERA_NEAR_PLANE * 5,
    `Closest dragonfly mesh (${distToCamera.toFixed(3)}m) must stay well clear of camera near plane (${CAMERA_NEAR_PLANE}m)`
  );
});

test('HUD delivery tracker transitions cleanly through states 0 -> 1 -> 2 -> 3 -> 4 and resets after sleep', () => {
  const deliveries = createOrdersForDay(1, 1);
  const firstOrder = deliveries[0];

  // Estado 0: Sem contrato selecionado
  const s0 = getDeliveryHudStatus({
    activeContractOrderId: null,
    deliveries,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    packedBoxes: createEmptyPackedBoxes(),
  });
  assert.equal(s0.state, 0);
  assert.equal(s0.contractLine, '');
  assert.equal(s0.stepLine, '');

  // Estado 1: Contrato aceito, antes de fazer a poção (com progresso de coleta)
  const s1Partial = getDeliveryHudStatus({
    activeContractOrderId: firstOrder.id,
    deliveries,
    ingredients: { ...createEmptyIngredients(), flor_orvalho: 1 },
    craftedPotions: createEmptyPotions(),
    packedBoxes: createEmptyPackedBoxes(),
  });
  assert.equal(s1Partial.state, 1);
  assert.equal(s1Partial.contractLine, `Contrato #1: ${firstOrder.potionName}`);
  assert.equal(
    s1Partial.stepLine,
    `Caldeirão: ${firstOrder.potionName} (1/1x Flor-de-Orvalho, 0/1x Cogumelo Vidro)`
  );

  // Estado 2: Poção pronta no inventário, ainda não embalada
  const s2 = getDeliveryHudStatus({
    activeContractOrderId: firstOrder.id,
    deliveries,
    ingredients: createEmptyIngredients(),
    craftedPotions: { ...createEmptyPotions(), [firstOrder.potionId]: 1 },
    packedBoxes: createEmptyPackedBoxes(),
  });
  assert.equal(s2.state, 2);
  assert.equal(s2.contractLine, `Contrato #1: ${firstOrder.potionName}`);
  assert.equal(s2.stepLine, 'Coloque a poção na caixa da bancada [E] e lacre para entrega.');

  // Estado 3: Caixa embalada pronta/carregada
  const s3 = getDeliveryHudStatus({
    activeContractOrderId: firstOrder.id,
    deliveries,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    packedBoxes: { ...createEmptyPackedBoxes(), [firstOrder.townId]: 1 },
  });
  assert.equal(s3.state, 3);
  assert.equal(s3.contractLine, `Contrato #1: ${firstOrder.potionName}`);
  assert.equal(
    s3.stepLine,
    `Chegue em segurança até ${firstOrder.townName} e entregue o pacote.`
  );

  // Estado 4: Entrega concluída na cidade (até dormir e resetar para o Estado 0)
  const afterDelivery = deliveries.map((d) =>
    d.id === firstOrder.id ? { ...d, delivered: true } : d
  );
  const s4 = getDeliveryHudStatus({
    activeContractOrderId: null,
    deliveries: afterDelivery,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    packedBoxes: createEmptyPackedBoxes(),
  });
  assert.equal(s4.state, 4);
  assert.equal(s4.stepLine, 'Volte para a cabana e descanse até amanhã.');

  // Dia seguinte após dormir: reseta para o Estado 0
  const nextDayOrders = createOrdersForDay(2, 2);
  const resetS0 = getDeliveryHudStatus({
    activeContractOrderId: null,
    deliveries: nextDayOrders,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    packedBoxes: createEmptyPackedBoxes(),
  });
  assert.equal(resetS0.state, 0);
  assert.equal(resetS0.contractLine, '');
  assert.equal(resetS0.stepLine, '');
});

test('positional dragonfly wing-buzz and flight wind audio scale dynamically with distance, mount state, speed, and bank', () => {
  const nearIdle = computeDragonflyFlightAudioParams({
    active: true,
    mounted: false,
    speed3d: 0,
    verticalSpeed: 0,
    bankAngle: 0,
    boostActive: false,
    altitude: 0,
    dfX: 8,
    dfY: 2,
    dfZ: 8,
    listenerX: 6,
    listenerY: 2,
    listenerZ: 8,
  });
  assert.ok(nearIdle.wingGain > 0);
  assert.equal(nearIdle.flightWindGain, 0);

  const farIdle = computeDragonflyFlightAudioParams({
    active: true,
    mounted: false,
    speed3d: 0,
    verticalSpeed: 0,
    bankAngle: 0,
    boostActive: false,
    altitude: 0,
    dfX: 8,
    dfY: 2,
    dfZ: 8,
    listenerX: 50,
    listenerY: 2,
    listenerZ: 8,
  });
  assert.equal(farIdle.wingGain, 0);

  const slowHover = computeDragonflyFlightAudioParams({
    active: true,
    mounted: true,
    speed3d: 1,
    verticalSpeed: 0,
    bankAngle: 0,
    boostActive: false,
    altitude: 4,
    dfX: 0,
    dfY: 6,
    dfZ: -0.7,
    listenerX: 0,
    listenerY: 6.4,
    listenerZ: 0,
  });

  const fastBankFlight = computeDragonflyFlightAudioParams({
    active: true,
    mounted: true,
    speed3d: 22,
    verticalSpeed: 4,
    bankAngle: 0.14,
    boostActive: true,
    altitude: 18,
    dfX: 0,
    dfY: 20,
    dfZ: -0.7,
    listenerX: 0,
    listenerY: 20.4,
    listenerZ: 0,
  });

  assert.ok(fastBankFlight.wingGain > slowHover.wingGain);
  assert.ok(fastBankFlight.wingFlutterHz > slowHover.wingFlutterHz);
  assert.ok(fastBankFlight.flightWindGain > slowHover.flightWindGain);
  assert.ok(fastBankFlight.flightWindFreqHz > slowHover.flightWindFreqHz);
  assert.ok(fastBankFlight.flightWindPan < 0);

  const inactive = computeDragonflyFlightAudioParams({
    active: false,
    mounted: true,
    speed3d: 20,
    verticalSpeed: 0,
    bankAngle: 0,
    boostActive: false,
    altitude: 10,
    dfX: 0,
    dfY: 12,
    dfZ: 0,
    listenerX: 0,
    listenerY: 12.4,
    listenerZ: 0,
  });
  assert.equal(inactive.wingGain, 0);
  assert.equal(inactive.flightWindGain, 0);

  // Headless Node environment safety (no window/AudioContext)
  const audio = new GameAudio();
  audio.startAmbience();
  audio.updateListenerPose(0, 2, 0, 0, 0, -1, 0, 1, 0);
  audio.updateDragonflyFlightAudio({
    active: true,
    mounted: true,
    speed3d: 14,
    verticalSpeed: 1,
    bankAngle: -0.1,
    boostActive: false,
    altitude: 8,
    dfX: 0,
    dfY: 10,
    dfZ: -0.6,
  });
  audio.silenceDragonflyFlightAudio();
  audio.updateRainAudio(0.8, true, true);
  audio.playLightningStrike3D('near', 18, 22, -12, true);
  audio.playLightningStrike3D('distant', -70, 34, -55, true);
  audio.playThunder('distant', -0.4, true);
  audio.playThunder('near', 0.3, true);
  audio.playThunder3D('near', 18, 22, -12, true);
  audio.playThunder3D('distant', -70, 34, -55, true);
  audio.setMuted(true);
  audio.dispose();

  // 3D lightning & thunder spatial audio parameters
  const nearRight = computeThunder3DAudioParams({
    kind: 'near',
    strikeX: 20,
    strikeY: 28,
    strikeZ: -10,
    listenerX: 0,
    listenerY: 12,
    listenerZ: 0,
    listenerFwdX: 0,
    listenerFwdZ: -1,
    outdoors: true,
  });
  const distantLeft = computeThunder3DAudioParams({
    kind: 'distant',
    strikeX: -85,
    strikeY: 36,
    strikeZ: -20,
    listenerX: 0,
    listenerY: 12,
    listenerZ: 0,
    listenerFwdX: 0,
    listenerFwdZ: -1,
    outdoors: true,
  });
  const nearIndoors = computeThunder3DAudioParams({
    kind: 'near',
    strikeX: 20,
    strikeY: 28,
    strikeZ: -10,
    listenerX: 0,
    listenerY: 12,
    listenerZ: 0,
    listenerFwdX: 0,
    listenerFwdZ: -1,
    outdoors: false,
  });

  assert.ok(nearRight.stereoPan > 0.7);
  assert.ok(distantLeft.stereoPan < -0.7);
  assert.ok(nearRight.elevationRatio > 0);
  assert.ok(nearRight.rumblePeakGain > distantLeft.rumblePeakGain);
  assert.ok(nearRight.lowpassStartHz > distantLeft.lowpassStartHz);
  assert.ok(nearRight.crackGain > distantLeft.crackGain);
  assert.ok(nearRight.strikeSparkGain > distantLeft.strikeSparkGain);
  assert.ok(distantLeft.echoDelaySec > nearRight.echoDelaySec);
  assert.ok(nearIndoors.rumblePeakGain < nearRight.rumblePeakGain);
});

test('dynamic night dragonfly weather cycles light rain, heavy rain, distant and near lightning, and clears by day', () => {
  let seed = 424242;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const state = createInitialWeatherState();
  const seenKinds = new Set<string>();
  let distantStrikes = 0;
  let nearStrikes = 0;

  // Simulate 5 minutes of night dragonfly flight in 0.2s steps
  for (let i = 0; i < 1500; i++) {
    const res = stepWeatherDirector(state, { isNight: true, isMounted: true }, 0.2, rng);
    seenKinds.add(state.kind);
    for (const ev of res.lightningEvents) {
      if (ev.kind === 'distant') {
        distantStrikes += 1;
        assert.ok(ev.distance >= 65 && ev.thunderDelay >= 0.9);
      } else {
        nearStrikes += 1;
        assert.ok(ev.distance <= 36 && ev.thunderDelay <= 0.3);
      }
    }
  }

  assert.ok(seenKinds.has('clear'));
  assert.ok(seenKinds.has('light_rain'));
  assert.ok(seenKinds.has('heavy_rain'));
  assert.ok(distantStrikes > 0, 'Expected distant lightning strikes during night dragonfly flights');
  assert.ok(nearStrikes > 0, 'Expected occasional near lightning strikes during heavy storms');

  // Daytime clears rain smoothly back to 0
  for (let i = 0; i < 60; i++) {
    stepWeatherDirector(state, { isNight: false, isMounted: false }, 0.2, rng);
  }
  assert.equal(state.kind, 'clear');
  assert.equal(state.rainIntensity, 0);

  // Lightning envelope & jagged 3D bolt generation
  const flashPeak = computeLightningFlashEnvelope(0.04, 0.5, 1.0);
  const flashEnd = computeLightningFlashEnvelope(0.55, 0.5, 1.0);
  assert.ok(flashPeak > 0.7);
  assert.equal(flashEnd, 0);

  const boltBuf = new Float32Array(48 * 6);
  const vertCount = writeLightningBoltSegments(boltBuf, 48, 10, -20, 2, 48, 'near', rng);
  assert.ok(vertCount >= 18 && vertCount <= 96 && vertCount % 2 === 0);
});

test('bed sleep transitions Day->Night and Night->NextDay, daytime blocks new orders, active contracts persist across sleep, and abandon frees the slot', () => {
  // 1. Daytime phases vs Nighttime phases & bed transitions
  assert.equal(getTimePhase(9.0), 'Manhã');
  assert.equal(getTimePhase(14.0), 'Tarde');
  assert.equal(isNightPeriod(9.0), false);
  assert.equal(isNightPeriod(14.0), false);
  assert.equal(isNightPeriod(18.0), true);
  assert.equal(isNightPeriod(4.0), true);

  const dayBed = computeBedTransition(START_HOUR);
  assert.equal(dayBed.kind, 'to_night');
  assert.equal(dayBed.nextHourFloat, REST_TO_DUSK_HOUR);
  assert.equal(isNightPeriod(dayBed.nextHourFloat), true);

  const nightBed = computeBedTransition(22.0);
  assert.equal(nightBed.kind, 'to_next_day');
  assert.equal(nightBed.nextHourFloat, START_HOUR);
  assert.equal(isNightPeriod(nightBed.nextHourFloat), false);

  // 2. Daytime order selection is blocked
  const day1 = createOrdersForDay(1, 1);
  const blockedDayPick = selectOrderContract(
    day1[1].id,
    null,
    day1,
    createEmptyPackedBoxes(),
    null,
    false
  );
  assert.equal(blockedDayPick.ok, false);
  assert.equal(blockedDayPick.activeContractOrderId, null);

  // 3. Nighttime order selection succeeds
  const nightPick = selectOrderContract(
    day1[1].id,
    null,
    day1,
    createEmptyPackedBoxes(),
    null,
    true
  );
  assert.equal(nightPick.ok, true);
  assert.equal(nightPick.activeContractOrderId, day1[1].id);

  // 4. Sleeping before finishing keeps the active contract intact across the rollover to next day
  const packed = packPotionIntoBox(
    day1[1],
    { ...createEmptyPotions(), [day1[1].potionId]: 1 },
    createEmptyPackedBoxes(),
    nightPick.activeContractOrderId
  );
  assert.equal(packed.ok, true);

  const nextDayState = createOrdersPreservingActiveContract(
    2,
    1,
    day1,
    nightPick.activeContractOrderId
  );
  assert.equal(nextDayState.activeContractOrderId, day1[1].id);
  const preserved = nextDayState.deliveries.find((d) => d.id === day1[1].id);
  assert.ok(preserved);
  assert.equal(preserved.orderNumber, day1[1].orderNumber);
  assert.equal(preserved.recipient, day1[1].recipient);
  assert.equal(preserved.delivered, false);
  const distinctNums = new Set(nextDayState.deliveries.map((d) => d.orderNumber));
  assert.equal(distinctNums.size, 3);

  // 5. Daytime HUD warns that the active contract is waiting for dusk
  const dayHudWithContract = getDeliveryHudStatus({
    activeContractOrderId: nextDayState.activeContractOrderId,
    deliveries: nextDayState.deliveries,
    ingredients: createEmptyIngredients(),
    craftedPotions: packed.craftedPotions,
    packedBoxes: packed.packedBoxes,
    hourFloat: START_HOUR,
  });
  assert.equal(dayHudWithContract.state, 3);
  assert.match(dayHudWithContract.stepLine, /anoitecer/i);

  // 6. Abandoning the active contract cancels it, unpacks any sealed box back to potion, and allows choosing another at night
  const abandoned = abandonActiveOrder(
    nextDayState.activeContractOrderId,
    nextDayState.deliveries,
    packed.craftedPotions,
    packed.packedBoxes,
    null
  );
  assert.equal(abandoned.ok, true);
  assert.equal(abandoned.activeContractOrderId, null);
  assert.equal(abandoned.refundedPotion, true);
  assert.equal(abandoned.packedBoxes[day1[1].townId], 0);
  assert.equal(abandoned.craftedPotions[day1[1].potionId], 1);

  const dayHudEmpty = getDeliveryHudStatus({
    activeContractOrderId: abandoned.activeContractOrderId,
    deliveries: nextDayState.deliveries,
    ingredients: createEmptyIngredients(),
    craftedPotions: abandoned.craftedPotions,
    packedBoxes: abandoned.packedBoxes,
    hourFloat: START_HOUR,
  });
  assert.equal(dayHudEmpty.state, 0);
  assert.equal(dayHudEmpty.contractLine, '');
  assert.equal(dayHudEmpty.stepLine, '');

  const pickAnotherAtNight = selectOrderContract(
    nextDayState.deliveries[0].id,
    abandoned.activeContractOrderId,
    nextDayState.deliveries,
    abandoned.packedBoxes,
    abandoned.droppedBoxTownId,
    true
  );
  assert.equal(pickAnotherAtNight.ok, true);
  assert.equal(pickAnotherAtNight.activeContractOrderId, nextDayState.deliveries[0].id);
});

test('stamina drains over ~12s sprinting, enforces reduced walk pace until 20-25% recovery, regens in ~5s, and is free on dragonfly', () => {
  const colliders: ReturnType<typeof createStaticColliders> = [];
  const body: PlayerBodyState = {
    x: 0,
    y: 0,
    z: 20,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };

  let stamina = 100;
  const dt = 0.05;

  // 1. After 6s of continuous sprinting, stamina should still be ~50% (not depleted early)
  for (let i = 0; i < 120; i++) {
    stamina = stepPlayerMovement(
      body,
      { forward: 1, strafe: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      dt,
      colliders,
      stamina
    ).stamina;
  }
  assert.ok(stamina > 45 && stamina < 55, `Expected ~50% stamina at 6s, got ${stamina}`);

  // 2. Completing 12s total continuous sprinting drains stamina to 0 and triggers exhaustion
  for (let i = 0; i < 120; i++) {
    stamina = stepPlayerMovement(
      body,
      { forward: 1, strafe: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      dt,
      colliders,
      stamina
    ).stamina;
  }
  assert.equal(stamina, 0);
  assert.equal(body.staminaExhausted, true);

  // 3. While exhausted (< 20-25%), holding sprint cannot drain stamina and speed drops below normal WALK_SPEED
  for (let i = 0; i < 10; i++) {
    stamina = stepPlayerMovement(
      body,
      { forward: 1, strafe: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      dt,
      colliders,
      stamina
    ).stamina;
  }
  const exhaustedSpeed = Math.hypot(body.vx, body.vz);
  assert.ok(stamina > 0 && stamina < STAMINA_RECOVERY_THRESHOLD);
  assert.equal(body.staminaExhausted, true);
  assert.ok(
    exhaustedSpeed <= EXHAUSTED_WALK_SPEED + 0.15 && exhaustedSpeed < WALK_SPEED - 0.5,
    `Expected reduced exhausted walk speed (~${EXHAUSTED_WALK_SPEED}), got ${exhaustedSpeed}`
  );

  // 4. Total ~5s of natural recovery from 0% brings stamina back to 100% and clears exhaustion
  for (let i = 0; i < 90; i++) {
    stamina = stepPlayerMovement(
      body,
      { forward: 0, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      dt,
      colliders,
      stamina
    ).stamina;
  }
  assert.equal(stamina, 100);
  assert.equal(body.staminaExhausted, false);

  // 5. Mounted dragonfly flight never consumes stamina even while holding sprint
  body.isMounted = true;
  body.y = 6;
  let flyStamina = 80;
  for (let i = 0; i < 20; i++) {
    flyStamina = stepPlayerMovement(
      body,
      { forward: 1, strafe: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      dt,
      colliders,
      flyStamina
    ).stamina;
  }
  assert.ok(flyStamina >= 80, `Dragonfly flight should not drain stamina, got ${flyStamina}`);
});

test('healing potion drink animation runs 0.8-1.0s before deducting potion charge and restoring health', () => {
  assert.ok(HEAL_ANIM_DURATION >= 0.8 && HEAL_ANIM_DURATION <= 1.0);
  assert.equal(canStartHealPotion(0, 50, 100, 0).reason, 'empty');
  assert.equal(canStartHealPotion(2, 100, 100, 0).reason, 'full');
  assert.equal(canStartHealPotion(2, 50, 100, 0.4).reason, 'active');
  assert.equal(canStartHealPotion(2, 50, 100, 0).ok, true);

  // Mid-animation: charge and health remain pending until drink completes
  const mid = stepHealingPotionAnim(HEAL_ANIM_DURATION, 0.45, 2, 50, 100);
  assert.equal(mid.completed, false);
  assert.ok(mid.nextTimer > 0);
  assert.equal(mid.nextPotions, 2);
  assert.equal(mid.nextHealth, 50);

  // End of animation: bottle disappears, charge deducts 1, and health heals by +40 (clamped)
  const done = stepHealingPotionAnim(mid.nextTimer, 0.5, 2, 50, 100);
  assert.equal(done.completed, true);
  assert.equal(done.nextTimer, 0);
  assert.equal(done.nextPotions, 1);
  assert.equal(done.nextHealth, 50 + HEAL_POTION_AMOUNT);
});

test('diegetic 3D potion shelf supports per-slot placement, specific bottle pickup, and capacity checks', () => {
  let slots = createEmptyShelfSlots();
  assert.equal(slots.length, SHELF_SLOT_COUNT);
  assert.equal(findFirstEmptyShelfSlot(slots), 0);

  let crafted = {
    ...createEmptyPotions(),
    elixir_orvalho: 2,
    tonico_nevoa: 1,
  };

  // Placing an Elixir into slot 4 moves 1 from backpack to slot 4
  const placed1 = placePotionInShelfSlot(4, 'elixir_orvalho', crafted, slots);
  assert.equal(placed1.ok, true);
  crafted = placed1.craftedPotions;
  slots = placed1.shelfSlots;
  assert.equal(slots[4], 'elixir_orvalho');
  assert.equal(crafted.elixir_orvalho, 1);

  // Placing another potion onto occupied slot 4 is rejected
  const blockedOverlap = placePotionInShelfSlot(4, 'tonico_nevoa', crafted, slots);
  assert.equal(blockedOverlap.ok, false);
  assert.equal(slots[4], 'elixir_orvalho');
  assert.equal(crafted.tonico_nevoa, 1);

  // Placing Tônico de Névoa into slot 9 succeeds and updates aggregate shelf count
  const placed2 = placePotionInShelfSlot(9, 'tonico_nevoa', crafted, slots);
  assert.equal(placed2.ok, true);
  crafted = placed2.craftedPotions;
  slots = placed2.shelfSlots;
  assert.deepEqual(countShelfPotions(slots), {
    elixir_orvalho: 1,
    tonico_nevoa: 1,
    essencia_cinzas: 0,
  });

  // Taking specifically from slot 9 returns Tônico de Névoa and empties only slot 9
  const taken2 = takePotionFromShelfSlot(9, crafted, slots);
  assert.equal(taken2.ok, true);
  assert.equal(taken2.potionId, 'tonico_nevoa');
  crafted = taken2.craftedPotions;
  slots = taken2.shelfSlots;
  assert.equal(slots[9], null);
  assert.equal(slots[4], 'elixir_orvalho');
  assert.equal(crafted.tonico_nevoa, 1);

  // Taking from an empty slot fails cleanly
  const takenEmpty = takePotionFromShelfSlot(9, crafted, slots);
  assert.equal(takenEmpty.ok, false);
  assert.equal(takenEmpty.potionId, null);

  // Full shelf returns -1 for findFirstEmptyShelfSlot
  const fullSlots = Array.from({ length: SHELF_SLOT_COUNT }, () => 'essencia_cinzas' as const);
  assert.equal(findFirstEmptyShelfSlot(fullSlots), -1);
});

test('3D cauldron evaluateCauldronMix handles up to 3 ingredients, rare catalyst bonus, and spoiled state', () => {
  assert.equal(MAX_CAULDRON_INGREDIENTS, 3);
  assert.equal(evaluateCauldronMix([]).state, 'empty');

  const step1 = evaluateCauldronMix(['flor_orvalho']);
  assert.equal(step1.state, 'brewing');
  assert.equal(step1.craftResult, null);

  const ready2 = evaluateCauldronMix(['flor_orvalho', 'cogumelo_vidro']);
  assert.equal(ready2.state, 'ready');
  assert.equal(ready2.craftResult?.potionId, 'elixir_orvalho');
  assert.equal(ready2.bonusExtraBottle, false);

  const readyOil = evaluateCauldronMix(['oleo_luminoso', 'resina']);
  assert.equal(readyOil.state, 'ready');
  assert.equal(readyOil.craftResult?.kind, 'lantern_oil');

  const readyHeal = evaluateCauldronMix(['resina', 'folha_cinza']);
  assert.equal(readyHeal.state, 'ready');
  assert.equal(readyHeal.craftResult?.kind, 'field_tonic');
  assert.ok((readyHeal.craftResult?.healthPotionGain ?? 0) >= 1);

  // Adding a 3rd rare catalyst upgrades a valid 2-ingredient order recipe into a 2x bonus brew
  const bonus3 = evaluateCauldronMix(['flor_orvalho', 'cogumelo_vidro', 'esporo_dourado']);
  assert.equal(bonus3.state, 'ready');
  assert.equal(bonus3.craftResult?.potionId, 'elixir_orvalho');
  assert.equal(bonus3.bonusExtraBottle, true);

  // Adding a mismatched 3rd ingredient spoils the brew (must be emptied with [F])
  const spoiled3 = evaluateCauldronMix(['flor_orvalho', 'cogumelo_vidro', 'folha_cinza']);
  assert.equal(spoiled3.state, 'spoiled');
  assert.equal(spoiled3.craftResult, null);
});

test('Barril de Óleo cargo is sold across all 3 towns and blocks duplicate carrying until unloaded', () => {
  assert.equal(MAX_CABIN_OIL_CHARGES, 10);
  const upgrades = createInitialUpgrades();
  const consumables = createInitialConsumables();

  for (const shopId of ['lantern_atelier', 'flask_cork_shop', 'travel_apothecary'] as const) {
    const hasOffer = SHOP_CATALOG[shopId].offers.some((o) => o.id === 'oil_barrel_cargo');
    assert.equal(hasOffer, true, `${shopId} should sell Barril de Óleo`);

    const bought = purchaseShopOffer(shopId, 'oil_barrel_cargo', 100, upgrades, consumables, {
      carryingPurchasedOilBarrel: false,
    });
    assert.equal(bought.ok, true);
    assert.equal(bought.purchasedOilBarrel, true);
    assert.equal(bought.barkCoins, 100 - OIL_BARREL_CARGO_COST);

    const blockedDup = purchaseShopOffer(shopId, 'oil_barrel_cargo', 100, upgrades, consumables, {
      carryingPurchasedOilBarrel: true,
    });
    assert.equal(blockedDup.ok, false);
  }
});

test('backpack vertical placement uses exact downward raycast and highest footprint surface with safety clearance', () => {
  // Safety margin stays within +0.03..+0.05 units above groundY
  assert.ok(BACKPACK_GROUND_CLEARANCE >= 0.03 && BACKPACK_GROUND_CLEARANCE <= 0.05);

  // Sample offsets cover center + rotated perimeter corners/edges
  const offsets0 = getBackpackBaseSampleOffsets(0);
  assert.equal(offsets0.length, 9);
  assert.deepEqual(offsets0[0], { dx: 0, dz: 0 });
  assert.ok(Math.abs(offsets0[1].dx + BACKPACK_BASE_HALF_WIDTH) < 1e-6);
  assert.ok(Math.abs(offsets0[1].dz + BACKPACK_BASE_BACK_EXTENT) < 1e-6);
  assert.ok(Math.abs(offsets0[4].dx - BACKPACK_BASE_HALF_WIDTH) < 1e-6);
  assert.ok(Math.abs(offsets0[4].dz - BACKPACK_BASE_FRONT_EXTENT) < 1e-6);

  // At 90 deg rotation, local X maps to world -Z and local Z maps to world +X
  const offsets90 = getBackpackBaseSampleOffsets(Math.PI / 2);
  assert.ok(Math.abs(offsets90[4].dx - BACKPACK_BASE_FRONT_EXTENT) < 1e-5);
  assert.ok(Math.abs(offsets90[4].dz + BACKPACK_BASE_HALF_WIDTH) < 1e-5);

  // Picks highest valid ground sample across irregular/sloped terrain, falling back if empty
  assert.equal(resolveBackpackSurfaceY([0.1, 0.28, 0.14, -0.05], 0), 0.28);
  assert.equal(resolveBackpackSurfaceY([Number.NaN], 0.2), 0.2);
  assert.equal(resolveBackpackSurfaceY([], 0.15), 0.15);

  // Simulate cabin floor (top at y=0.20) + sloped forest ramp (rising +0.35m under one corner)
  const cabinFloor = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.08, 7.2),
    new THREE.MeshBasicMaterial()
  );
  cabinFloor.position.set(0, 0.16, 0);

  const slopedTerrainGeo = new THREE.PlaneGeometry(6, 6, 1, 1);
  slopedTerrainGeo.rotateX(-Math.PI / 2);
  const posAttr = slopedTerrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const lx = posAttr.getX(i);
    const lz = posAttr.getZ(i);
    posAttr.setY(i, 1.0 + lx * 0.35 + lz * 0.2);
  }
  const slopedMesh = new THREE.Mesh(slopedTerrainGeo, new THREE.MeshBasicMaterial());
  slopedMesh.position.set(20, 0, 20);

  cabinFloor.updateMatrixWorld(true);
  slopedMesh.updateMatrixWorld(true);

  const raycaster = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);

  const sampleSurface = (cx: number, cz: number, yaw: number, targets: THREE.Object3D[]) => {
    const ys: number[] = [];
    for (const off of getBackpackBaseSampleOffsets(yaw)) {
      raycaster.set(new THREE.Vector3(cx + off.dx, 6, cz + off.dz), down);
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) ys.push(hits[0].point.y);
    }
    return resolveBackpackSurfaceY(ys, 0);
  };

  // Inside cabin: player body.y is 0.0, but real floor top is 0.20 -> backpack base rests at 0.20 + clearance
  const cabinGroundY = sampleSurface(0.2, -1.1, Math.PI, [cabinFloor]);
  assert.ok(Math.abs(cabinGroundY - 0.2) < 1e-4);
  assert.ok(cabinGroundY + BACKPACK_GROUND_CLEARANCE > 0.2);

  // On sloped forest ground: highest corner under base determines level height so no edge clips
  const slopeCenterGroundY = 1.0;
  const slopeMaxGroundY = sampleSurface(20, 20, 0.4, [slopedMesh]);
  assert.ok(slopeMaxGroundY > slopeCenterGroundY + 0.08);
  assert.ok(slopeMaxGroundY + BACKPACK_GROUND_CLEARANCE > slopeMaxGroundY);

  cabinFloor.geometry.dispose();
  (cabinFloor.material as THREE.Material).dispose();
  slopedTerrainGeo.dispose();
  (slopedMesh.material as THREE.Material).dispose();
});

test('enlarged backpack grid spaces slots cleanly without hitbox overlap and steps back rows higher', () => {
  assert.equal(computeBackpackSlotLayout(0).length, 0);

  // Full 16-item inventory uses a crisp 4x4 tiered grid inside 0.76m x 0.52m cavity
  const full = computeBackpackSlotLayout(16);
  assert.equal(full.length, 16);
  assert.equal(full[0].rows, 4);

  // Adjacent slots in the same row have generous horizontal separation (>= 0.18m, wider than 0.145m hitbox)
  const colGap = full[1].x - full[0].x;
  assert.ok(colGap >= 0.18, `Expected horizontal slot gap >= 0.18m, got ${colGap}`);

  // Adjacent rows have clear depth separation (>= 0.125m, deeper than 0.115m hitbox)
  const rowGap = full[4].z - full[0].z;
  assert.ok(rowGap >= 0.125, `Expected depth row gap >= 0.125m, got ${rowGap}`);

  // Back rows step upward in Y relative to front rows so front items never occlude rear items
  assert.ok(full[0].y > full[4].y && full[4].y > full[8].y && full[8].y > full[12].y);
  assert.equal(full[12].y, 0);

  // Every slot stays comfortably inside the 0.76m x 0.52m interior floor
  for (const slot of full) {
    assert.ok(Math.abs(slot.x) <= 0.31);
    assert.ok(Math.abs(slot.z) <= 0.21);
  }
});

test('footstep surface detection distinguishes cabin wood, pier/bridges, paved roads, and forest grass', () => {
  // Cabin interior & front porch
  assert.equal(detectFootstepSurface(0.2, -0.3), 'wood');
  assert.equal(detectFootstepSurface(0, 4.4), 'wood');
  // Wooden pier & narrow ravine bridges
  assert.equal(detectFootstepSurface(PIER_CENTER.x, PIER_CENTER.z), 'wood');
  assert.equal(detectFootstepSurface(NARROW_BRIDGES[0].x, NARROW_BRIDGES[0].z), 'wood');
  // Forest grass off-road
  assert.equal(detectFootstepSurface(-18, 22), 'grass');
  assert.equal(detectFootstepSurface(45, 72), 'grass');
  // Cobblestone path & town square
  assert.equal(detectFootstepSurface(0, 24), 'stone');
  assert.equal(detectFootstepSurface(TOWN_A.x, TOWN_A.z), 'stone');
});

test('procedural night ambience profile scales cricket bed, wind, and nocturnal event rate across day/night and indoors/outdoors', () => {
  const dayOutdoors = computeNightAmbienceProfile(0, true);
  assert.equal(dayOutdoors.cricketBedGain, 0);
  assert.equal(dayOutdoors.nightEventRate, 0);

  const nightOutdoors = computeNightAmbienceProfile(1, true);
  const nightIndoors = computeNightAmbienceProfile(1, false);
  assert.ok(nightOutdoors.cricketBedGain > 0.01);
  assert.ok(nightOutdoors.windGain > nightIndoors.windGain);
  assert.ok(nightOutdoors.cricketBedGain > nightIndoors.cricketBedGain);
  assert.ok(nightOutdoors.nightEventRate > nightIndoors.nightEventRate);

  // Headless Node safety: audio triggers must be safe no-ops without AudioContext
  const audio = new GameAudio();
  audio.playFootstep('wood', 1.0);
  audio.playFootstep('grass', 1.1);
  audio.playFootstep('stone', 1.2);
  audio.playNightCricketChirp();
  audio.playNightOwlHoot();
  audio.playNightLeafRustle();
  audio.playCabinWoodCreak();
  audio.updateAmbience(0.5, 0.9, true);
  audio.dispose();
});

test('crossroads signpost unscrambles near lit lantern (faster/further in strong mode) and re-scrambles when away or lantern off', () => {
  const realText = '<- CLARABOIA COGUM.';

  // Far away or lantern off -> scrambled
  const offClose = computeSignLanternRevealTarget(2.0, 'off', 1.5);
  assert.equal(offClose.targetReveal, 0);
  const strongFar = computeSignLanternRevealTarget(18.0, 'strong', 28);
  assert.equal(strongFar.targetReveal, 0);
  assert.notEqual(scrambleSignText(realText, 4, 0), realText);

  // Strong lantern vs low lantern: strong reaches further (7.5m) and reveals faster in range (5.0m)
  const strongFarReach = computeSignLanternRevealTarget(7.5, 'strong', 28);
  const lowFarReach = computeSignLanternRevealTarget(7.5, 'low', 12.5);
  assert.ok(strongFarReach.targetReveal > 0);
  assert.equal(lowFarReach.targetReveal, 0);

  const strongMid = computeSignLanternRevealTarget(5.0, 'strong', 28);
  const lowMid = computeSignLanternRevealTarget(5.0, 'low', 12.5);
  assert.ok(strongMid.targetReveal > lowMid.targetReveal);
  assert.ok(strongMid.revealSpeed > lowMid.revealSpeed);

  // Ember only gives faint glimpse up close
  const emberClose = computeSignLanternRevealTarget(1.2, 'ember', 4.8);
  assert.ok(emberClose.targetReveal > 0 && emberClose.targetReveal <= 0.35);

  // Gradual reveal under strong lantern close up -> exact readable text
  const strongClose = computeSignLanternRevealTarget(3.5, 'strong', 28);
  assert.equal(strongClose.targetReveal, 1);
  let reveal = 0;
  for (let i = 0; i < 6; i++) {
    reveal = stepSignRevealProgress(reveal, strongClose.targetReveal, 0.1, strongClose.revealSpeed);
  }
  assert.equal(reveal, 1);
  assert.equal(scrambleSignText(realText, 12, reveal), realText);

  // Turning lantern off ([F]) or walking away scrambles back down to 0
  for (let i = 0; i < 10; i++) {
    reveal = stepSignRevealProgress(reveal, offClose.targetReveal, 0.08, offClose.revealSpeed);
  }
  assert.equal(reveal, 0);
  assert.notEqual(scrambleSignText(realText, 12, reveal), realText);
});

test('central cabin light exclusively lights cabin interior at night while allowing daytime sunlight', () => {
  const nightAtmo = computeAtmosphere(23.0);
  const insideNight = computeCabinLightingProfile(
    true,
    nightAtmo.sunIntensity,
    nightAtmo.hemiIntensity,
    0
  );
  assert.ok(insideNight.cabinLampIntensity >= 2.2 && insideNight.cabinLampIntensity <= 3.0);
  assert.equal(insideNight.sunIntensity, 0);
  assert.equal(insideNight.hemiIntensity, 0);
  assert.equal(insideNight.allowExteriorWorldLights, false);

  const insideNightLampOff = computeCabinLightingProfile(
    true,
    nightAtmo.sunIntensity,
    nightAtmo.hemiIntensity,
    0,
    false
  );
  assert.equal(insideNightLampOff.cabinLampIntensity, 0);
  assert.equal(insideNightLampOff.allowExteriorWorldLights, false);

  const dayAtmo = computeAtmosphere(13.5);
  const insideDay = computeCabinLightingProfile(
    true,
    dayAtmo.sunIntensity,
    dayAtmo.hemiIntensity,
    0
  );
  assert.ok(insideDay.cabinLampIntensity >= 2.2 && insideDay.cabinLampIntensity <= 3.0);
  assert.ok(insideDay.sunIntensity > 0);
  assert.ok(insideDay.hemiIntensity > 0);
  assert.equal(insideDay.allowExteriorWorldLights, false);

  const outsideNight = computeCabinLightingProfile(
    false,
    nightAtmo.sunIntensity,
    nightAtmo.hemiIntensity,
    0
  );
  assert.equal(outsideNight.allowExteriorWorldLights, true);
});

test('celestial Sun and Moon positions track 24h cycle accurately across day and night', () => {
  const noon = computeCelestialSkyPositions(12.0, 122);
  assert.equal(noon.sunVisible, true);
  assert.equal(noon.moonVisible, false);
  assert.ok(noon.sunPos.y > 90);
  assert.ok(noon.sunlightFactor > 0.9);

  const midnight = computeCelestialSkyPositions(0.0, 122);
  assert.equal(midnight.sunVisible, false);
  assert.equal(midnight.moonVisible, true);
  assert.ok(midnight.moonPos.y > 90);
  assert.equal(midnight.sunlightFactor, 0);
});

test('cauldron mural starts with all ? and black item silhouettes and unlocks progressively', () => {
  assert.equal(CAULDRON_RECIPE_BOOK.length, 11);
  for (const entry of CAULDRON_RECIPE_BOOK) {
    assert.ok(RECIPE_RESULT_SPRITES[entry.id], `Missing sprite for recipe ${entry.id}`);
  }

  // Initial state: zero ingredients and zero recipes discovered
  const emptyEntries = getRecipePosterEntries(new Set<IngredientId>(), new Set<RecipeId>());
  assert.equal(emptyEntries.length, 11);
  for (const row of emptyEntries) {
    assert.equal(row.ingADiscovered, false);
    assert.equal(row.ingBDiscovered, false);
    assert.equal(row.recipeDiscovered, false);
    assert.equal(row.label, '???');
    assert.equal(row.name, '???');
  }

  // Collecting animal items reveals only those item icons while keeping uncollected items/recipes hidden
  const afterPickup = getRecipePosterEntries(
    new Set<IngredientId>(['oleo_luminoso', 'flor_orvalho']),
    new Set<RecipeId>()
  );
  const brasaRow = afterPickup.find((e) => e.id === 'oleo_brasa')!;
  assert.equal(brasaRow.ingADiscovered, true);
  assert.equal(brasaRow.ingBDiscovered, true);
  assert.equal(brasaRow.recipeDiscovered, false);
  assert.equal(brasaRow.label, '???');

  const solarRow = afterPickup.find((e) => e.id === 'oleo_solar')!;
  assert.equal(solarRow.ingADiscovered, true);
  assert.equal(solarRow.ingBDiscovered, false);
  assert.equal(solarRow.recipeDiscovered, false);

  // Crafting a recipe unlocks its result icon and name on the mural
  const afterCraft = getRecipePosterEntries(
    new Set<IngredientId>(['oleo_luminoso', 'flor_orvalho']),
    new Set<RecipeId>(['oleo_brasa'])
  );
  const brasaUnlocked = afterCraft.find((e) => e.id === 'oleo_brasa')!;
  assert.equal(brasaUnlocked.recipeDiscovered, true);
  assert.equal(brasaUnlocked.label, 'OLEO BRASA');
});

test('animal-dropped ingredients craft distinct lantern oil and field survival recipes', () => {
  const brasa = evaluateCauldronMix(['oleo_luminoso', 'flor_orvalho']);
  assert.equal(brasa.state, 'ready');
  assert.equal(brasa.craftResult?.recipeId, 'oleo_brasa');
  assert.equal(brasa.craftResult?.kind, 'lantern_oil');
  assert.ok((brasa.craftResult?.healthGain ?? 0) > 0);

  const cristal = evaluateCauldronMix(['oleo_luminoso', 'cogumelo_vidro']);
  assert.equal(cristal.state, 'ready');
  assert.equal(cristal.craftResult?.recipeId, 'oleo_cristalino');
  assert.equal(cristal.craftResult?.fairySweetGain, 1);

  const penas = evaluateCauldronMix(['oleo_luminoso', 'folha_cinza']);
  assert.equal(penas.state, 'ready');
  assert.equal(penas.craftResult?.recipeId, 'oleo_cinzas');
  assert.equal(penas.craftResult?.sprintTonicGain, 1);

  const cura = evaluateCauldronMix(['resina', 'flor_orvalho']);
  assert.equal(cura.state, 'ready');
  assert.equal(cura.craftResult?.recipeId, 'cura_campestre');
  assert.equal(cura.craftResult?.healthPotionGain, 1);
  assert.ok((cura.craftResult?.healthGain ?? 0) > 0);

  const suspiro = evaluateCauldronMix(['resina', 'cogumelo_vidro']);
  assert.equal(suspiro.state, 'ready');
  assert.equal(suspiro.craftResult?.recipeId, 'frasco_suspiro');
  assert.equal(suspiro.craftResult?.soundFlaskGain, 1);

  const veloz = evaluateCauldronMix(['resina', 'folha_cinza']);
  assert.equal(veloz.state, 'ready');
  assert.equal(veloz.craftResult?.recipeId, 'tonico_agilidade');
  assert.equal(veloz.craftResult?.sprintTonicGain, 1);
});

test('first-delivery tutorial guides steps 1-10 from study kit pickup until first delivery completion', () => {
  const deliveries = createOrdersForDay(1, 1);
  const firstOrder = deliveries[0]; // elixir_orvalho -> flor_orvalho + cogumelo_vidro
  const baseState = {
    completedDeliveriesCount: 0,
    deliveries,
    activeContractOrderId: null as string | null,
    hourFloat: 13.5,
    hasBestiaryKit: true,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    shelfPotions: createEmptyPotions(),
    packedBoxes: createEmptyPackedBoxes(),
    cauldronIngredients: [] as IngredientId[],
    packingBenchPotionId: null as typeof firstOrder.potionId | null,
    equippedIngredientId: null as IngredientId | null,
    equippedPotionId: null as typeof firstOrder.potionId | null,
    holdingEmptyFlask: false,
    isCarryingBox: false,
    isMounted: false,
  };

  // Step 1: Afternoon before picking up Polaroid camera & Bestiary on study desk
  const s1Study = getFirstDeliveryTutorialStep({
    ...baseState,
    hasBestiaryKit: false,
  })!;
  assert.equal(s1Study.stepNumber, 1);
  assert.equal(s1Study.totalSteps, 10);
  assert.equal(s1Study.id, 'collect_study_kit');
  assert.ok(s1Study.instruction.includes('Câmera') && s1Study.instruction.includes('Bestiário'));

  // Step 2: Afternoon after picking up study kit, before sleeping
  const s2Wait = getFirstDeliveryTutorialStep(baseState)!;
  assert.equal(s2Wait.stepNumber, 2);
  assert.equal(s2Wait.totalSteps, 10);
  assert.equal(s2Wait.id, 'wait_night');

  // Step 3: Nightfall without contract
  const s3Order = getFirstDeliveryTutorialStep({ ...baseState, hourFloat: 19.2 })!;
  assert.equal(s3Order.stepNumber, 3);
  assert.equal(s3Order.id, 'pick_order');

  // Step 4a: Contract chosen, missing ingredients
  const s4Gather = getFirstDeliveryTutorialStep({
    ...baseState,
    hourFloat: 19.2,
    activeContractOrderId: firstOrder.id,
  })!;
  assert.equal(s4Gather.stepNumber, 4);
  assert.equal(s4Gather.id, 'gather_ingredients');

  // Step 4b: Both ingredients gathered, brew in cauldron
  const ingBoth = {
    ...createEmptyIngredients(),
    flor_orvalho: 1,
    cogumelo_vidro: 1,
  };
  const s4Brew = getFirstDeliveryTutorialStep({
    ...baseState,
    hourFloat: 19.2,
    activeContractOrderId: firstOrder.id,
    ingredients: ingBoth,
  })!;
  assert.equal(s4Brew.stepNumber, 4);
  assert.equal(s4Brew.id, 'brew_ingredients');

  // Step 5: Cauldron ready -> bottle with empty flask
  const s5Bottle = getFirstDeliveryTutorialStep({
    ...baseState,
    hourFloat: 19.2,
    activeContractOrderId: firstOrder.id,
    cauldronIngredients: ['flor_orvalho', 'cogumelo_vidro'],
  })!;
  assert.equal(s5Bottle.stepNumber, 5);
  assert.equal(s5Bottle.id, 'bottle_potion');

  // Step 6: Potion bottled -> pack and seal at packing bench
  const s6Pack = getFirstDeliveryTutorialStep({
    ...baseState,
    hourFloat: 19.2,
    activeContractOrderId: firstOrder.id,
    craftedPotions: { ...createEmptyPotions(), elixir_orvalho: 1 },
    equippedPotionId: 'elixir_orvalho',
  })!;
  assert.equal(s6Pack.stepNumber, 6);
  assert.equal(s6Pack.id, 'pack_potion');

  // Step 7: Box sealed -> mount dragonfly
  const s7Mount = getFirstDeliveryTutorialStep({
    ...baseState,
    hourFloat: 19.2,
    activeContractOrderId: firstOrder.id,
    packedBoxes: { ...createEmptyPackedBoxes(), [firstOrder.townId]: 1 },
    isCarryingBox: true,
    isMounted: false,
  })!;
  assert.equal(s7Mount.stepNumber, 7);
  assert.equal(s7Mount.id, 'mount_dragonfly');

  // Step 8: Mounted with box -> fly and deliver
  const s8Deliver = getFirstDeliveryTutorialStep({
    ...baseState,
    hourFloat: 19.2,
    activeContractOrderId: firstOrder.id,
    packedBoxes: { ...createEmptyPackedBoxes(), [firstOrder.townId]: 1 },
    isCarryingBox: true,
    isMounted: true,
  })!;
  assert.equal(s8Deliver.stepNumber, 8);
  assert.equal(s8Deliver.id, 'deliver_order');

  // Step 9: Completed first delivery -> return safely to cabin
  const s9Return = getFirstDeliveryTutorialStep({
    ...baseState,
    completedDeliveriesCount: 1,
    hourFloat: 20.0,
    playerX: -98,
    playerZ: 24,
  })!;
  assert.equal(s9Return.stepNumber, 9);
  assert.equal(s9Return.totalSteps, 10);
  assert.equal(s9Return.id, 'return_cabin');
  assert.equal(s9Return.instruction, 'Volte em segurança para a cabana.');

  // Step 10: Back inside cabin -> sleep in bed to finish the day
  const s10Sleep = getFirstDeliveryTutorialStep({
    ...baseState,
    completedDeliveriesCount: 1,
    hourFloat: 20.4,
    playerX: 0,
    playerZ: 0,
    isMounted: false,
  })!;
  assert.equal(s10Sleep.stepNumber, 10);
  assert.equal(s10Sleep.totalSteps, 10);
  assert.equal(s10Sleep.id, 'sleep_finish_day');
  assert.equal(s10Sleep.instruction, 'Durma na Cama [E] para encerrar o dia.');
  assert.equal(TUTORIAL_COMPLETION_COIN_REWARD, 20);

  // After sleeping and completing tutorial -> tutorial disappears
  const done = getFirstDeliveryTutorialStep({
    ...baseState,
    completedDeliveriesCount: 1,
    tutorialCompleted: true,
    hourFloat: 13.5,
  });
  assert.equal(done, null);
});

test('every map habitat zone spawns >= 4 animals strictly locked to its icon species, while forest ambient spawns stay outside icon zones in lower density', () => {
  let seed = 313;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const obstacles = [
    { x: 18, z: 22, radius: 1.0 },
    { x: -98, z: 24, radius: 1.1 },
    { x: -242, z: 138, radius: 1.2 },
    { x: -268, z: 306, radius: 1.1 },
    { x: 185, z: 54, radius: 1.0 },
    { x: 294, z: 306, radius: 1.1 },
    { x: 68, z: 168, radius: 1.2 },
    { x: 60, z: 175, radius: 1.0 },
    { x: 76, z: 174, radius: 1.05 },
    { x: 72, z: 158, radius: 1.1 },
    { x: -62, z: 288, radius: 1.1 },
    { x: -54, z: 294, radius: 1.0 },
    { x: -70, z: 284, radius: 1.15 },
    { x: -58, z: 279, radius: 1.05 },
  ];
  const placements = generateForestFaunaPlacements(obstacles, rng);

  // 1. Marked icon zones: >= 4 specimens, 100% locked to zone.species, never mixed with other species
  for (const zone of FAUNA_HABITAT_ZONES) {
    const zoneAnimals = placements.filter((p) => p.zoneId === zone.id);
    assert.ok(
      zoneAnimals.length >= 4,
      `Zone ${zone.id} (${zone.habitatName}) must spawn >= 4 animals, got ${zoneAnimals.length}`
    );

    const speciesSet = new Set(zoneAnimals.map((p) => p.species));
    assert.equal(
      speciesSet.size,
      1,
      `Zone ${zone.id} must spawn ONLY 1 species (${zone.species}), found ${Array.from(speciesSet).join(', ')}`
    );
    assert.equal(zoneAnimals[0].species, zone.species);

    const raritySet = new Set(zoneAnimals.map((p) => p.rarity));
    assert.ok(
      raritySet.size >= 2,
      `Zone ${zone.id} should include mild color/rarity variety within the same species`
    );

    // Ensure NO foreign species from outside intruded inside this zone's radius
    const intruders = placements.filter(
      (p) =>
        p.species !== zone.species &&
        Math.hypot(p.x - zone.wx, p.z - zone.wz) < zone.radius + 12
    );
    assert.equal(
      intruders.length,
      0,
      `Zone ${zone.id} had foreign species intruding: ${intruders.map((i) => i.species).join(', ')}`
    );

    for (const p of zoneAnimals) {
      const distToIcon = Math.hypot(p.x - zone.wx, p.z - zone.wz);
      assert.ok(
        distToIcon <= zone.radius + 20,
        `Zone animal ${p.id} spawned too far from map marker (${distToIcon.toFixed(1)}m)`
      );
      for (const ob of obstacles) {
        assert.ok(Math.hypot(p.x - ob.x, p.z - ob.z) >= ob.radius + 1.8);
      }
      if (p.species === 'owl' || p.species === 'squirrel') {
        assert.ok(p.anchorTree, `Expected ${p.id} near trees to carry anchorTree`);
      }
    }
  }

  // 2. Outside icon zones: all 8 species appear in lower per-species count than marked zones
  const ambientAnimals = placements.filter((p) => !p.zoneId);
  const ambientSpecies = new Set(ambientAnimals.map((p) => p.species));
  assert.equal(ambientSpecies.size, 8, 'All 8 species should roam outside marked zones');
  for (const sp of ambientSpecies) {
    const ambCount = ambientAnimals.filter((p) => p.species === sp).length;
    const zoneCount = placements.filter((p) => p.zoneId && p.species === sp).length;
    assert.ok(
      ambCount < zoneCount,
      `Ambient forest count for ${sp} (${ambCount}) must be smaller than marked zone count (${zoneCount})`
    );
  }
});

test('squirrels cycle smoothly between ground foraging, climbing tree trunks, perching, and descending back down', () => {
  const flatGround = () => 1.0;
  const tree = { x: 10, z: 10, trunkRadius: 0.45, climbHeight: 3.0 };

  // Ground foraging (u ~ 0.14 -> phase = 2.0s)
  const groundPose = computeSquirrelClimbPose(13, 10, 2.2, 2.0, tree, flatGround);
  assert.equal(groundPose.climbing, false);
  assert.equal(groundPose.perched, false);
  assert.equal(groundPose.y, 1.0);

  // Mid-climb up trunk (u = 0.50 -> phase = 7.0s)
  const climbUpPose = computeSquirrelClimbPose(13, 10, 2.2, 7.0, tree, flatGround);
  assert.equal(climbUpPose.climbing, true);
  assert.ok(climbUpPose.y > 1.5 && climbUpPose.y < 4.0);
  assert.ok(climbUpPose.bodyPitch < -0.8);
  assert.ok(Math.hypot(climbUpPose.x - tree.x, climbUpPose.z - tree.z) >= tree.trunkRadius + 0.1);

  // Perched on upper trunk/canopy (u = 0.65 -> phase = 9.1s)
  const perchedPose = computeSquirrelClimbPose(13, 10, 2.2, 9.1, tree, flatGround);
  assert.equal(perchedPose.perched, true);
  assert.equal(perchedPose.y, 4.0);

  // Descending trunk (u = 0.82 -> phase = 11.48s)
  const climbDownPose = computeSquirrelClimbPose(13, 10, 2.2, 11.48, tree, flatGround);
  assert.equal(climbDownPose.climbing, true);
  assert.ok(climbDownPose.bodyPitch > 0.8);
  assert.ok(climbDownPose.y > 1.0 && climbDownPose.y < 4.0);
});

test('captured zone animals despawn cleanly and respawn either via timer or when player leaves and returns to the area', () => {
  const zone = FAUNA_HABITAT_ZONES[1];
  const critters = [0, 1, 2, 3, 4].map((i) => ({
    id: `c-${i}`,
    zoneId: zone.id,
    homeX: zone.wx + i * 3,
    homeZ: zone.wz,
    cooldown: 0,
    captured: false,
    group: { visible: true },
  }));

  // Capture all 5 while inside the zone
  for (const c of critters) {
    c.captured = true;
    c.cooldown = 32;
    c.group.visible = false;
  }

  // Stepping inside zone caps all-cleared cooldown <= 14s and keeps captured critters hidden
  stepFaunaRespawns(critters, zone.wx, zone.wz, 1);
  assert.ok(critters.every((c) => c.captured && !c.group.visible && c.cooldown <= 13.5));

  // Stepping outside the zone (> radius + 42m) triggers immediate area respawn for return visits
  stepFaunaRespawns(critters, zone.wx + zone.radius + 55, zone.wz, 0.1);
  assert.ok(critters.every((c) => !c.captured && c.group.visible && c.cooldown === 0));

  // Single capture inside zone also respawns naturally when cooldown expires
  critters[0].captured = true;
  critters[0].cooldown = 5;
  critters[0].group.visible = false;
  stepFaunaRespawns(critters, zone.wx, zone.wz, 6);
  assert.equal(critters[0].captured, false);
  assert.equal(critters[0].group.visible, true);
});

test('difficulty presets scale day/night cycle speed and night monster aggressiveness monotonically', () => {
  assert.deepEqual(DIFFICULTY_ORDER, ['easy', 'normal', 'hard']);
  assert.equal(isValidDifficultyId('easy'), true);
  assert.equal(isValidDifficultyId('normal'), true);
  assert.equal(isValidDifficultyId('hard'), true);
  assert.equal(isValidDifficultyId('invalid'), false);

  const easy = DIFFICULTY_PROFILES.easy;
  const normal = DIFFICULTY_PROFILES.normal;
  const hard = DIFFICULTY_PROFILES.hard;

  // Day/night cycle speed increases from easy -> normal -> hard
  const easyStep = advanceGameHour(14.0, 100, GAME_HOURS_PER_SECOND * easy.cycleSpeedMult);
  const normalStep = advanceGameHour(14.0, 100, GAME_HOURS_PER_SECOND * normal.cycleSpeedMult);
  const hardStep = advanceGameHour(14.0, 100, GAME_HOURS_PER_SECOND * hard.cycleSpeedMult);
  assert.ok(easyStep.hourFloat < normalStep.hourFloat && normalStep.hourFloat < hardStep.hourFloat);

  // Monster speed increases & reaction time tightens from easy -> normal -> hard
  const easySpeed = getMonsterSpeedMultiplier(0.6, 4, easy.monsterSpeedMult);
  const normalSpeed = getMonsterSpeedMultiplier(0.6, 4, normal.monsterSpeedMult);
  const hardSpeed = getMonsterSpeedMultiplier(0.6, 4, hard.monsterSpeedMult);
  assert.ok(easySpeed < normalSpeed && normalSpeed < hardSpeed);

  const easyReact = getReactionTimeMultiplier(4, easy.monsterReactionMult);
  const normalReact = getReactionTimeMultiplier(4, normal.monsterReactionMult);
  const hardReact = getReactionTimeMultiplier(4, hard.monsterReactionMult);
  assert.ok(easyReact > normalReact && normalReact > hardReact);

  // Pull damage scales cleanly with difficulty damageMult
  const makePuller = () => {
    const m = createMonsterSimState('sp-diff', 'shadow_puller', 0, 1);
    m.state = 'pulling';
    m.pullDirX = 1;
    m.pullDirZ = 0;
    return m;
  };
  const easyPullEv = stepMonsterAI(
    makePuller(),
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: easySpeed, damageMult: easy.monsterDamageMult },
    0.5
  );
  const hardPullEv = stepMonsterAI(
    makePuller(),
    { x: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, lookDelta: 0, lanternState: 'low', isMounted: false, inCabin: false, speedMult: hardSpeed, damageMult: hard.monsterDamageMult },
    0.5
  );
  assert.ok((easyPullEv.pullDamage ?? 0) < (hardPullEv.pullDamage ?? 0));

  // Encounter density shifts higher on hard than easy for Entrega 3+
  let seed = 4242;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let easyTotal = 0;
  let hardTotal = 0;
  for (let i = 0; i < 120; i++) {
    easyTotal += rollSingleTripEncounterCount(4, rng, easy.monsterEncounterAggro);
    hardTotal += rollSingleTripEncounterCount(4, rng, hard.monsterEncounterAggro);
  }
  assert.ok(easyTotal < hardTotal, `Expected hard (${hardTotal}) > easy (${easyTotal}) encounters`);
});

test('retro 8-bit chiptune sequences cover dragonfly flight bursts, item collection, and potion consumption safely', () => {
  for (const variant of ['herb', 'critter', 'tool', 'parcel'] as const) {
    const seq = getRetroItemCollectSequence(variant);
    assert.ok(seq.length >= 2);
    assert.ok(seq.some((n) => n.wave === 'square'));
    assert.ok(seq.every((n) => n.freq >= 100 && n.duration > 0 && n.volume > 0));
  }

  for (const potion of ['heal', 'sprint', 'oil', 'sound', 'sweet'] as const) {
    const seq = getRetroPotionConsumeSequence(potion);
    assert.ok(seq.length >= 3);
    assert.ok(seq.some((n) => n.wave === 'square'));
    assert.ok(seq.every((n) => n.freq >= 100 && n.duration > 0 && n.volume > 0));
  }

  const takeoff = getRetroDragonflyBurstSequence('takeoff');
  const land = getRetroDragonflyBurstSequence('land');
  assert.ok(takeoff[takeoff.length - 1].freq > takeoff[0].freq);
  assert.ok(land[land.length - 1].freq < land[0].freq);

  const hoverBeat = computeDragonflyWingBeatParams(0, 0, false, 0);
  const fastBeat = computeDragonflyWingBeatParams(18, 3, true, 1);
  assert.ok(hoverBeat.volume > 0 && hoverBeat.volume <= 0.025);
  assert.ok(fastBeat.intervalSec < hoverBeat.intervalSec);
  assert.ok(fastBeat.filterHz <= 550);
  assert.ok(fastBeat.durationSec >= 0.02 && fastBeat.durationSec <= 0.05);

  const audio = new GameAudio();
  audio.playItemCollect('herb');
  audio.playItemCollect('critter');
  audio.playItemCollect('tool');
  audio.playItemCollect('parcel');
  audio.playPotionConsume('heal');
  audio.playPotionConsume('sprint');
  audio.playPotionConsume('oil');
  audio.playPotionConsume('sound');
  audio.playPotionConsume('sweet');
  audio.playHealPotionDrink();
  audio.playDragonflyTakeoff();
  audio.playDragonflyLand();
  audio.dispose();
});

import {
  adaptControlPromptText,
  detectInitialControlMode,
  nextInputModePreference,
  resolveActiveControlMode,
} from './inputMode';

test('adaptive input system auto-detects environment, honors manual overrides, and adapts key prompts cleanly', () => {
  // Phone / tablet with coarse pointer + touch -> touch
  assert.equal(
    detectInitialControlMode({
      hasCoarsePointer: true,
      maxTouchPoints: 5,
      viewportWidth: 390,
      viewportHeight: 844,
    }),
    'touch'
  );
  assert.equal(
    detectInitialControlMode({
      hasCoarsePointer: true,
      maxTouchPoints: 5,
      viewportWidth: 1024,
      viewportHeight: 768,
    }),
    'touch'
  );

  // Desktop / wide laptop even with touchscreen -> pc by default
  assert.equal(
    detectInitialControlMode({
      hasCoarsePointer: false,
      maxTouchPoints: 10,
      viewportWidth: 1440,
      viewportHeight: 900,
    }),
    'pc'
  );
  assert.equal(
    detectInitialControlMode({
      hasCoarsePointer: false,
      maxTouchPoints: 0,
      viewportWidth: 1280,
      viewportHeight: 720,
    }),
    'pc'
  );

  // Resolution & manual preference cycle
  assert.equal(resolveActiveControlMode('auto', 'touch'), 'touch');
  assert.equal(resolveActiveControlMode('auto', 'pc'), 'pc');
  assert.equal(resolveActiveControlMode('pc', 'touch'), 'pc');
  assert.equal(resolveActiveControlMode('touch', 'pc'), 'touch');
  assert.equal(nextInputModePreference('auto'), 'pc');
  assert.equal(nextInputModePreference('pc'), 'touch');
  assert.equal(nextInputModePreference('touch'), 'auto');

  // Prompt adaptation preserves PC text and rewrites key hints cleanly in Touch mode
  assert.equal(
    adaptControlPromptText('[E] Colher Erva Lunária', 'pc'),
    '[E] Colher Erva Lunária'
  );
  assert.equal(
    adaptControlPromptText('[E] Colher Erva Lunária', 'touch'),
    'Interagir: Colher Erva Lunária'
  );
  assert.equal(
    adaptControlPromptText('[Aperte E repetidamente para se soltar]', 'touch'),
    '[Toque em SOLTAR! repetidamente]'
  );
  assert.equal(
    adaptControlPromptText('(ou Espaço)', 'touch'),
    '(ou Espaço)'
  );
  assert.equal(
    adaptControlPromptText('Aperte [5] para segurar a caixa e entregue na vila.', 'touch'),
    'Toque em Caixa para segurar a caixa e entregue na vila.'
  );
});

test('yellow raincoat neutralizes rain slowdown, soaked effect, and accelerated lantern drain outdoors', () => {
  // Clear outdoors -> no penalties
  const clearOut = computeRainExposureModifiers(0, false, false);
  assert.equal(clearOut.isExposed, false);
  assert.equal(clearOut.walkSpeedMult, 1);
  assert.equal(clearOut.lanternDrainMult, 1);
  assert.equal(clearOut.soakedIntensity, 0);

  // Heavy rain inside cabin -> sheltered even without raincoat
  const insideRain = computeRainExposureModifiers(1.0, true, false);
  assert.equal(insideRain.isExposed, false);
  assert.equal(insideRain.walkSpeedMult, 1);
  assert.equal(insideRain.lanternDrainMult, 1);
  assert.equal(insideRain.soakedIntensity, 0);

  // Heavy rain outdoors WITHOUT raincoat -> slower walk, soaked overlay, faster lantern drain
  const exposedRain = computeRainExposureModifiers(1.0, false, false);
  assert.equal(exposedRain.isExposed, true);
  assert.ok(exposedRain.walkSpeedMult < 0.85);
  assert.ok(exposedRain.lanternDrainMult > 1.35);
  assert.ok(exposedRain.soakedIntensity > 0.8);

  // Heavy rain outdoors WITH yellow raincoat -> neutralized
  const protectedRain = computeRainExposureModifiers(1.0, false, true);
  assert.equal(protectedRain.isExposed, false);
  assert.equal(protectedRain.walkSpeedMult, 1);
  assert.equal(protectedRain.lanternDrainMult, 1);
  assert.equal(protectedRain.soakedIntensity, 0);

  // Physics slowdown check vs protected speed
  const colliders = createStaticColliders();
  const bodyExposed: PlayerBodyState = {
    x: 0,
    y: floorHeightAt(0, 20),
    z: 20,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  const bodyProtected: PlayerBodyState = { ...bodyExposed };

  for (let i = 0; i < 60; i++) {
    stepPlayerMovement(
      bodyExposed,
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        jumpJustPressed: false,
        jumpHeld: false,
        ascend: 0,
        walkSpeedMult: exposedRain.walkSpeedMult,
      },
      1 / 60,
      colliders,
      100
    );
    stepPlayerMovement(
      bodyProtected,
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        jumpJustPressed: false,
        jumpHeld: false,
        ascend: 0,
        walkSpeedMult: protectedRain.walkSpeedMult,
      },
      1 / 60,
      colliders,
      100
    );
  }
  assert.ok(
    bodyProtected.z > bodyExposed.z + 0.5,
    `Expected raincoat wearer to cover more ground in rain (${bodyProtected.z} > ${bodyExposed.z})`
  );

  // Lantern drain comparison
  const lanternExposed = getLanternLightProfile('strong', 80, 1.0, false, exposedRain.lanternDrainMult);
  const lanternProtected = getLanternLightProfile('strong', 80, 1.0, false, protectedRain.lanternDrainMult);
  assert.ok(lanternExposed.oilDrainPerSec > lanternProtected.oilDrainPerSec);
});

test('rain cold exposure builds fast unprotected, slows drastically with yellow raincoat, and locks pendingCold only at threshold', () => {
  // Unprotected in heavy rain reaches threshold in ~38 seconds
  const unprotected = createInitialColdExposureState();
  for (let i = 0; i < 42 * 10; i++) {
    stepRainColdExposure(
      unprotected,
      { rainIntensity: 1.0, isInsideCabin: false, wearingRaincoat: false },
      0.1
    );
  }
  assert.equal(unprotected.pendingCold, true);
  assert.equal(unprotected.exposure, COLD_EXPOSURE_THRESHOLD);

  // Even entering cabin afterward does NOT undo pendingCold once threshold was crossed
  stepRainColdExposure(
    unprotected,
    { rainIntensity: 0, isInsideCabin: true, wearingRaincoat: false },
    0.25
  );
  assert.equal(unprotected.pendingCold, true);

  // With yellow raincoat: normal 45s outing in heavy rain keeps exposure well below threshold
  const protectedBrief = createInitialColdExposureState();
  for (let i = 0; i < 45 * 10; i++) {
    stepRainColdExposure(
      protectedBrief,
      { rainIntensity: 1.0, isInsideCabin: false, wearingRaincoat: true },
      0.1
    );
  }
  assert.equal(protectedBrief.pendingCold, false);
  assert.ok(
    protectedBrief.exposure > 5 && protectedBrief.exposure < 25,
    `Expected raincoat brief trip exposure to remain low, got ${protectedBrief.exposure}`
  );

  // Entering cabin before threshold decays accumulated dampness back to zero
  for (let i = 0; i < 10 * 10; i++) {
    stepRainColdExposure(
      protectedBrief,
      { rainIntensity: 1.0, isInsideCabin: true, wearingRaincoat: true },
      0.1
    );
  }
  assert.equal(protectedBrief.exposure, 0);
  assert.equal(protectedBrief.pendingCold, false);

  // Abusing prolonged all-night heavy rain EVEN with raincoat still eventually reaches threshold
  const protectedAbuse = createInitialColdExposureState();
  for (let i = 0; i < 400 * 10; i++) {
    stepRainColdExposure(
      protectedAbuse,
      { rainIntensity: 1.0, isInsideCabin: false, wearingRaincoat: true },
      0.1
    );
  }
  assert.equal(protectedAbuse.pendingCold, true);
  assert.equal(protectedAbuse.exposure, COLD_EXPOSURE_THRESHOLD);
});

test('day transition activates cold from pendingCold, clears cold on healthy sleep, and rolls valid sneeze delays', () => {
  const state = createInitialColdExposureState();
  state.exposure = 100;
  state.pendingCold = true;

  const morningSick = resolveDayTransitionCold(state);
  assert.equal(morningSick.becameCold, true);
  assert.equal(morningSick.hasCold, true);
  assert.equal(morningSick.recovered, false);
  assert.equal(state.hasCold, true);
  assert.equal(state.pendingCold, false);
  assert.equal(state.exposure, 0);
  assert.ok(COLD_WAKEUP_TOAST.includes('resfriado'));
  assert.ok(COLD_WAKEUP_TOAST.includes('chá quente'));

  // Sleeping without pendingCold recovers cleanly
  const morningCured = resolveDayTransitionCold(state);
  assert.equal(morningCured.becameCold, false);
  assert.equal(morningCured.hasCold, false);
  assert.equal(morningCured.recovered, true);
  assert.equal(state.hasCold, false);

  // Sneeze interval bounds
  assert.equal(rollNextSneezeDelay(() => 0), SNEEZE_MIN_INTERVAL_SEC);
  assert.equal(rollNextSneezeDelay(() => 1), SNEEZE_MAX_INTERVAL_SEC);
  const mid = rollNextSneezeDelay(() => 0.5);
  assert.ok(mid >= SNEEZE_MIN_INTERVAL_SEC && mid <= SNEEZE_MAX_INTERVAL_SEC);
});

test('sneeze startles nearby uncaptured fauna and leaves distant or captured critters undisturbed', () => {
  const nearRabbit: FaunaSneezeTarget = {
    captured: false,
    kind: 'rabbit',
    scaredTimer: 0,
    fleeDirX: 0,
    fleeDirZ: 0,
    interactable: { x: 4, z: 3 },
  };
  const nearOwl: FaunaSneezeTarget = {
    captured: false,
    kind: 'owl',
    scaredTimer: 0,
    fleeDirX: 0,
    fleeDirZ: 0,
    interactable: { x: 0, z: -6 },
  };
  const capturedFox: FaunaSneezeTarget = {
    captured: true,
    kind: 'fox',
    scaredTimer: 0,
    fleeDirX: 0,
    fleeDirZ: 0,
    interactable: { x: 1, z: 1 },
  };
  const distantDeer: FaunaSneezeTarget = {
    captured: false,
    kind: 'deer',
    scaredTimer: 0,
    fleeDirX: 0,
    fleeDirZ: 0,
    interactable: { x: 25, z: 0 },
  };

  const count = scareFaunaOnSneeze([nearRabbit, nearOwl, capturedFox, distantDeer], 0, 0, 12.5);
  assert.equal(count, 2);
  assert.ok(nearRabbit.scaredTimer > 5);
  assert.ok(Math.abs(nearRabbit.fleeDirX - 0.8) < 1e-6);
  assert.ok(Math.abs(nearRabbit.fleeDirZ - 0.6) < 1e-6);
  assert.ok(nearOwl.scaredTimer > 3);
  assert.equal(capturedFox.scaredTimer, 0);
  assert.equal(distantDeer.scaredTimer, 0);
});

test('cold indisposition applies subtle walk speed and stamina regen penalties without locking movement', () => {
  const colliders = createStaticColliders();
  const baseBody: PlayerBodyState = {
    x: 0,
    y: floorHeightAt(0, 20),
    z: 20,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  const coldBody: PlayerBodyState = { ...baseBody };

  let healthyStamina = 50;
  let coldStamina = 50;
  for (let i = 0; i < 60; i++) {
    const hRes = stepPlayerMovement(
      baseBody,
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        jumpJustPressed: false,
        jumpHeld: false,
        ascend: 0,
        walkSpeedMult: 1,
        staminaRegenMult: 1,
      },
      1 / 60,
      colliders,
      healthyStamina
    );
    healthyStamina = hRes.stamina;

    const cRes = stepPlayerMovement(
      coldBody,
      {
        forward: 1,
        strafe: 0,
        sprint: false,
        jumpJustPressed: false,
        jumpHeld: false,
        ascend: 0,
        walkSpeedMult: COLD_WALK_SPEED_MULT,
        staminaRegenMult: COLD_STAMINA_REGEN_MULT,
      },
      1 / 60,
      colliders,
      coldStamina
    );
    coldStamina = cRes.stamina;
  }

  assert.ok(coldBody.z > 20 + 3, 'Cold walk speed should still move smoothly');
  assert.ok(baseBody.z > coldBody.z, 'Cold walk speed should cover slightly less distance');
  assert.ok(healthyStamina > coldStamina, 'Cold stamina regen should be slightly slower');
});

test('hot tea is sold in apothecary & cork shops up to 4, has 8-bit sneeze/tea audio, and adapts touch prompt', () => {
  let coins = 120;
  const upgrades = createInitialUpgrades();
  let consumables = createInitialConsumables();
  assert.equal(consumables.hotTeas, 0);

  // Purchase from travel_apothecary and flask_cork_shop up to 4
  const p1 = purchaseShopOffer('travel_apothecary', 'hot_tea', coins, upgrades, consumables);
  assert.equal(p1.ok, true);
  coins = p1.barkCoins;
  consumables = p1.consumables;
  assert.equal(consumables.hotTeas, 1);

  for (let i = 0; i < 3; i++) {
    const res = purchaseShopOffer('flask_cork_shop', 'hot_tea', coins, upgrades, consumables);
    assert.equal(res.ok, true);
    coins = res.barkCoins;
    consumables = res.consumables;
  }
  assert.equal(consumables.hotTeas, 4);

  const pCap = purchaseShopOffer('travel_apothecary', 'hot_tea', coins, upgrades, consumables);
  assert.equal(pCap.ok, false);
  assert.ok(pCap.message.includes('4/4'));

  // 8-bit sneeze & tea audio sequences and headless safety
  const sneezeSeq = getRetroSneezeSequence();
  assert.ok(sneezeSeq.length >= 2);
  const teaSeq = getRetroPotionConsumeSequence('tea');
  assert.ok(teaSeq.length >= 3);
  const audio = new GameAudio();
  assert.doesNotThrow(() => {
    audio.playSneeze();
    audio.playHotTeaDrink();
  });

  // Touch prompt adaptation for hot tea
  assert.equal(adaptControlPromptText('Aperte [H] para tomar Chá Quente.', 'touch'), 'Toque em Chá para tomar Chá Quente.');
});

test('persisted cold state saves and reloads exposure, pendingCold, hasCold, and sneezeCooldown', () => {
  const store = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
  };

  assert.equal(loadPersistedColdState(mockStorage), null);

  savePersistedColdState(
    { exposure: 42.5, pendingCold: true, hasCold: true },
    31.25,
    mockStorage
  );
  const loaded = loadPersistedColdState(mockStorage);
  assert.deepEqual(loaded, {
    exposure: 42.5,
    pendingCold: true,
    hasCold: true,
    sneezeCooldown: 31.25,
  });
});

test('raincoat rack supports pickup, hanging back from inventory or while worn, cloth audio, and persistence', () => {
  // 1. Pick up from rack
  const picked = interactRaincoatRack(false, false);
  assert.equal(picked.action, 'picked_up');
  assert.equal(picked.hasRaincoat, true);
  assert.equal(picked.wearingRaincoat, false);
  assert.equal(picked.rackHasRaincoat, false);

  // 2. Hang back while carried in inventory
  const hungFromBag = interactRaincoatRack(true, false);
  assert.equal(hungFromBag.action, 'hung_up');
  assert.equal(hungFromBag.hasRaincoat, false);
  assert.equal(hungFromBag.wearingRaincoat, false);
  assert.equal(hungFromBag.rackHasRaincoat, true);
  assert.equal(hungFromBag.wasWearing, false);

  // 3. Hang back while currently wearing raincoat
  const hungWhileWearing = interactRaincoatRack(true, true);
  assert.equal(hungWhileWearing.action, 'hung_up');
  assert.equal(hungWhileWearing.hasRaincoat, false);
  assert.equal(hungWhileWearing.wearingRaincoat, false);
  assert.equal(hungWhileWearing.rackHasRaincoat, true);
  assert.equal(hungWhileWearing.wasWearing, true);

  // 4. Cloth rustle audio runs safely headless
  const audio = new GameAudio();
  assert.doesNotThrow(() => {
    audio.playRaincoatToggle(true);
    audio.playRaincoatToggle(false);
  });

  // 5. Persisted raincoat state saves/loads consistently and clamps impossible states
  const store = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
  };
  assert.equal(loadPersistedRaincoatState(mockStorage), null);

  savePersistedRaincoatState(true, true, mockStorage);
  assert.deepEqual(loadPersistedRaincoatState(mockStorage), {
    hasRaincoat: true,
    wearingRaincoat: true,
  });

  // If hasRaincoat is false, wearingRaincoat must stay false even if passed true
  savePersistedRaincoatState(false, true, mockStorage);
  assert.deepEqual(loadPersistedRaincoatState(mockStorage), {
    hasRaincoat: false,
    wearingRaincoat: false,
  });

  // 6. Touch prompt adaptation for new coat rack prompts
  assert.equal(
    adaptControlPromptText('[E] Tirar e pendurar Capa de Chuva', 'touch'),
    'Interagir: Tirar e pendurar Capa de Chuva'
  );
  assert.equal(
    adaptControlPromptText('[E] Pendurar Capa de Chuva no cabideiro', 'touch'),
    'Interagir: Pendurar Capa de Chuva no cabideiro'
  );
});

import {
  buildFirestoreSavePayload,
  DEFAULT_AUDIO_VOLUME_SETTINGS,
  loadLocalProgressBackup,
  sanitizeSerializableProgress,
  saveLocalProgressBackup,
  type SerializableGameProgress,
} from './saveData';

test('saveData sanitizes progress, enforces raincoat & cold invariants, builds Firestore payload <= 40 keys, and persists guest fallback', () => {
  const sample: SerializableGameProgress = {
    day: 3,
    hourFloat: START_HOUR,
    score: 240,
    bestScore: 500,
    barkCoins: 85,
    upgrades: createInitialUpgrades(),
    consumables: { ...createInitialConsumables(), hotTeas: 2 },
    oilFlasks: 2,
    potionsCarried: 2,
    hasWateringCan: true,
    hasRaincoat: false,
    wearingRaincoat: true, // invalid without hasRaincoat; sanitizer must clamp to false
    coldState: { exposure: 999, pendingCold: false, hasCold: true },
    sneezeCooldown: 28,
    emptyFlasks: 1,
    completedDeliveriesCount: 4,
    tutorialCompleted: true,
    tutorialReturnedToCabin: true,
    activeContractOrderId: null,
    deliveries: createOrdersForDay(3, 5),
    ingredients: createEmptyIngredients(),
    seeds: createEmptySeeds(),
    craftedPotions: createEmptyPotions(),
    shelfSlots: createEmptyShelfSlots(),
    packedBoxes: createEmptyPackedBoxes(),
    gardenBeds: createInitialGardenBeds(),
    cauldronIngredients: [],
    discoveredIngredients: ['flor_orvalho'],
    discoveredRecipes: ['elixir_orvalho'],
    packingBenchPotionId: null,
    cabinOilCharges: MAX_CABIN_OIL_CHARGES,
    carryingPurchasedOilBarrel: false,
    settings: {
      headBobEnabled: true,
      ps1JitterEnabled: true,
      muted: false,
      ...DEFAULT_AUDIO_VOLUME_SETTINGS,
      difficulty: 'normal',
      inputModePreference: 'auto',
    },
  };

  const sanitized = sanitizeSerializableProgress(sample);
  assert.ok(sanitized !== null);
  assert.equal(sanitized.wearingRaincoat, false);
  assert.equal(sanitized.coldState.exposure, COLD_EXPOSURE_THRESHOLD);
  assert.ok(Object.keys(sanitized).length <= 40);

  const payload = buildFirestoreSavePayload('user_abc_123', sample);
  assert.equal(payload.ownerId, 'user_abc_123');
  assert.equal(payload.schemaVersion, 1);
  assert.equal(payload.day, 3);
  assert.equal(payload.hasCold, true);
  assert.equal(payload.hasRaincoat, false);
  assert.equal(payload.wearingRaincoat, false);
  assert.ok(Object.keys(payload.snapshot).length <= 40);

  const store = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
  };
  saveLocalProgressBackup('vespera_guest_save_v1', sanitized, mockStorage);
  const reloaded = loadLocalProgressBackup('vespera_guest_save_v1', mockStorage);
  assert.ok(reloaded !== null);
  assert.equal(reloaded.day, 3);
  assert.equal(reloaded.barkCoins, 85);
  assert.equal(reloaded.consumables.hotTeas, 2);
});

test('achievements unlock all 12 exploration and alchemy badges, sanitize invalid entries, and validate Firestore payload invariants', () => {
  const initial = createInitialAchievementState();
  assert.equal(BADGE_DEFINITIONS.length, 12);
  assert.equal(initial.unlockedIds.length, 0);

  // Step 1: Unlock exploration + early alchemy badges incrementally
  const step1 = evaluateAchievementUnlocks(
    {
      ...initial,
      stats: {
        ...initial.stats,
        flewDragonfly: true,
        totalDeliveries: 1,
        deliveredInRain: true,
        daysCompleted: 1,
        visitedTowns: ['mushroom_skylight', 'mirror_bridge', 'willow_root'],
        capturedSpecies: ['fox', 'deer', 'owl', 'boar'],
        potionsBrewed: 1,
        gardenHarvests: 1,
        curedColdWithTea: true,
      },
    },
    1700000000000
  );
  assert.equal(step1.newlyUnlocked.length, 9);
  assert.ok(step1.state.unlockedIds.includes('first_flight'));
  assert.ok(step1.state.unlockedIds.includes('valley_cartographer'));
  assert.ok(step1.state.unlockedIds.includes('storm_courier'));
  assert.ok(step1.state.unlockedIds.includes('wildlife_friend'));
  assert.ok(step1.state.unlockedIds.includes('warm_remedy'));

  // Re-evaluating the same state does not duplicate or re-emit unlocks
  const idempotent = evaluateAchievementUnlocks(step1.state, 1700000005000);
  assert.equal(idempotent.newlyUnlocked.length, 0);
  assert.equal(idempotent.state.unlockedIds.length, 9);

  // Step 2: Unlock remaining 3 alchemy badges (recipe_collector, master_alchemist, rare_essence)
  const step2 = evaluateAchievementUnlocks(
    {
      ...step1.state,
      stats: {
        ...step1.state.stats,
        discoveredIngredients: ['flor_orvalho', 'esporo_dourado'],
        discoveredRecipes: [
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
        ],
      },
    },
    1700000010000
  );
  assert.equal(step2.newlyUnlocked.length, 3);
  assert.equal(step2.state.unlockedIds.length, 12);
  assert.deepEqual(
    step2.newlyUnlocked.map((b) => b.id).sort(),
    ['master_alchemist', 'rare_essence', 'recipe_collector']
  );

  // Sanitizer clamps negative/corrupt inputs and removes unknown IDs
  const sanitized = sanitizeAchievementState({
    unlockedIds: ['first_flight', 'bogus_badge', 'first_flight'],
    unlockedAt: { bogus_badge: 999 },
    stats: {
      totalDeliveries: -5,
      daysCompleted: 2.9,
      potionsBrewed: NaN,
      gardenHarvests: 3,
      flewDragonfly: 1,
      deliveredInRain: false,
      curedColdWithTea: false,
      visitedTowns: ['mirror_bridge', 'fake_town', 'mirror_bridge'],
      capturedSpecies: ['fox', 'dragon'],
      discoveredRecipes: ['elixir_orvalho', 'unknown_recipe'],
      discoveredIngredients: ['seiva_salgueiro', 'fake_ing'],
    },
  });
  assert.equal(sanitized.stats.totalDeliveries, 0);
  assert.equal(sanitized.stats.daysCompleted, 2);
  assert.equal(sanitized.stats.potionsBrewed, 0);
  assert.deepEqual(sanitized.stats.visitedTowns, ['mirror_bridge']);
  assert.deepEqual(sanitized.stats.capturedSpecies, ['fox']);
  assert.deepEqual(sanitized.stats.discoveredRecipes, ['elixir_orvalho']);
  assert.deepEqual(sanitized.stats.discoveredIngredients, ['seiva_salgueiro']);
  assert.ok(sanitized.unlockedIds.includes('first_flight'));
  assert.ok(sanitized.unlockedIds.includes('night_survivor'));
  assert.ok(sanitized.unlockedIds.includes('garden_keeper'));
  assert.ok(sanitized.unlockedIds.includes('rare_essence'));
  assert.equal(sanitized.unlockedIds.includes('bogus_badge' as never), false);
  assert.ok(typeof sanitized.unlockedAt.first_flight === 'number');

  // Firestore payload invariants match firestore.rules
  const payload = buildFirestoreAchievementsPayload('uid_badge_test', step2.state);
  assert.equal(payload.ownerId, 'uid_badge_test');
  assert.equal(payload.schemaVersion, 1);
  assert.equal(payload.unlockedCount, payload.unlockedIds.length);
  assert.ok(payload.unlockedCount <= 12);
  assert.ok(Object.keys(payload.stats).length <= 16);

  // Local storage round-trip
  const store = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
  };
  saveLocalAchievementsBackup(GUEST_ACHIEVEMENTS_KEY, step2.state, mockStorage);
  const loaded = loadLocalAchievementsBackup(GUEST_ACHIEVEMENTS_KEY, mockStorage);
  assert.ok(loaded !== null);
  assert.equal(loaded.unlockedIds.length, 12);
  assert.equal(loaded.stats.curedColdWithTea, true);
});

test('pixel-art Sun and Moon adapt horizon tones, cycle 8 lunar phases, and animate crisp pixel frames', () => {
  // Sun elevation tones progress smoothly from horizon coral-orange to midday gold
  assert.equal(resolveSunToneForElevation(5), 'horizon_deep');
  assert.equal(resolveSunToneForElevation(32), 'sunset');
  assert.equal(resolveSunToneForElevation(68), 'golden');
  assert.equal(resolveSunToneForElevation(105), 'midday');

  // Lunar phases cycle across 8 days and wrap cleanly
  const seenNames = new Set<string>();
  for (let d = 1; d <= LUNAR_PHASE_COUNT; d++) {
    const p = resolveLunarPhaseForDay(d);
    assert.equal(p.index, d - 1);
    seenNames.add(p.name);
  }
  assert.equal(seenNames.size, LUNAR_PHASE_COUNT);
  assert.equal(resolveLunarPhaseForDay(2).name, 'Lua Cheia');
  assert.equal(resolveLunarPhaseForDay(2).illumination, 1.0);
  assert.equal(resolveLunarPhaseForDay(9).index, resolveLunarPhaseForDay(1).index);

  const capturePixels = (draw: (plotter: { setPixel: (x: number, y: number, c: string) => void }) => number) => {
    const map = new Map<string, string>();
    const count = draw({
      setPixel: (x, y, c) => {
        assert.ok(Number.isInteger(x) && x >= 0 && x < CELESTIAL_GRID_SIZE);
        assert.ok(Number.isInteger(y) && y >= 0 && y < CELESTIAL_GRID_SIZE);
        assert.match(c, /^#[0-9a-f]{6}$/i);
        map.set(`${x},${y}`, c);
      },
    });
    return { count, map };
  };

  // Sun body & halo animate pixel-by-pixel between Frame 0 and Frame 1 and tint by horizon elevation
  const sunMid0 = capturePixels((p) => paintPixelSunBody(p, 'midday', 0));
  const sunMid1 = capturePixels((p) => paintPixelSunBody(p, 'midday', 1));
  const sunHoriz0 = capturePixels((p) => paintPixelSunBody(p, 'horizon_deep', 0));
  const sunHalo0 = capturePixels((p) => paintPixelSunHalo(p, 'sunset', 0));
  assert.ok(sunMid0.count > 260);
  assert.ok(sunHalo0.count > 80);
  const sunDiffs = [...sunMid0.map.keys()].filter((k) => sunMid1.map.get(k) !== sunMid0.map.get(k)).length;
  assert.ok(sunDiffs >= 6, 'Sun rays/sparkles should animate between frame 0 and frame 1');
  assert.notEqual(sunMid0.map.get('19,19'), sunHoriz0.map.get('19,19'));

  // Moon body shows craters/highlight/earthshine across phases and nocturnal halo density scales with illumination
  const moonFull = capturePixels((p) => paintPixelMoonBody(p, resolveLunarPhaseForDay(2), 0));
  const moonCrescent = capturePixels((p) => paintPixelMoonBody(p, resolveLunarPhaseForDay(6), 0));
  const haloFull = capturePixels((p) => paintPixelMoonHalo(p, resolveLunarPhaseForDay(2), 0));
  const haloCrescent = capturePixels((p) => paintPixelMoonHalo(p, resolveLunarPhaseForDay(6), 0));
  assert.ok(moonFull.count > 220);
  assert.ok(haloFull.count > haloCrescent.count);
  const fullBrightPixels = [...moonFull.map.values()].filter((c) => c === '#f2f7ff' || c === '#ceddf7').length;
  const crescentBrightPixels = [...moonCrescent.map.values()].filter((c) => c === '#f2f7ff' || c === '#ceddf7').length;
  assert.ok(fullBrightPixels > crescentBrightPixels * 2);
});

test('cabin wake-up cutscene flows through sleeping on side, 2 first-person blinks, standing beside bed, and clean completion', () => {
  assert.ok(WAKE_CUTSCENE_TOTAL_DURATION >= 3.0 && WAKE_CUTSCENE_TOTAL_DURATION <= 5.0);
  assert.equal(getWakeCutscenePhase(0.2), 'sleeping');
  assert.equal(getWakeCutscenePhase(WAKE_SLEEP_DURATION + 0.1), 'blinking');
  assert.equal(getWakeCutscenePhase(WAKE_BLINK_END + 0.1), 'standing');
  assert.equal(getWakeCutscenePhase(WAKE_CUTSCENE_TOTAL_DURATION), 'inactive');

  // Stage 1: First-person lying on side on pillow with closed eyes and subtle breathing sway
  const sleepA = evaluateWakeCutscenePose(0.25);
  const sleepB = evaluateWakeCutscenePose(0.95);
  assert.equal(sleepA.phase, 'sleeping');
  assert.equal(sleepA.eyelidOpen, 0);
  assert.ok(sleepA.cameraPos.y < 1.0 && sleepA.cameraPos.y > 0.78);
  assert.ok(Math.abs(sleepA.cameraEuler.roll) > 1.0, 'Expected tilted side-lying camera roll');
  assert.notEqual(sleepA.breathingOffset, sleepB.breathingOffset);

  // Stage 2: First-person blinks twice (open -> close -> open -> close -> open) while still lying on side
  const firstOpen = evaluateWakeCutscenePose(1.6);
  const firstBlinkClosed = evaluateWakeCutscenePose(1.8);
  const secondOpen = evaluateWakeCutscenePose(2.1);
  const secondBlinkClosed = evaluateWakeCutscenePose(2.28);
  const fullyAwake = evaluateWakeCutscenePose(2.8);
  assert.ok(firstOpen.eyelidOpen > 0.5);
  assert.equal(firstBlinkClosed.eyelidOpen, 0);
  assert.ok(secondOpen.eyelidOpen > 0.7);
  assert.equal(secondBlinkClosed.eyelidOpen, 0);
  assert.equal(fullyAwake.eyelidOpen, 1);
  assert.equal(fullyAwake.blinkCountCompleted, 2);
  assert.ok(fullyAwake.wakeLightBoost > 0.25);
  assert.ok(Math.abs(fullyAwake.cameraEuler.roll) > 1.0, 'Expected player still lying on side when opening eyes');

  // Stage 3: Rises smoothly from side-lying to upright standing beside the bed
  const standingEnd = evaluateWakeCutscenePose(WAKE_CUTSCENE_TOTAL_DURATION);
  assert.equal(standingEnd.standProgress, 1);
  assert.ok(Math.abs(standingEnd.cameraPos.x - WAKE_STAND_POS.x) < 0.001);
  assert.ok(Math.abs(standingEnd.cameraPos.y - 1.68) < 0.001);
  assert.ok(Math.abs(standingEnd.cameraPos.z - WAKE_STAND_POS.z) < 0.001);
  assert.ok(Math.abs(standingEnd.cameraEuler.roll) < 0.001);
  assert.ok(Math.abs(standingEnd.cameraEuler.yaw - WAKE_STAND_POS.yaw) < 0.001);
  assert.ok(Math.abs(standingEnd.cameraEuler.pitch - WAKE_STAND_POS.pitch) < 0.001);

  // Standing spot must be completely free of bed/wall/furniture colliders
  const colliders = createStaticColliders();
  const resolved = resolveHorizontalCollision(
    WAKE_STAND_POS.x,
    groundHeightAt(WAKE_STAND_POS.x, WAKE_STAND_POS.z),
    WAKE_STAND_POS.z,
    PLAYER_RADIUS,
    colliders
  );
  assert.ok(Math.abs(resolved.x - WAKE_STAND_POS.x) < 0.001);
  assert.ok(Math.abs(resolved.z - WAKE_STAND_POS.z) < 0.001);

  // State stepper transitions cleanly and deactivates at total duration
  const state = createInitialWakeCutsceneState();
  state.active = true;
  state.phase = 'sleeping';
  const r1 = stepWakeCutscene(state, 1.5);
  assert.equal(r1.finished, false);
  assert.equal(state.phase, 'blinking');
  const r2 = stepWakeCutscene(state, 1.6);
  assert.equal(r2.finished, false);
  assert.equal(state.phase, 'standing');
  const r3 = stepWakeCutscene(state, 2.0);
  assert.equal(r3.finished, true);
  assert.equal(state.active, false);
  assert.equal(state.phase, 'inactive');
});

test('animateNightMonsterVisual tracks player gaze on red-eyed shadow_puller and drives archetype animations', () => {
  const mkMockVisual = (archetype: NightMonsterVisual['sim']['archetype']): NightMonsterVisual => {
    const coreMat = new THREE.MeshLambertMaterial({ color: 0xff2238 });
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xff2238, transparent: true });
    const disguiseGroup = new THREE.Group();
    disguiseGroup.add(new THREE.Group());
    return {
      sim: createMonsterSimState(`test-${archetype}`, archetype, 0, 10),
      group: new THREE.Group(),
      coreMesh: new THREE.Mesh(),
      coreMat,
      haloMesh: new THREE.Mesh(),
      haloMat,
      torsoGroup: new THREE.Group(),
      headGroup: new THREE.Group(),
      eyeTrackGroup: new THREE.Group(),
      jawGroup: new THREE.Group(),
      leftArm: new THREE.Group(),
      rightArm: new THREE.Group(),
      disguiseGroup,
      wingMeshes: [],
      phase: 1.25,
      eyeOffsetY: 2.4,
    };
  };

  // 1. Vulto Preto de Olhos Vermelhos (shadow_puller) tracks player above/to the right & pulses while frozen
  const shadow = mkMockVisual('shadow_puller');
  shadow.sim.state = 'frozen';
  shadow.sim.yaw = Math.PI; // facing away/angled relative to player
  animateNightMonsterVisual(shadow, 0, 4, 6.4, 14, 1.0);
  assert.ok(shadow.eyeTrackGroup && Math.abs(shadow.eyeTrackGroup.rotation.y) > 0.1, 'Expected horizontal eye tracking toward player');
  assert.ok(shadow.eyeTrackGroup && shadow.eyeTrackGroup.rotation.x < -0.1, 'Expected upward pitch eye tracking toward elevated player');
  assert.ok(shadow.coreMat.emissiveIntensity > 1.0, 'Expected glowing crimson eye intensity even when frozen');

  // 2. Spore crawler reveals chitinous spider legs & tilts cap on telegraph/leap
  const spore = mkMockVisual('spore_crawler');
  spore.sim.state = 'idle';
  animateNightMonsterVisual(spore, 0, 0, 1.7, 0, 2.0);
  assert.equal(spore.disguiseGroup?.visible, false);
  spore.sim.state = 'telegraph';
  animateNightMonsterVisual(spore, 0, 0, 1.7, 0, 2.2);
  assert.equal(spore.disguiseGroup?.visible, true);
  assert.ok((spore.headGroup?.rotation.x ?? 0) < -0.2);

  // 3. Moss statue stays dead still when frozen, twitches in stalking
  const statue = mkMockVisual('moss_statue');
  statue.sim.state = 'frozen';
  animateNightMonsterVisual(statue, 0, 0, 1.7, 0, 1.0);
  assert.equal(statue.coreMat.emissiveIntensity, 0.45);
  assert.equal(statue.torsoGroup?.rotation.z, 0);
  statue.sim.state = 'stalking';
  animateNightMonsterVisual(statue, 0, 0, 1.7, 0, 1.5);
  assert.ok(statue.coreMat.emissiveIntensity > 1.5);
});

test('formatDayDeliveriesHudLine formats day and singular/plural delivered order count cleanly', () => {
  assert.equal(formatDayDeliveriesHudLine(1, 0), 'Dia 1 · 0 Pedidos Entregues');
  assert.equal(formatDayDeliveriesHudLine(1, 1), 'Dia 1 · 1 Pedido Entregue');
  assert.equal(formatDayDeliveriesHudLine(2, 3), 'Dia 2 · 3 Pedidos Entregues');
  assert.equal(formatDayDeliveriesHudLine(0, -4), 'Dia 1 · 0 Pedidos Entregues');
});

test('computeCabinWindowAppearance reflects time of day, storm rain, and open/closed curtains', () => {
  const afternoonOpen = computeCabinWindowAppearance(14.5, 0, true, 0);
  const afternoonClosed = computeCabinWindowAppearance(14.5, 0, false, 0);
  const nightOpen = computeCabinWindowAppearance(23.0, 0, true, 0);
  const stormFlash = computeCabinWindowAppearance(23.0, 0.9, true, 0.85);

  assert.ok(afternoonOpen.glassEmissiveIntensity > nightOpen.glassEmissiveIntensity);
  assert.ok(afternoonOpen.bounceIntensity > afternoonClosed.bounceIntensity * 3);
  assert.ok(stormFlash.glassEmissiveIntensity > nightOpen.glassEmissiveIntensity);
});

test('cabin central lamp pull cord applies downward tug, damped swing, and gentle idle breeze', () => {
  const phys = createCabinLampPullPhysics();
  impulseCabinLampPull(phys, 1);
  assert.ok(phys.cordPullOffset < -0.05);
  assert.ok(Math.abs(phys.cordVelZ) > 0.5);
  assert.ok(Math.abs(phys.lampVelZ) > 0.1);

  for (let i = 0; i < 40; i++) {
    stepCabinLampPullPhysics(phys, 0.016, i * 0.016);
  }
  const swingMid = Math.hypot(phys.cordAngleZ, phys.cordAngleX);
  assert.ok(swingMid > 0.005);

  for (let i = 40; i < 280; i++) {
    stepCabinLampPullPhysics(phys, 0.016, i * 0.016);
  }
  assert.ok(Math.abs(phys.cordPullOffset) < 0.01, 'Pull offset rebounds smoothly');
  assert.ok(Math.abs(phys.lampAngleZ) < 0.05, 'Lamp swing settles into soft ambient breeze');
});

test('cabin door collider blocks doorway when closed and clears passage when opened', () => {
  const doorCollider = createCabinDoorCollider();
  const colliders = [...createStaticColliders(), doorCollider];

  // Closed door (openProgress = 0): blocks walking out through z = 3.45
  syncCabinDoorCollider(doorCollider, 0);
  const closedBody: PlayerBodyState = {
    x: 0,
    y: groundHeightAt(0, 2.2),
    z: 2.2,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  for (let i = 0; i < 45; i++) {
    stepPlayerMovement(
      closedBody,
      { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      1 / 60,
      colliders,
      100
    );
  }
  assert.ok(
    closedBody.z < 3.25,
    `Expected closed cabin door to block exit, got z=${closedBody.z}`
  );

  // Open door (openProgress >= 0.65): allows walking freely onto porch
  syncCabinDoorCollider(doorCollider, 1);
  for (let i = 0; i < 45; i++) {
    stepPlayerMovement(
      closedBody,
      { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
      1 / 60,
      colliders,
      100
    );
  }
  assert.ok(
    closedBody.z > 4.0,
    `Expected open cabin door to allow exit onto porch, got z=${closedBody.z}`
  );
});

test('cabin door animation swings smoothly and excites dragonfly+mushroom keychain pendulum', () => {
  const phys = createCabinDoorAndKeychainPhysics(false);
  assert.equal(phys.openProgress, 0);
  assert.equal(phys.isOpen, false);

  phys.isOpen = true;
  let peakSwing = 0;
  for (let i = 0; i < 40; i++) {
    stepCabinDoorAndKeychainPhysics(phys, 0.016, i * 0.016);
    peakSwing = Math.max(peakSwing, Math.hypot(phys.keychainAngleX, phys.keychainAngleZ));
  }
  assert.ok(phys.openProgress > 0.85, `Expected door to open smoothly, got ${phys.openProgress}`);
  assert.ok(peakSwing > 0.03, `Expected door motion to swing keychain, got peakSwing=${peakSwing}`);

  for (let i = 40; i < 280; i++) {
    stepCabinDoorAndKeychainPhysics(phys, 0.016, i * 0.016);
  }
  assert.ok(phys.openProgress > 0.995);
  assert.ok(
    Math.hypot(phys.keychainAngleX, phys.keychainAngleZ) < 0.08,
    'Expected keychain pendulum to damp into gentle ambient sway'
  );

  phys.isOpen = false;
  for (let i = 280; i < 400; i++) {
    stepCabinDoorAndKeychainPhysics(phys, 0.016, i * 0.016);
  }
  assert.ok(phys.openProgress < 0.01, `Expected door to close cleanly, got ${phys.openProgress}`);
});

test('parcel_thief steals box on contact, flees slower than player sprint, and restores intact on [E] or touch', () => {
  const thief = createMonsterSimState('thief-1', 'parcel_thief', 0, 1.5);
  const startEv = stepMonsterAI(
    thief,
    {
      x: 0,
      z: 0,
      forwardX: 0,
      forwardZ: 1,
      speed: 3,
      lookDelta: 0,
      lanternState: 'low',
      isMounted: false,
      inCabin: false,
      speedMult: 1.5,
      hasParcelBox: true,
      playerAltitude: 0,
    },
    0.1
  );
  assert.equal(startEv.stoleParcelBox, true);
  assert.equal(thief.state, 'fleeing');

  // Step thief fleeing and verify speed < SPRINT_SPEED (8.6 m/s) even with high speedMult
  const prevX = thief.x;
  const prevZ = thief.z;
  const dt = 0.25;
  stepMonsterAI(
    thief,
    {
      x: 0,
      z: 0,
      forwardX: 0,
      forwardZ: 1,
      speed: SPRINT_SPEED,
      lookDelta: 0,
      lanternState: 'strong',
      isMounted: false,
      inCabin: false,
      speedMult: 1.5,
      hasParcelBox: false,
      playerAltitude: 0,
    },
    dt
  );
  const fleeSpeed = Math.hypot(thief.x - prevX, thief.z - prevZ) / dt;
  assert.ok(
    fleeSpeed > 1 && fleeSpeed < SPRINT_SPEED,
    `Expected parcel_thief flee speed < SPRINT_SPEED (${SPRINT_SPEED}), got ${fleeSpeed.toFixed(2)}`
  );

  // Catch up within 3.85m and press [E] -> recovers parcel intact
  const recEv = stepMonsterAI(
    thief,
    {
      x: thief.x,
      z: thief.z - 2.4,
      forwardX: 0,
      forwardZ: 1,
      speed: SPRINT_SPEED,
      lookDelta: 0,
      lanternState: 'strong',
      isMounted: false,
      inCabin: false,
      speedMult: 1,
      hasParcelBox: false,
      recoverParcelInput: true,
      playerAltitude: 0,
    },
    0.1
  );
  assert.equal(recEv.recoveredParcelBox, true);
  assert.equal(thief.state, 'scared');
  for (let i = 0; i < 30; i++) {
    stepMonsterAI(
      thief,
      {
        x: 0,
        z: 0,
        forwardX: 0,
        forwardZ: 1,
        speed: 0,
        lookDelta: 0,
        lanternState: 'low',
        isMounted: false,
        inCabin: false,
        speedMult: 1,
        hasParcelBox: true,
        playerAltitude: 0,
      },
      0.1
    );
  }
  assert.equal(thief.state, 'passing');
});

test('computeForwardMonsterSpawn never places monsters behind the player travel direction', () => {
  const dirs = [
    { x: 0, z: 1 },
    { x: 1, z: 0 },
    { x: -Math.SQRT1_2, z: -Math.SQRT1_2 },
    { x: 0.6, z: -0.8 },
  ];
  for (const dir of dirs) {
    // Even if routePointAhead is accidentally behind player, spawn stays in front cone
    const sp = computeForwardMonsterSpawn({
      playerX: 10,
      playerZ: -15,
      moveDirX: dir.x,
      moveDirZ: dir.z,
      forwardDist: 16,
      lateralOffset: 4,
      routePointAhead: { x: 10 - dir.x * 20, z: -15 - dir.z * 20, tx: dir.x, tz: dir.z },
    });
    const dx = sp.x - 10;
    const dz = sp.z - -15;
    const dist = Math.hypot(dx, dz);
    const dot = (dx * dir.x + dz * dir.z) / dist;
    assert.ok(dist >= 10, `Expected minimum forward spawn distance, got ${dist.toFixed(2)}`);
    assert.ok(dot >= 0.65, `Expected spawn strictly inside front cone (dot >= 0.65), got ${dot.toFixed(3)}`);
  }
});

test('day progression escalates threat pools across days 1, 2, and 3+ and resets up to 3 chances outbound/inbound', () => {
  let seed = 4242;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Day 1: early threats only (distant_silhouette / magpie_fairy / parcel_thief), no jumpscare_stalker
  const day1Seen = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const dir = i % 2 === 0 ? 'outbound' : 'inbound';
    const plan = generateRouteEncounterPlan(4, rng, 1, { day: 1, direction: dir });
    for (const tid of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
      assert.ok(plan[tid].length >= 0 && plan[tid].length <= 3);
      for (const slot of plan[tid]) {
        day1Seen.add(slot.archetype);
        assert.notEqual(slot.archetype, 'jumpscare_stalker');
      }
    }
  }
  assert.ok(day1Seen.has('parcel_thief'));

  // Day 3+: intense threats including jumpscare_stalker on both outbound and inbound
  const day3Outbound = new Set<string>();
  const day3Inbound = new Set<string>();
  for (let i = 0; i < 100; i++) {
    const outPlan = generateRouteEncounterPlan(4, rng, 1, { day: 3, direction: 'outbound' });
    const inPlan = generateRouteEncounterPlan(4, rng, 1, { day: 3, direction: 'inbound' });
    for (const tid of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
      assert.ok(outPlan[tid].length <= 3);
      assert.ok(inPlan[tid].length <= 3);
      outPlan[tid].forEach((s) => day3Outbound.add(s.archetype));
      inPlan[tid].forEach((s) => day3Inbound.add(s.archetype));
    }
  }
  assert.ok(day3Outbound.has('jumpscare_stalker'), 'Day 3 outbound should include jumpscare_stalker');
  assert.ok(day3Inbound.has('jumpscare_stalker'), 'Day 3 inbound should include jumpscare_stalker');
});

test('jumpscare_stalker catches player and GameAudio scream/cry runs continuously until stopped', () => {
  const stalker = createMonsterSimState('stalker-1', 'jumpscare_stalker', 0, 1.5);
  const ev = stepMonsterAI(
    stalker,
    {
      x: 0,
      z: 0,
      forwardX: 0,
      forwardZ: 1,
      speed: 2,
      lookDelta: 0,
      lanternState: 'off',
      isMounted: false,
      inCabin: false,
      speedMult: 1,
      playerAltitude: 0,
    },
    0.1
  );
  assert.equal(ev.triggeredJumpscare, true);

  const audio = new GameAudio();
  assert.equal(audio.isJumpscareAudioPlaying(), false);
  audio.startJumpscareScreamCry();
  assert.equal(audio.isJumpscareAudioPlaying(), true);
  audio.stopJumpscareScreamCry();
  assert.equal(audio.isJumpscareAudioPlaying(), false);

  audio.startJumpscareScreamCry();
  audio.setMuted(true);
  assert.equal(audio.isJumpscareAudioPlaying(), false);
  audio.dispose();
});

test('outdoor rain audio profile stays warm, lowpass-muffled, and free of sharp high-frequency hiss', () => {
  const dry = computeRainAudioProfile(0, true);
  assert.equal(dry.lightGain, 0);
  assert.equal(dry.heavyGain, 0);

  const lightOut = computeRainAudioProfile(0.35, true);
  const stormOut = computeRainAudioProfile(1.0, true);
  const stormIn = computeRainAudioProfile(1.0, false);

  assert.ok(lightOut.lightFilterHz <= 550, `Expected muffled outdoor light cutoff <= 550Hz, got ${lightOut.lightFilterHz}`);
  assert.ok(stormOut.lightFilterHz <= 550, `Expected muffled outdoor storm cutoff <= 550Hz, got ${stormOut.lightFilterHz}`);
  assert.ok(stormOut.heavyFilterHz <= 320, `Expected warm low outdoor heavy cutoff <= 320Hz, got ${stormOut.heavyFilterHz}`);
  assert.ok(stormIn.lightGain < stormOut.lightGain);
  assert.ok(stormIn.lightFilterHz < stormOut.lightFilterHz);
});

test('buildNightMonsters includes parcel_thief (with carried box visual while fleeing) and jumpscare_stalker', () => {
  const monsters = buildNightMonsters({
    mats: {
      makeMat: (params: THREE.MeshLambertMaterialParameters) => new THREE.MeshLambertMaterial(params),
    } as never,
    trackGeo: (g) => g,
    trackMat: (m) => m,
    trackTex: (t) => t,
  });
  const thief = monsters.find((m) => m.sim.archetype === 'parcel_thief');
  const stalker = monsters.find((m) => m.sim.archetype === 'jumpscare_stalker');
  assert.ok(thief, 'parcel_thief visual should be built');
  assert.ok(stalker, 'jumpscare_stalker visual should be built');
  assert.ok(thief!.carriedParcelGroup, 'parcel_thief should include carriedParcelGroup');

  thief!.sim.state = 'idle';
  animateNightMonsterVisual(thief!, 0, 0, 1.7, 5, 0.5);
  assert.equal(thief!.carriedParcelGroup!.visible, false);

  thief!.sim.state = 'fleeing';
  animateNightMonsterVisual(thief!, 0, 0, 1.7, 5, 1.0);
  assert.equal(thief!.carriedParcelGroup!.visible, true);

  animateNightMonsterVisual(stalker!, 0, 0, 1.7, 5, 1.2);
  assert.ok(Number.isFinite(stalker!.group.position.y));
});

test('mounted dragonfly keeps full 1.0 scale while lowering sightline obstruction for clear forward view', () => {
  assert.equal(DRAGONFLY_MOUNT_SCALE, 1.0);
  const body: PlayerBodyState = {
    x: 0,
    y: 3.0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: -8,
    yaw: 0,
    pitch: 0,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: true,
  };
  const pose = computeMountedDragonflyPose(body, 0.5, 0);
  const camY = body.y + PLAYER_MOUNT_EYE_HEIGHT;
  const relForward = -(pose.z - body.z);
  const relY = pose.y - camY;
  const headSlope = (relY + 0.6 * pose.scale) / (relForward + 0.85 * pose.scale);
  assert.ok(
    headSlope <= -0.58,
    `Expected dragonfly head crown low near bottom rim (slope <= -0.58) to clear forest view, got ${headSlope.toFixed(3)}`
  );
});

test('jumpscare_stalker is strictly blocked on deliveries 1 and 2 even on day 3+, unlocking from delivery 3 onward', () => {
  let seed = 9191;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (const earlyDelivery of [1, 2]) {
    for (let day = 1; day <= 5; day++) {
      for (let i = 0; i < 40; i++) {
        const plan = generateRouteEncounterPlan(earlyDelivery, rng, 1, {
          day,
          direction: i % 2 === 0 ? 'outbound' : 'inbound',
        });
        for (const tid of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
          for (const slot of plan[tid]) {
            assert.notEqual(
              slot.archetype,
              'jumpscare_stalker',
              `jumpscare_stalker must never appear on delivery ${earlyDelivery} (day ${day})`
            );
          }
        }
      }
    }
  }

  // From 3rd delivery onward (delivery 3+), jumpscare_stalker unlocks as days progress
  let stalkerAppeared = false;
  for (let i = 0; i < 100; i++) {
    const plan = generateRouteEncounterPlan(3, rng, 1, {
      day: 3,
      direction: i % 2 === 0 ? 'outbound' : 'inbound',
    });
    for (const tid of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
      if (plan[tid].some((s) => s.archetype === 'jumpscare_stalker')) {
        stalkerAppeared = true;
      }
    }
  }
  assert.equal(stalkerAppeared, true, 'Expected jumpscare_stalker to be eligible from delivery 3 onward');
});

test('cabin cauldron hearth audio scales smoothly by 3D proximity, pans spatially, and quiets outside cabin', () => {
  const outside = computeCabinHearthAudioProfile({
    listenerX: CABIN_HEARTH_POS.x,
    listenerY: 1.68,
    listenerZ: CABIN_HEARTH_POS.z,
    inCabin: false,
  });
  assert.equal(outside.bedGain, 0);
  assert.equal(outside.crackleGainScale, 0);
  assert.equal(outside.spatialAttenuation, 0);

  const nearCauldron = computeCabinHearthAudioProfile({
    listenerX: CABIN_HEARTH_POS.x + 0.85,
    listenerY: 1.68,
    listenerZ: CABIN_HEARTH_POS.z + 0.75,
    listenerFwdX: 0,
    listenerFwdZ: -1,
    inCabin: true,
    cauldronActive: false,
    nightFactor: 0.5,
  });
  const acrossCabin = computeCabinHearthAudioProfile({
    listenerX: 1.8,
    listenerY: 1.68,
    listenerZ: 2.2,
    listenerFwdX: 0,
    listenerFwdZ: -1,
    inCabin: true,
    cauldronActive: false,
    nightFactor: 0.5,
  });
  const brewingNear = computeCabinHearthAudioProfile({
    listenerX: CABIN_HEARTH_POS.x + 0.85,
    listenerY: 1.68,
    listenerZ: CABIN_HEARTH_POS.z + 0.75,
    listenerFwdX: 0,
    listenerFwdZ: -1,
    inCabin: true,
    cauldronActive: true,
    nightFactor: 0.5,
  });

  assert.ok(nearCauldron.proximity > acrossCabin.proximity);
  assert.ok(nearCauldron.spatialAttenuation > acrossCabin.spatialAttenuation * 2.5);
  assert.ok(nearCauldron.bedFilterHz > acrossCabin.bedFilterHz);
  assert.ok(nearCauldron.crackleGainScale > acrossCabin.crackleGainScale);
  assert.ok(nearCauldron.stereoPan < -0.5, 'Facing -Z from doorway, cauldron hearth on cabin left should pan left');
  assert.ok(brewingNear.bedGain > nearCauldron.bedGain);
  assert.ok(nearCauldron.bedGain <= 0.08, 'Hearth fire volume should remain calm and cozy');
});

test('audio bus gain calculation applies boosted headroom, clamps volumes, and mutes cleanly', () => {
  assert.equal(MASTER_HEADROOM_BOOST, 1.85);
  const full = computeAudioBusGains({
    muted: false,
    masterVolume: 1,
    sfxVolume: 0.8,
    ambienceVolume: 0.65,
    voicesVolume: 0.9,
  });
  assert.equal(full.masterGain, MASTER_HEADROOM_BOOST);
  assert.equal(full.sfxGain, 0.8);
  assert.equal(full.ambienceGain, 0.65);
  assert.equal(full.voicesGain, 0.9);

  const muted = computeAudioBusGains({
    muted: true,
    masterVolume: 1,
    sfxVolume: 1,
    ambienceVolume: 1,
    voicesVolume: 1,
  });
  assert.equal(muted.masterGain, 0);

  const clamped = computeAudioBusGains({
    muted: false,
    masterVolume: 4.5,
    sfxVolume: -0.4,
    ambienceVolume: Number.NaN,
    voicesVolume: 1.5,
  });
  assert.equal(clamped.masterGain, MASTER_HEADROOM_BOOST);
  assert.equal(clamped.sfxGain, 0);
  assert.equal(clamped.ambienceGain, 1);
  assert.equal(clamped.voicesGain, 1);

  const audio = new GameAudio();
  audio.setVolumeSettings({
    masterVolume: 0.75,
    sfxVolume: 0.85,
    ambienceVolume: 0.6,
    voicesVolume: 0.95,
  });
  audio.playVolumePreview('sfx');
  audio.playVolumePreview('ambience');
  audio.playVolumePreview('voices');
  audio.dispose();
});

test('saveData defaults missing volume settings to 1 and clamps out-of-range volume inputs', () => {
  const legacySanitized = sanitizeSerializableProgress({
    day: 1,
    settings: {
      headBobEnabled: false,
      ps1JitterEnabled: false,
      muted: true,
      difficulty: 'normal',
      inputModePreference: 'pc',
    },
  });
  assert.ok(legacySanitized !== null);
  assert.equal(legacySanitized.settings.masterVolume, 1);
  assert.equal(legacySanitized.settings.sfxVolume, 1);
  assert.equal(legacySanitized.settings.ambienceVolume, 1);
  assert.equal(legacySanitized.settings.voicesVolume, 1);
  assert.equal(legacySanitized.settings.muted, true);

  const clampedSanitized = sanitizeSerializableProgress({
    day: 2,
    settings: {
      headBobEnabled: true,
      ps1JitterEnabled: true,
      muted: false,
      masterVolume: 2.8,
      sfxVolume: -0.5,
      ambienceVolume: 0.42,
      voicesVolume: Number.NaN,
      difficulty: 'normal',
      inputModePreference: 'auto',
    },
  });
  assert.ok(clampedSanitized !== null);
  assert.equal(clampedSanitized.settings.masterVolume, 1);
  assert.equal(clampedSanitized.settings.sfxVolume, 0);
  assert.equal(clampedSanitized.settings.ambienceVolume, 0.42);
  assert.equal(clampedSanitized.settings.voicesVolume, 1);
});

test('night forest whispers and daytime scattered nature sounds rotate without repetition and stay warm/spaced', () => {
  assert.ok(NIGHT_FOREST_SOUND_VARIANTS.includes('whisper_distant'));
  assert.ok(NIGHT_FOREST_SOUND_VARIANTS.includes('ghostly_sigh'));
  assert.ok(DAY_NATURE_SOUND_VARIANTS.includes('day_bird_soft'));
  assert.ok(DAY_NATURE_SOUND_VARIANTS.includes('day_cricket'));
  assert.ok(DAY_NATURE_SOUND_VARIANTS.includes('day_cicada'));

  let prevNight: (typeof NIGHT_FOREST_SOUND_VARIANTS)[number] | null = null;
  for (let i = 0; i < 40; i++) {
    const next: (typeof NIGHT_FOREST_SOUND_VARIANTS)[number] = selectNextAmbientVariant(
      NIGHT_FOREST_SOUND_VARIANTS,
      prevNight,
      (i * 0.27) % 1
    );
    assert.notEqual(next, prevNight, 'Night ambient variants should not repeat consecutively');
    prevNight = next;
  }

  let prevDay: (typeof DAY_NATURE_SOUND_VARIANTS)[number] | null = null;
  for (let i = 0; i < 40; i++) {
    const next: (typeof DAY_NATURE_SOUND_VARIANTS)[number] = selectNextAmbientVariant(
      DAY_NATURE_SOUND_VARIANTS,
      prevDay,
      (i * 0.31) % 1
    );
    assert.notEqual(next, prevDay, 'Day nature variants should not repeat consecutively');
    prevDay = next;
  }

  const pos = computeScatteredNaturePosition(10, 2, -5, 11, 24, Math.PI * 0.25, 2.5, 0.5, 0, -1);
  assert.ok(pos.distance >= 11 && pos.distance <= 24);
  assert.ok(pos.stereoPan >= -1 && pos.stereoPan <= 1);
  assert.equal(pos.y, 4.5);

  const dayOutdoors = computeDayNatureAudioProfile(0.1, true);
  assert.equal(dayOutdoors.active, true);
  assert.ok(dayOutdoors.intervalMinSec >= 3.0);
  assert.ok(dayOutdoors.intervalMaxSec <= 7.0);
  assert.ok(dayOutdoors.maxFilterHz <= 2500, 'Daytime nature filter cutoff must avoid harsh highs');

  const dayIndoors = computeDayNatureAudioProfile(0.1, false);
  assert.equal(dayIndoors.active, false);

  const nightOutdoors = computeDayNatureAudioProfile(0.85, true);
  assert.equal(nightOutdoors.active, false);
});

test('computeRaincoatReminderMessage alerts outdoors in rain without raincoat and resets cleanly when sheltered or dry', () => {
  const dry = computeRaincoatReminderMessage({
    rainIntensity: 0.05,
    inCabin: false,
    wearingRaincoat: false,
    hasRaincoat: true,
    isTouchControl: false,
    cooldownRemaining: 0,
  });
  assert.equal(dry.message, null);
  assert.equal(dry.resetCooldown, true);

  const indoors = computeRaincoatReminderMessage({
    rainIntensity: 0.8,
    inCabin: true,
    wearingRaincoat: false,
    hasRaincoat: true,
    isTouchControl: false,
    cooldownRemaining: 5,
  });
  assert.equal(indoors.message, null);
  assert.equal(indoors.resetCooldown, true);

  const wearing = computeRaincoatReminderMessage({
    rainIntensity: 0.8,
    inCabin: false,
    wearingRaincoat: true,
    hasRaincoat: true,
    isTouchControl: false,
    cooldownRemaining: 5,
  });
  assert.equal(wearing.message, null);
  assert.equal(wearing.resetCooldown, true);

  const pcWarn = computeRaincoatReminderMessage({
    rainIntensity: 0.5,
    inCabin: false,
    wearingRaincoat: false,
    hasRaincoat: true,
    isTouchControl: false,
    cooldownRemaining: 0,
  });
  assert.ok(pcWarn.message && !pcWarn.message.includes('[V]') && !pcWarn.message.toLowerCase().includes('botão'));

  const touchWarn = computeRaincoatReminderMessage({
    rainIntensity: 0.5,
    inCabin: false,
    wearingRaincoat: false,
    hasRaincoat: true,
    isTouchControl: true,
    cooldownRemaining: 0,
  });
  assert.ok(touchWarn.message && !touchWarn.message.toLowerCase().includes('botão'));

  const rackWarn = computeRaincoatReminderMessage({
    rainIntensity: 0.5,
    inCabin: false,
    wearingRaincoat: false,
    hasRaincoat: false,
    isTouchControl: false,
    cooldownRemaining: 0,
  });
  assert.ok(rackWarn.message && rackWarn.message.includes('cabideiro'));

  const throttled = computeRaincoatReminderMessage({
    rainIntensity: 0.5,
    inCabin: false,
    wearingRaincoat: false,
    hasRaincoat: true,
    isTouchControl: false,
    cooldownRemaining: 12,
  });
  assert.equal(throttled.message, null);
  assert.equal(throttled.resetCooldown, false);
});

test('Polaroid camera lens upgrades, zoom stepping, and centered subject framing work deterministically', () => {
  assert.equal(CAMERA_LENS_UPGRADES.length, 4);
  const std = getCameraZoomBounds(0);
  const astral = getCameraZoomBounds(3);
  assert.ok(astral.maxZoom > std.maxZoom);
  assert.equal(clampCameraZoom(99, 0), std.maxZoom);
  assert.equal(clampCameraZoom(0.2, 0), std.minZoom);

  const zUp = stepCameraZoom(1.0, 2, 0);
  assert.equal(zUp, Number((1.0 + 2 * std.step).toFixed(2)));
  const zDown = stepCameraZoom(zUp, -5, 0);
  assert.equal(zDown, std.minZoom);

  // Centered creature in crosshair wins over off-axis creature
  const result = evaluateCameraShotTargets(
    { x: 0, y: 1.7, z: 0 },
    { x: 0, y: 0, z: -1 },
    72,
    1.6,
    [
      { id: 'rabbit', x: 3.2, y: 0.6, z: -8, radius: 0.6 },
      { id: 'fox', x: 0.1, y: 1.5, z: -10, radius: 0.8 },
      { id: 'deer', x: 0, y: 1.5, z: 12, radius: 1.2 }, // behind camera
    ]
  );
  assert.ok(result.primaryTarget);
  assert.equal(result.primaryTarget.id, 'fox');
  assert.equal(result.allTargets.some((t) => t.id === 'deer'), false);

  // Higher zoom detects creatures farther away cleanly
  const farZoom1 = evaluateCameraShotTargets(
    { x: 0, y: 1.7, z: 0 },
    { x: 0, y: 0, z: -1 },
    72,
    1.0,
    [{ id: 'owl', x: 0, y: 2.0, z: -44, radius: 0.8 }]
  );
  const farZoom2 = evaluateCameraShotTargets(
    { x: 0, y: 1.7, z: 0 },
    { x: 0, y: 0, z: -1 },
    72,
    2.2,
    [{ id: 'owl', x: 0, y: 2.0, z: -44, radius: 0.8 }]
  );
  assert.equal(farZoom1.primaryTarget, null);
  assert.equal(farZoom2.primaryTarget?.id, 'owl');
});

test('3D Bestiary covers all 40 species, towns, and residents across 5 categories, index navigation, and discovery registration', () => {
  assert.equal(BESTIARY_CATEGORIES.length, 5);
  assert.equal(BESTIARY_TOTAL_ENTRIES, 40);
  assert.equal(BESTIARY_ENTRIES.length, 40);
  assert.equal(BESTIARY_TOTAL_SPREADS, 41); // Spread 0 Index + 40 entries

  assert.equal(clampBestiarySpread(-3), 0);
  assert.equal(clampBestiarySpread(999), 40);
  assert.equal(getBestiaryEntryForSpread(0), null);
  const firstEntry = getBestiaryEntryForSpread(1)!;
  assert.equal(firstEntry.category, 'hostile');
  assert.equal(getBestiarySpreadForEntry(firstEntry.id), 1);

  const reg = registerBestiaryPhotoSubjects(['fox'], ['fox', 'shadow_puller', 'bogus' as never]);
  assert.deepEqual(reg.newlyDiscoveredIds, ['shadow_puller']);
  assert.deepEqual(reg.updatedPhotoIds, ['fox', 'shadow_puller']);
  assert.equal(reg.alertMessage, 'Foto adicionada ao Bestiário');
  assert.ok(reg.nextIds.includes('fox') && reg.nextIds.includes('shadow_puller'));

  const rows = getBestiaryCategoryIndexRows(reg.nextIds);
  assert.equal(rows.length, 5);
  assert.equal(rows[0].startSpread, 1);
  assert.equal(rows[0].discoveredCount, 1);
  assert.equal(rows[2].discoveredCount, 1);
  assert.equal(rows[3].category.id, 'towns');
  assert.equal(rows[3].totalCount, 3);
  assert.equal(rows[4].category.id, 'residents');
  assert.equal(rows[4].totalCount, 15);
  for (const row of rows) {
    assert.equal(resolveIndexCategoryClick((row.uvYMin + row.uvYMax) * 0.5, reg.nextIds), row.startSpread);
  }
  assert.equal(resolveIndexCategoryClick(0.05, reg.nextIds), null);

  // saveData preserves bestiary, telephoto cameraLensLevel, and wide-angle level within 40-key limit
  const saved = sanitizeSerializableProgress({
    day: 2,
    upgrades: { ...createInitialUpgrades(), cameraLensLevel: 2, cameraWideAngleLevel: 3 },
    bestiary: {
      unlocked: true,
      discoveredIds: ['fox', 'fox', 'shadow_puller', 'invalid_id' as never],
      lastPage: 17,
    },
  });
  assert.ok(saved);
  assert.equal(saved.upgrades.cameraLensLevel, 2);
  assert.equal(saved.upgrades.cameraWideAngleLevel, 3);
  assert.equal(saved.bestiary?.unlocked, true);
  assert.deepEqual(saved.bestiary?.discoveredIds, ['fox', 'shadow_puller']);
  assert.equal(saved.bestiary?.lastPage, 17);
  assert.ok(Object.keys(saved).length <= 40);

  // Legacy saves without cameraWideAngleLevel default cleanly to 0
  const legacySaved = sanitizeSerializableProgress({
    day: 1,
    upgrades: { ...createInitialUpgrades(), cameraLensLevel: 1 },
  });
  assert.ok(legacySaved);
  assert.equal(legacySaved.upgrades.cameraWideAngleLevel, 0);

  // Headless audio calls for study kit, Polaroid shutter/develop, and book pages
  const audio = new GameAudio();
  assert.doesNotThrow(() => {
    audio.playStudyPickupClothAndStrap();
    audio.playPolaroidShutter();
    audio.playPolaroidDevelop();
    audio.playBestiaryBookToggle(true);
    audio.playBestiaryPageFlip();
    audio.playBestiaryBookToggle(false);
  });
  audio.dispose();
});

test('town vendor sells telephoto and wide-angle camera lens upgrades up to level 3, expanding zoom & FOV limits', () => {
  assert.equal(CAMERA_WIDE_ANGLE_UPGRADES.length, 4);
  let coins = 300;
  let upgrades = createInitialUpgrades();
  const consumables = createInitialConsumables();

  assert.equal(upgrades.cameraLensLevel, 0);
  assert.equal(upgrades.cameraWideAngleLevel, 0);
  const initialBounds = getCameraZoomBounds(upgrades.cameraLensLevel, upgrades.cameraWideAngleLevel);
  assert.equal(initialBounds.minZoom, 1.0);
  assert.equal(initialBounds.maxZoom, 2.2);

  // Insufficient coins check for telephoto (cost 32) and wide-angle (cost 28)
  const failTele = purchaseShopOffer('map_stall', 'camera_telephoto', 10, upgrades, consumables);
  assert.equal(failTele.ok, false);
  const failWide = purchaseShopOffer('map_stall', 'camera_wide_angle', 10, upgrades, consumables);
  assert.equal(failWide.ok, false);

  // Upgrade Telephoto 1..3 -> maxZoom reaches 5.5x, then rejects level 4 at MÁXIMO
  for (let lvl = 1; lvl <= 3; lvl++) {
    const res = purchaseShopOffer('map_stall', 'camera_telephoto', coins, upgrades, consumables);
    assert.equal(res.ok, true);
    coins = res.barkCoins;
    upgrades = res.upgrades;
    assert.equal(upgrades.cameraLensLevel, lvl);
  }
  const teleMax = purchaseShopOffer('map_stall', 'camera_telephoto', coins, upgrades, consumables);
  assert.equal(teleMax.ok, false);
  assert.equal(
    SHOP_CATALOG.map_stall.offers.find((o) => o.id === 'camera_telephoto')!.statusLabel(upgrades, consumables),
    'MÁXIMO'
  );

  // Upgrade Wide-Angle 1..3 -> minZoom drops to 0.7x, then rejects level 4 at MÁXIMO
  for (let lvl = 1; lvl <= 3; lvl++) {
    const res = purchaseShopOffer('map_stall', 'camera_wide_angle', coins, upgrades, consumables);
    assert.equal(res.ok, true);
    coins = res.barkCoins;
    upgrades = res.upgrades;
    assert.equal(upgrades.cameraWideAngleLevel, lvl);
  }
  const wideMax = purchaseShopOffer('map_stall', 'camera_wide_angle', coins, upgrades, consumables);
  assert.equal(wideMax.ok, false);
  assert.equal(
    SHOP_CATALOG.map_stall.offers.find((o) => o.id === 'camera_wide_angle')!.statusLabel(upgrades, consumables),
    'MÁXIMO'
  );

  const combined = getCameraZoomBounds(upgrades.cameraLensLevel, upgrades.cameraWideAngleLevel);
  assert.equal(combined.minZoom, 0.7);
  assert.equal(combined.maxZoom, 5.5);

  // Stepping across 1.0x boundary navigates cleanly between 0.7x wide-angle and 5.5x telephoto
  let z = 1.0;
  z = stepCameraZoom(z, -3, upgrades.cameraLensLevel, upgrades.cameraWideAngleLevel);
  assert.equal(z, 0.7);
  assert.equal(getCameraFovForZoom(z), 100);

  z = stepCameraZoom(z, 3, upgrades.cameraLensLevel, upgrades.cameraWideAngleLevel);
  assert.equal(z, 1.0);
  assert.equal(getCameraFovForZoom(z), 70);

  z = stepCameraZoom(z, 1, upgrades.cameraLensLevel, upgrades.cameraWideAngleLevel);
  assert.equal(z, 1.5);
  assert.ok(getCameraFovForZoom(z) < 50);

  // Wide-angle 0.7x captures wide off-axis subjects (~44 deg) that 1.0x misses
  const wideSubject = [{ id: 'deer' as const, x: 9.8, y: 1.7, z: -10, radius: 0.7 }];
  const shotAt1x = evaluateCameraShotTargets(
    { x: 0, y: 1.7, z: 0 },
    { x: 0, y: 0, z: -1 },
    70,
    1.0,
    wideSubject
  );
  const shotAtWide = evaluateCameraShotTargets(
    { x: 0, y: 1.7, z: 0 },
    { x: 0, y: 0, z: -1 },
    70,
    0.7,
    wideSubject
  );
  assert.equal(shotAt1x.primaryTarget, null);
  assert.equal(shotAtWide.primaryTarget?.id, 'deer');
});

test('3D Bestiary uses >=1024x1280 crisp page resolution, [Z] Bestiary shortcut, and 4-stage 1.6s Polaroid neck-strap pickup', () => {
  assert.ok(BESTIARY_PAGE_CANVAS_WIDTH >= 1024);
  assert.ok(BESTIARY_PAGE_CANVAS_HEIGHT >= 1280);

  // Touch prompt adaptation maps [X] -> Câmera and [Z] -> Bestiário cleanly
  assert.equal(
    adaptControlPromptText(
      'Depois, use [X] para sacar a câmera e [Z] para abrir o Bestiário.',
      'touch'
    ),
    'Depois, toque em Câmera para fotografar e em Bestiário para ler.'
  );

  // 4 stages across 1.6s:
  // Stage 1 (0.0-0.4s): lifts from desk toward center FPP with overhead strap arch
  const s1Start = evaluateStudyPickupChoreography(0.01);
  const s1End = evaluateStudyPickupChoreography(0.38 / 1.6);
  assert.equal(s1Start.stage, 1);
  assert.equal(s1End.stage, 1);
  assert.ok(s1End.camPos[1] > s1Start.camPos[1]);
  assert.equal(s1Start.bookVisible, true);

  // Stage 2 (0.4-1.0s): rises over top of head/camera with widened open strap arch
  const s2Mid = evaluateStudyPickupChoreography(0.75 / 1.6);
  assert.equal(s2Mid.stage, 2);
  assert.ok(s2Mid.camPos[1] > 0.12);
  assert.ok(s2Mid.camPos[2] > -0.35);
  assert.ok(s2Mid.strapScale[0] > s1End.strapScale[0]);

  // Stage 3 (1.0-1.5s): descends smoothly toward chest with gentle pendulum swing
  const s3Mid = evaluateStudyPickupChoreography(1.22 / 1.6);
  const s3Late = evaluateStudyPickupChoreography(1.46 / 1.6);
  assert.equal(s3Mid.stage, 3);
  assert.equal(s3Late.stage, 3);
  assert.ok(s3Late.camPos[1] < -0.4);
  assert.ok(Math.abs(s3Mid.camRot[2]) > 0.01);
  assert.equal(s3Late.bookVisible, false);

  // Stage 4 (1.5-1.6s): settles gently onto chest below FOV
  const s4End = evaluateStudyPickupChoreography(0.99);
  assert.equal(s4End.stage, 4);
  assert.ok(s4End.camPos[1] <= -0.6);
});

test('3D Bestiary uses HUD Google Font (Silkscreen), awaits document.fonts safely, and keeps right-page copy concise', async () => {
  assert.ok(BESTIARY_PIXEL_FONT_FAMILY.includes('Silkscreen'));
  assert.ok(BESTIARY_PIXEL_FONT_FAMILY.includes('Press Start 2P'));
  const loaded = await ensureBestiaryPixelFontLoaded();
  assert.equal(typeof loaded, 'boolean');

  for (const entry of BESTIARY_ENTRIES) {
    assert.ok(entry.lore.length <= 120, `lore too long for ${entry.id}: ${entry.lore.length}`);
    assert.ok(
      entry.survivalTip.length <= 135,
      `survivalTip too long for ${entry.id}: ${entry.survivalTip.length}`
    );
  }
});

test('cabin photo gallery board pins all discovered creature, town, resident & scenic Polaroids inside crisp non-overlapping grid slots', () => {
  assert.equal(PHOTO_GALLERY_MAX_SLOTS, 48);
  const slots = computePhotoGallerySlotLayouts(
    PHOTO_GALLERY_CANVAS_WIDTH,
    PHOTO_GALLERY_CANVAS_HEIGHT
  );
  assert.equal(slots.length, PHOTO_GALLERY_MAX_SLOTS);
  for (const slot of slots) {
    assert.ok(slot.centerX - slot.cardW / 2 > 0);
    assert.ok(slot.centerX + slot.cardW / 2 < PHOTO_GALLERY_CANVAS_WIDTH);
    assert.ok(slot.centerY - slot.cardH / 2 > 75);
    assert.ok(slot.centerY + slot.cardH / 2 < PHOTO_GALLERY_CANVAS_HEIGHT);
  }

  const fakeCanvas = {
    width: PHOTO_GALLERY_CANVAS_WIDTH,
    height: PHOTO_GALLERY_CANVAS_HEIGHT,
    getContext: () => null,
  } as unknown as HTMLCanvasElement;

  const emptyStats = drawCabinPhotoGalleryCanvas(fakeCanvas, [], {}, []);
  assert.deepEqual(emptyStats, { totalPinned: 0, creatureCount: 0, scenicCount: 0 });

  const scenic = Array.from({ length: MAX_SCENIC_POLAROID_PHOTOS }, (_, idx) => ({
    id: `scenic_${idx}`,
    label: `Floresta · Dia ${idx + 1}`,
    day: idx + 1,
    dataUrl: 'data:image/png;base64,AAA',
  }));
  const pins = buildPhotoGalleryPinEntries(['shadow_puller', 'fox', 'owl'], {}, scenic);
  assert.equal(pins.length, 3 + MAX_SCENIC_POLAROID_PHOTOS);
  assert.equal(pins[0].id, 'shadow_puller');
  assert.equal(pins[0].kind, 'bestiary');
  assert.equal(pins[3].kind, 'scenic');

  const populatedStats = drawCabinPhotoGalleryCanvas(
    fakeCanvas,
    ['shadow_puller', 'fox', 'owl'],
    {},
    scenic
  );
  assert.deepEqual(populatedStats, {
    totalPinned: 3 + MAX_SCENIC_POLAROID_PHOTOS,
    creatureCount: 3,
    scenicCount: MAX_SCENIC_POLAROID_PHOTOS,
  });

  // Full 40-entry Bestiary plus 6 scenic Polaroids fits cleanly within 48 corkboard slots
  const allEntryIds = BESTIARY_ENTRIES.map((e) => e.id);
  const fullStats = drawCabinPhotoGalleryCanvas(fakeCanvas, allEntryIds, {}, scenic);
  assert.equal(fullStats.totalPinned, BESTIARY_TOTAL_ENTRIES + MAX_SCENIC_POLAROID_PHOTOS);
  assert.equal(fullStats.creatureCount, BESTIARY_TOTAL_ENTRIES);
  assert.equal(fullStats.scenicCount, MAX_SCENIC_POLAROID_PHOTOS);
});

test('drawBestiarySpreadPages with drawText: false skips canvas text while preserving Polaroid card and silhouette', () => {
  const createSpyCanvas = () => {
    const texts: string[] = [];
    let rects = 0;
    const ctx = {
      imageSmoothingEnabled: true,
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      letterSpacing: '0px',
      fillRect: () => {
        rects += 1;
      },
      strokeRect: () => {},
      clearRect: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      stroke: () => {},
      save: () => {},
      restore: () => {},
      translate: () => {},
      rotate: () => {},
      scale: () => {},
      fillText: (txt: string) => {
        texts.push(txt);
      },
      measureText: (txt: string) => ({ width: txt.length * 10 }),
      drawImage: () => {},
      createLinearGradient: () => ({ addColorStop: () => {} }),
    };
    return {
      canvas: {
        width: BESTIARY_PAGE_CANVAS_WIDTH,
        height: BESTIARY_PAGE_CANVAS_HEIGHT,
        getContext: () => ctx,
      } as unknown as HTMLCanvasElement,
      texts,
      getRectCount: () => rects,
    };
  };

  // Spread 0 (Index): zero canvas fillText calls when drawText: false
  const left0 = createSpyCanvas();
  const right0 = createSpyCanvas();
  drawBestiarySpreadPages(left0.canvas, right0.canvas, 0, [], {}, { drawText: false });
  assert.equal(left0.texts.length, 0);
  assert.equal(right0.texts.length, 0);

  // Spread 1 (Undiscovered creature): Polaroid & black silhouette drawn on left, zero text on either page
  const left1 = createSpyCanvas();
  const right1 = createSpyCanvas();
  drawBestiarySpreadPages(left1.canvas, right1.canvas, 1, [], {}, { drawText: false });
  assert.equal(left1.texts.length, 0);
  assert.equal(right1.texts.length, 0);
  assert.ok(left1.getRectCount() > right1.getRectCount());

  // Legacy default (drawText omitted / true) continues drawing canvas text
  const leftDefault = createSpyCanvas();
  const rightDefault = createSpyCanvas();
  drawBestiarySpreadPages(leftDefault.canvas, rightDefault.canvas, 1, [], {});
  assert.ok(leftDefault.texts.includes('???'));
  assert.ok(rightDefault.texts.some((t) => t.includes('ESPÉCIE DESCONHECIDA')));
});

test('cabin bed is walkable, walls/ceiling block corner clipping, and photo gallery board is a solid collider', () => {
  const colliders = createStaticColliders();
  const makeBody = (x: number, y: number, z: number, yaw = 0): PlayerBodyState => ({
    x,
    y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  });

  // 1. Jump from beside the bed (-1.25, 0, 2.2) onto the mattress (-X direction, yaw = Math.PI/2)
  const bedBody = makeBody(-1.25, 0, 2.2, Math.PI / 2);
  stepPlayerMovement(
    bedBody,
    { forward: 1, strafe: 0, sprint: false, jumpJustPressed: true, jumpHeld: true, ascend: 0 },
    1 / 60,
    colliders,
    100
  );
  for (let i = 0; i < 60; i++) {
    stepPlayerMovement(
      bedBody,
      { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: true, ascend: 0 },
      1 / 60,
      colliders,
      100
    );
  }
  assert.equal(bedBody.grounded, true);
  assert.ok(Math.abs(bedBody.y - 0.75) < 0.02, `Expected player standing on bed top y=0.75, got ${bedBody.y}`);
  // Photo gallery board collider stops body from clipping into West wall/board at bed height
  assert.ok(
    bedBody.x >= -2.57 - 0.02,
    `Expected bed + photo gallery board + West wall to keep player inside cabin, got x=${bedBody.x}`
  );

  // 2. Repeatedly sprint & jump directly into West/Front wall corner from top of bed: never escape cabin walls
  const cornerBody = makeBody(-2.3, 0.75, 2.7, (3 * Math.PI) / 4); // facing (-X, +Z) wall corner
  const ceilingCap = cabinCeilingMaxYAt(-2.3, 2.7);
  for (let i = 0; i < 180; i++) {
    stepPlayerMovement(
      cornerBody,
      {
        forward: 1,
        strafe: 0,
        sprint: true,
        jumpJustPressed: i % 25 === 0,
        jumpHeld: true,
        ascend: 0,
        sprintBoostActive: true,
      },
      0.04,
      colliders,
      100
    );
    assert.ok(
      cornerBody.y <= ceilingCap + 0.01,
      `Expected player y=${cornerBody.y} clamped under cabin ceiling ${ceilingCap}`
    );
  }
  assert.ok(
    cornerBody.x >= -3.2 + PLAYER_RADIUS - 0.02 && cornerBody.z <= 3.2 - PLAYER_RADIUS + 0.02,
    `Expected player trapped safely inside cabin walls, got (${cornerBody.x}, ${cornerBody.z})`
  );

  // 3. Photo gallery board solid collider blocks horizontal penetration at wall height (y=0.75)
  const pushedFromBoard = resolveHorizontalCollision(-3.12, 0.75, 2.06, PLAYER_RADIUS, colliders);
  assert.ok(
    pushedFromBoard.x >= -3.02 + PLAYER_RADIUS - 0.01,
    `Expected photo gallery board to push player out to x >= ${-3.02 + PLAYER_RADIUS}, got ${pushedFromBoard.x}`
  );
});

test('cabin door solid OBB blocks sprint tunneling when closed and swings onto porch while staying solid', () => {
  const doorCollider = createCabinDoorCollider();
  const colliders = [...createStaticColliders(), doorCollider];

  // Closed door blocks even high-speed sprint-boost at large frame dt (0.05s) without tunneling
  syncCabinDoorCollider(doorCollider, 0);
  const sprintBody: PlayerBodyState = {
    x: 0,
    y: 0,
    z: 2.6,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    pitch: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    walkDistance: 0,
    isMounted: false,
  };
  for (let i = 0; i < 40; i++) {
    stepPlayerMovement(
      sprintBody,
      {
        forward: 1,
        strafe: 0,
        sprint: true,
        jumpJustPressed: false,
        jumpHeld: false,
        ascend: 0,
        sprintBoostActive: true,
      },
      0.05,
      colliders,
      100
    );
  }
  assert.ok(
    sprintBody.z < 3.31 - PLAYER_RADIUS + 0.03,
    `Expected closed door to prevent sprint tunneling, got z=${sprintBody.z}`
  );

  // Partially open (openProgress = 0.28) still blocks center doorway
  syncCabinDoorCollider(doorCollider, 0.28);
  const partialCheck = resolveHorizontalCollision(0, 0, 3.45, PLAYER_RADIUS, colliders);
  assert.ok(
    Math.hypot(partialCheck.x - 0, partialCheck.z - 3.45) > 0.15,
    'Expected partially open door leaf to still obstruct doorway center'
  );

  // Fully open (openProgress = 1) clears doorway center (x=0.1, z=3.45) while swung-open door panel on porch remains solid
  syncCabinDoorCollider(doorCollider, 1);
  const centerClear = resolveHorizontalCollision(0.15, 0, 3.45, PLAYER_RADIUS, colliders);
  assert.ok(
    Math.abs(centerClear.x - 0.15) < 0.01 && Math.abs(centerClear.z - 3.45) < 0.01,
    `Expected doorway center to be passable when open, got (${centerClear.x}, ${centerClear.z})`
  );

  // Open door leaf extends along x ≈ -0.79, z ≈ 3.45..4.97 on porch and stays physically solid
  const openLeafPush = resolveHorizontalCollision(-0.78, 0, 4.25, PLAYER_RADIUS, colliders);
  assert.ok(
    Math.abs(openLeafPush.x - -0.78) > 0.3,
    `Expected swung-open door panel to stay solid on porch, got x=${openLeafPush.x}`
  );
});

test('parchment scroll animation unrolls from center cylinders, hides text until open, and rolls shut smoothly', () => {
  // 1. Roll positions start with top and bottom cylinders meeting in center (0px exposed sheet) and end at outer edges
  const closedRolls = computeScrollRollPositions(240, 17, 0);
  assert.equal(closedRolls.openBodyHeight, 0);
  assert.equal(closedRolls.topRollY + 17, closedRolls.bottomRollY);
  assert.equal(closedRolls.bottomRollY, 120);

  const openRolls = computeScrollRollPositions(240, 17, 1);
  assert.equal(openRolls.topRollY, 0);
  assert.equal(openRolls.bottomRollY, 240 - 17);
  assert.equal(openRolls.openBodyHeight, 240 - 34);

  // 2. Single scroll opening (Carta de Entregas): ease-out progress, text hidden until final instants
  const openStart = computeSingleScrollState('opening', 0, LIST_SCROLL_OPEN_MS, LIST_SCROLL_CLOSE_MS, 0);
  assert.equal(openStart.phase, 'opening');
  assert.equal(openStart.progress, 0);
  assert.equal(openStart.contentVisible, false);

  const openMid = computeSingleScrollState('opening', LIST_SCROLL_OPEN_MS * 0.5, LIST_SCROLL_OPEN_MS, LIST_SCROLL_CLOSE_MS, 0);
  assert.ok(openMid.progress > 0.75, `Expected ease-out progress > 0.75 at midpoint, got ${openMid.progress}`);
  assert.equal(openMid.contentVisible, false);

  const openEnd = computeSingleScrollState('opening', LIST_SCROLL_OPEN_MS, LIST_SCROLL_OPEN_MS, LIST_SCROLL_CLOSE_MS, 0);
  assert.equal(openEnd.phase, 'open');
  assert.equal(openEnd.progress, 1);
  assert.equal(openEnd.contentVisible, true);

  // 3. Closing: hides content immediately at 0ms and uses ease-in back to 0
  const closeStart = computeSingleScrollState('closing', 0, LIST_SCROLL_OPEN_MS, LIST_SCROLL_CLOSE_MS, 1);
  assert.equal(closeStart.phase, 'closing');
  assert.equal(closeStart.contentVisible, false);
  assert.equal(closeStart.progress, 1);

  const closeMid = computeSingleScrollState('closing', LIST_SCROLL_CLOSE_MS * 0.5, LIST_SCROLL_OPEN_MS, LIST_SCROLL_CLOSE_MS, 1);
  assert.equal(closeMid.contentVisible, false);
  assert.ok(closeMid.progress > 0.7 && closeMid.progress < 0.8, `Expected ease-in closing curve near 0.75, got ${closeMid.progress}`);

  const closeDone = computeSingleScrollState('closing', LIST_SCROLL_CLOSE_MS, LIST_SCROLL_OPEN_MS, LIST_SCROLL_CLOSE_MS, 1);
  assert.equal(closeDone.phase, 'closed');
  assert.equal(closeDone.progress, 0);
  assert.equal(closeDone.contentVisible, false);

  // 4. Rapid re-open mid-close resumes smoothly from current progress without snapping to 0
  const rapidReopen = computeSingleScrollState('opening', 0, LIST_SCROLL_OPEN_MS, LIST_SCROLL_CLOSE_MS, 0.55);
  assert.equal(rapidReopen.phase, 'opening');
  assert.ok(Math.abs(rapidReopen.progress - 0.55) < 0.01);
  assert.equal(rapidReopen.contentVisible, false);
});

test('order board 3 parchment scrolls open in 0.06s cascade and hide content immediately on close', () => {
  assert.equal(BOARD_SCROLL_STAGGER_MS, 60);

  // At t=0ms: all 3 scrolls start closed with hidden content
  const t0 = computeCascadeScrollsState('opening', 0, 3, BOARD_SCROLL_OPEN_MS, BOARD_SCROLL_STAGGER_MS, BOARD_SCROLL_CLOSE_MS);
  assert.equal(t0.phase, 'opening');
  assert.deepEqual(
    t0.items.map((it) => [it.progress, it.contentVisible]),
    [
      [0, false],
      [0, false],
      [0, false],
    ]
  );

  // At t=90ms: scroll 0 > scroll 1 > scroll 2 === 0 (due to 120ms delay on 3rd scroll)
  const t90 = computeCascadeScrollsState('opening', 90, 3, BOARD_SCROLL_OPEN_MS, BOARD_SCROLL_STAGGER_MS, BOARD_SCROLL_CLOSE_MS);
  assert.ok(t90.items[0].progress > t90.items[1].progress);
  assert.ok(t90.items[1].progress > 0);
  assert.equal(t90.items[2].progress, 0);
  assert.ok(t90.items.every((it) => !it.contentVisible));

  // At t=390ms: scroll 0 finished opening & revealed content; scroll 1 & 2 still finishing
  const t390 = computeCascadeScrollsState('opening', 390, 3, BOARD_SCROLL_OPEN_MS, BOARD_SCROLL_STAGGER_MS, BOARD_SCROLL_CLOSE_MS);
  assert.equal(t390.phase, 'opening');
  assert.equal(t390.items[0].contentVisible, true);
  assert.equal(t390.items[1].contentVisible, false);
  assert.equal(t390.items[2].contentVisible, false);

  // At t=500ms (380 + 120): all 3 scrolls open and readable
  const t500 = computeCascadeScrollsState('opening', 500, 3, BOARD_SCROLL_OPEN_MS, BOARD_SCROLL_STAGGER_MS, BOARD_SCROLL_CLOSE_MS);
  assert.equal(t500.phase, 'open');
  assert.ok(t500.items.every((it) => it.progress === 1 && it.contentVisible));

  // On close: all 3 immediately hide text and finish rolling closed at BOARD_SCROLL_CLOSE_MS
  const close0 = computeCascadeScrollsState('closing', 0, 3, BOARD_SCROLL_OPEN_MS, BOARD_SCROLL_STAGGER_MS, BOARD_SCROLL_CLOSE_MS);
  assert.equal(close0.phase, 'closing');
  assert.ok(close0.items.every((it) => !it.contentVisible && it.progress === 1));

  const closeDone = computeCascadeScrollsState('closing', BOARD_SCROLL_CLOSE_MS, 3, BOARD_SCROLL_OPEN_MS, BOARD_SCROLL_STAGGER_MS, BOARD_SCROLL_CLOSE_MS);
  assert.equal(closeDone.phase, 'closed');
  assert.ok(closeDone.items.every((it) => !it.contentVisible && it.progress === 0));
});

test('backpack inventory exposes healing potions & raincoat toggles, while tutorial exclusively teaches RMB lantern and backpack usage', () => {
  // 1. Backpack includes crimson healing potion and yellow raincoat (both stored and worn states)
  const storedEntries = buildBackpackInventoryEntries({
    craftedPotions: createEmptyPotions(),
    healingPotions: 2,
    emptyFlasks: 1,
    ingredients: createEmptyIngredients(),
    hasWateringCan: false,
    hasBestiaryKit: false,
    hasRaincoat: true,
    wearingRaincoat: false,
  });
  const healEntry = storedEntries.find((e) => e.kind === 'healing_potion');
  assert.ok(healEntry);
  assert.equal(healEntry.count, 2);
  const coatStored = storedEntries.find((e) => e.kind === 'raincoat');
  assert.ok(coatStored);
  assert.ok(coatStored.name.includes('Vestir'));

  const wornEntries = buildBackpackInventoryEntries({
    craftedPotions: createEmptyPotions(),
    healingPotions: 0,
    emptyFlasks: 0,
    ingredients: createEmptyIngredients(),
    hasWateringCan: true,
    hasBestiaryKit: true,
    hasRaincoat: true,
    wearingRaincoat: true,
  });
  assert.equal(wornEntries.some((e) => e.kind === 'healing_potion'), false);
  assert.equal(
    wornEntries.some((e) => e.kind === 'raincoat'),
    false,
    'Equipped raincoat must be removed from backpack inventory slots while worn'
  );

  // 2. Coat rack pickup message omits [V] shortcut hint
  const coatPickup = interactRaincoatRack(false, false);
  assert.ok(!coatPickup.message.includes('[V]'));

  // 3. Tutorial steps 7 and 8 teach RMB lantern control and backpack healing/raincoat
  const deliveries = createOrdersForDay(1, 1);
  const firstOrder = deliveries[0];
  const step7 = getFirstDeliveryTutorialStep({
    completedDeliveriesCount: 0,
    deliveries,
    activeContractOrderId: firstOrder.id,
    hourFloat: 19.2,
    hasBestiaryKit: true,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    shelfPotions: createEmptyPotions(),
    packedBoxes: { ...createEmptyPackedBoxes(), [firstOrder.townId]: 1 },
    cauldronIngredients: [],
    packingBenchPotionId: null,
    equippedIngredientId: null,
    equippedPotionId: null,
    holdingEmptyFlask: false,
    isCarryingBox: true,
    isMounted: false,
  })!;
  assert.ok(step7.tip.includes('Mochila') && step7.tip.includes('Cura') && step7.tip.includes('Capa'));

  const step8 = getFirstDeliveryTutorialStep({
    completedDeliveriesCount: 0,
    deliveries,
    activeContractOrderId: firstOrder.id,
    hourFloat: 19.2,
    hasBestiaryKit: true,
    ingredients: createEmptyIngredients(),
    craftedPotions: createEmptyPotions(),
    shelfPotions: createEmptyPotions(),
    packedBoxes: { ...createEmptyPackedBoxes(), [firstOrder.townId]: 1 },
    cauldronIngredients: [],
    packingBenchPotionId: null,
    equippedIngredientId: null,
    equippedPotionId: null,
    holdingEmptyFlask: false,
    isCarryingBox: true,
    isMounted: true,
  })!;
  assert.ok(
    step8.tip.includes('Botão Direito') &&
      step8.tip.includes('1º clique') &&
      step8.tip.includes('2º clique') &&
      step8.tip.includes('3º clique') &&
      !step8.tip.includes('[F]')
  );
  const step8TouchTip = adaptControlPromptText(step8.tip, 'touch');
  assert.ok(
    step8TouchTip.includes('Botão Lampião') &&
      step8TouchTip.includes('1º toque:') &&
      step8TouchTip.includes('2º toque:') &&
      step8TouchTip.includes('3º toque:') &&
      step8TouchTip.includes('\n')
  );
});

test('Polaroid camera detects towns and residents into Cidades and Moradores Bestiary categories cleanly', () => {
  // 1. All 3 towns and all 15 residents (6 shopkeepers + 9 delivery recipients) are mapped in Bestiary
  assert.equal(Object.keys(TOWN_BESTIARY_ID_BY_TOWN).length, 3);
  assert.equal(Object.keys(SHOPKEEPER_BESTIARY_ID_BY_SHOP).length, 6);
  assert.equal(Object.keys(RECIPIENT_BESTIARY_ID_BY_NAME).length, 9);

  for (const id of [
    ...Object.values(TOWN_BESTIARY_ID_BY_TOWN),
    ...Object.values(SHOPKEEPER_BESTIARY_ID_BY_SHOP),
    ...Object.values(RECIPIENT_BESTIARY_ID_BY_NAME),
  ]) {
    const entry = BESTIARY_ENTRY_BY_ID[id];
    assert.ok(entry, `Missing Bestiary entry ${id}`);
    assert.ok(entry.kind === 'town' || entry.kind === 'resident');
    assert.ok(entry.lockedHint && entry.lockedHint.length > 0);
  }

  // 2. Framing a resident closely at shop counter selects ONLY that resident (does not overwrite town photo)
  const residentAndTownCandidates = [
    { id: 'res_bolota' as const, x: -4.2, y: 1.05, z: 3.7, radius: 0.9, priorityWeight: 1.3, maxDistanceOverride: 20 },
    { id: 'town_mushroom_skylight' as const, x: -7.5, y: 2.6, z: 7.5, radius: 4.4, priorityWeight: 1.05, maxDistanceOverride: 58 },
    { id: 'town_mushroom_skylight' as const, x: 0, y: 2.1, z: 0, radius: 4.5, priorityWeight: 1.05, maxDistanceOverride: 58 },
  ];
  const residentShot = evaluateCameraShotTargets(
    { x: -4.2, y: 1.7, z: 0.4 },
    { x: 0, y: -0.1, z: 1 },
    70,
    1.0,
    residentAndTownCandidates
  );
  const residentCaptured = selectBestiaryCaptureTargets(residentShot);
  assert.deepEqual(residentCaptured, ['res_bolota']);

  // 3. Framing the town entrance sign / skyline from outside (both 24m and 18m away) captures the town even with residents in plaza
  const entranceAndPlazaCandidates = [
    { id: 'town_mushroom_skylight' as const, x: -2.9, y: 1.8, z: -11.8, radius: 2.8, priorityWeight: 1.05, maxDistanceOverride: 58 },
    { id: 'town_mushroom_skylight' as const, x: 0, y: 2.1, z: 0, radius: 4.5, priorityWeight: 1.05, maxDistanceOverride: 58 },
    { id: 'res_elara' as const, x: 0, y: 1.05, z: -0.65, radius: 0.9, priorityWeight: 1.3, maxDistanceOverride: 20 },
  ];
  const townShot = evaluateCameraShotTargets(
    { x: -2.9, y: 2.0, z: -24.0 },
    { x: 0, y: 0, z: 1 },
    70,
    1.0,
    entranceAndPlazaCandidates
  );
  const townCaptured = selectBestiaryCaptureTargets(townShot);
  assert.deepEqual(townCaptured, ['town_mushroom_skylight']);

  const closerTownShot = evaluateCameraShotTargets(
    { x: -2.9, y: 2.0, z: -18.0 },
    { x: 0, y: 0, z: 1 },
    70,
    1.0,
    entranceAndPlazaCandidates
  );
  assert.deepEqual(selectBestiaryCaptureTargets(closerTownShot), ['town_mushroom_skylight']);

  const townReg = registerBestiaryPhotoSubjects([], townCaptured);
  assert.deepEqual(townReg.newlyDiscoveredIds, ['town_mushroom_skylight']);
  assert.equal(townReg.alertMessage, 'Foto adicionada ao Bestiário');

  // 4. Save serialization retains all 40 Bestiary entry IDs (including towns & residents) without capping at 32
  const all40Ids = BESTIARY_ENTRIES.map((e) => e.id);
  const savedAll = sanitizeSerializableProgress({
    day: 4,
    bestiary: {
      unlocked: true,
      discoveredIds: all40Ids,
      lastPage: getBestiarySpreadForEntry('res_asa_verde'),
    },
  });
  assert.ok(savedAll);
  assert.equal(savedAll.bestiary?.discoveredIds.length, 40);
  assert.equal(savedAll.bestiary?.lastPage, 40);

  // 5. Locked spread labels distinguish Cidades and Moradores appropriately
  const spy = {
    texts: [] as string[],
    ctx: {
      imageSmoothingEnabled: true,
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      letterSpacing: '0px',
      fillRect: () => {},
      strokeRect: () => {},
      clearRect: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      stroke: () => {},
      save: () => {},
      restore: () => {},
      translate: () => {},
      rotate: () => {},
      scale: () => {},
      fillText: (txt: string) => spy.texts.push(txt),
      measureText: (txt: string) => ({ width: txt.length * 10 }),
      drawImage: () => {},
      createLinearGradient: () => ({ addColorStop: () => {} }),
    },
  };
  const fakeCanvas = {
    width: BESTIARY_PAGE_CANVAS_WIDTH,
    height: BESTIARY_PAGE_CANVAS_HEIGHT,
    getContext: () => spy.ctx,
  } as unknown as HTMLCanvasElement;

  drawBestiarySpreadPages(
    fakeCanvas,
    fakeCanvas,
    getBestiarySpreadForEntry('town_mirror_bridge'),
    [],
    {}
  );
  assert.ok(spy.texts.some((t) => t.includes('CIDADE DESCONHECIDA')));

  spy.texts = [];
  drawBestiarySpreadPages(
    fakeCanvas,
    fakeCanvas,
    getBestiarySpreadForEntry('res_bolota'),
    [],
    {}
  );
  assert.ok(spy.texts.some((t) => t.includes('MORADOR DESCONHECIDO')));
});

test('dynamic lightning and thunder trigger during rainy and stormy weather even on foot', () => {
  let seed = 987654;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const state = createInitialWeatherState();
  let thunderStrikesOnFoot = 0;
  let seenStormOnFoot = false;

  for (let i = 0; i < 1500; i++) {
    const res = stepWeatherDirector(state, { isNight: true, isMounted: false }, 0.2, rng);
    if (state.kind === 'light_rain' || state.kind === 'heavy_rain') {
      seenStormOnFoot = true;
    }
    thunderStrikesOnFoot += res.lightningEvents.length;
  }

  assert.equal(seenStormOnFoot, true, 'Expected rain/storm phases on foot at night');
  assert.ok(
    thunderStrikesOnFoot > 0,
    'Expected dynamic lightning & thunder events during rainy/stormy weather on foot'
  );
});

test('Elixir Térmico cauldron recipe grants temporary cold immunity against forest rain chill', () => {
  // Any order of oleo_luminoso + folha_cinza + flor_orvalho brews Elixir Térmico
  const brewA = evaluateCauldronMix(['oleo_luminoso', 'folha_cinza', 'flor_orvalho']);
  assert.equal(brewA.state, 'ready');
  assert.equal(brewA.craftResult?.recipeId, 'elixir_termico');
  assert.equal(brewA.craftResult?.warmElixirGain, 1);

  const brewB = evaluateCauldronMix(['flor_orvalho', 'oleo_luminoso', 'folha_cinza']);
  assert.equal(brewB.state, 'ready');
  assert.equal(brewB.craftResult?.recipeId, 'elixir_termico');
  assert.equal(brewB.craftResult?.warmElixirGain, 1);

  // Poster entry displays 3 ingredients when unlocked
  const entries = getRecipePosterEntries(
    new Set<IngredientId>(['oleo_luminoso', 'folha_cinza', 'flor_orvalho']),
    new Set<RecipeId>(['elixir_termico'])
  );
  const thermalRow = entries.find((e) => e.id === 'elixir_termico')!;
  assert.equal(thermalRow.ingADiscovered, true);
  assert.equal(thermalRow.ingBDiscovered, true);
  assert.equal(thermalRow.ingCDiscovered, true);
  assert.equal(thermalRow.recipeDiscovered, true);
  assert.equal(thermalRow.label, 'TERMICO [J]');

  // Cold immunity stops rain exposure accumulation and gently warms existing dampness
  const cold = createInitialColdExposureState();
  cold.exposure = 40;
  for (let i = 0; i < 40; i++) {
    const step = stepRainColdExposure(
      cold,
      { rainIntensity: 1.0, isInsideCabin: false, wearingRaincoat: false, coldImmune: true },
      0.2
    );
    assert.equal(step.justCrossedThreshold, false);
    assert.ok(step.ratePerSec <= 0);
  }
  assert.equal(cold.pendingCold, false);
  assert.ok(cold.exposure < 20, 'Cold exposure should decay instead of building while immune');

  // Touch prompt strips [J] cleanly
  assert.equal(
    adaptControlPromptText('Tome Elixir Térmico [J] na tempestade.', 'touch'),
    'Tome Elixir Térmico na tempestade.'
  );
});

test('3D order board shows dynamic slips matching available orders at night and hides all during daytime', () => {
  const orders = createOrdersForDay(1, 1);
  assert.equal(orders.length, 3);

  // Daytime: board is empty (0 clickable leaves)
  const daySlots = getOrderBoardVisibleSlots(orders, false);
  assert.deepEqual(daySlots, [null, null, null]);

  // Dusk/Night: all 3 undelivered orders appear as pinned leaves
  const nightAll = getOrderBoardVisibleSlots(orders, true);
  assert.equal(nightAll.filter(Boolean).length, 3);
  assert.equal(nightAll[0]?.id, orders[0].id);
  assert.equal(nightAll[1]?.id, orders[1].id);
  assert.equal(nightAll[2]?.id, orders[2].id);

  // Delivering order #1 removes its leaf from the board, leaving 2 leaves
  orders[0].delivered = true;
  const nightTwo = getOrderBoardVisibleSlots(orders, true);
  assert.equal(nightTwo[0], null);
  assert.equal(nightTwo[1]?.id, orders[1].id);
  assert.equal(nightTwo[2]?.id, orders[2].id);
  assert.equal(nightTwo.filter(Boolean).length, 2);

  // Delivering remaining orders empties the board completely
  orders[1].delivered = true;
  orders[2].delivered = true;
  const nightEmpty = getOrderBoardVisibleSlots(orders, true);
  assert.deepEqual(nightEmpty, [null, null, null]);
});

test('forest campfires sit in safe clearings, relocate every night, and restore cold immunity when approached', () => {
  assert.ok(FOREST_CAMPFIRE_SPOTS.length >= 12);
  for (let i = 0; i < FOREST_CAMPFIRE_SPOTS.length; i++) {
    const s = FOREST_CAMPFIRE_SPOTS[i];
    assert.ok(Math.hypot(s.x - CABIN_CENTER.x, s.z - CABIN_CENTER.z) >= 22);
    assert.ok(Math.hypot(s.x - PIER_CENTER.x, s.z - PIER_CENTER.z) >= 18);
    assert.ok(Math.hypot(s.x - TOWN_A.x, s.z - TOWN_A.z) >= 28);
    assert.ok(Math.hypot(s.x - TOWN_B.x, s.z - TOWN_B.z) >= 28);
    assert.ok(Math.hypot(s.x - TOWN_C.x, s.z - TOWN_C.z) >= 28);
    assert.ok(distanceToAnyRoad(s.x, s.z) >= 7.0, `${s.id} too close to road`);
    for (const b of NARROW_BRIDGES) {
      assert.ok(Math.hypot(s.x - b.x, s.z - b.z) >= 22, `${s.id} too close to bridge ${b.id}`);
    }
    for (const cz of CANOPY_LANDING_ZONES) {
      assert.ok(Math.hypot(s.x - cz.x, s.z - cz.z) >= 16, `${s.id} too close to canopy ${cz.id}`);
    }
    const water = getWaterProximity(s.x, s.z);
    assert.equal(water.insideWater, false, `${s.id} inside water`);
    assert.ok(water.edgeDist >= 3.5, `${s.id} too close to water`);

    for (let j = i + 1; j < FOREST_CAMPFIRE_SPOTS.length; j++) {
      const other = FOREST_CAMPFIRE_SPOTS[j];
      assert.ok(
        Math.hypot(s.x - other.x, s.z - other.z) >= 22,
        `${s.id} and ${other.id} should be well spaced`
      );
    }
  }

  // Nightly selection always returns 3 distinct sectors (west, east, north) and moves all 3 each night
  let prev = pickCampfireIndicesForNight(undefined, () => 0.25);
  assert.equal(prev.length, CAMPFIRE_COUNT);
  assert.equal(new Set(prev.map((idx) => FOREST_CAMPFIRE_SPOTS[idx].sector)).size, 3);

  for (let night = 0; night < 10; night++) {
    const next = pickCampfireIndicesForNight(prev, () => ((night * 37) % 100) / 100);
    assert.equal(next.length, CAMPFIRE_COUNT);
    assert.equal(new Set(next.map((idx) => FOREST_CAMPFIRE_SPOTS[idx].sector)).size, 3);
    for (let k = 0; k < CAMPFIRE_COUNT; k++) {
      assert.notEqual(next[k], prev[k], `Campfire ${k} must relocate to a different spot each night`);
    }
    prev = next;
  }

  // Normalization recovers invalid payloads
  assert.equal(normalizeCampfireIndices([0, 0, 1]).length, CAMPFIRE_COUNT);
  assert.deepEqual(normalizeCampfireIndices([1, 7, 13]), [1, 7, 13]);

  // Approaching a campfire dries rain soak, eases exposure, and restores cold immunity up to cap
  const cold = createInitialColdExposureState();
  cold.exposure = 55;
  let immunity = 0;
  let soaked = 0.85;
  for (let tick = 0; tick < 20; tick++) {
    const res = stepCampfireProximityWarmth({
      distToNearest: CAMPFIRE_WARMTH_RADIUS - 1.2,
      currentImmunity: immunity,
      coldState: cold,
      soakedIntensity: soaked,
      dt: 0.2,
    });
    assert.equal(res.inWarmthZone, true);
    immunity = res.nextImmunity;
    soaked = res.nextSoaked;
  }
  assert.ok(cold.exposure < 1, 'Standing near campfire should clear chill exposure');
  assert.ok(soaked < 0.05, 'Standing near campfire should dry rain soak');
  assert.equal(immunity, CAMPFIRE_PROXIMITY_IMMUNITY_CAP);

  // Far away from any campfire grants no warmth
  const coldFar = createInitialColdExposureState();
  coldFar.exposure = 30;
  const farRes = stepCampfireProximityWarmth({
    distToNearest: CAMPFIRE_WARMTH_RADIUS + 3,
    currentImmunity: 12,
    coldState: coldFar,
    soakedIntensity: 0.5,
    dt: 0.2,
  });
  assert.equal(farRes.inWarmthZone, false);
  assert.equal(farRes.nextImmunity, 12);
  assert.equal(coldFar.exposure, 30);

  // Longer elixir immunity is not clamped downward by campfire proximity
  const elixirRes = stepCampfireProximityWarmth({
    distToNearest: 1.5,
    currentImmunity: 110,
    coldState: cold,
    soakedIntensity: 0,
    dt: 0.2,
  });
  assert.equal(elixirRes.nextImmunity, 110);
});

test('expanded 3 towns span 16 blocks, 18 distributed house spots, solid colliders, and walkable enclosed shop interiors', () => {
  assert.equal(TOWN_HALF_EXTENT, 31);
  assert.equal(TOWN_BLOCK_SLOTS.length, 16);

  // Every town has 6 distributed house spots inside distinct outer/mid neighborhood blocks
  for (const townId of TOWN_IDS) {
    const spots = TOWN_DELIVERY_SPOTS[townId];
    assert.equal(spots.length, 6, `${townId} should have 6 delivery house spots`);
    const seenIds = new Set(spots.map((s) => s.spotId));
    assert.equal(seenIds.size, 6);
    const center = TOWN_CENTER_BY_ID[townId];
    for (const spot of spots) {
      assert.ok(Math.abs(spot.porchX) <= TOWN_HALF_EXTENT && Math.abs(spot.porchZ) <= TOWN_HALF_EXTENT);
      assert.equal(getDeliverySpotById(townId, spot.spotId).houseLabel, spot.houseLabel);
      assert.equal(detectFootstepSurface(center.x + spot.standX, center.z + spot.standZ), 'stone');
    }
  }

  // Mirror Bridge canal bridges register wooden footstep surface
  for (const bz of MIRROR_BRIDGE_Z_CENTERS) {
    assert.equal(isPointOnMirrorCityBridge(TOWN_B.x, TOWN_B.z + bz), true);
    assert.equal(detectFootstepSurface(TOWN_B.x, TOWN_B.z + bz), 'wood');
  }

  // All 6 enclosed shops have walkable interior floors, wooden footsteps, open doorways, and solid counters/walls
  const colliders = createStaticColliders();
  const shopIds = Object.keys(SHOP_INTERIOR_LAYOUTS) as Array<keyof typeof SHOP_INTERIOR_LAYOUTS>;
  assert.equal(shopIds.length, 6);

  for (const shopId of shopIds) {
    const layout = SHOP_INTERIOR_LAYOUTS[shopId];
    const center = TOWN_CENTER_BY_ID[layout.townId];
    const doorWorldX = center.x + layout.doorX;
    const doorWorldZ = center.z + layout.doorZ;
    const interiorWorldX = center.x + layout.keeperX;
    const interiorWorldZ = center.z + layout.counterZ - 1.4;

    assert.equal(isPointInsideShopInterior(interiorWorldX, interiorWorldZ)?.shopId, shopId);
    assert.equal(detectFootstepSurface(interiorWorldX, interiorWorldZ), 'wood');

    // Walk smoothly from outside avenue through open shop doorway onto wooden shop floor
    const walker: PlayerBodyState = {
      x: doorWorldX,
      y: floorHeightAt(doorWorldX, doorWorldZ - 2.6),
      z: doorWorldZ - 2.6,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.PI, // facing +Z into shop entrance
      pitch: 0,
      grounded: true,
      coyoteTimer: 0.1,
      jumpBufferTimer: 0,
      walkDistance: 0,
      isMounted: false,
    };
    for (let step = 0; step < 30; step++) {
      stepPlayerMovement(
        walker,
        { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
        0.04,
        colliders,
        100
      );
    }
    assert.ok(
      walker.z > doorWorldZ + 1.2,
      `Player should walk smoothly inside ${shopId} doorway (z=${walker.z.toFixed(2)}, door=${doorWorldZ.toFixed(2)})`
    );
    assert.equal(isPointInsideShopInterior(walker.x, walker.z)?.shopId, shopId);

    // Continuing straight hits the solid shop counter and stops before crossing keeperZ
    for (let step = 0; step < 35; step++) {
      stepPlayerMovement(
        walker,
        { forward: 1, strafe: 0, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
        0.04,
        colliders,
        100
      );
    }
    assert.ok(
      walker.z < center.z + layout.counterZ,
      `Solid shop counter in ${shopId} must block walking onto keeper`
    );

    // Side wall collider blocks clipping out through the side of the enclosed shop
    const clearSideWallZ = center.z + layout.centerZ + 0.8;
    const sideWallTest = resolveHorizontalCollision(
      center.x + layout.interiorMaxX + 0.05,
      walker.y,
      clearSideWallZ,
      PLAYER_RADIUS,
      colliders
    );
    assert.ok(sideWallTest.x < center.x + layout.interiorMaxX);

    // Strafing into the side wall keeps the player strictly inside the enclosed shop
    for (let step = 0; step < 30; step++) {
      stepPlayerMovement(
        walker,
        { forward: 0, strafe: 1, sprint: false, jumpJustPressed: false, jumpHeld: false, ascend: 0 },
        0.04,
        colliders,
        100
      );
    }
    assert.ok(
      walker.x >= center.x + layout.interiorMinX && walker.x <= center.x + layout.interiorMaxX,
      `Player strafing inside ${shopId} must stay inside side walls (x=${walker.x.toFixed(2)})`
    );
  }
});

test('dragonfly dual cargo upgrade enables 2 simultaneous contracts, wooden rear rack slot swapping, continuous orders, and independent 3-town draw', () => {
  let upgrades = createInitialUpgrades();
  let consumables = createInitialConsumables();
  assert.equal(upgrades.dragonflyDualCargo, false);
  assert.equal(getMaxActiveParcels(upgrades), 1);

  // Create two orders deliberately targeting the SAME town at different houses to verify no collision
  const sameTownOrder1 = generateRandomDeliveryOrder(10, () => 0.05, 'mushroom_skylight');
  const sameTownOrder2 = generateRandomDeliveryOrder(11, () => 0.85, 'mushroom_skylight');
  assert.equal(sameTownOrder1.townId, 'mushroom_skylight');
  assert.equal(sameTownOrder2.townId, 'mushroom_skylight');
  assert.notEqual(sameTownOrder1.houseId, sameTownOrder2.houseId);

  const otherTownOrder = generateRandomDeliveryOrder(12, () => 0.4, 'mirror_bridge');
  let deliveries = [sameTownOrder1, sameTownOrder2, otherTownOrder];

  // Without upgrade, only 1 contract can be active
  let sel1 = selectOrderContracts(sameTownOrder1.id, [], deliveries, [], null, true, getMaxActiveParcels(upgrades));
  assert.equal(sel1.ok, true);
  assert.deepEqual(sel1.activeContractOrderIds, [sameTownOrder1.id]);

  const blockedSecond = selectOrderContracts(
    sameTownOrder2.id,
    sel1.activeContractOrderIds,
    deliveries,
    [],
    null,
    true,
    getMaxActiveParcels(upgrades)
  );
  assert.equal(blockedSecond.ok, false);

  // Purchase Traseira de Madeira na Libélula at dragonfly_workshop
  const shopBuy = purchaseShopOffer('dragonfly_workshop', 'dragonfly_dual_cargo', 100, upgrades, consumables);
  assert.equal(shopBuy.ok, true);
  assert.equal(shopBuy.barkCoins, 35);
  upgrades = shopBuy.upgrades;
  consumables = shopBuy.consumables;
  assert.equal(upgrades.dragonflyDualCargo, true);
  assert.equal(getMaxActiveParcels(upgrades), 2);

  // Duplicate purchase is blocked once installed
  const shopDup = purchaseShopOffer('dragonfly_workshop', 'dragonfly_dual_cargo', 100, upgrades, consumables);
  assert.equal(shopDup.ok, false);

  // Now player can accept BOTH contracts simultaneously (even in the same town!)
  const sel2 = selectOrderContracts(
    sameTownOrder2.id,
    sel1.activeContractOrderIds,
    deliveries,
    [],
    null,
    true,
    getMaxActiveParcels(upgrades)
  );
  assert.equal(sel2.ok, true);
  assert.deepEqual(sel2.activeContractOrderIds, [sameTownOrder1.id, sameTownOrder2.id]);

  // Pack 1st order -> hand slot; pack 2nd order -> rear wooden rack slot ('rack')
  let craftedPotions = { ...createEmptyPotions(), elixir_orvalho: 2 };
  const pack1 = packOrderIntoCarriedParcels(
    sameTownOrder1,
    craftedPotions,
    [],
    sel2.activeContractOrderIds,
    getMaxActiveParcels(upgrades),
    false
  );
  assert.equal(pack1.ok, true);
  assert.equal(pack1.packedSlot, 'hand');
  assert.equal(pack1.carriedParcels.length, 1);
  craftedPotions = pack1.craftedPotions;

  const pack2 = packOrderIntoCarriedParcels(
    sameTownOrder2,
    craftedPotions,
    pack1.carriedParcels,
    sel2.activeContractOrderIds,
    getMaxActiveParcels(upgrades),
    true
  );
  assert.equal(pack2.ok, true);
  assert.equal(pack2.packedSlot, 'rack');
  assert.equal(pack2.carriedParcels.length, 2);
  assert.equal(pack2.carriedParcels[0].orderId, sameTownOrder1.id);
  assert.equal(pack2.carriedParcels[0].slot, 'hand');
  assert.equal(pack2.carriedParcels[1].orderId, sameTownOrder2.id);
  assert.equal(pack2.carriedParcels[1].slot, 'rack');
  assert.equal(pack2.carriedParcels[1].reinforced, true);

  // Swap hand <-> rear wooden rack parcels ([5])
  const swapped = swapCarriedParcelSlots(pack2.carriedParcels);
  assert.equal(swapped.ok, true);
  assert.equal(swapped.parcels.find((p) => p.orderId === sameTownOrder2.id)?.slot, 'hand');
  assert.equal(swapped.parcels.find((p) => p.orderId === sameTownOrder1.id)?.slot, 'rack');

  // Abandoning one active order refunds only that order's sealed box and preserves the other contract
  const partialAbandon = abandonOrderContract(
    sameTownOrder1.id,
    sel2.activeContractOrderIds,
    deliveries,
    createEmptyPotions(),
    swapped.parcels,
    null
  );
  assert.equal(partialAbandon.ok, true);
  assert.equal(partialAbandon.refundedPotion, true);
  assert.deepEqual(partialAbandon.activeContractOrderIds, [sameTownOrder2.id]);
  assert.equal(partialAbandon.carriedParcels.length, 1);
  assert.equal(partialAbandon.carriedParcels[0].slot, 'hand');

  // Re-accept and complete delivery, then verify immediate continuous order replenishment
  const rep = replenishDeliveredOrderSlot(deliveries, sameTownOrder2.id, 13, () => 0.12);
  assert.equal(rep.deliveries.length, 3);
  assert.equal(rep.newOrder.orderNumber, 13);
  assert.equal(rep.newOrder.delivered, false);
  assert.ok(rep.deliveries.some((d) => d.id === sameTownOrder1.id));
  assert.ok(!rep.deliveries.some((d) => d.id === sameTownOrder2.id));

  // Independent 3-town draw can select all 3 towns and also repeat the same town independently
  let s = 77;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const drawnTowns = new Set<string>();
  let consecutiveSame = false;
  let prevTown: string | null = null;
  for (let i = 0; i < 40; i++) {
    const t = pickIndependentRandomTownId(rng);
    drawnTowns.add(t);
    if (t === prevTown) consecutiveSame = true;
    prevTown = t;
  }
  assert.equal(drawnTowns.size, 3);
  assert.equal(consecutiveSame, true, 'Independent random draw should allow consecutive deliveries to same town');

  const nightBatch = createIndependentOrdersForNight(3, 20, rng);
  assert.equal(nightBatch.length, 3);
  assert.deepEqual(
    nightBatch.map((o) => o.orderNumber),
    [20, 21, 22]
  );

  // Sleeping preserves up to 2 active contracts across day transition
  const rollover = createOrdersPreservingActiveContracts(
    3,
    12,
    deliveries,
    [sameTownOrder1.id, otherTownOrder.id],
    rng
  );
  assert.deepEqual(rollover.activeContractOrderIds, [sameTownOrder1.id, otherTownOrder.id]);
  assert.equal(rollover.deliveries.length, 3);

  // Save & Firestore serialization preserve new multi-parcel & dual-cargo fields cleanly within <= 40 snapshot keys
  const progress = sanitizeSerializableProgress({
    day: 4,
    hourFloat: 20.5,
    score: 400,
    bestScore: 500,
    barkCoins: 90,
    upgrades,
    activeContractOrderIds: [sameTownOrder1.id, otherTownOrder.id],
    carriedParcels: pack2.carriedParcels,
    nextOrderSequence: 14,
    deliveries,
  });
  assert.ok(progress);
  assert.equal(progress.upgrades.dragonflyDualCargo, true);
  assert.deepEqual(progress.activeContractOrderIds, [sameTownOrder1.id, otherTownOrder.id]);
  assert.equal(progress.carriedParcels?.length, 2);
  assert.equal(progress.carriedParcels?.[1].slot, 'rack');
  assert.equal(progress.nextOrderSequence, 14);
  assert.ok(progress.deliveries.every((d) => Boolean(d.houseId) && Boolean(d.houseLabel)));

  const payload = buildFirestoreSavePayload('u-test', progress);
  assert.ok(Object.keys(payload.snapshot).length <= 40);
});

test('forest map keeps player marker constant when mounted and toggles green dragonfly marker by mount state', () => {
  const unmounted = computeForestMapActorMarkers({
    playerX: 0,
    playerZ: 0,
    playerYaw: Math.PI,
    dragonflyX: -85,
    dragonflyZ: 140,
    dragonflyYaw: Math.PI,
    isMounted: false,
    isRidingDragonfly: false,
  });
  assert.equal(unmounted.player.variant, 'arrow');
  assert.equal(unmounted.player.colorHex, '#38bdf8');
  assert.ok(unmounted.dragonfly !== null);
  assert.equal(unmounted.dragonfly.colorHex, '#22c55e');
  assert.equal(unmounted.dragonfly.angleDeg, 0);

  const mounted = computeForestMapActorMarkers({
    playerX: -85,
    playerZ: 140,
    playerYaw: 0,
    dragonflyX: -85,
    dragonflyZ: 140,
    dragonflyYaw: Math.PI,
    isMounted: true,
    isRidingDragonfly: true,
  });
  assert.equal(mounted.player.variant, unmounted.player.variant);
  assert.equal(mounted.player.colorHex, unmounted.player.colorHex);
  assert.equal(mounted.dragonfly, null);
});








