import * as THREE from 'three';
import {
  createEmptyIngredients,
  createEmptyPackedBoxes,
  createEmptyPotions,
  createEmptySeeds,
  createOrdersForDay,
  getPackedBoxLabel,
  INGREDIENT_NAMES,
  packPotionIntoBox,
  previewCraft,
} from './alchemy';
import { GameAudio } from './audio';
import {
  advanceGardenBedNight,
  createInitialGardenBeds,
  harvestGardenBed,
  plantSeedInBed,
  waterGardenBed,
} from './garden';
import {
  checkForcedLandingZone,
  computeNightEscalation,
  getActiveMonsterCount,
  getLanternLightProfile,
  getMonsterSpeedMultiplier,
  isInCrossroadsFog,
  nextLanternMode,
  stepMonsterAI,
} from './nightMonsters';
import {
  CABIN_CENTER,
  createStaticColliders,
  groundHeightAt,
  PIER_CENTER,
  PLAYER_EYE_HEIGHT,
  PLAYER_RADIUS,
  resolveHorizontalCollision,
  stepPlayerMovement,
  type PlayerBodyState,
} from './physics';
import { computePs1InternalSize } from './ps1Config';
import {
  createPs1MaterialSet,
  createPs1PostPass,
  createPs1Uniforms,
  PS1_WORLD_LIGHT_COUNT,
} from './ps1Materials';
import {
  advanceGameHour,
  computeAtmosphere,
  formatClock,
  isDragonflyFlightWindow,
  START_HOUR,
} from './timeCycle';
import {
  computeDeliveryReward,
  createInitialConsumables,
  createInitialUpgrades,
  getDragonflyFlightModifiers,
  getLanternDrainMultiplier,
  getMaxLanternOilForUpgrade,
  getMaxPotionsForUpgrade,
  getRecipientDialogue,
  hasFragileProtection,
  purchaseShopOffer,
  SHOP_CATALOG,
  TOWN_METADATA,
} from './townCatalog';
import type {
  ActiveDialogue,
  ActiveStationModal,
  DeliveryOrder,
  GameMode,
  GameOutcome,
  GameSettings,
  GardenBedStatus,
  HudSnapshot,
  IngredientId,
  InteractableInfo,
  LanternMode,
  LeftHandItem,
  PackedBoxInventory,
  PlantIngredientId,
  PlantSeedInventory,
  ShopId,
} from './types';
import { createViewmodelRig } from './viewmodel';
import { buildWorld } from './worldBuilder';

