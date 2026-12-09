import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyPackedBoxes,
  createEmptyPotions,
  createOrdersForDay,
  getPackedBoxLabel,
  packPotionIntoBox,
  previewCraft,
} from './alchemy';
import {
  advanceGardenBedNight,
  createInitialGardenBeds,
  GARDEN_GROWTH_NIGHTS,
  harvestGardenBed,
  plantSeedInBed,
  waterGardenBed,
} from './garden';
import { computePs1InternalSize } from './ps1Config';
import {
  advanceGameHour,
  canPlayerSleep,
  computeAtmosphere,
  formatClock,
  getTimePhase,
  isDragonflyFlightWindow,
  START_HOUR,
} from './timeCycle';
import {
  checkForcedLandingZone,
  computeNightEscalation,
  getActiveMonsterCount,
  getLanternLightProfile,
  getMonsterSpeedMultiplier,
  isInCrossroadsFog,
  nextLanternMode,
  scrambleSignText,
  stepMonsterAI,
  type MonsterSimState,
} from './nightMonsters';
import {
  createInitialDeliveries,
  createStaticColliders,
  groundHeightAt,
  stepPlayerMovement,
  type PlayerBodyState,
} from './physics';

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
  const townZone = checkForcedLandingZone(-44, 53);
  assert.ok(townZone !== null);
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
  getDragonflyFlightModifiers,
  getLanternDrainMultiplier,
  getMaxLanternOilForUpgrade,
  getMaxPotionsForUpgrade,
  getRecipientDialogue,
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
  assert.equal(getMaxLanternOilForUpgrade(upgrades), 140);
  assert.ok(getLanternDrainMultiplier(upgrades) < 1);

  // Armazem de Bolsos -> bag_expansion (cost 35)
  const r2 = purchaseShopOffer('pocket_warehouse', 'bag_expansion', coins, upgrades, consumables);
  assert.equal(r2.ok, true);
  coins = r2.barkCoins;
  upgrades = r2.upgrades;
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

test('4 yard beds require forest replanting + door watering can and take exactly 2 nights to mature', () => {
  const beds = createInitialGardenBeds();
  assert.equal(beds.length, 4);
  assert.equal(beds[3].stage, 'empty');

  // Harvest bed 0 -> becomes empty
  const h = harvestGardenBed(beds[0]);
  assert.equal(h.ok, true);
  assert.equal(h.ingredientId, 'flor_orvalho');
  assert.equal(beds[0].stage, 'empty');

  // Plant a forest seed -> dry until watered
  const p = plantSeedInBed(beds[0], 'cogumelo_vidro');
  assert.equal(p.ok, true);
  assert.equal(beds[0].stage, 'planted_dry');

  // Cannot water without the door watering can
  const wFail = waterGardenBed(beds[0], false);
  assert.equal(wFail.ok, false);
  assert.equal(beds[0].stage, 'planted_dry');

  // Advancing night while unwatered does NOT grow
  assert.equal(advanceGardenBedNight(beds[0]), false);
  assert.equal(beds[0].stage, 'planted_dry');

  // Watering with the watering can starts the 2-night growth timer
  const wOk = waterGardenBed(beds[0], true);
  assert.equal(wOk.ok, true);
  assert.equal(beds[0].stage, 'growing');
  assert.equal(beds[0].nightsRemaining, GARDEN_GROWTH_NIGHTS);

  // Night 1: still growing (1 night left)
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