const BEST_SCORE_KEY = 'vespera_best_score_v1';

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
  private viewmodel = createViewmodelRig();

  private fog: THREE.Fog;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private playerLanternLight: THREE.PointLight;

  // Pooled particle buffer
  private particleCount = 90;
  private particlePositions = new Float32Array(90 * 3);
  private particleVelocities = new Float32Array(90 * 3);
  private particleAges = new Float32Array(90);
  private particlePoints: THREE.Points;
  private particleGeo: THREE.BufferGeometry;
  private particleMat: THREE.PointsMaterial;

  private colliders = createStaticColliders();
  private mode: GameMode = 'title';
  private outcome: GameOutcome = 'none';
  private activeStation: ActiveStationModal = 'none';
  private activeBedId: string | null = null;
  private activeDialogue: ActiveDialogue | null = null;
  private day = 1;
  private hourFloat = START_HOUR;
  private health = 100;
  private maxHealth = 100;
  private stamina = 100;
  private maxStamina = 100;
  private lanternOil = 100;
  private maxLanternOil = 100;
  private lanternMode: LanternMode = 'strong';
  private oilFlasks = 2;
  private emberAnnounced = false;
  private lastSignTick = -1;
  private potionsCarried = 1;
  private maxPotions = 4;
  private barkCoins = 35;
  private upgrades = createInitialUpgrades();
  private consumables = createInitialConsumables();
  private sprintBoostTimer = 0;
  private ingredients = createEmptyIngredients();
  private seeds: PlantSeedInventory = createEmptySeeds();
  private craftedPotions = createEmptyPotions();
  private packedBoxes: PackedBoxInventory = createEmptyPackedBoxes();
  private hasWateringCan = false;
  private gardenBeds: GardenBedStatus[] = createInitialGardenBeds();
  private leftHandItem: LeftHandItem = 'none';
  private completedDeliveriesCount = 0;
  private deliveries: DeliveryOrder[] = createOrdersForDay(1, 1);
  private score = 0;
  private bestScore = 0;

  private settings: GameSettings = {
    headBobEnabled: true,
    ps1JitterEnabled: true,
    muted: false,
  };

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
  private jumpJustPressed = false;
  private interactJustPressed = false;
  private usePotionJustPressed = false;
  private useOilFlaskJustPressed = false;
  private useSoundFlaskJustPressed = false;
  private useSweetJustPressed = false;
  private useSprintTonicJustPressed = false;
  private isPointerLocked = false;
  private isDraggingLook = false;
  private pendingYawDelta = 0;
  private pendingPitchDelta = 0;

  private frameId = 0;
  private disposed = false;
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

  private readonly raycaster = new THREE.Raycaster();
  private readonly _ndcCenter = new THREE.Vector2(0, 0);
  private readonly _v1 = new THREE.Vector3();
  private readonly _v2 = new THREE.Vector3();
  private readonly _forward = new THREE.Vector3();
  private readonly _sunDir = new THREE.Vector3();

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void, autostart = false) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.isSoftwareGl = detectSoftwareGl();

    try {
      const savedBest = localStorage.getItem(BEST_SCORE_KEY);
      if (savedBest) this.bestScore = Number(savedBest) || 0;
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

    this.scene = new THREE.Scene();
    this.fog = new THREE.Fog(0x735b46, 15, 62);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(0x695443);

    this.camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 165);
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

    this.particleGeo = new THREE.BufferGeometry();
    for (let i = 0; i < this.particleCount; i++) {
      this.respawnParticle(i, true);
    }
    this.particleGeo.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3));
    this.particleMat = new THREE.PointsMaterial({
      color: 0xffc878,
      size: 0.22,
      transparent: true,
      opacity: 0.8,
    });
    this.particlePoints = new THREE.Points(this.particleGeo, this.particleMat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);

    this.syncAllGardenVisuals();
    this.viewmodel.updateDeliveryListTexture(this.deliveries, this.packedBoxes);
    this.viewmodel.updateMapTexture(this.body.x, this.body.z, this.body.yaw, this.deliveries);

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
    if (i < 25) {
      this.particlePositions[idx] = this.world.chimneySmokeOrigin.x + (Math.random() - 0.5) * 0.4;
      this.particlePositions[idx + 1] = this.world.chimneySmokeOrigin.y + (randomAge ? Math.random() * 4 : 0);
      this.particlePositions[idx + 2] = this.world.chimneySmokeOrigin.z + (Math.random() - 0.5) * 0.4;
      this.particleVelocities[idx] = (Math.random() - 0.5) * 0.35;
      this.particleVelocities[idx + 1] = 0.8 + Math.random() * 0.5;
      this.particleVelocities[idx + 2] = (Math.random() - 0.5) * 0.35;
    } else {
      const a = Math.random() * Math.PI * 2;
      const r = 4 + Math.random() * 68;
      const fx = Math.cos(a) * r;
      const fz = Math.sin(a) * r;
      this.particlePositions[idx] = fx;
      this.particlePositions[idx + 1] = groundHeightAt(fx, fz) + 0.8 + Math.random() * 4.0;
      this.particlePositions[idx + 2] = fz;
      this.particleVelocities[idx] = (Math.random() - 0.5) * 0.4;
      this.particleVelocities[idx + 1] = (Math.random() - 0.5) * 0.25;
      this.particleVelocities[idx + 2] = (Math.random() - 0.5) * 0.4;
    }
    this.particleAges[i] = randomAge ? Math.random() * 4 : 0;
  }

  private syncAllGardenVisuals() {
    for (const bed of this.gardenBeds) {
      this.world.plantBeds.get(bed.id)?.syncVisual(bed);
    }
    this.world.wateringCanProp.visible = !this.hasWateringCan;
  }

  private setMode(next: GameMode) {
    this.mode = next;
    document.body.dataset.state = next;
    if (next !== 'playing') {
      this.activeStation = 'none';
      this.activeBedId = null;
      this.activeDialogue = null;
      this.keysHeld.clear();
      this.isDraggingLook = false;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
    this.emitHud();
  }

  public startNewGame() {
    this.day = 1;
    this.score = 0;
    this.oilFlasks = 2;
    this.barkCoins = 35;
    this.upgrades = createInitialUpgrades();
    this.consumables = createInitialConsumables();
    this.sprintBoostTimer = 0;
    this.world.shortcutMarkersGroup.visible = false;
    this.ingredients = createEmptyIngredients();
    this.seeds = createEmptySeeds();
    this.craftedPotions = createEmptyPotions();
    this.packedBoxes = createEmptyPackedBoxes();
    this.hasWateringCan = false;
    this.completedDeliveriesCount = 0;
    this.gardenBeds = createInitialGardenBeds();
    this.resetForNewDay(false);
    this.setMode('playing');
    this.audio.startAmbience();
    this.showToast(
      'Início da Tarde: leia o Mural, colha nos canteiros, prepare no Caldeirão e embale na Bancada.'
    );
  }

  public startNextDay() {
    this.day += 1;
    this.resetForNewDay(true);
    this.setMode('playing');
    const matured = this.maturedBedsToastCount;
    this.showToast(
      matured > 0
        ? `Dia ${this.day}: ${matured} canteiro(s) cresceu(ram) e novas entregas chegaram ao Mural!`
        : `Dia ${this.day}: tarde acolhedora na cabana — confira o Mural de Pedidos!`
    );
  }

  private maturedBedsToastCount = 0;

  private resetForNewDay(advanceNightGrowth: boolean) {
    this.outcome = 'none';
    this.activeStation = 'none';
    this.activeBedId = null;
    this.activeDialogue = null;
    this.hourFloat = START_HOUR;
    this.health = 100;
    this.stamina = 100;
    this.sprintBoostTimer = 0;
    this.maxLanternOil = getMaxLanternOilForUpgrade(this.upgrades);
    this.maxPotions = getMaxPotionsForUpgrade(this.upgrades);
    this.lanternOil = this.maxLanternOil;
    this.lanternMode = 'strong';
    this.emberAnnounced = false;
    this.oilFlasks = Math.max(2, this.oilFlasks);
    this.potionsCarried = Math.max(1, this.potionsCarried);
    this.leftHandItem = 'none';
    this.deliveries = createOrdersForDay(this.day, this.completedDeliveriesCount + 1);
    this.world.shortcutMarkersGroup.visible = this.upgrades.mapShortcutsUnlocked;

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

    this.deliveries.forEach((d) => {
      const vis = this.world.deliveryVisuals.get(d.id);
      if (vis) {
        vis.beacon.visible = true;
        vis.parcel.visible = false;
      }
    });
    this.world.critters.forEach((c) => {
      c.cooldown = 0;
    });
    this.world.monsters.forEach((m) => {
      m.sim.x = m.sim.homeX;
      m.sim.z = m.sim.homeZ;
      m.sim.state = 'idle';
      m.sim.cooldown = 0;
      m.sim.stillTimer = 0;
      m.sim.stealProgress = 0;
      m.group.visible = false;
    });
    this.viewmodel.updateDeliveryListTexture(this.deliveries, this.packedBoxes);
    this.viewmodel.updateMapTexture(
      0.2,
      -0.3,
      Math.PI * 0.94,
      this.deliveries,
      this.upgrades.mapShortcutsUnlocked
    );

    this.body = {
      x: 0.2,
      y: groundHeightAt(0.2, -0.3),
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
    this.world.dragonflyGroup.visible = true;
    this.world.dragonflyGroup.position.copy(this.world.dragonflyRestPos);
    this.world.dragonflyGroup.rotation.set(0, 0, 0);
  }

  public closeStationModal() {
    this.activeStation = 'none';
    this.activeBedId = null;
    this.keysHeld.clear();
    this.emitHud();
  }

  public closeDialogueModal() {
    this.activeDialogue = null;
    this.keysHeld.clear();
    this.emitHud();
  }

  public buyShopOffer(shopId: ShopId, offerId: string) {
    const res = purchaseShopOffer(
      shopId,
      offerId,
      this.barkCoins,
      this.upgrades,
      this.consumables
    );
    if (!res.ok) {
      this.audio.playHurt();
      this.showToast(res.message);
      this.emitHud();
      return;
    }

    this.barkCoins = res.barkCoins;
    this.upgrades = res.upgrades;
    this.consumables = res.consumables;
    this.oilFlasks += res.oilFlasksGain;
    this.maxLanternOil = getMaxLanternOilForUpgrade(this.upgrades);
    this.maxPotions = getMaxPotionsForUpgrade(this.upgrades);
    if (res.immediateOilFill > 0) {
      this.lanternOil = Math.min(this.maxLanternOil, this.lanternOil + res.immediateOilFill);
      this.emberAnnounced = false;
    }
    this.world.shortcutMarkersGroup.visible = this.upgrades.mapShortcutsUnlocked;
    this.viewmodel.updateMapTexture(
      this.body.x,
      this.body.z,
      this.body.yaw,
      this.deliveries,
      this.upgrades.mapShortcutsUnlocked
    );
    this.audio.playDelivery();
    this.showToast(res.message);
    this.emitHud();
  }

  public confirmRecipientDelivery() {
    const dlg = this.activeDialogue;
    if (!dlg || dlg.kind !== 'recipient') return;
    const order = this.deliveries.find((d) => d.id === dlg.orderId);
    if (!order || order.delivered) {
      this.closeDialogueModal();
      return;
    }
    if (this.packedBoxes[order.townId] <= 0) {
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

    this.packedBoxes[order.townId] -= 1;
    order.delivered = true;
    this.completedDeliveriesCount += 1;
    const vis = this.world.deliveryVisuals.get(order.id);
    if (vis) {
      vis.beacon.visible = false;
      vis.parcel.visible = true;
    }

    const reward = computeDeliveryReward(order, this.upgrades);
    if (reward.consumedSeal && this.upgrades.fragileSeals > 0) {
      this.upgrades = {
        ...this.upgrades,
        fragileSeals: this.upgrades.fragileSeals - 1,
      };
    }
    this.barkCoins += reward.coins;
    this.score += reward.score;
    this.viewmodel.updateDeliveryListTexture(this.deliveries, this.packedBoxes);
    this.viewmodel.updateMapTexture(
      this.body.x,
      this.body.z,
      this.body.yaw,
      this.deliveries,
      this.upgrades.mapShortcutsUnlocked
    );
    this.audio.playDelivery();

    const remaining = this.deliveries.filter((d) => !d.delivered).length;
    const bonusStr = reward.bonusNote ? ` (${reward.bonusNote})` : '';
    this.showToast(
      remaining === 0
        ? `+${reward.coins} moedas de casca${bonusStr}! Todas entregas feitas — volte à cama na cabana!`
        : `Entrega #${order.orderNumber} concluída! +${reward.coins} moedas${bonusStr}. Faltam ${remaining}.`
    );
    this.activeDialogue = null;
    this.keysHeld.clear();
    this.emitHud();
  }

  public packOrderBox(orderId: string) {
    const order = this.deliveries.find((d) => d.id === orderId);
    if (!order) return;
    const res = packPotionIntoBox(order, this.craftedPotions, this.packedBoxes);
    if (!res.ok) {
      this.audio.playHurt();
      this.showToast(res.message);
      this.emitHud();
      return;
    }
    this.craftedPotions = res.craftedPotions;
    this.packedBoxes = res.packedBoxes;
    this.viewmodel.updateDeliveryListTexture(this.deliveries, this.packedBoxes);
    this.audio.playDelivery();
    this.showToast(res.message);
    this.emitHud();
  }

  public plantSeedInActiveBed(seedId: PlantIngredientId) {
    if (!this.activeBedId) return;
    const bed = this.gardenBeds.find((b) => b.id === this.activeBedId);
    if (!bed) return;
    if (this.seeds[seedId] <= 0) {
      this.showToast(`Sem mudas de ${INGREDIENT_NAMES[seedId]}. Colete plantas silvestres na floresta!`);
      return;
    }
    const res = plantSeedInBed(bed, seedId);
    if (!res.ok) {
      this.showToast(res.message);
      return;
    }
    this.seeds[seedId] -= 1;
    this.syncAllGardenVisuals();
    this.audio.playInteract();
    this.showToast(res.message);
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
      const dist = Math.hypot(m.sim.x - this.body.x, m.sim.z - this.body.z);
      if (dist < 24) {
        m.sim.cooldown = 6.5;
        m.sim.state = m.sim.archetype === 'magpie_fairy' ? 'scared' : 'passing';
        m.sim.timer = 4.5;
        repelled += 1;
      }
    }
    this.audio.playDelivery();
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
      if (m.sim.archetype === 'magpie_fairy') {
        m.sim.state = 'scared';
        m.sim.cooldown = 14.0;
        m.sim.timer = 4.0;
        m.sim.stealProgress = 0;
      }
    }
    this.audio.playInteract();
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
    this.stamina = 100;
    this.audio.playInteract();
    this.showToast('Tônico de Corrida ativado: velocidade e vigor máximos por 20s!');
    this.emitHud();
  }

  public toggleLanternMode() {
    this.lanternMode = nextLanternMode(this.lanternMode);
    this.audio.playLanternSwitch(this.lanternMode === 'strong');
    const modeLabel =
      this.lanternOil <= 0
        ? 'Brasa no pavio (recarregue com [R])'
        : this.lanternMode === 'strong'
        ? 'Lampião: Luz Forte (afasta sombras, consome mais óleo)'
        : this.lanternMode === 'low'
        ? 'Lampião: Luz Baixa (economiza óleo, discreta)'
        : 'Lampião: Apagado (escuro total, economiza óleo)';
    this.showToast(modeLabel);
    this.emitHud();
  }

  public useOilFlask() {
    if (this.oilFlasks <= 0) {
      this.showToast('Sem frascos de óleo! Misture no Caldeirão ou use o Barril da cabana.');
      return;
    }
    if (this.lanternOil >= this.maxLanternOil - 1) {
      this.showToast('O reservatório do lampião já está cheio.');
      return;
    }
    this.oilFlasks -= 1;
    this.lanternOil = Math.min(this.maxLanternOil, this.lanternOil + 45);
    this.emberAnnounced = false;
    if (this.lanternMode === 'off') this.lanternMode = 'low';
    this.audio.playInteract();
    this.showToast(`Frasco de óleo aplicado! (${Math.round(this.lanternOil)}% · restam ${this.oilFlasks})`);
    this.emitHud();
  }

  public craftInCauldron(a: IngredientId, b: IngredientId) {
    if (a === b) {
      if (this.ingredients[a] < 2) {
        this.showToast(`Precisa de 2x ${INGREDIENT_NAMES[a]} para misturar.`);
        return;
      }
      this.ingredients[a] -= 2;
    } else {
      if (this.ingredients[a] < 1 || this.ingredients[b] < 1) {
        this.showToast('Ingredientes insuficientes para esta mistura.');
        return;
      }
      this.ingredients[a] -= 1;
      this.ingredients[b] -= 1;
    }

    const res = previewCraft(a, b);
    if (res.kind === 'order_potion' && res.potionId) {
      this.craftedPotions[res.potionId] += 1;
      this.audio.playDelivery();
      this.showToast(`${res.title} preparado! (${res.description})`);
    } else if (res.kind === 'lantern_oil') {
      if (res.oilGain) {
        this.lanternOil = Math.min(this.maxLanternOil, this.lanternOil + res.oilGain);
        this.emberAnnounced = false;
      }
      if (res.oilFlaskGain) {
        this.oilFlasks += res.oilFlaskGain;
      }
      this.audio.playInteract();
      this.showToast(`${res.title} criado! (${res.description})`);
    } else {
      if (res.healthPotionGain) {
        this.potionsCarried = Math.min(this.maxPotions, this.potionsCarried + res.healthPotionGain);
      }
      if (res.oilGain) {
        this.lanternOil = Math.min(this.maxLanternOil, this.lanternOil + res.oilGain);
        this.emberAnnounced = false;
      }
      this.audio.playInteract();
      this.showToast(`${res.title} criado!`);
    }
    this.emitHud();
  }

  public resumeGame() {
    if (this.mode === 'paused') {
      this.setMode('playing');
    }
  }

  public returnToTitle() {
    this.setMode('title');
  }

  public togglePause() {
    if (this.activeStation !== 'none') {
      this.closeStationModal();
      return;
    }
    if (this.mode === 'playing') {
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

  public toggleMute() {
    this.settings.muted = !this.settings.muted;
    this.audio.setMuted(this.settings.muted);
    this.emitHud();
  }

  public equipLeftHand(item: LeftHandItem) {
    if (item === 'watering_can' && !this.hasWateringCan) {
      this.showToast('Pegue primeiro o Regador ao lado da porta de entrada da cabana!');
      return;
    }
    this.leftHandItem = this.leftHandItem === item ? 'none' : item;
    if (this.leftHandItem === 'map') {
      this.viewmodel.updateMapTexture(
        this.body.x,
        this.body.z,
        this.body.yaw,
        this.deliveries,
        this.upgrades.mapShortcutsUnlocked
      );
    }
    this.audio.playTone(320, 0.06, 'triangle', 0.05);
    this.emitHud();
  }

  public requestPointerLock() {
    if (this.mode !== 'playing' || this.activeStation !== 'none' || this.activeDialogue !== null) return;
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
    document.addEventListener('visibilitychange', this.handleVisibility);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('mousedown', this.handleMouseDown);
    canvas.addEventListener('contextmenu', this.handleContextMenu);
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
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (this.mode === 'title') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startNewGame();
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

    if (this.mode !== 'playing') return;

    if (!this.keysHeld.has(code)) {
      if (code === 'Space') this.jumpJustPressed = true;
      if (code === 'KeyE') this.interactJustPressed = true;
      if (code === 'KeyF') this.toggleLanternMode();
      if (code === 'KeyR') this.useOilFlaskJustPressed = true;
      if (code === 'KeyQ') this.usePotionJustPressed = true;
      if (code === 'KeyG') this.useSoundFlaskJustPressed = true;
      if (code === 'KeyT') this.useSweetJustPressed = true;
      if (code === 'KeyV') this.useSprintTonicJustPressed = true;
      if (code === 'Digit1') this.equipLeftHand('potion');
      if (code === 'Digit2') this.equipLeftHand('list');
      if (code === 'Digit3') this.equipLeftHand('map');
      if (code === 'Digit4') this.equipLeftHand('watering_can');
      if (code === 'KeyB') this.toggleHeadBob();
    }
    this.keysHeld.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private handleWindowBlur = () => {
    this.keysHeld.clear();
    this.isDraggingLook = false;
  };

  private handleVisibility = () => {
    if (document.hidden) {
      this.keysHeld.clear();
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

  private handleMouseDown = (e: MouseEvent) => {
    if (this.mode !== 'playing' || this.activeStation !== 'none' || this.activeDialogue !== null) return;
    this.audio.startAmbience();
    if (e.button === 2) {
      e.preventDefault();
      this.toggleLanternMode();
      return;
    }
    this.isDraggingLook = true;
    this.requestPointerLock();
  };

  private handleMouseUp = () => {
    this.isDraggingLook = false;
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (this.mode !== 'playing' || this.activeStation !== 'none' || this.activeDialogue !== null) return;
    if (this.isPointerLocked || this.isDraggingLook) {
      const sens = 0.0024;
      this.pendingYawDelta -= e.movementX * sens;
      this.pendingPitchDelta -= e.movementY * sens;
    }
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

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

    const lights = this.world.ambientLights;
    for (let i = 0; i < PS1_WORLD_LIGHT_COUNT; i++) {
      if (i < lights.length) {
        const pl = lights[i];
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

    this.updateAtmosphere();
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
    } else if (this.mode === 'playing') {
      this.stepGameplay(dt);
    }

    this.syncPs1LightUniforms();

    // Pass 1: Render low-res PS1 3D world + FPP viewmodel into internal 240p render target
    this.renderer.setRenderTarget(this.ps1RenderTarget);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    if (this.mode === 'playing') {
      this.renderer.clearDepth();
      this.renderer.render(this.viewmodel.scene, this.viewmodel.camera);
    }

    // Pass 2: Fullscreen Bayer 4x4 ordered dithering + 15-bit RGB quantization to screen
    this.renderer.setRenderTarget(null);
    this.renderer.clear();
    this.renderer.render(this.ps1PostPass.scene, this.ps1PostPass.camera);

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

  private updateAtmosphere() {
    const atmo = computeAtmosphere(this.hourFloat);
    const inFog = this.mode === 'playing' && isInCrossroadsFog(this.body.x, this.body.z);
    this.fog.color.setHex(inFog ? 0x222947 : atmo.fogHex);
    this.fog.near = inFog ? 3.5 : atmo.fogNear;
    this.fog.far = inFog ? 19.0 : atmo.fogFar;
    (this.scene.background as THREE.Color).setHex(atmo.skyHex);

    this.sunLight.color.setHex(atmo.sunColorHex);
    this.sunLight.intensity = atmo.sunIntensity;
    this.sunLight.position.set(
      Math.cos(atmo.sunElevationRad) * 32,
      Math.max(8, Math.sin(atmo.sunElevationRad) * 32),
      -18
    );

    this.hemiLight.color.setHex(atmo.hemiSkyHex);
    this.hemiLight.groundColor.setHex(atmo.hemiGroundHex);
    this.hemiLight.intensity = atmo.hemiIntensity;

    const starMat = this.world.starsPoints.material as THREE.PointsMaterial;
    starMat.opacity = atmo.starAlpha;

    const signTick = Math.floor(this.elapsed * 2.5);
    if (signTick !== this.lastSignTick) {
      this.lastSignTick = signTick;
      for (const sp of this.world.signposts) {
        sp.refreshSign(sp.inFogZone || inFog, signTick);
      }
    }
  }

  private updateWorldAnimations(dt: number) {
    const wingSpeed = this.body.isMounted ? 38 : 11;
    const wingAmp = this.body.isMounted ? 0.34 : 0.08;
    this.world.dragonflyWings.forEach((wing, i) => {
      const sign = i % 2 === 0 ? 1 : -1;
      wing.rotation.z = Math.sin(this.elapsed * wingSpeed + i * 0.4) * wingAmp * sign;
    });

    if (!this.body.isMounted) {
      this.world.dragonflyGroup.position.y =
        this.world.dragonflyRestPos.y + Math.sin(this.elapsed * 2.4) * 0.14;
    }

    // Gentle yard critters wandering & hopping
    for (const c of this.world.critters) {
      c.phase += dt;
      c.cooldown = Math.max(0, c.cooldown - dt);

      if (c.kind === 'beetle') {
        const cx = c.homeX + Math.cos(c.phase * 0.65) * 1.4;
        const cz = c.homeZ + Math.sin(c.phase * 1.3) * 0.9;
        const gy = groundHeightAt(cx, cz);
        c.group.position.set(cx, gy, cz);
        c.group.rotation.y = Math.atan2(
          -Math.sin(c.phase * 0.65) * 0.65 * 1.4,
          Math.cos(c.phase * 1.3) * 1.3 * 0.9
        );
        c.interactable.x = cx;
        c.interactable.y = gy + 0.35;
        c.interactable.z = cz;
      } else {
        const hopWave = Math.max(0, Math.sin(c.phase * 2.2));
        const cx = c.homeX + Math.sin(c.phase * 0.45) * 1.1;
        const cz = c.homeZ + Math.cos(c.phase * 0.45) * 0.7;
        const gy = groundHeightAt(cx, cz) + hopWave * 0.32;
        c.group.position.set(cx, gy, cz);
        c.group.rotation.y = c.phase * 0.45;
        c.interactable.x = cx;
        c.interactable.y = gy + 0.35;
        c.interactable.z = cz;
      }
    }

    this.world.deliveryVisuals.forEach((vis) => {
      vis.beacon.rotation.y += dt * 1.8;
    });
    this.world.npcGroups.forEach((npc) => {
      npc.group.position.y = npc.baseY + Math.sin(this.elapsed * 2.1 + npc.phase) * 0.04;
    });
    this.world.cauldronBrew.position.y = 1.54 + Math.sin(this.elapsed * 3.0) * 0.025;
  }

  private updateParticles(dt: number) {
    for (let i = 0; i < this.particleCount; i++) {
      this.particleAges[i] += dt;
      const idx = i * 3;
      this.particlePositions[idx] += this.particleVelocities[idx] * dt;
      this.particlePositions[idx + 1] += this.particleVelocities[idx + 1] * dt;
      this.particlePositions[idx + 2] += this.particleVelocities[idx + 2] * dt;

      if (i >= 25) {
        this.particlePositions[idx + 1] += Math.sin(this.elapsed * 2 + i) * 0.25 * dt;
      }

      if (this.particleAges[i] > 5.0) {
        this.respawnParticle(i, false);
      }
    }
    this.particleGeo.attributes.position.needsUpdate = true;
  }

  private stepGameplay(dt: number) {
    if (this.activeStation !== 'none' || this.activeDialogue !== null) {
      // Freeze player movement while reading Mural, mixing in Cauldron, or talking in Town/Shops
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastMessage = null;
      }
    }

    const prevPhase = computeAtmosphere(this.hourFloat).phase;
    const stepped = advanceGameHour(this.hourFloat, dt);
    this.hourFloat = stepped.hourFloat;
    const nextAtmo = computeAtmosphere(this.hourFloat);
    if (nextAtmo.phase !== prevPhase) {
      if (nextAtmo.phase === 'Anoitecer') {
        this.showToast('Anoitecer chegou! Monte na Libélula Gigante para entregar as poções.');
      } else if (nextAtmo.phase === 'Noite') {
        this.showToast('Noite densa na floresta. Mantenha seu lampião aceso!');
      } else if (nextAtmo.phase === 'Madrugada') {
        this.showToast('Madrugada: volte à cabana para dormir até a próxima tarde.');
      }
    }

    let yawDelta = this.pendingYawDelta;
    this.pendingYawDelta = 0;
    const pitchDelta = this.pendingPitchDelta;
    this.pendingPitchDelta = 0;

    if (this.keysHeld.has('ArrowLeft')) yawDelta += 1.9 * dt;
    if (this.keysHeld.has('ArrowRight')) yawDelta -= 1.9 * dt;

    this.body.yaw += yawDelta;
    this.body.pitch = THREE.MathUtils.clamp(this.body.pitch + pitchDelta, -1.25, 1.25);

    const forward =
      (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp') ? 1 : 0) -
      (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown') ? 1 : 0);
    const strafe =
      (this.keysHeld.has('KeyD') ? 1 : 0) - (this.keysHeld.has('KeyA') ? 1 : 0);
    const sprint = this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight');
    const ascend =
      (this.keysHeld.has('Space') ? 1 : 0) -
      (this.keysHeld.has('ControlLeft') || this.keysHeld.has('KeyC') ? 1 : 0);

    this.sprintBoostTimer = Math.max(0, this.sprintBoostTimer - dt);
    const flightMods = getDragonflyFlightModifiers(this.upgrades);

    const moveRes = stepPlayerMovement(
      this.body,
      {
        forward,
        strafe,
        sprint,
        jumpJustPressed: this.jumpJustPressed,
        jumpHeld: this.keysHeld.has('Space'),
        ascend,
        sprintBoostActive: this.sprintBoostTimer > 0,
        dragonflySpeedMult: flightMods.speedMult,
        dragonflyAgilityMult: flightMods.agilityMult,
      },
      dt,
      this.colliders,
      this.stamina
    );
    this.stamina = moveRes.stamina;
    this.jumpJustPressed = false;

    if (moveRes.jumped) this.audio.playJump();
    if (moveRes.landed) {
      this.audio.playFootstep();
      this.trauma = Math.min(1, this.trauma + 0.14);
    }

    if (this.body.grounded && this.body.walkDistance - this.lastStepDist > 2.1) {
      this.lastStepDist = this.body.walkDistance;
      this.audio.playFootstep();
    }

    const inCabin = Math.hypot(this.body.x - CABIN_CENTER.x, this.body.z - CABIN_CENTER.z) < 4.5;
    const lightProfile = getLanternLightProfile(
      this.lanternMode,
      this.lanternOil,
      nextAtmo.lanternWarmth,
      inCabin,
      getLanternDrainMultiplier(this.upgrades)
    );

    this.lanternOil = Math.max(0, this.lanternOil - lightProfile.oilDrainPerSec * dt);
    if (this.lanternOil <= 0 && !this.emberAnnounced) {
      this.emberAnnounced = true;
      this.showToast('Óleo do lampião zerado! Resta apenas uma brasa fraca no pavio ([R] recarrega).');
    }

    if (this.useOilFlaskJustPressed) {
      this.useOilFlaskJustPressed = false;
      this.useOilFlask();
    }

    if (this.useSoundFlaskJustPressed) {
      this.useSoundFlaskJustPressed = false;
      this.useSoundFlask();
    }

    if (this.useSweetJustPressed) {
      this.useSweetJustPressed = false;
      this.useFairySweet();
    }

    if (this.useSprintTonicJustPressed) {
      this.useSprintTonicJustPressed = false;
      this.useSprintTonic();
    }

    if (this.usePotionJustPressed) {
      this.usePotionJustPressed = false;
      if (this.potionsCarried > 0 && this.health < 100) {
        this.potionsCarried -= 1;
        this.health = Math.min(100, this.health + 40);
        this.audio.playInteract();
        this.showToast('Tônico bebido: +40 Vitalidade!');
      } else {
        this.showToast('Sem poções de cura na bolsa ou vitalidade cheia.');
      }
    }

    if (this.body.isMounted) {
      this.world.dragonflyGroup.visible = false;
      const landingZone = checkForcedLandingZone(this.body.x, this.body.z);
      if (landingZone) {
        this.dismountDragonfly(landingZone.reason);
      }
    } else {
      this.world.dragonflyGroup.visible = true;
    }

    const speed = Math.hypot(this.body.vx, this.body.vz);
    const lookDelta = Math.abs(yawDelta) + Math.abs(pitchDelta);
    const inTownSanctuary = TOWN_METADATA.some(
      (t) => Math.hypot(this.body.x - t.center.x, this.body.z - t.center.z) < 14.5
    );
    this.updateNightMonsters(dt, speed, lookDelta, inCabin || inTownSanctuary, lightProfile.effectiveState);

    const bobFactor = this.settings.headBobEnabled && this.body.grounded ? Math.min(1, speed / 6.5) : 0;
    const bobY = Math.sin(this.body.walkDistance * 2.9) * 0.055 * bobFactor;
    const bobX = Math.cos(this.body.walkDistance * 1.45) * 0.03 * bobFactor;

    this.trauma = Math.max(0, this.trauma - dt * 1.8);
    const shake = this.trauma * this.trauma * 0.05;
    const shakeYaw = (Math.random() - 0.5) * shake;
    const shakePitch = (Math.random() - 0.5) * shake;

    this.camera.position.set(
      this.body.x + bobX,
      this.body.y + (this.body.isMounted ? 1.05 : PLAYER_EYE_HEIGHT) + bobY,
      this.body.z
    );
    this.camera.rotation.set(this.body.pitch + shakePitch, this.body.yaw + shakeYaw, 0, 'YXZ');
    this.camera.updateMatrixWorld();

    this.updateGazeInteractables();
    if (this.interactJustPressed) {
      this.interactJustPressed = false;
      this.handleInteract();
    }

    const sinY = Math.sin(this.body.yaw);
    const cosY = Math.cos(this.body.yaw);
    this.playerLanternLight.position.set(
      this.camera.position.x - sinY * 0.85 + cosY * 0.35,
      this.camera.position.y - 0.15,
      this.camera.position.z - cosY * 0.85 - sinY * 0.35
    );
    const activeProfile = getLanternLightProfile(
      this.lanternMode,
      this.lanternOil,
      nextAtmo.lanternWarmth,
      inCabin
    );
    const oilRatio = this.lanternOil / this.maxLanternOil;
    const flicker = 0.92 + Math.sin(this.elapsed * 14) * 0.08;
    this.playerLanternLight.distance = activeProfile.radius;
    this.playerLanternLight.intensity = activeProfile.intensity * flicker;
    this.playerLanternLight.color.setHex(
      activeProfile.effectiveState === 'ember' ? 0xff5a22 : 0xff9a3d
    );

    this.viewmodel.update(
      dt,
      this.elapsed,
      this.body.walkDistance,
      speed,
      this.body.isMounted,
      this.settings.headBobEnabled,
      this.leftHandItem,
      oilRatio,
      activeProfile.effectiveState,
      yawDelta,
      this.settings.ps1JitterEnabled
    );

    if (this.leftHandItem === 'map') {
      this.viewmodel.updateMapTexture(
        this.body.x,
        this.body.z,
        this.body.yaw,
        this.deliveries,
        this.upgrades.mapShortcutsUnlocked
      );
    }

    this.world.oilLevelMesh.scale.y = Math.max(0.08, oilRatio);

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.12) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private dismountDragonfly(reason: string) {
    const resolved = resolveHorizontalCollision(
      this.body.x,
      this.body.y,
      this.body.z,
      PLAYER_RADIUS,
      this.colliders
    );
    this.body.x = resolved.x;
    this.body.z = resolved.z;
    const groundY = groundHeightAt(this.body.x, this.body.z);
    this.body.isMounted = false;
    this.body.y = groundY;
    this.body.vy = 0;
    this.body.grounded = true;
    this.world.dragonflyGroup.visible = true;

    if (Math.hypot(this.body.x - PIER_CENTER.x, this.body.z - PIER_CENTER.z) < 8) {
      this.world.dragonflyGroup.position.copy(this.world.dragonflyRestPos);
    } else {
      // Park dragonfly slightly behind the landing vector outside forced-landing zones
      const sinY = Math.sin(this.body.yaw);
      const cosY = Math.cos(this.body.yaw);
      const px = this.body.x + sinY * 3.2;
      const pz = this.body.z + cosY * 3.2;
      this.world.dragonflyGroup.position.set(px, groundHeightAt(px, pz) + 1.25, pz);
      this.world.dragonflyGroup.rotation.set(0, this.body.yaw + Math.PI, 0);
    }
    this.audio.playInteract();
    this.showToast(reason);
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

  private updateNightMonsters(
    dt: number,
    speed: number,
    lookDelta: number,
    inCabin: boolean,
    lanternState: 'strong' | 'low' | 'off' | 'ember'
  ) {
    const isNightDanger = isDragonflyFlightWindow(this.hourFloat);
    const escalation = computeNightEscalation(this.hourFloat, this.day);
    const activeCount = getActiveMonsterCount(escalation, this.world.monsters.length);
    const speedMult = getMonsterSpeedMultiplier(escalation);
    const forwardX = -Math.sin(this.body.yaw);
    const forwardZ = -Math.cos(this.body.yaw);

    this.world.monsters.forEach((m, idx) => {
      m.phase += dt;
      if (!isNightDanger || idx >= activeCount) {
        m.group.visible = false;
        return;
      }
      m.group.visible = true;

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
          inCabin,
          speedMult,
        },
        dt
      );

      let hoverY = 0;
      if (m.sim.archetype === 'magpie_fairy') {
        hoverY = 1.65 + Math.sin(m.phase * 5.2) * 0.25;
        m.wingMeshes.forEach((w, wi) => {
          w.rotation.z = Math.sin(m.phase * 22 + wi) * 0.45 * (wi === 0 ? -1 : 1);
        });
      }
      m.group.position.set(m.sim.x, groundHeightAt(m.sim.x, m.sim.z) + hoverY, m.sim.z);
      m.group.rotation.y = m.sim.yaw;

      if (m.sim.archetype === 'thorn_runner') {
        m.coreMat.emissiveIntensity =
          m.sim.state === 'telegraph' ? 4.2 + Math.sin(this.elapsed * 26) * 1.2 : m.sim.state === 'charging' ? 3.2 : 1.3;
      } else if (m.sim.archetype === 'moss_statue') {
        m.coreMat.emissiveIntensity = m.sim.state === 'frozen' ? 0.55 : 2.1;
      } else if (m.sim.archetype === 'dew_tracker') {
        m.coreMat.emissiveIntensity = m.sim.state === 'passing' ? 0.45 : 1.55;
      }

      if (ev.telegraphPan !== null) {
        this.audio.playDirectionalAlert(ev.telegraphPan);
        this.showToast('Rugido de Corredor de Espinhos! Corra para os lados ou decole!');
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
          const stolen = this.stealOneBagItem();
          this.audio.playFairyScreech();
          this.showToast(
            stolen
              ? `Uma Fada-Gralha roubou ${stolen} no escuro! Aponte luz forte [F/Botão Dir.]!`
              : 'Uma Fada-Gralha tentou mexer na sua bolsa no escuro!'
          );
        }
        this.emitHud();
      }
      if (ev.hitPlayer) {
        this.health = Math.max(0, this.health - 22);
        const oilLoss = hasFragileProtection(this.upgrades) ? 3 : 8;
        this.lanternOil = Math.max(0, this.lanternOil - oilLoss);
        this.trauma = 0.85;
        this.hitstopTimer = 0.045;
        this.audio.playHurt();
        const name =
          m.sim.archetype === 'moss_statue'
            ? 'Estátua de Musgo (mantenha no seu campo de visão!)'
            : m.sim.archetype === 'dew_tracker'
            ? 'Rastreador de Orvalho (fique imóvel na luz baixa por 1,5s!)'
            : 'Corredor de Espinhos';
        this.showToast(`Atingido por ${name}!`);
        if (this.health <= 0) {
          this.endGame('forest_lost');
          return;
        }
        this.emitHud();
      }
    });
  }

  private updateGazeInteractables() {
    // 1. Direct center-crosshair raycast against tagged interactable meshes (including hit proxies)
    this.raycaster.setFromCamera(this._ndcCenter, this.camera);
    this.raycaster.far = 5.5;
    const hits = this.raycaster.intersectObjects(this.world.interactableTargets, true);

    let best: InteractableInfo | null = null;
    for (const hit of hits) {
      const id = hit.object.userData.interactableId as string | undefined;
      if (!id) continue;
      const candidate = this.world.interactables.find((it) => it.id === id);
      if (!candidate) continue;
      if (this.isInteractableSkipped(candidate)) continue;
      if (hit.distance <= candidate.radius + 1.4) {
        best = candidate;
        break;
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
        if (dist > item.radius + 0.5 || dist < 0.15) continue;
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
        if (effectiveDot > 0.74 && effectiveDot > bestScore) {
          bestScore = effectiveDot;
          best = item;
        }
      }
    }

    if (this.body.isMounted && !best) {
      this.activeInteractable = null;
      this.activePrompt = {
        label: 'Em Voo na Libélula',
        hint: '[E] Pousar e Desmontar · [Espaço/C] Altitude',
        available: true,
      };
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
              label: `Muda de ${INGREDIENT_NAMES[bed.ingredientId]} (Seca)`,
              hint: this.hasWateringCan
                ? '[E] Regar Canteiro (2 noites para crescer)'
                : 'Pegue o Regador ao lado da porta para molhar',
              available: this.hasWateringCan,
            };
            return;
          }
          if (bed.stage === 'growing' && bed.ingredientId) {
            this.activePrompt = {
              label: `${INGREDIENT_NAMES[bed.ingredientId]} Crescendo`,
              hint: `Regado · Falta(m) ${bed.nightsRemaining} noite(s)`,
              available: false,
            };
            return;
          }
        }
      }
      if (best.kind === 'critter') {
        const crit = this.world.critters.find((c) => c.id === best!.id);
        if (crit && crit.cooldown > 0) {
          this.activePrompt = {
            label: best.label,
            hint: 'Descansando após coleta...',
            available: false,
          };
          return;
        }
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

  private isInteractableSkipped(item: InteractableInfo): boolean {
    if (item.kind === 'delivery_box') {
      const order = this.deliveries.find((d) => d.id === item.id);
      if (!order || order.delivered) return true;
    }
    if (item.kind === 'wild_plant') {
      const wp = this.world.wildPlants.get(item.id);
      if (!wp || wp.harvested) return true;
    }
    if (item.kind === 'watering_can' && this.hasWateringCan) return true;
    if (item.kind === 'dragonfly' && this.body.isMounted) return true;
    return false;
  }

  private handleInteract() {
    if (this.activeInteractable?.kind === 'delivery_box') {
      const order = this.deliveries.find((d) => d.id === this.activeInteractable!.id);
      if (order && !order.delivered) {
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
      this.dismountDragonfly('Desmontou da Libélula Gigante.');
      return;
    }

    if (!this.activeInteractable) return;
    const item = this.activeInteractable;

    switch (item.kind) {
      case 'watering_can': {
        this.hasWateringCan = true;
        this.leftHandItem = 'watering_can';
        this.syncAllGardenVisuals();
        this.audio.playInteract();
        this.showToast('Regador pego! Use-o nos canteiros plantados para regar (2 noites para crescer).');
        break;
      }
      case 'wild_plant': {
        const wp = this.world.wildPlants.get(item.id);
        if (!wp || wp.harvested) return;
        wp.harvested = true;
        wp.group.visible = false;
        this.ingredients[wp.ingredientId] += 1;
        this.seeds[wp.ingredientId] += 1;
        this.audio.playInteract();
        this.showToast(
          `Colheu ${INGREDIENT_NAMES[wp.ingredientId]} silvestre (+1 ingrediente, +1 muda para plantar no quintal)!`
        );
        break;
      }
      case 'plant_bed': {
        const bed = this.gardenBeds.find((b) => b.id === item.id);
        if (!bed) return;
        if (bed.stage === 'ready') {
          const res = harvestGardenBed(bed);
          if (res.ok && res.ingredientId) {
            this.ingredients[res.ingredientId] += 2;
            this.syncAllGardenVisuals();
            this.audio.playInteract();
            this.showToast(res.message);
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
            this.syncAllGardenVisuals();
            this.audio.playInteract();
          } else {
            this.audio.playHurt();
          }
          this.showToast(res.message);
        } else {
          this.showToast(
            `${bed.ingredientId ? INGREDIENT_NAMES[bed.ingredientId] : 'Planta'} crescendo: falta(m) ${bed.nightsRemaining} noite(s).`
          );
        }
        break;
      }
      case 'critter': {
        const crit = this.world.critters.find((c) => c.id === item.id);
        if (!crit || crit.cooldown > 0) return;
        crit.cooldown = 20;
        this.ingredients[crit.ingredientId] += 2;
        this.audio.playDelivery();
        this.showToast(`Coletou +2x ${INGREDIENT_NAMES[crit.ingredientId]} do ${item.label}!`);
        break;
      }
      case 'order_board': {
        this.openStationModal('order_board');
        return;
      }
      case 'cauldron': {
        this.openStationModal('cauldron');
        return;
      }
      case 'packing_station': {
        this.openStationModal('packing_station');
        return;
      }
      case 'oil_barrel': {
        this.lanternOil = this.maxLanternOil;
        this.emberAnnounced = false;
        this.oilFlasks = Math.max(2, this.oilFlasks);
        this.audio.playInteract();
        this.showToast('Óleo do lampião e frascos reserva reabastecidos!');
        break;
      }
      case 'dragonfly': {
        const blocked = checkForcedLandingZone(this.body.x, this.body.z);
        if (blocked) {
          this.showToast('Área fechada por galhos ou névoa! Afaste-se para a trilha aberta para decolar.');
          break;
        }
        const atmo = computeAtmosphere(this.hourFloat);
        if (atmo.phase === 'Tarde') {
          this.hourFloat = 17.75; // Avança diretamente para o Anoitecer
        }
        this.body.isMounted = true;
        this.world.dragonflyGroup.visible = false;
        this.activeInteractable = null;
        this.activePrompt = null;
        this.body.y = Math.max(this.body.y + 1.8, groundHeightAt(this.body.x, this.body.z) + 2.4);
        this.audio.playDelivery();
        this.showToast('Anoitecer chegou! Você subiu na Libélula Gigante. Use WASD + Espaço.');
        break;
      }
      case 'signpost': {
        this.audio.playInteract();
        this.showToast(`${item.label}: ${item.hint}`);
        break;
      }
      case 'bed': {
        const atmo = computeAtmosphere(this.hourFloat);
        const allDone = this.deliveries.every((d) => d.delivered);
        if (allDone || atmo.canSleep || atmo.phase === 'Noite' || atmo.phase === 'Madrugada') {
          const deliveredCount = this.deliveries.filter((d) => d.delivered).length;
          const bonus = deliveredCount * 100 + Math.round(this.lanternOil * 0.5);
          this.score += bonus;
          this.audio.playDelivery();
          this.endGame('day_complete');
        } else {
          this.showToast(
            'Ainda é início da tarde. Prepare as poções, embale as caixas e voe na Libélula ao anoitecer.'
          );
        }
        break;
      }
    }
    this.emitHud();
  }

  private openStationModal(station: ActiveStationModal) {
    this.activeStation = station;
    this.keysHeld.clear();
    this.isDraggingLook = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.audio.playInteract();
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
    this.outcome = outcome;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      try {
        localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
      } catch {
        // ignore
      }
    }
    this.setMode('gameover');
  }

  private emitHud() {
    const atmo = computeAtmosphere(this.hourFloat);
    const escalation = computeNightEscalation(this.hourFloat, this.day);
    const inCrossroadsFog = isInCrossroadsFog(this.body.x, this.body.z);
    const nextOrder = this.deliveries.find((d) => !d.delivered) ?? this.deliveries[0];
    this.onHudUpdate({
      mode: this.mode,
      outcome: this.outcome,
      activeStation: this.activeStation,
      activeBedId: this.activeBedId,
      activeDialogue: this.activeDialogue,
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
      barkCoins: this.barkCoins,
      upgrades: { ...this.upgrades },
      consumables: { ...this.consumables },
      sprintBoostTimer: Math.ceil(this.sprintBoostTimer),
      ingredients: { ...this.ingredients },
      seeds: { ...this.seeds },
      craftedPotions: { ...this.craftedPotions },
      packedBoxes: { ...this.packedBoxes },
      hasWateringCan: this.hasWateringCan,
      gardenBeds: this.gardenBeds.map((b) => ({ ...b })),
      leftHandItem: this.leftHandItem,
      isMounted: this.body.isMounted,
      isPointerLocked: this.isPointerLocked,
      nightEscalation: escalation,
      inCrossroadsFog,
      playerX: Math.round(this.body.x),
      playerZ: Math.round(this.body.z),
      playerYaw: this.body.yaw,
      altitude: Math.max(0, Math.round(this.body.y - groundHeightAt(this.body.x, this.body.z))),
      currentDeliveryNumber: nextOrder?.orderNumber ?? this.completedDeliveriesCount + 1,
      deliveries: this.deliveries.map((d) => ({ ...d })),
      activePrompt: this.activePrompt,
      toastMessage: this.toastMessage,
      settings: { ...this.settings },
      score: Math.round(this.score),
      bestScore: Math.round(this.bestScore),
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
    document.removeEventListener('visibilitychange', this.handleVisibility);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('mousedown', this.handleMouseDown);
    canvas.removeEventListener('contextmenu', this.handleContextMenu);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);

    if (document.pointerLockElement === canvas) {
      document.exitPointerLock?.();
    }

    this.particleGeo.dispose();
    this.particleMat.dispose();
    this.ps1RenderTarget.dispose();
    this.ps1PostPass.dispose();
    this.world.dispose();
    this.viewmodel.dispose();
    this.materials.dispose();
    this.audio.dispose();
    this.renderer.dispose();

    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
