import * as THREE from 'three';
import type { BestiaryEntryId, ScenicPolaroidPhoto } from './bestiary';
import {
  buildCanopyArchSide,
  buildCrossedFoliageGeoAt,
  buildTwistedTreeGeometries,
} from './treeBuilder';
import {
  CROSSROADS_FOG_CENTER,
  CROSSROADS_FOG_RADIUS,
  FLIGHT_HAZARD_ZONES,
  isInCrossroadsFog,
  scrambleSignText,
} from './nightMonsters';
import {
  buildNightMonsters,
  type NightMonsterVisual,
} from './monsterBuilder';
export type { NightMonsterVisual } from './monsterBuilder';
import {
  buildCozyCabinDecor,
  type CabinDecorRefs,
} from './cabinDecorBuilder';
export type { CabinDecorRefs } from './cabinDecorBuilder';
import {
  CABIN_CENTER,
  groundHeightAt,
  PIER_CENTER,
  TOWN_A,
  TOWN_B,
  TOWN_C,
  WORLD_RADIUS,
} from './physics';
import type { Ps1MaterialSet } from './ps1Materials';
import {
  drawMuralItemSprite,
  INGREDIENT_SPRITES,
  RECIPE_RESULT_SPRITES,
} from './ingredientSprites';
import { getOrderBoardVisibleSlots, getRecipePosterEntries } from './alchemy';
import { createPotionModelKit } from './potionModels';
import { GARDEN_DRY_GROWTH_DAYS, GARDEN_WATERED_GROWTH_DAYS } from './garden';
import {
  MIRROR_PUDDLES,
  NARROW_BRIDGES,
  ROUTE_CROSSROADS,
  sampleRoutePoint,
  TOWN_ROUTES,
  TRUNK_PATH,
} from './routes';
import {
  buildThreeTowns,
  type TownPhotoLandmark,
  type TownResidentVisual,
} from './townBuilder';
export type { TownPhotoLandmark, TownResidentVisual } from './townBuilder';
import {
  buildForestFauna,
  FAUNA_HABITAT_ZONES,
  type ForestCritterRig,
  type ForestObstacleCircle,
} from './faunaBuilder';
import { generateFullMapForestLayout } from './forestLayout';
import {
  CAMPFIRE_COUNT,
  FOREST_CAMPFIRE_SPOTS,
  normalizeCampfireIndices,
} from './campfires';
import {
  CELESTIAL_GRID_SIZE,
  createCanvasPlotter,
  paintPixelMoonBody,
  paintPixelMoonHalo,
  paintPixelSunBody,
  paintPixelSunHalo,
  resolveLunarPhaseForDay,
  resolveSunToneForElevation,
  type SunToneId,
} from './celestialArt';
import type {
  AabbCollider,
  DeliveryOrder,
  GardenBedStatus,
  IngredientId,
  InteractableInfo,
  PlantIngredientId,
  PotionId,
  RecipeId,
  TownId,
} from './types';

export interface CrossroadsSignpost {
  id: string;
  x: number;
  z: number;
  lines: string[];
  inFogZone: boolean;
  revealProgress: number;
  interactable: InteractableInfo;
  refreshSign: (fogActive: boolean, tick: number, revealProgress?: number) => void;
}

export interface PlantBedVisual {
  id: string;
  syncVisual: (status: GardenBedStatus) => void;
}

export interface WildPlantNode {
  id: string;
  ingredientId: PlantIngredientId;
  label: string;
  group: THREE.Group;
  harvested: boolean;
}

export interface WorldRefs {
  root: THREE.Group;
  interactables: InteractableInfo[];
  interactableTargets: THREE.Object3D[];
  groundSurfaceTargets: THREE.Object3D[];
  plantBeds: Map<string, PlantBedVisual>;
  wildPlants: Map<string, WildPlantNode>;
  wateringCanProp: THREE.Group;
  syncRaincoatRack: (hasRaincoatOnRack: boolean) => void;
  syncStudyDeskKit: (availableOnDesk: boolean) => void;
  syncPhotoGalleryBoard: (
    discoveredIds: ReadonlyArray<string>,
    photoImages: Partial<Record<BestiaryEntryId, CanvasImageSource>>,
    scenicPhotos?: ReadonlyArray<ScenicPolaroidPhoto>
  ) => void;
  critters: ForestCritterRig[];
  deliveryVisuals: Map<string, { beacon: THREE.Mesh; parcel: THREE.Object3D }>;
  npcGroups: Array<{ group: THREE.Group; baseY: number; phase: number }>;
  townResidents: TownResidentVisual[];
  townPhotoLandmarks: TownPhotoLandmark[];
  shortcutMarkersGroup: THREE.Group;
  dragonflyGroup: THREE.Group;
  dragonflyWings: THREE.Mesh[];
  dragonflyRestPos: THREE.Vector3;
  dragonflyParcelGroup: THREE.Group;
  dragonflyRearRackGroup: THREE.Group;
  dragonflyRearParcelGroup: THREE.Group;
  dragonflyOilBarrelGroup: THREE.Group;
  updateDragonflyParcelTexture: (townName: string, potionName: string, reinforced?: boolean) => void;
  updateDragonflyRearParcelTexture: (townName: string, potionName: string, reinforced?: boolean) => void;
  dragonflyReinAnchorL: THREE.Object3D;
  dragonflyReinAnchorR: THREE.Object3D;
  dragonflyReinsGroup: THREE.Group;
  dragonflyReinSegmentsL: THREE.Mesh[];
  dragonflyReinSegmentsR: THREE.Mesh[];
  monsters: NightMonsterVisual[];
  droppedParcelGroup: THREE.Group;
  droppedParcelInteractable: InteractableInfo;
  signposts: CrossroadsSignpost[];
  crossroadsMistMesh: THREE.Mesh;
  cauldronBrew: THREE.Mesh;
  syncCauldronVisual: (
    brewHex: number,
    emissiveHex: number,
    state: 'empty' | 'brewing' | 'ready' | 'spoiled',
    count: number
  ) => void;
  spawnCauldronSplash: (colorHex: number, isReady: boolean) => void;
  updateCauldronParticles: (
    dt: number,
    state: 'empty' | 'brewing' | 'ready' | 'spoiled',
    glowHex?: number
  ) => void;
  syncPackingCrate: (potionId: PotionId | null, sealedVisual: boolean) => void;
  updateRecipePoster: (
    discoveredIngredients: ReadonlySet<IngredientId>,
    discoveredRecipes: ReadonlySet<RecipeId>
  ) => void;
  oilLevelMesh: THREE.Mesh;
  syncPotionShelf: (shelfSlots: (PotionId | null)[], highlightedSlot?: number | null) => void;
  getNearestFreeShelfSlotForHit: (
    hitPointWorld: THREE.Vector3,
    shelfSlots: (PotionId | null)[],
    preferredTier?: number
  ) => number | null;
  syncOrderBoard: (
    deliveries: ReadonlyArray<DeliveryOrder>,
    activeContractOrderId: string | ReadonlyArray<string> | null,
    isNight: boolean,
    highlightedSlot?: number | null
  ) => void;
  getOrderBoardSlipWorldPose: (
    slotIndex: number,
    outPos: THREE.Vector3,
    outQuat: THREE.Quaternion
  ) => boolean;
  starsPoints: THREE.Points;
  sunGroup: THREE.Group;
  moonGroup: THREE.Group;
  sunHaloMesh: THREE.Mesh;
  moonHaloMesh: THREE.Mesh;
  syncCelestialSprites: (params: {
    sunElevationY: number;
    day: number;
    elapsed: number;
    rainIntensity: number;
  }) => void;
  cabinLight: THREE.PointLight;
  cabinLights: THREE.PointLight[];
  cabinDecor: CabinDecorRefs;
  firefliesPoints: THREE.Points;
  firefliesUniforms: {
    uTime: { value: number };
    uNightFactor: { value: number };
    uPixelRatio: { value: number };
  };
  ambientLights: THREE.PointLight[];
  treeColliders: AabbCollider[];
  chimneySmokeOrigin: THREE.Vector3;
  syncCampfireLocations: (indices: ReadonlyArray<number>) => Array<{ x: number; y: number; z: number }>;
  updateCampfiresAnimation: (dt: number, elapsed: number, nightFactor: number) => void;
  dispose: () => void;
}

function tagInteractable(obj: THREE.Object3D, id: string) {
  obj.traverse((child) => {
    child.userData.interactableId = id;
  });
}

export function buildWorld(mats: Ps1MaterialSet): WorldRefs {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const extraMaterials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const interactables: InteractableInfo[] = [];
  const interactableTargets: THREE.Object3D[] = [];
  const groundSurfaceTargets: THREE.Object3D[] = [];
  const plantBeds = new Map<string, PlantBedVisual>();
  const wildPlants = new Map<string, WildPlantNode>();
  const ambientLights: THREE.PointLight[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    extraMaterials.push(m);
    return m;
  };
  const hitProxyMat = trackMat(
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );

  // 1. Low-poly terrain mesh with vertex heightfield & bridge ravines
  const terrainGeo = trackGeo(new THREE.PlaneGeometry(WORLD_RADIUS * 2.15, WORLD_RADIUS * 2.15, 136, 136));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, groundHeightAt(x, z));
  }
  terrainGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(terrainGeo, mats.terrainMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);
  groundSurfaceTargets.push(terrainMesh);

  // 2. Long winding cobblestone paths & narrow bridges over ravines
  const isOverBridgeSpan = (mx: number, mz: number): boolean => {
    for (const b of NARROW_BRIDGES) {
      if (Math.hypot(mx - b.x, mz - b.z) < b.length * 0.48) return true;
    }
    return false;
  };

  const addRoadSegment = (x1: number, z1: number, x2: number, z2: number, width: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(2, Math.ceil(len / 4.5));
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const mx = THREE.MathUtils.lerp(x1, x2, (t0 + t1) * 0.5);
      const mz = THREE.MathUtils.lerp(z1, z2, (t0 + t1) * 0.5);
      if (isOverBridgeSpan(mx, mz)) continue;
      const segLen = len / steps + 0.4;
      const segGeo = trackGeo(new THREE.PlaneGeometry(width, segLen));
      segGeo.rotateX(-Math.PI / 2);
      const seg = new THREE.Mesh(segGeo, mats.roadMat);
      seg.position.set(mx, groundHeightAt(mx, mz) + 0.04, mz);
      seg.rotation.y = Math.atan2(x2 - x1, z2 - z1);
      seg.receiveShadow = true;
      root.add(seg);
      groundSurfaceTargets.push(seg);
    }
  };

  for (let i = 0; i < TRUNK_PATH.length - 1; i++) {
    addRoadSegment(TRUNK_PATH[i].x, TRUNK_PATH[i].z, TRUNK_PATH[i + 1].x, TRUNK_PATH[i + 1].z, 3.1);
  }
  for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as TownId[]) {
    const pts = TOWN_ROUTES[townId];
    for (let i = 0; i < pts.length - 1; i++) {
      addRoadSegment(pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z, 3.2);
    }
  }

  // 2B. Wide Open-Top Wooden Plank Bridges over Dark Forest Streams / Ravines
  for (const b of NARROW_BRIDGES) {
    const bg = new THREE.Group();
    bg.position.set(b.x, 0, b.z);
    bg.rotation.y = b.yaw;

    // Dark glistening forest stream along the ravine floor underneath the bridge
    const stream = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(38, 5.6, 6, 2)),
      mats.darkMirrorWaterMat
    );
    stream.rotation.x = -Math.PI / 2;
    stream.position.set(0, -1.65, 0);
    bg.add(stream);

    // Wide open wooden plank deck (no overhead beams, arches, or narrow curbs)
    const deck = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(b.width, 0.22, b.length, 3, 1, 6)),
      mats.cabinWallMat
    );
    deck.position.set(0, b.deckY - 0.11, 0);
    bg.add(deck);
    groundSurfaceTargets.push(deck);

    // Support pilings & cross-timbers strictly underneath deck
    for (const pz of [-6.2, 0, 6.2]) {
      const sleeper = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.width * 0.94, 0.18, 0.28)),
        mats.barkMat
      );
      sleeper.position.set(0, b.deckY - 0.3, pz);
      bg.add(sleeper);

      for (const side of [-1, 1]) {
        const piling = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 2.4, 6)),
          mats.barkMat
        );
        piling.position.set(side * (b.width * 0.42), -1.02, pz);
        bg.add(piling);
      }
    }

    root.add(bg);
  }

  // 2C. Roadside Dark Mirror Water Puddles along Ponte do Espelho d'Água route
  for (const puddle of MIRROR_PUDDLES) {
    const py = groundHeightAt(puddle.x, puddle.z);
    const pMesh = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(puddle.radius, 12)),
      mats.darkMirrorWaterMat
    );
    pMesh.rotation.x = -Math.PI / 2;
    pMesh.position.set(puddle.x, py + 0.055, puddle.z);
    root.add(pMesh);

    const rim = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(puddle.radius * 0.92, puddle.radius * 1.12, 12)),
      mats.wetStoneMat
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.set(puddle.x, py + 0.05, puddle.z);
    root.add(rim);
    groundSurfaceTargets.push(pMesh, rim);
  }

  // 3. Alchemist Cabin at (0, 0) with Porch & Open Doorway
  const cabinGroup = new THREE.Group();
  const baseY = groundHeightAt(CABIN_CENTER.x, CABIN_CENTER.z);
  cabinGroup.position.set(CABIN_CENTER.x, baseY, CABIN_CENTER.z);

  const foundation = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.8, 0.25, 7.8)), mats.stoneMat);
  foundation.position.set(0, 0.04, 0);
  foundation.receiveShadow = true;
  cabinGroup.add(foundation);
  groundSurfaceTargets.push(foundation);

  // Front Porch Deck extending out to z = +5.2
  const porchDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.4, 0.16, 1.8)), mats.cabinFloorMat);
  porchDeck.position.set(0, 0.1, 4.4);
  porchDeck.receiveShadow = true;
  cabinGroup.add(porchDeck);
  groundSurfaceTargets.push(porchDeck);

  for (const px of [-3.3, -1.45, 1.45, 3.3]) {
    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.9, 0.18)), mats.barkMat);
    post.position.set(px, 1.6, 5.15);
    cabinGroup.add(post);
  }
  const porchAwning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.6, 0.18, 2.1)), mats.roofMat);
  porchAwning.position.set(0, 3.1, 4.35);
  porchAwning.rotation.x = 0.22;
  cabinGroup.add(porchAwning);

  const floor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.08, 7.2, 3, 1, 3)), mats.cabinFloorMat);
  floor.position.set(0, 0.16, 0);
  floor.receiveShadow = true;
  cabinGroup.add(floor);
  groundSurfaceTargets.push(floor);

  const wallHeight = 3.2;
  const wallY = 0.2 + wallHeight / 2;
  const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, wallHeight, 0.35, 3, 2, 1)), mats.cabinWallMat);
  backWall.position.set(0, wallY, -3.45);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  cabinGroup.add(backWall);

  const leftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, wallHeight, 7.2, 1, 2, 3)), mats.cabinWallMat);
  leftWall.position.set(-3.45, wallY, 0);
  leftWall.castShadow = true;
  cabinGroup.add(leftWall);

  const rightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, wallHeight, 7.2, 1, 2, 3)), mats.cabinWallMat);
  rightWall.position.set(3.45, wallY, 0);
  rightWall.castShadow = true;
  cabinGroup.add(rightWall);

  const frontLeftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.25, wallHeight, 0.35, 2, 2, 1)), mats.cabinWallMat);
  frontLeftWall.position.set(-2.45, wallY, 3.45);
  frontLeftWall.castShadow = true;
  cabinGroup.add(frontLeftWall);

  const frontRightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.25, wallHeight, 0.35, 2, 2, 1)), mats.cabinWallMat);
  frontRightWall.position.set(2.45, wallY, 3.45);
  frontRightWall.castShadow = true;
  cabinGroup.add(frontRightWall);

  const doorHeader = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.7, 0.75, 0.42)), mats.cabinWallMat);
  doorHeader.position.set(0, 3.05, 3.45);
  cabinGroup.add(doorHeader);

  const roofPanelGeo = trackGeo(new THREE.BoxGeometry(4.8, 0.24, 8.2));
  const roofLeft = new THREE.Mesh(roofPanelGeo, mats.roofMat);
  roofLeft.position.set(-1.9, 4.25, 0);
  roofLeft.rotation.z = 0.56;
  roofLeft.castShadow = true;
  cabinGroup.add(roofLeft);

  const roofRight = new THREE.Mesh(roofPanelGeo, mats.roofMat);
  roofRight.position.set(1.9, 4.25, 0);
  roofRight.rotation.z = -0.56;
  roofRight.castShadow = true;
  cabinGroup.add(roofRight);

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-3.6, 0);
  gableShape.lineTo(3.6, 0);
  gableShape.lineTo(0, 2.2);
  gableShape.closePath();
  const gableGeo = trackGeo(new THREE.ExtrudeGeometry(gableShape, { depth: 0.35, bevelEnabled: false }));
  const frontGable = new THREE.Mesh(gableGeo, mats.cabinWallMat);
  frontGable.position.set(0, 3.38, 3.27);
  cabinGroup.add(frontGable);
  const backGable = new THREE.Mesh(gableGeo, mats.cabinWallMat);
  backGable.position.set(0, 3.38, -3.62);
  cabinGroup.add(backGable);

  const chimney = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 2.8, 0.95)), mats.stoneMat);
  chimney.position.set(-2.3, 4.7, -2.1);
  chimney.castShadow = true;
  cabinGroup.add(chimney);

  const porchLanternBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.38, 0.28)), mats.warmWindowMat);
  porchLanternBody.position.set(1.55, 2.55, 5.15);
  cabinGroup.add(porchLanternBody);

  // Central Hanging Cabin Light Fixture pivoted at ceiling mount (0, 5.02, 0), light core at (0, 2.84, 0)
  const centerLampGroup = new THREE.Group();
  centerLampGroup.position.set(0, 5.02, 0);
  const ceilingPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.14, 0.36)), mats.barkMat);
  ceilingPlate.position.set(0, 0, 0);
  const suspensionRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 1.9, 5)), mats.barkMat);
  suspensionRod.position.set(0, -0.97, 0);
  const lampHood = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.36, 0.18, 6)), mats.brassMat);
  lampHood.position.set(0, -1.96, 0);
  const lampCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffdf9a,
      fog: false,
    })
  );
  const lampCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), lampCoreMat);
  lampCore.position.set(0, -2.18, 0);
  const strutGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 4));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const strut = new THREE.Mesh(strutGeo, mats.brassMat);
    strut.position.set(Math.cos(a) * 0.21, -2.18, Math.sin(a) * 0.21);
    centerLampGroup.add(strut);
  }
  const lampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.08, 0.12, 6)), mats.brassMat);
  lampBase.position.set(0, -2.36, 0);
  centerLampGroup.add(ceilingPlate, suspensionRod, lampHood, lampCore, lampBase);
  cabinGroup.add(centerLampGroup);

  const cabinLight = new THREE.PointLight(0xffb45c, 2.55, 8.2, 1.35);
  cabinLight.position.set(0, -2.18, 0);
  centerLampGroup.add(cabinLight);
  ambientLights.push(cabinLight);

  // Interior Prop A: Mural de Pedidos 3D Dinâmico (mounted on back wall between Cauldron and Oil Barrel)
  const boardCanvas = document.createElement('canvas');
  boardCanvas.width = 96;
  boardCanvas.height = 68;
  const bCtx = boardCanvas.getContext('2d')!;
  bCtx.imageSmoothingEnabled = false;
  bCtx.fillStyle = '#523826';
  bCtx.fillRect(0, 0, 96, 68);
  // Plank grain lines
  bCtx.fillStyle = '#432d1e';
  for (let py = 12; py < 64; py += 14) {
    bCtx.fillRect(4, py, 88, 2);
  }
  bCtx.fillStyle = '#63452f';
  for (let py = 7; py < 64; py += 14) {
    bCtx.fillRect(6, py, 84, 1);
  }
  // Dark wood border frame
  bCtx.strokeStyle = '#2a1a10';
  bCtx.lineWidth = 4;
  bCtx.strokeRect(2, 2, 92, 64);
  bCtx.strokeStyle = '#6f4c32';
  bCtx.lineWidth = 1;
  bCtx.strokeRect(5, 5, 86, 58);

  const boardTex = new THREE.CanvasTexture(boardCanvas);
  boardTex.minFilter = THREE.NearestFilter;
  boardTex.magFilter = THREE.NearestFilter;
  boardTex.generateMipmaps = false;
  boardTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(boardTex);

  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 1.8, -3.2);
  const boardMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.88, 1.28, 0.1)),
    mats.makeMat({ map: boardTex }, { affineScale: 0.35 })
  );
  boardMesh.userData.interactableId = 'order_board_frame';
  boardGroup.add(boardMesh);

  // Subtle brass mounting nails on board corners
  const nailGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 6));
  for (const [nx, ny] of [
    [-0.86, 0.56],
    [0.86, 0.56],
    [-0.86, -0.56],
    [0.86, -0.56],
  ] as const) {
    const nail = new THREE.Mesh(nailGeo, mats.brassMat);
    nail.rotation.x = Math.PI / 2;
    nail.position.set(nx, ny, 0.056);
    nail.userData.interactableId = 'order_board_frame';
    boardGroup.add(nail);
  }

  interface OrderBoardSlipVisual {
    slotIndex: number;
    anchor: THREE.Group;
    slipMesh: THREE.Mesh;
    slipMat: THREE.MeshLambertMaterial;
    outlineMesh: THREE.Mesh;
    outlineMat: THREE.MeshLambertMaterial;
    pinMesh: THREE.Mesh;
    pinMat: THREE.MeshLambertMaterial;
    collider: THREE.Mesh;
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    tex: THREE.CanvasTexture;
    lastDrawKey: string;
  }

  const slipLayout: ReadonlyArray<{ x: number; y: number; rotZ: number }> = [
    { x: -0.54, y: 0.01, rotZ: 0.028 },
    { x: 0.0, y: 0.035, rotZ: -0.018 },
    { x: 0.54, y: 0.005, rotZ: 0.022 },
  ];
  const slipGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.62, 0.016));
  const slipOutlineGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.66, 0.008));
  const slipPinGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.026, 6));
  const slipColliderGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.7, 0.22));
  const POTION_SWATCH_HEX: Record<PotionId, string> = {
    elixir_orvalho: '#48d8a8',
    tonico_nevoa: '#689cff',
    essencia_cinzas: '#f27c38',
  };

  const drawOrderSlipTexture = (
    ctx: CanvasRenderingContext2D,
    order: DeliveryOrder,
    isActiveContract: boolean,
    isHighlighted: boolean
  ) => {
    const W = 64;
    const H = 96;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);

    // Outer ink/highlight border
    ctx.fillStyle = isHighlighted ? '#ffe27a' : isActiveContract ? '#d99b2e' : '#3a2212';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = isActiveContract ? '#b87a1c' : '#9c7848';
    ctx.fillRect(2, 2, W - 4, H - 4);

    // Aged parchment body
    ctx.fillStyle = '#ead7ae';
    ctx.fillRect(4, 4, W - 8, H - 8);
    // Subtle torn top & bottom rolled curl strips
    ctx.fillStyle = '#cfa96e';
    ctx.fillRect(5, 5, W - 10, 4);
    ctx.fillRect(5, H - 9, W - 10, 4);
    ctx.fillStyle = '#f3e5c3';
    ctx.fillRect(7, 11, W - 14, H - 22);

    // Top pin shadow
    ctx.fillStyle = '#6c4f2b';
    ctx.fillRect(29, 10, 6, 4);

    // Order number badge
    ctx.fillStyle = '#2d1a0d';
    ctx.font = 'bold 9px monospace';
    ctx.fillText(`#${order.orderNumber}`, 10, 22);

    // Colored potion vial icon on top-right
    const potColor = POTION_SWATCH_HEX[order.potionId] ?? '#48d8a8';
    ctx.fillStyle = '#2d1a0d';
    ctx.fillRect(42, 14, 10, 11);
    ctx.fillStyle = '#a89a86';
    ctx.fillRect(45, 13, 4, 2);
    ctx.fillStyle = potColor;
    ctx.fillRect(44, 17, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(45, 18, 2, 2);

    // Divider line
    ctx.fillStyle = '#6e4b28';
    ctx.fillRect(10, 29, W - 20, 2);

    // Handwritten ink script lines (town + recipient + potion + coins)
    ctx.fillStyle = '#3b2414';
    ctx.fillRect(10, 36, 36, 3);
    ctx.fillRect(10, 42, 28, 2);
    ctx.fillRect(10, 49, 42, 3);
    ctx.fillRect(10, 55, 32, 2);
    ctx.fillRect(10, 63, 38, 3);
    ctx.fillRect(10, 69, 24, 2);

    // Wax seal or active contract ribbon stamp at bottom
    if (isActiveContract) {
      ctx.fillStyle = '#c47b14';
      ctx.fillRect(9, 75, W - 18, 11);
      ctx.fillStyle = '#fff5cf';
      ctx.font = 'bold 8px monospace';
      ctx.fillText('ATIVO', 18, 83);
    } else {
      ctx.fillStyle = '#9e2620';
      ctx.fillRect(42, 74, 10, 10);
      ctx.fillStyle = '#cf3f36';
      ctx.fillRect(44, 76, 6, 6);
    }
  };

  const orderBoardSlips: OrderBoardSlipVisual[] = slipLayout.map((cfg, slotIndex) => {
    const anchor = new THREE.Group();
    anchor.position.set(cfg.x, cfg.y, 0.072);
    anchor.rotation.z = cfg.rotZ;
    anchor.visible = false;
    boardGroup.add(anchor);

    const outlineMat = mats.makeMat({
      color: 0xffe27a,
      emissive: 0xffc83d,
      emissiveIntensity: 1.05,
    });
    const outlineMesh = new THREE.Mesh(slipOutlineGeo, outlineMat);
    outlineMesh.position.set(0, 0, -0.005);
    outlineMesh.visible = false;
    anchor.add(outlineMesh);

    const slipCanvas = document.createElement('canvas');
    slipCanvas.width = 64;
    slipCanvas.height = 96;
    const slipCtx = slipCanvas.getContext('2d')!;
    const slipTex = new THREE.CanvasTexture(slipCanvas);
    slipTex.minFilter = THREE.NearestFilter;
    slipTex.magFilter = THREE.NearestFilter;
    slipTex.generateMipmaps = false;
    slipTex.colorSpace = THREE.SRGBColorSpace;
    textures.push(slipTex);

    const slipMat = mats.makeMat(
      { map: slipTex, emissive: 0x000000, emissiveIntensity: 0 },
      { affineScale: 0.3 }
    );
    const slipMesh = new THREE.Mesh(slipGeo, slipMat);
    slipMesh.userData.interactableId = `order_board_slip_${slotIndex}`;
    slipMesh.userData.orderBoardSlotIndex = slotIndex;
    anchor.add(slipMesh);

    const pinMat = mats.makeMat({
      color: 0xb83c4c,
      emissive: 0x3b0f14,
      emissiveIntensity: 0.45,
    });
    const pinMesh = new THREE.Mesh(slipPinGeo, pinMat);
    pinMesh.rotation.x = Math.PI / 2;
    pinMesh.position.set(0, 0.255, 0.015);
    pinMesh.userData.interactableId = `order_board_slip_${slotIndex}`;
    pinMesh.userData.orderBoardSlotIndex = slotIndex;
    anchor.add(pinMesh);

    const collider = new THREE.Mesh(slipColliderGeo, hitProxyMat);
    collider.position.set(0, 0, 0.04);
    collider.userData.interactableId = `order_board_slip_${slotIndex}`;
    collider.userData.orderBoardSlotIndex = slotIndex;
    collider.visible = false;
    anchor.add(collider);

    return {
      slotIndex,
      anchor,
      slipMesh,
      slipMat,
      outlineMesh,
      outlineMat,
      pinMesh,
      pinMat,
      collider,
      canvas: slipCanvas,
      ctx: slipCtx,
      tex: slipTex,
      lastDrawKey: '',
    };
  });

  const syncOrderBoard = (
    deliveries: ReadonlyArray<DeliveryOrder>,
    activeContractOrderIds: string | ReadonlyArray<string> | null,
    isNight: boolean,
    highlightedSlot: number | null = null
  ) => {
    const activeIds = Array.isArray(activeContractOrderIds)
      ? activeContractOrderIds
      : activeContractOrderIds
      ? [activeContractOrderIds]
      : [];
    const slots = getOrderBoardVisibleSlots(deliveries, isNight);
    for (let i = 0; i < orderBoardSlips.length; i++) {
      const slip = orderBoardSlips[i];
      const order = slots[i] ?? null;
      const visible = order !== null;
      slip.anchor.visible = visible;
      slip.collider.visible = visible;
      if (!visible || !order) {
        slip.outlineMesh.visible = false;
        continue;
      }

      const isActive = activeIds.includes(order.id);
      const isHovered = highlightedSlot === i;
      const cfg = slipLayout[i];
      slip.anchor.position.set(
        cfg.x,
        cfg.y + (isHovered ? 0.012 : 0),
        0.072 + (isHovered ? 0.025 : isActive ? 0.008 : 0)
      );
      slip.anchor.scale.setScalar(isHovered ? 1.07 : 1.0);

      slip.outlineMesh.visible = isHovered || isActive;
      slip.outlineMat.color.setHex(isHovered ? 0xffe27a : 0xd99b2e);
      slip.outlineMat.emissive.setHex(isHovered ? 0xffc83d : 0x8c5a10);
      slip.outlineMat.emissiveIntensity = isHovered ? 1.2 : 0.65;

      slip.slipMat.emissive.setHex(isHovered ? 0x5c4212 : isActive ? 0x2e1f06 : 0x000000);
      slip.slipMat.emissiveIntensity = isHovered ? 0.45 : isActive ? 0.22 : 0;

      slip.pinMat.color.setHex(isActive ? 0xe8b238 : 0xb83c4c);
      slip.pinMat.emissive.setHex(isActive ? 0x7a520a : 0x3b0f14);

      const drawKey = `${order.id}|${order.orderNumber}|${order.potionId}|${isActive}|${isHovered}`;
      if (slip.lastDrawKey !== drawKey) {
        slip.lastDrawKey = drawKey;
        drawOrderSlipTexture(slip.ctx, order, isActive, isHovered);
        slip.tex.needsUpdate = true;
      }
    }
  };

  const getOrderBoardSlipWorldPose = (
    slotIndex: number,
    outPos: THREE.Vector3,
    outQuat: THREE.Quaternion
  ): boolean => {
    const slip = orderBoardSlips[slotIndex];
    if (!slip) return false;
    boardGroup.updateWorldMatrix(true, true);
    slip.slipMesh.getWorldPosition(outPos);
    slip.slipMesh.getWorldQuaternion(outQuat);
    return true;
  };

  cabinGroup.add(boardGroup);
  interactableTargets.push(boardGroup);

  // Shared potion & empty flask kit for cabin stations
  const potionKit = createPotionModelKit(mats.uniforms);

  // Interior Prop B: Mural de Receitas na Parede (pixelado rústico acima do caldeirão, com descoberta progressiva)
  const posterW = 212;
  const posterH = 222;
  const posterCanvas = document.createElement('canvas');
  posterCanvas.width = posterW;
  posterCanvas.height = posterH;
  const pCtx = posterCanvas.getContext('2d')!;
  pCtx.imageSmoothingEnabled = false;

  const posterTex = new THREE.CanvasTexture(posterCanvas);
  posterTex.minFilter = THREE.NearestFilter;
  posterTex.magFilter = THREE.NearestFilter;
  posterTex.generateMipmaps = false;
  posterTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(posterTex);

  const drawPlus = (px: number, py: number) => {
    pCtx.fillStyle = '#472c1b';
    pCtx.fillRect(px + 2, py, 2, 6);
    pCtx.fillRect(px, py + 2, 6, 2);
  };
  const drawArrow = (ax: number, ay: number) => {
    pCtx.fillStyle = '#5c2d1e';
    pCtx.fillRect(ax, ay + 2, 6, 2);
    pCtx.fillRect(ax + 4, ay, 2, 6);
    pCtx.fillRect(ax + 6, ay + 1, 2, 4);
  };

  const updateRecipePoster = (
    discoveredIngredients: ReadonlySet<IngredientId>,
    discoveredRecipes: ReadonlySet<RecipeId>
  ) => {
    pCtx.imageSmoothingEnabled = false;
    // Wood frame & warm aged parchment
    pCtx.fillStyle = '#4f321e';
    pCtx.fillRect(0, 0, posterW, posterH);
    pCtx.fillStyle = '#e5d4af';
    pCtx.fillRect(4, 4, posterW - 8, posterH - 8);
    pCtx.strokeStyle = '#9d8258';
    pCtx.lineWidth = 2;
    pCtx.strokeRect(6, 6, posterW - 12, posterH - 12);
    // Corner tacks
    pCtx.fillStyle = '#6b221a';
    pCtx.fillRect(8, 8, 3, 3);
    pCtx.fillRect(posterW - 11, 8, 3, 3);
    pCtx.fillRect(8, posterH - 11, 3, 3);
    pCtx.fillRect(posterW - 11, posterH - 11, 3, 3);

    const entries = getRecipePosterEntries(discoveredIngredients, discoveredRecipes);
    const knownCount = entries.filter((e) => e.recipeDiscovered).length;

    // Header
    pCtx.fillStyle = '#3c2516';
    pCtx.font = 'bold 8px monospace';
    pCtx.fillText(`RECEITAS (${knownCount}/${entries.length})`, 16, 17);
    pCtx.fillStyle = '#8b6f47';
    pCtx.fillRect(12, 21, posterW - 24, 1);

    entries.forEach((row, idx) => {
      const ry = 25 + idx * 17;
      if (idx > 0) {
        pCtx.fillStyle = '#d3be93';
        pCtx.fillRect(12, ry - 1, posterW - 24, 1);
      }
      if (row.ingC) {
        drawMuralItemSprite(pCtx, INGREDIENT_SPRITES[row.ingA], 10, ry, row.ingADiscovered, 1);
        drawPlus(27, ry + 5);
        drawMuralItemSprite(pCtx, INGREDIENT_SPRITES[row.ingB], 34, ry, row.ingBDiscovered, 1);
        drawPlus(51, ry + 5);
        drawMuralItemSprite(pCtx, INGREDIENT_SPRITES[row.ingC], 58, ry, row.ingCDiscovered, 1);
        drawArrow(75, ry + 5);
        drawMuralItemSprite(pCtx, RECIPE_RESULT_SPRITES[row.id], 85, ry, row.recipeDiscovered, 1);
        pCtx.fillStyle = row.recipeDiscovered ? '#2c190e' : '#5e4931';
        pCtx.font = 'bold 8px monospace';
        pCtx.fillText(row.label, 104, ry + 11);
      } else {
        drawMuralItemSprite(pCtx, INGREDIENT_SPRITES[row.ingA], 10, ry, row.ingADiscovered, 1);
        drawPlus(29, ry + 5);
        drawMuralItemSprite(pCtx, INGREDIENT_SPRITES[row.ingB], 38, ry, row.ingBDiscovered, 1);
        drawArrow(57, ry + 5);
        drawMuralItemSprite(pCtx, RECIPE_RESULT_SPRITES[row.id], 68, ry, row.recipeDiscovered, 1);
        pCtx.fillStyle = row.recipeDiscovered ? '#2c190e' : '#5e4931';
        pCtx.font = 'bold 8px monospace';
        pCtx.fillText(row.label, 89, ry + 11);
      }
    });

    posterTex.needsUpdate = true;
  };

  // Start completely undiscovered (? and black item silhouettes)
  updateRecipePoster(new Set<IngredientId>(), new Set<RecipeId>());

  const posterMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.94, 2.1, 0.06)),
    mats.makeMat({ map: posterTex }, { affineScale: 0.35 })
  );
  posterMesh.position.set(-2.18, 2.22, -3.26);
  cabinGroup.add(posterMesh);

  // Interior Prop B2: Caldeirão 3D (Alchemy Cauldron Workbench + Splash/Steam Particles)
  const cauldronGroup = new THREE.Group();
  const benchTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 0.85, 1.04)), mats.cabinWallMat);
  benchTable.position.set(-2.26, 0.62, -2.35);
  cauldronGroup.add(benchTable);

  const cauldronBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.4, 0.3, 0.52, 8)), mats.stoneMat);
  cauldronBase.position.set(-2.62, 1.3, -2.35);
  cauldronGroup.add(cauldronBase);

  const brewMat = mats.makeMat({
    color: 0x3b2c22,
    emissive: 0x16110e,
    emissiveIntensity: 0.25,
  });
  const cauldronBrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 8)), brewMat);
  cauldronBrew.position.set(-2.62, 1.46, -2.35);
  cauldronBrew.scale.set(0.92, 0.65, 0.92);
  cauldronGroup.add(cauldronBrew);

  const cauldronProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 1.72, 1.28)), hitProxyMat);
  cauldronProxy.position.set(-2.62, 1.0, -2.35);
  cauldronGroup.add(cauldronProxy);

  // Cauldron particle system (splash + bubbles + magical sparks)
  const CAULDRON_PARTICLES = 28;
  const cParticlePos = new Float32Array(CAULDRON_PARTICLES * 3);
  const cParticleCol = new Float32Array(CAULDRON_PARTICLES * 3);
  const cParticleVel = Array.from({ length: CAULDRON_PARTICLES }, () => new THREE.Vector3());
  const cParticleLife = new Float32Array(CAULDRON_PARTICLES);
  const cParticleMaxLife = new Float32Array(CAULDRON_PARTICLES).fill(1);
  for (let i = 0; i < CAULDRON_PARTICLES; i++) {
    cParticlePos[i * 3 + 1] = -999;
  }
  const cParticleGeo = trackGeo(new THREE.BufferGeometry());
  cParticleGeo.setAttribute('position', new THREE.BufferAttribute(cParticlePos, 3));
  cParticleGeo.setAttribute('color', new THREE.BufferAttribute(cParticleCol, 3));

  const cSparkCanvas = document.createElement('canvas');
  cSparkCanvas.width = 8;
  cSparkCanvas.height = 8;
  const csCtx = cSparkCanvas.getContext('2d')!;
  csCtx.fillStyle = '#ffffff';
  csCtx.fillRect(2, 1, 4, 6);
  csCtx.fillRect(1, 2, 6, 4);
  const cSparkTex = new THREE.CanvasTexture(cSparkCanvas);
  cSparkTex.minFilter = THREE.NearestFilter;
  cSparkTex.magFilter = THREE.NearestFilter;
  textures.push(cSparkTex);

  const cParticleMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.085,
      map: cSparkTex,
      vertexColors: true,
      transparent: true,
      alphaTest: 0.35,
      depthWrite: false,
      sizeAttenuation: true,
    })
  );
  const cauldronParticles = new THREE.Points(cParticleGeo, cParticleMat);
  cauldronParticles.frustumCulled = false;
  cauldronGroup.add(cauldronParticles);

  let ambientParticleTimer = 0;
  const tmpColor = new THREE.Color();

  const spawnCauldronParticleSlot = (
    idx: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    colorHex: number
  ) => {
    const angle = Math.random() * Math.PI * 2;
    const rad = Math.random() * 0.2;
    cParticlePos[idx * 3] = -2.62 + Math.cos(angle) * rad;
    cParticlePos[idx * 3 + 1] = 1.56;
    cParticlePos[idx * 3 + 2] = -2.35 + Math.sin(angle) * rad;
    cParticleVel[idx].set(vx, vy, vz);
    cParticleLife[idx] = life;
    cParticleMaxLife[idx] = life;
    tmpColor.setHex(colorHex);
    cParticleCol[idx * 3] = tmpColor.r;
    cParticleCol[idx * 3 + 1] = tmpColor.g;
    cParticleCol[idx * 3 + 2] = tmpColor.b;
  };

  const spawnCauldronSplash = (colorHex: number, isReady: boolean) => {
    let spawned = 0;
    for (let i = 0; i < CAULDRON_PARTICLES && spawned < 12; i++) {
      if (cParticleLife[i] <= 0 || spawned < 6) {
        const angle = Math.random() * Math.PI * 2;
        const speedHoriz = (isReady ? 0.65 : 0.45) + Math.random() * 0.45;
        spawnCauldronParticleSlot(
          i,
          Math.cos(angle) * speedHoriz,
          (isReady ? 1.35 : 0.95) + Math.random() * 0.65,
          Math.sin(angle) * speedHoriz,
          0.55 + Math.random() * 0.4,
          isReady && spawned % 2 === 0 ? 0xfff2a6 : colorHex
        );
        spawned++;
      }
    }
    cParticleGeo.attributes.position.needsUpdate = true;
    cParticleGeo.attributes.color.needsUpdate = true;
  };

  const updateCauldronParticles = (
    dt: number,
    state: 'empty' | 'brewing' | 'ready' | 'spoiled',
    glowHex = 0x7df5b0
  ) => {
    if (state !== 'empty') {
      ambientParticleTimer += dt;
      const interval = state === 'ready' ? 0.1 : 0.24;
      if (ambientParticleTimer >= interval) {
        ambientParticleTimer = 0;
        for (let i = 0; i < CAULDRON_PARTICLES; i++) {
          if (cParticleLife[i] <= 0) {
            const pColor =
              state === 'ready'
                ? Math.random() > 0.45
                  ? glowHex
                  : 0xfff1a8
                : state === 'spoiled'
                  ? 0x73805c
                  : glowHex;
            spawnCauldronParticleSlot(
              i,
              (Math.random() - 0.5) * 0.16,
              state === 'ready' ? 0.62 + Math.random() * 0.35 : 0.32 + Math.random() * 0.22,
              (Math.random() - 0.5) * 0.16,
              state === 'ready' ? 0.75 : 0.55,
              pColor
            );
            break;
          }
        }
      }
    }

    let dirty = false;
    for (let i = 0; i < CAULDRON_PARTICLES; i++) {
      if (cParticleLife[i] > 0) {
        cParticleLife[i] -= dt;
        if (cParticleLife[i] <= 0) {
          cParticlePos[i * 3 + 1] = -999;
        } else {
          cParticleVel[i].y -= dt * 1.15;
          cParticlePos[i * 3] += cParticleVel[i].x * dt;
          cParticlePos[i * 3 + 1] += cParticleVel[i].y * dt;
          cParticlePos[i * 3 + 2] += cParticleVel[i].z * dt;
        }
        dirty = true;
      }
    }
    if (dirty) {
      cParticleGeo.attributes.position.needsUpdate = true;
      cParticleGeo.attributes.color.needsUpdate = true;
    }
  };

  const syncCauldronVisual = (
    brewHex: number,
    emissiveHex: number,
    state: 'empty' | 'brewing' | 'ready' | 'spoiled',
    count: number
  ) => {
    brewMat.color.setHex(brewHex);
    brewMat.emissive.setHex(emissiveHex);
    brewMat.emissiveIntensity =
      state === 'ready' ? 1.75 : state === 'brewing' ? 0.95 : state === 'spoiled' ? 0.4 : 0.2;
    const fillScale = state === 'empty' ? 0.72 : 0.92 + Math.min(3, count) * 0.04;
    cauldronBrew.scale.set(fillScale, state === 'empty' ? 0.5 : 1.0, fillScale);
    cauldronBrew.position.y = state === 'empty' ? 1.44 : 1.52 + Math.min(3, count) * 0.015;
  };

  tagInteractable(cauldronGroup, 'cauldron');
  cabinGroup.add(cauldronGroup);
  interactableTargets.push(cauldronGroup);
  interactables.push({
    id: 'cauldron',
    kind: 'cauldron',
    label: 'Caldeirão do Alquimista',
    hint: 'Equipe um ingrediente [1] e aperte [E] para misturar',
    x: -2.62,
    y: baseY + 1.2,
    z: -2.35,
    radius: 3.2,
  });

  // Interior Prop B3: Cesto de Frascos Vazios 3D (Infinitos)
  const basketGroup = new THREE.Group();
  basketGroup.position.set(-1.74, 1.05, -2.26);
  const basketStrawMat = mats.makeMat({ color: 0xba8f4a, map: mats.cabinWallMat.map });
  const basketDarkMat = mats.makeMat({ color: 0x7c5726 });
  const basketBottom = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.2, 0.05, 8)),
    basketDarkMat
  );
  basketBottom.position.y = 0.025;
  basketGroup.add(basketBottom);

  const basketSideGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.22, 0.035));
  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * Math.PI * 2;
    const wall = new THREE.Mesh(basketSideGeo, basketStrawMat);
    wall.position.set(Math.sin(a) * 0.23, 0.13, Math.cos(a) * 0.23);
    wall.rotation.y = a;
    wall.rotation.x = 0.14;
    basketGroup.add(wall);
  }
  const basketRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.245, 0.024, 5, 10)),
    basketDarkMat
  );
  basketRim.rotation.x = Math.PI / 2;
  basketRim.position.y = 0.23;
  basketGroup.add(basketRim);

  const flaskOffsets: Array<[number, number, number, number, number]> = [
    [-0.08, 0.06, -0.05, 0.25, -0.2],
    [0.08, 0.06, -0.04, -0.22, 0.26],
    [0.0, 0.08, 0.06, 0.35, 0.1],
    [-0.06, 0.11, 0.05, -0.45, -0.25],
    [0.07, 0.1, 0.05, 0.2, 0.42],
  ];
  for (const [fx, fy, fz, rx, rz] of flaskOffsets) {
    const flask = potionKit.createEmptyFlaskMesh({ scale: 0.7 }).group;
    flask.position.set(fx, fy, fz);
    flask.rotation.set(rx, Math.random() * 2, rz);
    basketGroup.add(flask);
  }

  const basketProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.64, 0.65, 0.64)), hitProxyMat);
  basketProxy.position.y = 0.24;
  basketGroup.add(basketProxy);

  tagInteractable(basketGroup, 'empty_flask_basket');
  cabinGroup.add(basketGroup);
  interactableTargets.push(basketGroup);
  interactables.push({
    id: 'empty_flask_basket',
    kind: 'empty_flask_basket',
    label: 'Cesto de Frascos Vazios',
    hint: '[E] Pegar Frasco Vazio',
    x: -1.74,
    y: baseY + 1.2,
    z: -2.26,
    radius: 3.1,
  });

  // Interior Prop C: Barril de Óleo Solar (10 cargas)
  const oilGroup = new THREE.Group();
  const oilStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.5, 1.0)), mats.stoneMat);
  oilStand.position.set(2.35, 0.44, -2.35);
  oilGroup.add(oilStand);

  const oilBarrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.9, 8)), mats.brassMat);
  oilBarrel.rotation.z = Math.PI / 2;
  oilBarrel.position.set(2.35, 1.08, -2.35);
  oilGroup.add(oilBarrel);

  const oilGlassMat = mats.makeMat({
    color: 0xffb14d,
    emissive: 0xff8c24,
    emissiveIntensity: 1.25,
  });
  const oilLevelMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.55, 0.14)), oilGlassMat);
  oilLevelMesh.position.set(1.85, 1.08, -2.0);
  oilGroup.add(oilLevelMesh);

  const oilProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 1.6, 1.4)), hitProxyMat);
  oilProxy.position.set(2.35, 0.9, -2.35);
  oilGroup.add(oilProxy);

  tagInteractable(oilGroup, 'oil_barrel');
  cabinGroup.add(oilGroup);
  interactableTargets.push(oilGroup);
  interactables.push({
    id: 'oil_barrel',
    kind: 'oil_barrel',
    label: 'Barril de Óleo Solar',
    hint: '[E] Encher Lampião / Pegar Óleo (10/10 cargas)',
    x: 2.35,
    y: baseY + 1.0,
    z: -2.35,
    radius: 3.2,
  });

  // Interior Prop D: Cama (base frame & proxy here; cozy pillow/quilted blanket added by cabinDecorBuilder)
  const bedGroup = new THREE.Group();
  // Cabeceira encostada na parede frontal (sem vão): desloca todo o conjunto da cama em +Z
  bedGroup.position.set(0, 0, 0.78);
  const bedFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 0.42, 2.05)), mats.cabinWallMat);
  bedFrame.position.set(-2.4, 0.4, 1.45);
  bedGroup.add(bedFrame);

  const bedProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 1.2, 2.3)), hitProxyMat);
  bedProxy.position.set(-2.4, 0.6, 1.45);
  bedGroup.add(bedProxy);

  tagInteractable(bedGroup, 'bed');
  cabinGroup.add(bedGroup);
  interactableTargets.push(bedGroup);
  interactables.push({
    id: 'bed',
    kind: 'bed',
    label: 'Cama da Cabana',
    hint: '[E] Dormir até a Tarde Seguinte',
    x: -2.4,
    y: baseY + 0.65,
    z: 2.23,
    radius: 3.0,
  });

  // Interior Prop E: Mesa de Embalagem 3D (caixa aberta interativa com palha, frasco interno e tampa/lacre)
  const packGroup = new THREE.Group();
  const packBench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 0.86, 1.75)), mats.cabinWallMat);
  packBench.position.set(2.45, 0.62, 1.3);
  packGroup.add(packBench);

  const boxMat = mats.makeMat({ color: 0xa67a4e, map: mats.cabinWallMat.map });
  const strawMat = mats.makeMat({ color: 0xe3c268 });
  const twineMat = mats.makeMat({ color: 0xc9b48d });
  const waxMat = mats.makeMat({ color: 0xb82c3a, emissive: 0x5c1018, emissiveIntensity: 0.45 });

  // Hollow open crate on bench at (2.38, 1.05, 1.05)
  const crateBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.04, 0.48)), boxMat);
  crateBase.position.set(2.38, 1.07, 1.05);
  packGroup.add(crateBase);

  const strawBed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.045, 0.38)), strawMat);
  strawBed.position.set(2.38, 1.11, 1.05);
  packGroup.add(strawBed);

  const crateWallNSGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.28, 0.045));
  const crateWallEWGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.28, 0.39));
  const wallN = new THREE.Mesh(crateWallNSGeo, boxMat);
  wallN.position.set(2.38, 1.21, 0.8325);
  const wallS = new THREE.Mesh(crateWallNSGeo, boxMat);
  wallS.position.set(2.38, 1.21, 1.2675);
  const wallW = new THREE.Mesh(crateWallEWGeo, boxMat);
  wallW.position.set(2.1625, 1.21, 1.05);
  const wallE = new THREE.Mesh(crateWallEWGeo, boxMat);
  wallE.position.set(2.5975, 1.21, 1.05);
  packGroup.add(wallN, wallS, wallW, wallE);

  // Inner bottle slots inside the open crate
  const cratePotionMeshes: Record<PotionId, THREE.Group> = {
    elixir_orvalho: potionKit.createBottleMesh('elixir_orvalho', { scale: 0.96 }).group,
    tonico_nevoa: potionKit.createBottleMesh('tonico_nevoa', { scale: 0.96 }).group,
    essencia_cinzas: potionKit.createBottleMesh('essencia_cinzas', { scale: 0.96 }).group,
  };
  for (const pid of ['elixir_orvalho', 'tonico_nevoa', 'essencia_cinzas'] as PotionId[]) {
    cratePotionMeshes[pid].position.set(2.38, 1.13, 1.05);
    cratePotionMeshes[pid].visible = false;
    packGroup.add(cratePotionMeshes[pid]);
  }

  // Sealed lid + twine + wax overlay shown briefly when sealing
  const crateSealedOverlay = new THREE.Group();
  crateSealedOverlay.position.set(2.38, 1.36, 1.05);
  crateSealedOverlay.visible = false;
  const crateLid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.045, 0.5)), boxMat);
  const lidTwineX = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.06, 0.045)), twineMat);
  const lidTwineZ = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.06, 0.52)), twineMat);
  const lidWax = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.072, 0.025, 6)), waxMat);
  lidWax.position.set(0.09, 0.032, -0.09);
  crateSealedOverlay.add(crateLid, lidTwineX, lidTwineZ, lidWax);
  packGroup.add(crateSealedOverlay);

  const syncPackingCrate = (potionId: PotionId | null, sealedVisual: boolean) => {
    for (const pid of ['elixir_orvalho', 'tonico_nevoa', 'essencia_cinzas'] as PotionId[]) {
      cratePotionMeshes[pid].visible = !sealedVisual && pid === potionId;
    }
    crateSealedOverlay.visible = sealedVisual;
  };

  const twineSpool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 6)), twineMat);
  twineSpool.position.set(2.12, 1.14, 1.72);
  packGroup.add(twineSpool);

  const waxBlock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.08, 0.06, 6)), waxMat);
  waxBlock.position.set(2.58, 1.08, 1.78);
  packGroup.add(waxBlock);

  const packProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.55, 1.65, 1.9)), hitProxyMat);
  packProxy.position.set(2.45, 1.0, 1.3);
  packGroup.add(packProxy);

  tagInteractable(packGroup, 'packing_station');
  cabinGroup.add(packGroup);
  interactableTargets.push(packGroup);
  interactables.push({
    id: 'packing_station',
    kind: 'packing_station',
    label: 'Estação de Embalagem',
    hint: 'Segure uma poção [1] e aperte [E] para colocar na caixa',
    x: 2.45,
    y: baseY + 1.1,
    z: 1.3,
    radius: 3.3,
  });

  // Interior Prop F: Estante de Poções (diegetic 3D bookcase with 15 individual slot colliders & distinct bottle models)
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(-2.95, 0.2, -0.65);
  shelfGroup.rotation.y = Math.PI / 2;

  const shelfFrameTag = (obj: THREE.Object3D, tierIdx?: number) => {
    obj.userData.interactableId = 'potion_shelf_frame';
    if (tierIdx !== undefined) {
      obj.userData.shelfTier = tierIdx;
    }
  };

  const shelfBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.3, 1.84, 0.07)),
    mats.barkMat
  );
  shelfBack.position.set(0, 0.94, -0.2);
  shelfFrameTag(shelfBack);
  shelfGroup.add(shelfBack);

  const shelfPostGeo = trackGeo(new THREE.BoxGeometry(0.09, 1.88, 0.46));
  for (const sx of [-0.62, 0.62]) {
    const post = new THREE.Mesh(shelfPostGeo, mats.cabinWallMat);
    post.position.set(sx, 0.94, 0);
    shelfFrameTag(post);
    shelfGroup.add(post);
  }

  const shelfTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.38, 0.1, 0.5)),
    mats.cabinWallMat
  );
  shelfTop.position.set(0, 1.88, 0);
  shelfFrameTag(shelfTop);
  shelfGroup.add(shelfTop);

  const shelfBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.34, 0.14, 0.46)),
    mats.cabinWallMat
  );
  shelfBase.position.set(0, 0.07, 0);
  shelfFrameTag(shelfBase);
  shelfGroup.add(shelfBase);

  const plankGeo = trackGeo(new THREE.BoxGeometry(1.22, 0.06, 0.42));
  const tierYs = [1.4, 0.94, 0.48];
  tierYs.forEach((ty, tierIdx) => {
    const plank = new THREE.Mesh(plankGeo, mats.cabinWallMat);
    plank.position.set(0, ty, 0);
    shelfFrameTag(plank, tierIdx);
    shelfGroup.add(plank);
  });

  const slotColliderGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.34, 0.3));
  const potionIds: PotionId[] = ['elixir_orvalho', 'tonico_nevoa', 'essencia_cinzas'];

  interface ShelfSlotVisual {
    slotIndex: number;
    tierIdx: number;
    localX: number;
    baseY: number;
    localZ: number;
    anchor: THREE.Group;
    collider: THREE.Mesh;
    variants: Record<
      PotionId,
      {
        group: THREE.Group;
        setHighlighted: (highlighted: boolean) => void;
      }
    >;
  }

  const shelfSlotVisuals: ShelfSlotVisual[] = [];

  for (let tierIdx = 0; tierIdx < tierYs.length; tierIdx++) {
    const shelfY = tierYs[tierIdx] + 0.03;
    for (let col = 0; col < 5; col++) {
      const slotIndex = tierIdx * 5 + col;
      const xPos = -0.44 + col * 0.22;
      const zPos = col % 2 === 0 ? 0.04 : -0.02;
      const slotInteractId = `potion_shelf_slot_${slotIndex}`;

      const anchor = new THREE.Group();
      anchor.position.set(xPos, shelfY, zPos);
      anchor.rotation.y = (col - 2) * 0.12;
      shelfGroup.add(anchor);

      const variants = {} as ShelfSlotVisual['variants'];
      for (const pid of potionIds) {
        const bottle = potionKit.createBottleMesh(pid, {
          scale: 1,
          interactableId: slotInteractId,
          shelfSlotIndex: slotIndex,
        });
        bottle.group.visible = false;
        anchor.add(bottle.group);
        variants[pid] = bottle;
      }

      const collider = new THREE.Mesh(slotColliderGeo, hitProxyMat);
      collider.position.set(xPos, shelfY + 0.17, 0.02);
      collider.userData.interactableId = slotInteractId;
      collider.userData.shelfSlotIndex = slotIndex;
      shelfGroup.add(collider);

      shelfSlotVisuals.push({
        slotIndex,
        tierIdx,
        localX: xPos,
        baseY: shelfY,
        localZ: zPos,
        anchor,
        collider,
        variants,
      });
    }
  }

  const syncPotionShelf = (shelfSlots: (PotionId | null)[], highlightedSlot: number | null = null) => {
    for (let i = 0; i < shelfSlotVisuals.length; i++) {
      const slotVis = shelfSlotVisuals[i];
      const pid = shelfSlots[i] ?? null;
      const isHighlighted = pid !== null && highlightedSlot === i;

      for (const variantId of potionIds) {
        const v = slotVis.variants[variantId];
        const active = variantId === pid;
        v.group.visible = active;
        v.setHighlighted(active && isHighlighted);
      }

      slotVis.anchor.position.y = slotVis.baseY + (isHighlighted ? 0.015 : 0);
      slotVis.anchor.scale.setScalar(isHighlighted ? 1.09 : 1.0);

      if (pid !== null) {
        slotVis.collider.position.set(slotVis.localX, slotVis.baseY + 0.14, slotVis.localZ);
        slotVis.collider.scale.set(0.9, 0.85, 0.72);
      } else {
        slotVis.collider.position.set(slotVis.localX, slotVis.baseY + 0.18, 0.02);
        slotVis.collider.scale.set(1.05, 1.02, 1.05);
      }
    }
  };

  const _shelfLocalHit = new THREE.Vector3();
  const getNearestFreeShelfSlotForHit = (
    hitPointWorld: THREE.Vector3,
    shelfSlots: (PotionId | null)[],
    preferredTier?: number
  ): number | null => {
    _shelfLocalHit.copy(hitPointWorld);
    shelfGroup.worldToLocal(_shelfLocalHit);

    let bestIdx: number | null = null;
    let bestScore = Infinity;

    for (let i = 0; i < shelfSlotVisuals.length; i++) {
      if (shelfSlots[i] !== null) continue;
      const s = shelfSlotVisuals[i];
      const dx = s.localX - _shelfLocalHit.x;
      const dy = s.baseY + 0.12 - _shelfLocalHit.y;
      const tierPenalty =
        preferredTier !== undefined && s.tierIdx !== preferredTier ? 0.65 : 0;
      const distSq = dx * dx + dy * dy * 1.4 + tierPenalty;
      if (distSq < bestScore) {
        bestScore = distSq;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  cabinGroup.add(shelfGroup);
  interactableTargets.push(shelfGroup);

  // Interior Prop G: Cabideiro de Chapéus e Paletós ao lado da porta (com Capa de Chuva Amarela)
  const coatRackGroup = new THREE.Group();
  coatRackGroup.position.set(1.78, 0.2, 2.98);

  const rackWoodMat = mats.makeMat({ color: 0x6b4325, map: mats.cabinWallMat.map });
  const rackDarkWoodMat = mats.makeMat({ color: 0x452a16, map: mats.barkMat.map });

  // Crossed floor stand feet + central wooden post
  const rackFootA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.06, 0.09)), rackDarkWoodMat);
  rackFootA.position.y = 0.03;
  const rackFootB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.06, 0.46)), rackDarkWoodMat);
  rackFootB.position.y = 0.03;
  const rackPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.062, 1.72, 6)), rackWoodMat);
  rackPost.position.y = 0.88;
  coatRackGroup.add(rackFootA, rackFootB, rackPost);

  // Wall-mounted wooden rail brace & brass pegs right behind the rack
  const wallBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.16, 0.05)), rackWoodMat);
  wallBoard.position.set(0.02, 1.54, 0.26);
  coatRackGroup.add(wallBoard);

  const pegGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.026, 0.14, 5));
  const pegOffsets: Array<[number, number, number, number, number]> = [
    [-0.14, 1.56, -0.02, -0.6, 0.2],
    [0.14, 1.56, -0.02, -0.6, -0.2],
    [0.0, 1.66, -0.06, -0.75, 0],
    [-0.22, 1.54, 0.21, 1.15, 0],
    [0.24, 1.54, 0.21, 1.15, 0],
  ];
  for (const [px, py, pz, rx, rz] of pegOffsets) {
    const peg = new THREE.Mesh(pegGeo, mats.brassMat);
    peg.position.set(px, py, pz);
    peg.rotation.set(rx, 0, rz);
    coatRackGroup.add(peg);
  }

  // Rustic traveler hat permanently resting on top-right peg so rack stays recognizable even after pickup
  const hatMat = mats.makeMat({ color: 0x3b2f26 });
  const hatBandMat = mats.makeMat({ color: 0x8c5630 });
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0.24, 1.6, 0.16);
  hatGroup.rotation.set(-0.65, 0, -0.25);
  const hatBrim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.19, 0.025, 8)), hatMat);
  const hatCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.115, 0.13, 7)), hatMat);
  hatCrown.position.y = 0.07;
  const hatBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.112, 0.116, 0.028, 7)), hatBandMat);
  hatBand.position.y = 0.025;
  hatGroup.add(hatBrim, hatCrown, hatBand);
  coatRackGroup.add(hatGroup);

  // Pixel-art yellow oilskin raincoat hanging visibly on the left/center hooks
  const raincoatCanvas = document.createElement('canvas');
  raincoatCanvas.width = 16;
  raincoatCanvas.height = 16;
  const rcCtx = raincoatCanvas.getContext('2d')!;
  rcCtx.imageSmoothingEnabled = false;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const seam = x === 7 || x === 8 || y === 14;
      const highlight = (x + y) % 5 === 0;
      rcCtx.fillStyle = seam ? '#c78814' : highlight ? '#ffe359' : '#f2c12e';
      rcCtx.fillRect(x, y, 1, 1);
    }
  }
  const raincoatTex = new THREE.CanvasTexture(raincoatCanvas);
  raincoatTex.minFilter = THREE.NearestFilter;
  raincoatTex.magFilter = THREE.NearestFilter;
  raincoatTex.generateMipmaps = false;
  raincoatTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(raincoatTex);

  const raincoatMat = mats.makeMat(
    {
      color: 0xffffff,
      map: raincoatTex,
      emissive: 0x4d3808,
      emissiveIntensity: 0.48,
    },
    { affineScale: 0.45 }
  );
  const raincoatTrimMat = mats.makeMat({ color: 0xb87614 });

  const hangingRaincoatGroup = new THREE.Group();
  hangingRaincoatGroup.position.set(-0.08, 1.5, -0.05);

  const rcShoulders = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.14, 0.16)), raincoatMat);
  rcShoulders.position.set(0, -0.06, 0);
  const rcBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 0.72, 7)), raincoatMat);
  rcBody.position.set(0, -0.44, 0.01);
  const rcHood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.18, 0.16)), raincoatMat);
  rcHood.position.set(0, 0.07, 0.03);
  const rcSleeveL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.44, 5)), raincoatMat);
  rcSleeveL.position.set(-0.18, -0.28, 0);
  rcSleeveL.rotation.z = 0.16;
  const rcSleeveR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.44, 5)), raincoatMat);
  rcSleeveR.position.set(0.18, -0.28, 0);
  rcSleeveR.rotation.z = -0.16;
  const rcCollar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.05, 0.14)), raincoatTrimMat);
  rcCollar.position.set(0, -0.01, -0.02);

  hangingRaincoatGroup.add(rcShoulders, rcBody, rcHood, rcSleeveL, rcSleeveR, rcCollar);
  for (let b = 0; b < 3; b++) {
    const btn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.035, 0.03)), raincoatTrimMat);
    btn.position.set(0, -0.2 - b * 0.18, -0.155);
    hangingRaincoatGroup.add(btn);
  }
  coatRackGroup.add(hangingRaincoatGroup);

  const coatRackProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 1.85, 0.75)), hitProxyMat);
  coatRackProxy.position.set(0, 0.92, 0.04);
  coatRackGroup.add(coatRackProxy);

  const syncRaincoatRack = (hasRaincoatOnRack: boolean) => {
    hangingRaincoatGroup.visible = hasRaincoatOnRack;
  };

  tagInteractable(coatRackGroup, 'coat_rack');
  cabinGroup.add(coatRackGroup);
  interactableTargets.push(coatRackGroup);
  interactables.push({
    id: 'coat_rack',
    kind: 'coat_rack',
    label: 'Cabideiro da Cabana',
    hint: '[E] Pegar Capa de Chuva Amarela',
    x: 1.78,
    y: baseY + 1.25,
    z: 2.98,
    radius: 3.1,
  });

  // Cozy Cabin Interior Upgrades: rugs, bedding, bookcase, herbs, kettles, 3 dynamic windows+curtains, secondary lights, lamp pull cord
  const cabinDecor = buildCozyCabinDecor({
    cabinGroup,
    baseY,
    mats,
    hitProxyMat,
    trackGeo,
    trackMat,
    textures,
    interactables,
    interactableTargets,
    centerLampGroup,
    lampCoreMat,
    cabinLight,
    bedGroup,
  });

  // Porch Prop: Suporte fixo + Regador ao lado da porta de entrada da casa
  const wateringCanStand = new THREE.Group();
  wateringCanStand.position.set(1.68, 0.21, 3.88);
  const standBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.06, 0.62)), mats.cabinWallMat);
  const standRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.03, 0.5)), mats.barkMat);
  standRim.position.y = 0.035;
  const canProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 1.05, 1.05)), hitProxyMat);
  canProxy.position.y = 0.42;
  wateringCanStand.add(standBase, standRim, canProxy);
  tagInteractable(wateringCanStand, 'watering_can');
  cabinGroup.add(wateringCanStand);
  interactableTargets.push(wateringCanStand);

  const wateringCanProp = new THREE.Group();
  wateringCanProp.position.set(1.68, 0.255, 3.88);
  const canTinMat = mats.makeMat({ color: 0x71909e, map: mats.brassMat.map });
  const canBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.21, 0.36, 8)), canTinMat);
  canBody.position.y = 0.18;
  wateringCanProp.add(canBody);
  const canSpout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.065, 0.34, 6)), canTinMat);
  canSpout.position.set(-0.2, 0.24, 0.1);
  canSpout.rotation.z = 0.88;
  wateringCanProp.add(canSpout);
  const canRose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.08, 6)), mats.brassMat);
  canRose.position.set(-0.34, 0.35, 0.1);
  canRose.rotation.z = 0.88;
  wateringCanProp.add(canRose);
  const canHandle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.15, 0.025, 4, 8, Math.PI)), canTinMat);
  canHandle.position.set(0.04, 0.36, 0);
  wateringCanProp.add(canHandle);

  tagInteractable(wateringCanProp, 'watering_can');
  cabinGroup.add(wateringCanProp);
  interactables.push({
    id: 'watering_can',
    kind: 'watering_can',
    label: 'Regador da Cabana',
    hint: '[E] Pegar Regador para molhar os canteiros',
    x: 1.68,
    y: baseY + 0.45,
    z: 3.88,
    radius: 3.2,
  });

  root.add(cabinGroup);

  // 4. QUINTAL: 4 Canteiros de Plantas Mágicas (replantáveis com mudas da floresta e regáveis)
  const stemMatShared = mats.makeMat({ color: 0x3b7d54 });
  const petalMatShared = mats.makeMat({
    color: 0x73e2ff,
    emissive: 0x248fb8,
    emissiveIntensity: 1.15,
  });
  const capVidroMatShared = mats.makeMat({
    color: 0xc285ff,
    emissive: 0x7330cc,
    emissiveIntensity: 1.15,
  });
  const leafCinzaMatShared = mats.makeMat({
    color: 0xb2d8be,
    emissive: 0x3b594a,
    emissiveIntensity: 0.55,
  });
  const sproutMatShared = mats.makeMat({ color: 0x5ca65c });

  const createSpeciesCluster = (species: PlantIngredientId): THREE.Group => {
    const grp = new THREE.Group();
    const offsets = [
      [-0.5, -0.22],
      [0.0, 0.18],
      [0.52, -0.15],
    ];
    if (species === 'flor_orvalho') {
      for (const [ox, oz] of offsets) {
        const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.42, 5)), stemMatShared);
        stem.position.set(ox, 0.21, oz);
        const bloom = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.18, 0)), petalMatShared);
        bloom.position.set(ox, 0.46, oz);
        grp.add(stem, bloom);
      }
    } else if (species === 'cogumelo_vidro') {
      for (const [ox, oz] of offsets) {
        const stalk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.28, 6)), mats.mushroomStemMat);
        stalk.position.set(ox, 0.14, oz);
        const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.24, 6)), capVidroMatShared);
        cap.position.set(ox, 0.34, oz);
        grp.add(stalk, cap);
      }
    } else {
      for (const [ox, oz] of offsets) {
        const l1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.44, 0.06)), leafCinzaMatShared);
        l1.position.set(ox - 0.06, 0.2, oz);
        l1.rotation.z = 0.28;
        const l2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.42, 0.06)), leafCinzaMatShared);
        l2.position.set(ox + 0.07, 0.2, oz);
        l2.rotation.z = -0.32;
        grp.add(l1, l2);
      }
    }
    return grp;
  };

  const buildPlantBed = (id: string, x: number, z: number) => {
    const gy = groundHeightAt(x, z);
    const bedGroup = new THREE.Group();
    bedGroup.position.set(x, gy, z);

    const boxFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.34, 1.4)), mats.cabinWallMat);
    boxFrame.position.y = 0.17;
    bedGroup.add(boxFrame);

    const soilMat = mats.makeMat({ color: 0x3b2c23, map: mats.terrainMat.map });
    const soil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.08, 1.2)), soilMat);
    soil.position.y = 0.34;
    bedGroup.add(soil);

    const plantsRoot = new THREE.Group();
    plantsRoot.position.y = 0.38;

    const sproutGroup = new THREE.Group();
    for (const [ox, oz] of [[-0.45, -0.18], [0, 0.15], [0.46, -0.12]]) {
      const sprout = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.22, 5)), sproutMatShared);
      sprout.position.set(ox, 0.11, oz);
      sproutGroup.add(sprout);
    }
    plantsRoot.add(sproutGroup);

    const speciesGroups: Record<PlantIngredientId, THREE.Group> = {
      flor_orvalho: createSpeciesCluster('flor_orvalho'),
      cogumelo_vidro: createSpeciesCluster('cogumelo_vidro'),
      folha_cinza: createSpeciesCluster('folha_cinza'),
    };
    plantsRoot.add(
      speciesGroups.flor_orvalho,
      speciesGroups.cogumelo_vidro,
      speciesGroups.folha_cinza
    );

    bedGroup.add(plantsRoot);
    const bedHitProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 1.2, 1.6)), hitProxyMat);
    bedHitProxy.position.y = 0.6;
    bedGroup.add(bedHitProxy);
    tagInteractable(bedGroup, id);
    root.add(bedGroup);
    interactableTargets.push(bedGroup);

    const syncVisual = (status: GardenBedStatus) => {
      soilMat.color.setHex(status.watered ? 0x1a151c : 0x3b2c23);
      const isSprout = status.stage === 'planted_dry' || status.stage === 'growing';
      sproutGroup.visible = isSprout;
      if (isSprout) {
        const totalDays = status.watered ? GARDEN_WATERED_GROWTH_DAYS : GARDEN_DRY_GROWTH_DAYS;
        const progress = Math.max(
          0,
          Math.min(1, (totalDays - status.nightsRemaining) / Math.max(1, totalDays))
        );
        const growthScale = 0.72 + progress * 0.85;
        sproutGroup.scale.set(1, growthScale, 1);
      }
      (['flor_orvalho', 'cogumelo_vidro', 'folha_cinza'] as PlantIngredientId[]).forEach((sp) => {
        speciesGroups[sp].visible = status.stage === 'ready' && status.ingredientId === sp;
      });
    };

    plantBeds.set(id, { id, syncVisual });
    interactables.push({
      id,
      kind: 'plant_bed',
      label: 'Canteiro do Quintal',
      hint: '[E] Interagir com Canteiro',
      x,
      y: gy + 0.5,
      z,
      radius: 3.3,
    });
  };

  buildPlantBed('bed-orvalho', -4.2, 6.4);
  buildPlantBed('bed-vidro', 4.2, 6.4);
  buildPlantBed('bed-cinza', -4.6, 9.8);
  buildPlantBed('bed-livre', 4.6, 9.8);

  // 4B. WILD FOREST PLANTS (Perto do quintal e ao longo das estradas longas para replantar nos canteiros)
  const wildConfigs: Array<{ id: string; species: PlantIngredientId; label: string; x: number; z: number }> = [
    { id: 'wild-1', species: 'flor_orvalho', label: 'Flor-de-Orvalho Silvestre', x: -3.8, z: 12.6 },
    { id: 'wild-2', species: 'cogumelo_vidro', label: 'Cogumelo Vidro Silvestre', x: 4.1, z: 13.4 },
    { id: 'wild-3', species: 'folha_cinza', label: 'Folha de Cinza Silvestre', x: -5.4, z: 17.5 },
    { id: 'wild-4', species: 'flor_orvalho', label: 'Flor-de-Orvalho Silvestre', x: 7.2, z: 20.5 },
    { id: 'wild-5', species: 'cogumelo_vidro', label: 'Cogumelo Vidro Silvestre', x: -9.5, z: 24.0 },
    { id: 'wild-6', species: 'folha_cinza', label: 'Folha de Cinza Silvestre', x: 11.4, z: 27.5 },
    { id: 'wild-7', species: 'flor_orvalho', label: 'Flor-de-Orvalho Silvestre', x: -115, z: 98 },
    { id: 'wild-8', species: 'cogumelo_vidro', label: 'Cogumelo Vidro Silvestre', x: -172, z: 158 },
    { id: 'wild-9', species: 'folha_cinza', label: 'Folha de Cinza Silvestre', x: -272, z: 202 },
    { id: 'wild-10', species: 'flor_orvalho', label: 'Flor-de-Orvalho Silvestre', x: 122, z: 96 },
    { id: 'wild-11', species: 'cogumelo_vidro', label: 'Cogumelo Vidro Silvestre', x: 188, z: 166 },
    { id: 'wild-12', species: 'folha_cinza', label: 'Folha de Cinza Silvestre', x: 274, z: 262 },
    { id: 'wild-13', species: 'flor_orvalho', label: 'Flor-de-Orvalho Silvestre', x: -28, z: 94 },
    { id: 'wild-14', species: 'cogumelo_vidro', label: 'Cogumelo Vidro Silvestre', x: -62, z: 252 },
    { id: 'wild-15', species: 'folha_cinza', label: 'Folha de Cinza Silvestre', x: 32, z: 376 },
  ];

  for (const wc of wildConfigs) {
    const gy = groundHeightAt(wc.x, wc.z);
    const wg = new THREE.Group();
    wg.position.set(wc.x, gy, wc.z);
    const cluster = createSpeciesCluster(wc.species);
    cluster.scale.setScalar(0.85);
    wg.add(cluster);
    const wProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 1.1, 1.4)), hitProxyMat);
    wProxy.position.y = 0.45;
    wg.add(wProxy);
    tagInteractable(wg, wc.id);
    root.add(wg);
    interactableTargets.push(wg);
    wildPlants.set(wc.id, {
      id: wc.id,
      ingredientId: wc.species,
      label: wc.label,
      group: wg,
      harvested: false,
    });
    interactables.push({
      id: wc.id,
      kind: 'wild_plant',
      label: wc.label,
      hint: '[E] Colher Ingrediente + Muda para Canteiro',
      x: wc.x,
      y: gy + 0.45,
      z: wc.z,
      radius: 3.3,
      ingredientId: wc.species,
    });
  }

  // 5. Daytime forest wildlife is spawned after tree placement (step 7C) so animals stay strictly in safe forest clearings away from cabin walls and trunks.

  // 6. Misty Pond, Pier & Giant Dragonfly waiting near the cabin
  const pierY = groundHeightAt(PIER_CENTER.x, PIER_CENTER.z);
  const pond = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(7.8, 16)), mats.waterMat);
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(PIER_CENTER.x, pierY + 0.05, PIER_CENTER.z + 6.5);
  root.add(pond);
  groundSurfaceTargets.push(pond);

  const pierGroup = new THREE.Group();
  pierGroup.position.set(PIER_CENTER.x, pierY, PIER_CENTER.z);

  const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.22, 6.2)), mats.cabinWallMat);
  deck.position.set(0, 0.42, 0);
  deck.receiveShadow = true;
  pierGroup.add(deck);
  groundSurfaceTargets.push(deck);

  const pilingGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 1.1, 6));
  for (const px of [-1.4, 1.4]) {
    for (const pz of [-2.4, 0, 2.4]) {
      const piling = new THREE.Mesh(pilingGeo, mats.barkMat);
      piling.position.set(px, 0.25, pz);
      pierGroup.add(piling);
    }
  }

  const pierLight = new THREE.PointLight(0xff9b42, 2.0, 10.5, 1.7);
  pierLight.position.set(1.35, 2.0, -1.8);
  pierGroup.add(pierLight);
  ambientLights.push(pierLight);

  const pierPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.0, 0.18)), mats.barkMat);
  pierPost.position.set(1.35, 1.3, -1.8);
  pierGroup.add(pierPost);

  const pierBulb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.3, 0.24)), mats.warmWindowMat);
  pierBulb.position.set(1.35, 1.9, -1.8);
  pierGroup.add(pierBulb);

  root.add(pierGroup);

  // Giant Dragonfly Mount waiting at the pier near the cabin
  const dragonflyGroup = new THREE.Group();
  const dragonflyRestPos = new THREE.Vector3(PIER_CENTER.x, pierY + 1.35, PIER_CENTER.z + 0.4);
  dragonflyGroup.position.copy(dragonflyRestPos);

  const thorax = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.65, 0)), mats.dragonflyBodyMat);
  thorax.scale.set(0.95, 0.85, 1.35);
  dragonflyGroup.add(thorax);

  const head = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.46, 0)), mats.dragonflyBodyMat);
  head.position.set(0, 0.14, 0.85);
  dragonflyGroup.add(head);

  const eyeMat = mats.makeMat({
    color: 0xffb347,
    emissive: 0xd96b1c,
    emissiveIntensity: 0.9,
  });
  const eyeGeo = trackGeo(new THREE.OctahedronGeometry(0.24, 0));
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.3, 0.24, 0.98);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.3, 0.24, 0.98);
  dragonflyGroup.add(eyeL, eyeR);

  for (let s = 0; s < 5; s++) {
    const rad = 0.34 - s * 0.045;
    const seg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rad, rad * 0.85, 0.62, 6)), mats.dragonflyBodyMat);
    seg.rotation.x = Math.PI / 2;
    seg.position.set(0, 0.02 - s * 0.03, -0.85 - s * 0.56);
    dragonflyGroup.add(seg);
  }

  const saddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.22, 0.95)), mats.cabinWallMat);
  saddle.position.set(0, 0.46, -0.1);
  dragonflyGroup.add(saddle);

  // Rustic leather & braided hemp rope harness around neck/front thorax
  const leatherMat = mats.makeMat({ color: 0x4f2c16, map: mats.barkMat.map });
  const ropeMat = mats.makeMat({ color: 0xc29356, map: mats.cabinWallMat.map });

  const collarLeather = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.45, 0.052, 5, 8)), leatherMat);
  collarLeather.position.set(0, 0.14, 0.52);
  collarLeather.rotation.x = 0.16;
  const collarRope = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.47, 0.026, 4, 8)), ropeMat);
  collarRope.position.set(0, 0.14, 0.54);
  collarRope.rotation.x = 0.16;
  dragonflyGroup.add(collarLeather, collarRope);

  for (const side of [-1, 1]) {
    const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.05, 0.52)), leatherMat);
    strap.position.set(side * 0.34, 0.34, 0.34);
    strap.rotation.x = 0.42;
    strap.rotation.y = side * -0.18;
    const ring = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.055, 0)), mats.brassMat);
    ring.position.set(side * 0.42, 0.24, 0.52);
    dragonflyGroup.add(strap, ring);
  }

  const dragonflyReinAnchorL = new THREE.Object3D();
  dragonflyReinAnchorL.position.set(-0.42, 0.24, 0.52);
  const dragonflyReinAnchorR = new THREE.Object3D();
  dragonflyReinAnchorR.position.set(0.42, 0.24, 0.52);
  dragonflyGroup.add(dragonflyReinAnchorL, dragonflyReinAnchorR);

  // Front-saddle carried Caixa Embalada (shown while mounted and carrying a packed box)
  const dragonflyParcelGroup = new THREE.Group();
  dragonflyParcelGroup.position.set(0, 0.67, 0.24);
  dragonflyParcelGroup.visible = false;

  const dfParcelCanvas = document.createElement('canvas');
  dfParcelCanvas.width = 96;
  dfParcelCanvas.height = 64;
  const dfParcelCtx = dfParcelCanvas.getContext('2d')!;
  const dfParcelLabelTex = new THREE.CanvasTexture(dfParcelCanvas);
  dfParcelLabelTex.minFilter = THREE.NearestFilter;
  dfParcelLabelTex.magFilter = THREE.NearestFilter;
  dfParcelLabelTex.generateMipmaps = false;
  dfParcelLabelTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(dfParcelLabelTex);

  const updateDragonflyParcelTexture = (townName: string, potionName: string, reinforced = false) => {
    dfParcelCtx.fillStyle = reinforced ? '#d8e3eb' : '#eddab6';
    dfParcelCtx.fillRect(0, 0, 96, 64);
    dfParcelCtx.strokeStyle = reinforced ? '#2a587a' : '#7a3525';
    dfParcelCtx.lineWidth = 3;
    dfParcelCtx.strokeRect(2, 2, 92, 60);
    dfParcelCtx.fillStyle = reinforced ? '#1c405c' : '#631d14';
    dfParcelCtx.font = 'bold 9px monospace';
    dfParcelCtx.fillText(reinforced ? 'CAIXA REFORC.' : 'CAIXA EMBAL.', 7, 15);
    dfParcelCtx.fillStyle = '#24180f';
    dfParcelCtx.font = 'bold 8px monospace';
    dfParcelCtx.fillText(townName.slice(0, 14), 7, 32);
    dfParcelCtx.fillStyle = '#385c3d';
    dfParcelCtx.fillText(potionName.slice(0, 14), 7, 48);
    dfParcelLabelTex.needsUpdate = true;
  };
  updateDragonflyParcelTexture('CLARABOIA', 'ELIXIR', false);

  const dfCrateBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.22, 0.34)),
    mats.makeMat({ color: 0xc9965d, map: mats.cabinWallMat.map })
  );
  const dfStrawRim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.375, 0.032, 0.355)),
    mats.makeMat({ color: 0xe3c26b })
  );
  dfStrawRim.position.y = 0.055;
  const dfTwineA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.23, 0.04)), mats.barkMat);
  const dfTwineB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.23, 0.36)), mats.barkMat);
  const dfLabelMat = mats.makeMat(
    {
      map: dfParcelLabelTex,
      emissive: 0x614e35,
      emissiveMap: dfParcelLabelTex,
      emissiveIntensity: 0.55,
    },
    { affineScale: 0.35 }
  );
  const dfLabelTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.015, 0.17)), dfLabelMat);
  dfLabelTop.position.set(0, 0.115, 0.01);
  const dfWaxSeal = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.046, 0.02, 6)),
    mats.makeMat({ color: 0xc92c3e, emissive: 0x7a1220, emissiveIntensity: 0.55 })
  );
  dfWaxSeal.position.set(0.075, 0.12, -0.075);
  dragonflyParcelGroup.add(dfCrateBody, dfStrawRim, dfTwineA, dfTwineB, dfLabelTop, dfWaxSeal);
  dragonflyGroup.add(dragonflyParcelGroup);

  // Rear wooden cargo rack upgrade ("Traseira de Madeira" — holds a 2nd Caixa Embalada)
  const dragonflyRearRackGroup = new THREE.Group();
  dragonflyRearRackGroup.position.set(0, 0.28, -1.06);
  dragonflyRearRackGroup.visible = false;

  const dfRackWoodMat = mats.makeMat({ color: 0x8d5a2e, map: mats.cabinWallMat.map });
  const dfRackTrimMat = mats.makeMat({ color: 0x563218, map: mats.barkMat.map });
  // Support crossbars anchoring the wooden rack onto the saddle & dragonfly tail segments
  const rackStrutL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.68)), dfRackTrimMat);
  rackStrutL.position.set(-0.24, -0.05, 0.14);
  const rackStrutR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.68)), dfRackTrimMat);
  rackStrutR.position.set(0.24, -0.05, 0.14);
  dragonflyRearRackGroup.add(rackStrutL, rackStrutR);

  // Slatted plank deck
  for (let pIdx = -1; pIdx <= 1; pIdx++) {
    const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.05, 0.17)), dfRackWoodMat);
    plank.position.set(0, 0.02, pIdx * 0.21);
    dragonflyRearRackGroup.add(plank);
  }
  // Corner posts + wooden crate rails
  for (const sx of [-0.27, 0.27]) {
    for (const sz of [-0.29, 0.29]) {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.26, 0.06)), dfRackTrimMat);
      post.position.set(sx, 0.15, sz);
      dragonflyRearRackGroup.add(post);
    }
    const sideRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.06, 0.62)), dfRackWoodMat);
    sideRail.position.set(sx, 0.22, 0);
    dragonflyRearRackGroup.add(sideRail);
    const sideLashing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.16, 0.055)), ropeMat);
    sideLashing.position.set(sx, 0.02, 0.25);
    dragonflyRearRackGroup.add(sideLashing);
  }
  const backRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.06, 0.045)), dfRackWoodMat);
  backRail.position.set(0, 0.22, -0.29);
  const frontRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.05, 0.045)), dfRackWoodMat);
  frontRail.position.set(0, 0.16, 0.29);
  const brassLatchL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.06, 0.05)), mats.brassMat);
  brassLatchL.position.set(-0.27, 0.25, -0.29);
  const brassLatchR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.06, 0.05)), mats.brassMat);
  brassLatchR.position.set(0.27, 0.25, -0.29);
  dragonflyRearRackGroup.add(backRail, frontRail, brassLatchL, brassLatchR);

  // Rear cargo slot parcel resting inside the wooden rack
  const dragonflyRearParcelGroup = new THREE.Group();
  dragonflyRearParcelGroup.position.set(0, 0.16, 0);
  dragonflyRearParcelGroup.visible = false;

  const dfRearParcelCanvas = document.createElement('canvas');
  dfRearParcelCanvas.width = 96;
  dfRearParcelCanvas.height = 64;
  const dfRearParcelCtx = dfRearParcelCanvas.getContext('2d')!;
  const dfRearParcelLabelTex = new THREE.CanvasTexture(dfRearParcelCanvas);
  dfRearParcelLabelTex.minFilter = THREE.NearestFilter;
  dfRearParcelLabelTex.magFilter = THREE.NearestFilter;
  dfRearParcelLabelTex.generateMipmaps = false;
  dfRearParcelLabelTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(dfRearParcelLabelTex);

  const updateDragonflyRearParcelTexture = (
    townName: string,
    potionName: string,
    reinforced = false
  ) => {
    dfRearParcelCtx.fillStyle = reinforced ? '#d8e3eb' : '#eddab6';
    dfRearParcelCtx.fillRect(0, 0, 96, 64);
    dfRearParcelCtx.strokeStyle = reinforced ? '#2a587a' : '#7a3525';
    dfRearParcelCtx.lineWidth = 3;
    dfRearParcelCtx.strokeRect(2, 2, 92, 60);
    dfRearParcelCtx.fillStyle = reinforced ? '#1c405c' : '#631d14';
    dfRearParcelCtx.font = 'bold 9px monospace';
    dfRearParcelCtx.fillText(reinforced ? 'CAIXA REFORC.' : 'TRASEIRA #2', 7, 15);
    dfRearParcelCtx.fillStyle = '#24180f';
    dfRearParcelCtx.font = 'bold 8px monospace';
    dfRearParcelCtx.fillText(townName.slice(0, 14), 7, 32);
    dfRearParcelCtx.fillStyle = '#385c3d';
    dfRearParcelCtx.fillText(potionName.slice(0, 14), 7, 48);
    dfRearParcelLabelTex.needsUpdate = true;
  };
  updateDragonflyRearParcelTexture('MIRANTE', 'ELIXIR', false);

  const dfRearCrateBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.4, 0.24, 0.42)),
    mats.makeMat({ color: 0xc9965d, map: mats.cabinWallMat.map })
  );
  const dfRearStrawRim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.415, 0.034, 0.435)),
    mats.makeMat({ color: 0xe3c26b })
  );
  dfRearStrawRim.position.y = 0.06;
  const dfRearTwineA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.25, 0.045)), mats.barkMat);
  const dfRearTwineB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.25, 0.44)), mats.barkMat);
  const dfRearLabelMat = mats.makeMat(
    {
      map: dfRearParcelLabelTex,
      emissive: 0x614e35,
      emissiveMap: dfRearParcelLabelTex,
      emissiveIntensity: 0.55,
    },
    { affineScale: 0.35 }
  );
  const dfRearLabelTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.015, 0.2)), dfRearLabelMat);
  dfRearLabelTop.position.set(0, 0.125, 0.01);
  const dfRearWaxSeal = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.046, 0.05, 0.02, 6)),
    mats.makeMat({ color: 0xc92c3e, emissive: 0x7a1220, emissiveIntensity: 0.55 })
  );
  dfRearWaxSeal.position.set(0.09, 0.13, -0.09);
  dragonflyRearParcelGroup.add(
    dfRearCrateBody,
    dfRearStrawRim,
    dfRearTwineA,
    dfRearTwineB,
    dfRearLabelTop,
    dfRearWaxSeal
  );
  dragonflyRearRackGroup.add(dragonflyRearParcelGroup);
  dragonflyGroup.add(dragonflyRearRackGroup);

  // Side-saddle purchased Barril de Óleo cargo (shown while transporting town barrel back to cabin)
  const dragonflyOilBarrelGroup = new THREE.Group();
  dragonflyOilBarrelGroup.position.set(0.46, 0.22, -0.68);
  dragonflyOilBarrelGroup.visible = false;
  const dfBarrelBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 8)),
    mats.brassMat
  );
  dfBarrelBody.rotation.x = Math.PI / 2;
  const dfBarrelHoopA = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.195, 0.195, 0.045, 8)),
    mats.barkMat
  );
  dfBarrelHoopA.rotation.x = Math.PI / 2;
  dfBarrelHoopA.position.z = 0.13;
  const dfBarrelHoopB = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.195, 0.195, 0.045, 8)),
    mats.barkMat
  );
  dfBarrelHoopB.rotation.x = Math.PI / 2;
  dfBarrelHoopB.position.z = -0.13;
  const dfBarrelGlow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.16, 0.08)),
    oilGlassMat
  );
  dfBarrelGlow.position.set(0.14, 0.08, 0);
  dragonflyOilBarrelGroup.add(dfBarrelBody, dfBarrelHoopA, dfBarrelHoopB, dfBarrelGlow);
  dragonflyGroup.add(dragonflyOilBarrelGroup);

  // Stretched low-poly rope reins rendered in world space while mounted (no hands)
  const dragonflyReinsGroup = new THREE.Group();
  dragonflyReinsGroup.visible = false;
  const reinSegGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 1, 5));
  const dragonflyReinSegmentsL: THREE.Mesh[] = [];
  const dragonflyReinSegmentsR: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const segL = new THREE.Mesh(reinSegGeo, ropeMat);
    const segR = new THREE.Mesh(reinSegGeo, ropeMat);
    dragonflyReinsGroup.add(segL, segR);
    dragonflyReinSegmentsL.push(segL);
    dragonflyReinSegmentsR.push(segR);
  }
  root.add(dragonflyReinsGroup);

  const dragonflyWings: THREE.Mesh[] = [];
  const wingGeo = trackGeo(new THREE.PlaneGeometry(2.6, 0.68));
  wingGeo.translate(1.3, 0, 0);
  const wingConfigs = [
    { x: 0.32, y: 0.44, z: 0.25, side: 1, sweep: 0.15 },
    { x: -0.32, y: 0.44, z: 0.25, side: -1, sweep: 0.15 },
    { x: 0.3, y: 0.36, z: -0.35, side: 1, sweep: -0.22 },
    { x: -0.3, y: 0.36, z: -0.35, side: -1, sweep: -0.22 },
  ];
  for (const cfg of wingConfigs) {
    const wing = new THREE.Mesh(wingGeo, mats.dragonflyWingMat);
    wing.position.set(cfg.x, cfg.y, cfg.z);
    if (cfg.side < 0) wing.scale.x = -1;
    wing.rotation.y = cfg.sweep * cfg.side;
    dragonflyGroup.add(wing);
    dragonflyWings.push(wing);
  }

  const dragonflyProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 2.0, 3.8)), hitProxyMat);
  dragonflyProxy.position.set(0, 0.25, -0.3);
  dragonflyGroup.add(dragonflyProxy);

  tagInteractable(dragonflyGroup, 'dragonfly');
  root.add(dragonflyGroup);
  interactableTargets.push(dragonflyGroup);

  interactables.push({
    id: 'dragonfly',
    kind: 'dragonfly',
    label: 'Libélula Gigante',
    hint: '[E] Montar na Libélula Gigante',
    x: dragonflyRestPos.x,
    y: dragonflyRestPos.y,
    z: dragonflyRestPos.z,
    radius: 4.5,
  });

  // 7. Instanced Pine Forest + Tall Twisted Low-Poly PS1 Trunks + Outer Cliffs + Fireflies
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const { treeCoords, twistedCoords, fernCoords } = generateFullMapForestLayout(42);

  // Octagonal tree trunks + Crossed Alpha-Test Foliage Planes (authentic PS1 cutout trees, zero soft alpha)
  const buildCrossedFoliageGeo = (w: number, h: number, yCenter: number) =>
    trackGeo(buildCrossedFoliageGeoAt(w, h, new THREE.Vector3(0, yCenter, 0)));

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.54, 5.6, 7));
  trunkGeo.translate(0, 2.8, 0);
  const boughsLowGeo = buildCrossedFoliageGeo(4.8, 4.6, 4.7);
  const boughsTopGeo = buildCrossedFoliageGeo(3.4, 3.8, 7.1);

  const count = treeCoords.length;
  const trunks = new THREE.InstancedMesh(trunkGeo, mats.barkMat, count);
  const canopiesLow = new THREE.InstancedMesh(boughsLowGeo, mats.foliageCrossMat, count);
  const canopiesTop = new THREE.InstancedMesh(boughsTopGeo, mats.foliageCrossMat, count);
  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();

  treeCoords.forEach((tc, idx) => {
    const gy = groundHeightAt(tc.x, tc.z);
    dummy.position.set(tc.x, gy - 0.3, tc.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(tc.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
    canopiesLow.setMatrixAt(idx, dummy.matrix);
    canopiesTop.setMatrixAt(idx, dummy.matrix);

    const shade = 0.72 + rand() * 0.35;
    tintColor.setRGB(shade * 0.85, shade * 1.0, shade * 0.92);
    canopiesLow.setColorAt(idx, tintColor);
    canopiesTop.setColorAt(idx, tintColor);
  });
  trunks.computeBoundingSphere();
  canopiesLow.computeBoundingSphere();
  canopiesTop.computeBoundingSphere();
  root.add(trunks, canopiesLow, canopiesTop);

  // 7B. Tall Twisted Low-Poly PS1 Trunks (pivot-to-tip connected trunk, limbs & tip-anchored foliage)
  const twistedBuilt = buildTwistedTreeGeometries();
  Object.values(twistedBuilt.segments).forEach((seg) => seg.geometry.dispose());
  const twistedTrunkGeo = trackGeo(twistedBuilt.trunkGeometry);
  const twistedTopGeo = trackGeo(twistedBuilt.foliageGeometry);
  const twistedTrunks = new THREE.InstancedMesh(twistedTrunkGeo, mats.willowRootMat, twistedCoords.length);
  const twistedCanopies = new THREE.InstancedMesh(twistedTopGeo, mats.foliageCrossMat, twistedCoords.length);
  twistedCoords.forEach((tc, idx) => {
    const gy = groundHeightAt(tc.x, tc.z);
    dummy.position.set(tc.x, gy - 0.35, tc.z);
    dummy.rotation.set(0, tc.rot, 0);
    dummy.scale.setScalar(tc.s);
    dummy.updateMatrix();
    twistedTrunks.setMatrixAt(idx, dummy.matrix);
    twistedCanopies.setMatrixAt(idx, dummy.matrix);
    const shade = 0.65 + rand() * 0.28;
    tintColor.setRGB(shade * 0.8, shade * 0.92, shade * 0.88);
    twistedCanopies.setColorAt(idx, tintColor);
  });
  twistedTrunks.computeBoundingSphere();
  twistedCanopies.computeBoundingSphere();
  root.add(twistedTrunks, twistedCanopies);

  // Scattered Crossed Alpha-Test Forest Fern / Grass Tufts along trails & across the full forest
  const fernGeo = buildCrossedFoliageGeo(1.05, 0.95, 0.45);
  const ferns = new THREE.InstancedMesh(fernGeo, mats.fernTuftMat, fernCoords.length);
  fernCoords.forEach((fc, idx) => {
    const gy = groundHeightAt(fc.x, fc.z);
    dummy.position.set(fc.x, gy - 0.04, fc.z);
    dummy.rotation.set(0, fc.rot, 0);
    dummy.scale.setScalar(fc.s);
    dummy.updateMatrix();
    ferns.setMatrixAt(idx, dummy.matrix);
  });
  ferns.computeBoundingSphere();
  root.add(ferns);

  const cliffGeo = trackGeo(new THREE.ConeGeometry(28, 52, 5));
  const cliffCount = 42;
  const cliffs = new THREE.InstancedMesh(cliffGeo, mats.stoneMat, cliffCount);
  for (let i = 0; i < cliffCount; i++) {
    const a = (i / cliffCount) * Math.PI * 2;
    const r = WORLD_RADIUS + 14;
    dummy.position.set(Math.cos(a) * r, 16, Math.sin(a) * r);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(1.3 + (i % 3) * 0.3, 0.9 + (i % 4) * 0.25, 1.3);
    dummy.updateMatrix();
    cliffs.setMatrixAt(i, dummy.matrix);
  }
  cliffs.computeBoundingSphere();
  root.add(cliffs);

  // 7C. Trunk Colliders + Daytime Forest Wildlife
  const treeColliders: AabbCollider[] = [];
  for (const t of treeCoords) {
    const gy = groundHeightAt(t.x, t.z);
    const half = 0.52 * t.s;
    treeColliders.push({
      minX: t.x - half,
      maxX: t.x + half,
      minZ: t.z - half,
      maxZ: t.z + half,
      maxY: gy + 7.2 * t.s,
    });
  }
  for (const t of twistedCoords) {
    const gy = groundHeightAt(t.x, t.z);
    const half = 0.72 * t.s;
    treeColliders.push({
      minX: t.x - half,
      maxX: t.x + half,
      minZ: t.z - half,
      maxZ: t.z + half,
      maxY: gy + 10.5 * t.s,
    });
  }

  const forestObstacleCircles: ForestObstacleCircle[] = [
    ...treeCoords.map((t) => ({ x: t.x, z: t.z, radius: 0.9 * t.s })),
    ...twistedCoords.map((t) => ({ x: t.x, z: t.z, radius: 1.15 * t.s })),
  ];
  const critters = buildForestFauna(
    root,
    mats,
    forestObstacleCircles,
    groundHeightAt,
    interactables,
    interactableTargets,
    trackGeo,
    hitProxyMat,
    tagInteractable,
    textures,
    rand
  );

  // 8. Three Modular 4-Block Towns (Clarabóia dos Cogumelos, Ponte do Espelho d'Água, Raiz Oca do Salgueiro)
  const {
    deliveryVisuals,
    npcGroups,
    townResidents,
    townPhotoLandmarks,
    shortcutMarkersGroup,
  } = buildThreeTowns(
    root,
    mats,
    interactables,
    interactableTargets,
    ambientLights,
    trackGeo,
    trackMat,
    hitProxyMat,
    tagInteractable,
    textures,
    groundSurfaceTargets
  );

  // 9. Dense Canopy Branch Arches (Forced Dragonfly Landing Zones — grounded & pivot-connected)
  for (const zone of FLIGHT_HAZARD_ZONES) {
    if (!zone.id.startsWith('canopy-') || zone.id.startsWith('canopy-bridge-')) continue;
    const gy = groundHeightAt(zone.x, zone.z);
    for (const offset of [-5.5, 0, 5.5]) {
      const canopyGroup = new THREE.Group();
      const groupX = zone.x + offset * 0.55;
      const groupZ = zone.z + offset;
      canopyGroup.position.set(groupX, gy, groupZ);

      for (const side of [-1, 1] as const) {
        const sideGroundY = groundHeightAt(groupX + side * 5.6, groupZ);
        const builtArch = buildCanopyArchSide(side, sideGroundY - gy);
        const trunk = new THREE.Mesh(trackGeo(builtArch.trunk.geometry), mats.willowRootMat);
        const branch = new THREE.Mesh(trackGeo(builtArch.archLimb.geometry), mats.willowRootMat);
        canopyGroup.add(trunk, branch);

        const crownA = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.1, 0)), mats.foliageMat);
        crownA.scale.set(1.3, 0.72, 1.3);
        crownA.position.copy(builtArch.trunkCrownCenter);

        const crownB = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.35, 0)), mats.foliageMat);
        crownB.scale.set(1.4, 0.68, 1.4);
        crownB.position.copy(builtArch.limbCrownCenter);
        canopyGroup.add(crownA, crownB);
      }
      root.add(canopyGroup);
    }
  }

  // 10. Névoa das Encruzilhadas & Placas de Direção
  const mistMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x2c375e,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const crossroadsMistMesh = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(CROSSROADS_FOG_RADIUS, 20)),
    mistMat
  );
  crossroadsMistMesh.rotation.x = -Math.PI / 2;
  crossroadsMistMesh.position.set(
    CROSSROADS_FOG_CENTER.x,
    groundHeightAt(CROSSROADS_FOG_CENTER.x, CROSSROADS_FOG_CENTER.z) + 0.55,
    CROSSROADS_FOG_CENTER.z
  );
  root.add(crossroadsMistMesh);

  for (const cr of ROUTE_CROSSROADS) {
    if (cr.id === 'sign-crossroads') continue;
    const subMist = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(cr.fogRadius, 18)),
      mistMat
    );
    subMist.rotation.x = -Math.PI / 2;
    subMist.position.set(cr.x, groundHeightAt(cr.x, cr.z) + 0.55, cr.z);
    root.add(subMist);
  }

  const signposts: CrossroadsSignpost[] = [];
  const mixHex = (a: number, b: number, t: number): string => {
    const k = Math.max(0, Math.min(1, t));
    const ar = (a >> 16) & 0xff;
    const ag = (a >> 8) & 0xff;
    const ab = a & 0xff;
    const br = (b >> 16) & 0xff;
    const bg = (b >> 8) & 0xff;
    const bb = b & 0xff;
    const r = Math.round(ar + (br - ar) * k);
    const g = Math.round(ag + (bg - ag) * k);
    const bl = Math.round(ab + (bb - ab) * k);
    return `rgb(${r}, ${g}, ${bl})`;
  };

  for (const cfg of ROUTE_CROSSROADS) {
    const sy = groundHeightAt(cfg.x, cfg.z);
    const sg = new THREE.Group();
    sg.position.set(cfg.x, sy, cfg.z);
    sg.rotation.y = cfg.rotY;

    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.3, 0.18)), mats.barkMat);
    post.position.y = 1.15;
    sg.add(post);

    // Solid wooden backing board (no face texture stretching on sides/edges)
    const signBacking = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.72, 1.0, 0.1)),
      mats.cabinWallMat
    );
    signBacking.position.y = 1.88;
    sg.add(signBacking);

    const signCanvas = document.createElement('canvas');
    signCanvas.width = 256;
    signCanvas.height = 144;
    const sCtx = signCanvas.getContext('2d')!;
    sCtx.imageSmoothingEnabled = false;
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.minFilter = THREE.NearestFilter;
    signTex.magFilter = THREE.NearestFilter;
    signTex.generateMipmaps = false;
    signTex.colorSpace = THREE.SRGBColorSpace;
    textures.push(signTex);

    const signFaceMat = mats.makeMat(
      {
        map: signTex,
        emissive: 0x3c3428,
        emissiveMap: signTex,
        emissiveIntensity: 0.42,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      },
      { affineScale: 0.25 }
    );

    // Single non-overlapping face plane cleanly offset 6mm in front of backing wood (zero z-fighting)
    const signFaceGeo = trackGeo(new THREE.PlaneGeometry(1.60, 0.90));
    const signFrontPlane = new THREE.Mesh(signFaceGeo, signFaceMat);
    signFrontPlane.position.set(0, 1.88, 0.056);
    const signBackPlane = new THREE.Mesh(signFaceGeo, signFaceMat);
    signBackPlane.position.set(0, 1.88, -0.056);
    signBackPlane.rotation.y = Math.PI;
    sg.add(signFrontPlane, signBackPlane);

    const signProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 2.2, 1.0)), hitProxyMat);
    signProxy.position.y = 1.4;
    sg.add(signProxy);

    tagInteractable(sg, cfg.id);
    root.add(sg);
    interactableTargets.push(sg);

    const info: InteractableInfo = {
      id: cfg.id,
      kind: 'signpost',
      label: 'Placa de Direção',
      hint: cfg.lines.join(' · '),
      x: cfg.x,
      y: sy + 1.8,
      z: cfg.z,
      radius: 4.0,
    };
    interactables.push(info);

    let lastRenderedKey = '';
    const refreshSign = (fogActive: boolean, tick: number, revealProgress = 0) => {
      const reveal = fogActive ? Math.max(0, Math.min(1, revealProgress)) : 1;
      const quantReveal = Math.round(reveal * 20);
      const effectiveTick = reveal >= 0.99 ? 0 : tick;
      const displayLines =
        reveal >= 0.99
          ? cfg.lines
          : cfg.lines.map((l, idx) => scrambleSignText(l, effectiveTick + idx, reveal));
      const key = `${quantReveal}:${displayLines.join('|')}`;
      if (key === lastRenderedKey) return;
      lastRenderedKey = key;

      const t = reveal;
      // High-contrast dark oak plaque when unscrambled vs eerie mist-slate when scrambled
      sCtx.fillStyle = mixHex(0x222034, 0x2c1b0e, t);
      sCtx.fillRect(0, 0, 256, 144);

      // Pixelated runic noise speckles while scrambled (fades completely to 0 when revealed)
      if (t < 0.96) {
        const noiseCount = Math.round((1 - t) * 58);
        sCtx.fillStyle = mixHex(0x495484, 0x6b4b2a, t);
        for (let n = 0; n < noiseCount; n++) {
          const rx = ((n * 53 + effectiveTick * 19 + cfg.x * 7) & 63) * 4;
          const ry = ((n * 37 + effectiveTick * 11 + cfg.z * 5) & 31) * 4 + 8;
          sCtx.fillRect(rx, ry, 4, 2);
        }
      }

      // Outer & inner high-contrast pixel frame
      sCtx.strokeStyle = mixHex(0x5f6b9e, 0xd6aa5c, t);
      sCtx.lineWidth = 4;
      sCtx.strokeRect(4, 4, 248, 136);
      sCtx.strokeStyle = mixHex(0x3a4268, 0x6b4725, t);
      sCtx.lineWidth = 2;
      sCtx.strokeRect(10, 10, 236, 124);

      // High-contrast crisp centered lettering
      sCtx.font = 'bold 15px monospace';
      sCtx.textAlign = 'center';
      sCtx.textBaseline = 'middle';
      const shadowColor = mixHex(0x10101e, 0x120904, t);
      const textColor = mixHex(0xa8beff, 0xfff6dc, t);
      displayLines.forEach((line, idx) => {
        const txt = line.trim();
        const yPos = 38 + idx * 34;
        sCtx.fillStyle = shadowColor;
        sCtx.fillText(txt, 129, yPos + 2, 228);
        sCtx.fillStyle = textColor;
        sCtx.fillText(txt, 128, yPos, 228);
      });

      signFaceMat.emissiveIntensity = 0.36 + t * 0.44;
      signTex.needsUpdate = true;
      if (reveal >= 0.85) {
        info.label = 'Placa de Direção';
        info.hint = cfg.lines.join(' · ');
      } else {
        info.label = 'Placa na Névoa (Aproxime com o Lampião)';
        info.hint = displayLines.join(' · ');
      }
    };
    refreshSign(isInCrossroadsFog(cfg.x, cfg.z), 0, 0);

    signposts.push({
      id: cfg.id,
      x: cfg.x,
      z: cfg.z,
      lines: cfg.lines,
      inFogZone: isInCrossroadsFog(cfg.x, cfg.z),
      revealProgress: 0,
      interactable: info,
      refreshSign,
    });
  }

  // 11. Nocturnal Encounter Pool (1 reusable rig per archetype, activated by progression & route director)
  const monsters: NightMonsterVisual[] = buildNightMonsters({
    mats,
    trackGeo,
    trackMat,
    trackTex: (t) => {
      textures.push(t);
      return t;
    },
  });
  monsters.forEach((m) => root.add(m.group));

  // 11B. Reusable Dropped Packed Parcel (when Fadas-Gralha knock down a packed box)
  const droppedParcelGroup = new THREE.Group();
  const droppedCrate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.54, 0.42, 0.54)),
    mats.makeMat({ color: 0xb88652, emissive: 0x3b2814, emissiveIntensity: 0.45 })
  );
  droppedCrate.position.y = 0.21;
  const droppedWax = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 6)),
    mats.makeMat({ color: 0xd4374a, emissive: 0x801a26, emissiveIntensity: 0.7 })
  );
  droppedWax.position.y = 0.44;
  const droppedProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.95, 1.15)), hitProxyMat);
  droppedProxy.position.y = 0.38;
  droppedParcelGroup.add(droppedCrate, droppedWax, droppedProxy);
  tagInteractable(droppedParcelGroup, 'dropped-parcel');
  droppedParcelGroup.visible = false;
  root.add(droppedParcelGroup);
  interactableTargets.push(droppedParcelGroup);

  const droppedParcelInteractable: InteractableInfo = {
    id: 'dropped-parcel',
    kind: 'dropped_parcel',
    label: 'Caixa Embalada Derrubada',
    hint: '[E] Recuperar Caixa do Chão',
    x: 0,
    y: -50,
    z: 0,
    radius: 3.4,
  };
  interactables.push(droppedParcelInteractable);

  // 11C. Rare Relocatable Forest Campfires (3 active scattered across West/East/North clearings)
  interface CampfireRig {
    id: string;
    group: THREE.Group;
    interactable: InteractableInfo;
    light: THREE.PointLight;
    emberMat: THREE.MeshLambertMaterial;
    outerFlame: THREE.Mesh;
    midFlame: THREE.Mesh;
    coreFlame: THREE.Mesh;
    sparkGeo: THREE.BufferGeometry;
    sparkPositions: Float32Array;
    sparkPhases: Float32Array;
    phase: number;
  }

  const campfireRigs: CampfireRig[] = [];
  const stoneGeo = trackGeo(new THREE.DodecahedronGeometry(0.24, 0));
  const ashBedGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.75, 0.08, 8));
  const emberBedGeo = trackGeo(new THREE.DodecahedronGeometry(0.32, 0));
  const logGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.105, 1.08, 6));
  const flameOuterGeo = trackGeo(new THREE.ConeGeometry(0.32, 0.88, 5));
  flameOuterGeo.translate(0, 0.44, 0);
  const flameMidGeo = trackGeo(new THREE.ConeGeometry(0.21, 0.66, 5));
  flameMidGeo.translate(0, 0.33, 0);
  const flameCoreGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.42, 4));
  flameCoreGeo.translate(0, 0.21, 0);
  const campfireHitGeo = trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 1.9, 8));

  const ashMat = trackMat(
    mats.makeMat({ color: 0x221b18, emissive: 0x160a04, emissiveIntensity: 0.35 })
  );
  const flameOuterMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xff6718, fog: false })
  );
  const flameMidMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffb62e, fog: false })
  );
  const flameCoreMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfff4ad, fog: false })
  );
  const sparkMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xffb84d,
      size: 0.11,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.92,
      fog: false,
      depthWrite: false,
    })
  );

  const SPARK_COUNT = 14;
  for (let i = 0; i < CAMPFIRE_COUNT; i++) {
    const id = `forest_campfire_${i}`;
    const cfGroup = new THREE.Group();

    const ashBed = new THREE.Mesh(ashBedGeo, ashMat);
    ashBed.position.y = 0.04;
    cfGroup.add(ashBed);

    // 8 low-poly cobble stones around the hearth pit
    for (let s = 0; s < 8; s++) {
      const ang = (s / 8) * Math.PI * 2 + (s % 2) * 0.12;
      const stone = new THREE.Mesh(stoneGeo, mats.stoneMat);
      stone.position.set(Math.cos(ang) * 0.78, 0.11, Math.sin(ang) * 0.78);
      stone.rotation.set(s * 0.7, ang, s * 0.4);
      stone.scale.set(1.15, 0.68, 0.95);
      cfGroup.add(stone);
    }

    const emberMat = trackMat(
      mats.makeMat({
        color: 0xff4b12,
        emissive: 0xff5a14,
        emissiveIntensity: 1.35,
      })
    );
    const emberBed = new THREE.Mesh(emberBedGeo, emberMat);
    emberBed.position.y = 0.11;
    emberBed.scale.set(1.25, 0.34, 1.25);
    cfGroup.add(emberBed);

    // 4 crossed firewood logs forming a teepee/cradle
    for (let l = 0; l < 4; l++) {
      const ang = (l / 4) * Math.PI * 2 + 0.35;
      const log = new THREE.Mesh(logGeo, mats.barkMat);
      log.position.set(Math.cos(ang) * 0.22, 0.22, Math.sin(ang) * 0.22);
      log.rotation.order = 'YXZ';
      log.rotation.y = ang;
      log.rotation.x = 1.05;
      cfGroup.add(log);
    }

    const outerFlame = new THREE.Mesh(flameOuterGeo, flameOuterMat);
    outerFlame.position.y = 0.16;
    const midFlame = new THREE.Mesh(flameMidGeo, flameMidMat);
    midFlame.position.y = 0.2;
    midFlame.rotation.y = 0.55;
    const coreFlame = new THREE.Mesh(flameCoreGeo, flameCoreMat);
    coreFlame.position.y = 0.22;
    coreFlame.rotation.y = 1.1;
    cfGroup.add(outerFlame, midFlame, coreFlame);

    const sparkPositions = new Float32Array(SPARK_COUNT * 3);
    const sparkPhases = new Float32Array(SPARK_COUNT);
    for (let p = 0; p < SPARK_COUNT; p++) {
      sparkPhases[p] = (p / SPARK_COUNT) + rand() * 0.15;
    }
    const sparkGeo = trackGeo(new THREE.BufferGeometry());
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    sparks.frustumCulled = false;
    cfGroup.add(sparks);

    const fireLight = new THREE.PointLight(0xff8e3c, 3.2, 18.0, 1.35);
    fireLight.position.set(0, 0.95, 0);
    cfGroup.add(fireLight);
    ambientLights.push(fireLight);

    const cfProxy = new THREE.Mesh(campfireHitGeo, hitProxyMat);
    cfProxy.position.y = 0.85;
    cfGroup.add(cfProxy);

    tagInteractable(cfGroup, id);
    root.add(cfGroup);
    interactableTargets.push(cfGroup);

    const cfInfo: InteractableInfo = {
      id,
      kind: 'campfire',
      label: 'Fogueira da Floresta',
      hint: '[E] Aquecer as Mãos (Imunidade ao Frio)',
      x: 0,
      y: 0,
      z: 0,
      radius: 4.5,
    };
    interactables.push(cfInfo);

    campfireRigs.push({
      id,
      group: cfGroup,
      interactable: cfInfo,
      light: fireLight,
      emberMat,
      outerFlame,
      midFlame,
      coreFlame,
      sparkGeo,
      sparkPositions,
      sparkPhases,
      phase: i * 2.17 + 0.5,
    });
  }

  const syncCampfireLocations = (
    indices: ReadonlyArray<number>
  ): Array<{ x: number; y: number; z: number }> => {
    const resolved = normalizeCampfireIndices(indices);
    const positions: Array<{ x: number; y: number; z: number }> = [];
    for (let i = 0; i < campfireRigs.length; i++) {
      const rig = campfireRigs[i];
      const spot = FOREST_CAMPFIRE_SPOTS[resolved[i] % FOREST_CAMPFIRE_SPOTS.length];
      const gy = groundHeightAt(spot.x, spot.z);
      rig.group.position.set(spot.x, gy, spot.z);
      rig.group.rotation.y = spot.yaw;
      rig.interactable.x = spot.x;
      rig.interactable.y = gy + 0.65;
      rig.interactable.z = spot.z;
      positions.push({ x: spot.x, y: gy, z: spot.z });
    }
    return positions;
  };
  syncCampfireLocations([0, 6, 12]);

  const updateCampfiresAnimation = (_dt: number, elapsed: number, nightFactor: number) => {
    for (const rig of campfireRigs) {
      const t = elapsed + rig.phase;
      const flickerA = Math.sin(t * 11.4) * 0.5 + Math.sin(t * 19.7) * 0.5;
      const flickerB = Math.cos(t * 14.2) * 0.5 + Math.sin(t * 23.1) * 0.5;

      rig.outerFlame.scale.set(
        0.92 + flickerA * 0.14,
        0.88 + flickerB * 0.22,
        0.92 - flickerA * 0.12
      );
      rig.outerFlame.rotation.y = t * 1.1;
      rig.outerFlame.rotation.z = flickerA * 0.12;

      rig.midFlame.scale.set(
        0.94 - flickerB * 0.12,
        0.9 + flickerA * 0.24,
        0.94 + flickerB * 0.12
      );
      rig.midFlame.rotation.y = -t * 1.45;
      rig.midFlame.rotation.x = flickerB * 0.11;

      rig.coreFlame.scale.set(
        0.96 + flickerA * 0.1,
        0.92 + flickerB * 0.2,
        0.96 + flickerA * 0.1
      );

      rig.emberMat.emissiveIntensity = 1.2 + nightFactor * 0.45 + flickerA * 0.22;
      rig.light.intensity = 2.6 + nightFactor * 1.65 + flickerA * 0.55;
      rig.light.position.x = flickerB * 0.04;
      rig.light.position.z = flickerA * 0.04;

      for (let p = 0; p < SPARK_COUNT; p++) {
        const age = (elapsed * 0.58 + rig.sparkPhases[p]) % 1;
        const angle = rig.sparkPhases[p] * Math.PI * 2 + elapsed * 1.8 + p;
        const sway = (0.14 + age * 0.34) * Math.sin(angle);
        const swayZ = (0.14 + age * 0.34) * Math.cos(angle);
        rig.sparkPositions[p * 3] = sway;
        rig.sparkPositions[p * 3 + 1] = 0.28 + age * 1.85;
        rig.sparkPositions[p * 3 + 2] = swayZ;
      }
      rig.sparkGeo.attributes.position.needsUpdate = true;
    }
  };

  // 12. Night sky stars
  const starCount = 260;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = rand() * Math.PI * 0.42;
    const r = 135;
    starPositions[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    starPositions[i * 3 + 1] = Math.sin(phi) * r + 15;
    starPositions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xcbd8ff,
      size: 1.3,
      transparent: true,
      opacity: 0.85,
      fog: false,
    })
  );
  const starsPoints = new THREE.Points(starGeo, starMat);
  root.add(starsPoints);

  // 12A. Artisanal Pixel-Art Sun & Moon Billboards (Pre-rendered Offscreen Canvases, Zero Smoothing)
  const makeCelestialPixelTex = (
    size: number,
    draw: (ctx: CanvasRenderingContext2D, s: number) => void
  ): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, size, size);
    draw(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    textures.push(tex);
    return tex;
  };

  const SUN_TONES: readonly SunToneId[] = ['horizon_deep', 'sunset', 'golden', 'midday'];
  const sunBodyTextures: Record<SunToneId, [THREE.CanvasTexture, THREE.CanvasTexture]> = {
    horizon_deep: [null!, null!],
    sunset: [null!, null!],
    golden: [null!, null!],
    midday: [null!, null!],
  };
  const sunHaloTextures: Record<SunToneId, [THREE.CanvasTexture, THREE.CanvasTexture]> = {
    horizon_deep: [null!, null!],
    sunset: [null!, null!],
    golden: [null!, null!],
    midday: [null!, null!],
  };

  for (const tone of SUN_TONES) {
    for (const frame of [0, 1] as const) {
      sunBodyTextures[tone][frame] = makeCelestialPixelTex(CELESTIAL_GRID_SIZE, (ctx, s) => {
        paintPixelSunBody(createCanvasPlotter(ctx, s, s), tone, frame, s);
      });
      sunHaloTextures[tone][frame] = makeCelestialPixelTex(CELESTIAL_GRID_SIZE, (ctx, s) => {
        paintPixelSunHalo(createCanvasPlotter(ctx, s, s), tone, frame, s);
      });
    }
  }

  const moonTextureCache = new Map<
    string,
    { body: THREE.CanvasTexture; halo: THREE.CanvasTexture }
  >();
  const getMoonTextures = (day: number, frame: 0 | 1) => {
    const phase = resolveLunarPhaseForDay(day);
    const key = `${phase.index}_${frame}`;
    let entry = moonTextureCache.get(key);
    if (!entry) {
      const body = makeCelestialPixelTex(CELESTIAL_GRID_SIZE, (ctx, s) => {
        paintPixelMoonBody(createCanvasPlotter(ctx, s, s), phase, frame, s);
      });
      const halo = makeCelestialPixelTex(CELESTIAL_GRID_SIZE, (ctx, s) => {
        paintPixelMoonHalo(createCanvasPlotter(ctx, s, s), phase, frame, s);
      });
      entry = { body, halo };
      moonTextureCache.set(key, entry);
    }
    return { phase, ...entry };
  };

  const initialMoon = getMoonTextures(1, 0);

  const sunGroup = new THREE.Group();
  const sunBodyMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: sunBodyTextures.midday[0],
      alphaTest: 0.5,
      fog: false,
      dithering: false,
    })
  );
  const sunHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: sunHaloTextures.midday[0],
      transparent: true,
      opacity: 0.72,
      alphaTest: 0.05,
      depthWrite: false,
      fog: false,
      dithering: false,
    })
  );
  const sunBody = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(29.5, 29.5)), sunBodyMat);
  const sunHaloMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(34, 34)), sunHaloMat);
  sunHaloMesh.position.z = -0.35;
  sunGroup.add(sunHaloMesh, sunBody);
  root.add(sunGroup);

  const moonGroup = new THREE.Group();
  const moonBodyMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: initialMoon.body,
      alphaTest: 0.5,
      fog: false,
      dithering: false,
    })
  );
  const moonHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: initialMoon.halo,
      transparent: true,
      opacity: 0.62,
      alphaTest: 0.05,
      depthWrite: false,
      fog: false,
      dithering: false,
    })
  );
  const moonBody = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(26, 26)), moonBodyMat);
  const moonHaloMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(31, 31)), moonHaloMat);
  moonHaloMesh.position.z = -0.35;
  moonGroup.add(moonHaloMesh, moonBody);
  root.add(moonGroup);

  let lastSunTexKey = '';
  let lastMoonTexKey = '';
  const syncCelestialSprites = ({
    sunElevationY,
    day,
    elapsed,
    rainIntensity,
  }: {
    sunElevationY: number;
    day: number;
    elapsed: number;
    rainIntensity: number;
  }) => {
    const sunTone = resolveSunToneForElevation(sunElevationY);
    const sunFrame: 0 | 1 = Math.floor(elapsed * 2.1) % 2 === 0 ? 0 : 1;
    const sunKey = `${sunTone}_${sunFrame}`;
    if (sunKey !== lastSunTexKey) {
      lastSunTexKey = sunKey;
      sunBodyMat.map = sunBodyTextures[sunTone][sunFrame];
      sunHaloMat.map = sunHaloTextures[sunTone][sunFrame];
    }

    const rainAtten = Math.max(0.28, 1 - rainIntensity * 0.62);
    const sunTintScale = Math.max(0.55, 1 - rainIntensity * 0.42);
    sunBodyMat.color.setRGB(sunTintScale, sunTintScale, sunTintScale);
    const sunPulse = 0.94 + 0.06 * Math.sin(elapsed * 2.2);
    const baseSunHaloOpacity = sunTone === 'horizon_deep' ? 0.64 : 0.78;
    sunHaloMat.opacity = baseSunHaloOpacity * rainAtten * sunPulse;

    const moonFrame: 0 | 1 = Math.floor(elapsed * 1.35) % 2 === 0 ? 0 : 1;
    const moonEntry = getMoonTextures(day, moonFrame);
    const moonKey = `${moonEntry.phase.index}_${moonFrame}`;
    if (moonKey !== lastMoonTexKey) {
      lastMoonTexKey = moonKey;
      moonBodyMat.map = moonEntry.body;
      moonHaloMat.map = moonEntry.halo;
    }

    const moonTintScale = Math.max(0.45, 1 - rainIntensity * 0.52);
    moonBodyMat.color.setRGB(moonTintScale, moonTintScale, moonTintScale);
    const moonPulse = 0.93 + 0.07 * Math.sin(elapsed * 1.35);
    const baseMoonHaloOpacity = 0.36 + moonEntry.phase.illumination * 0.36;
    moonHaloMat.opacity = baseMoonHaloOpacity * rainAtten * moonPulse;
  };

  // 12B. Pixelated Forest Fireflies (yellow-green & bluish particles floating slowly among trees & clearings, zero scene lighting)
  const fireflyCoords: Array<{ x: number; y: number; z: number; isBlue: boolean; phase: number }> = [];
  for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as TownId[]) {
    for (let i = 0; i < 88; i++) {
      const t = (i + rand()) / 88;
      const pt = sampleRoutePoint(townId, t);
      const side = rand() > 0.5 ? 1 : -1;
      const offset = 2.0 + rand() * 19.0;
      const fx = pt.x + -pt.tz * side * offset + (rand() - 0.5) * 8;
      const fz = pt.z + pt.tx * side * offset + (rand() - 0.5) * 8;
      const gy = groundHeightAt(fx, fz);
      fireflyCoords.push({
        x: fx,
        y: Math.max(0.8, gy + 0.9 + rand() * 3.4),
        z: fz,
        isBlue: rand() < 0.45,
        phase: rand() * Math.PI * 2,
      });
    }
  }
  // Extra fireflies around cabin clearing & central crossroads
  for (let i = 0; i < 36; i++) {
    const a = rand() * Math.PI * 2;
    const r = 7 + rand() * 32;
    const fx = Math.cos(a) * r;
    const fz = Math.sin(a) * r + 14;
    if (Math.hypot(fx - CABIN_CENTER.x, fz - CABIN_CENTER.z) < 5.5) continue;
    fireflyCoords.push({
      x: fx,
      y: groundHeightAt(fx, fz) + 0.9 + rand() * 2.8,
      z: fz,
      isBlue: rand() < 0.45,
      phase: rand() * Math.PI * 2,
    });
  }

  const ffCount = fireflyCoords.length;
  const ffPos = new Float32Array(ffCount * 3);
  const ffColors = new Float32Array(ffCount * 3);
  const ffPhases = new Float32Array(ffCount);
  const ffSeedColor = new THREE.Color();
  fireflyCoords.forEach((fc, idx) => {
    ffPos[idx * 3] = fc.x;
    ffPos[idx * 3 + 1] = fc.y;
    ffPos[idx * 3 + 2] = fc.z;
    ffSeedColor.setHex(fc.isBlue ? 0x58dcff : 0xc8ff4d);
    ffColors[idx * 3] = ffSeedColor.r;
    ffColors[idx * 3 + 1] = ffSeedColor.g;
    ffColors[idx * 3 + 2] = ffSeedColor.b;
    ffPhases[idx] = fc.phase;
  });

  const ffGeo = trackGeo(new THREE.BufferGeometry());
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  ffGeo.setAttribute('aColor', new THREE.BufferAttribute(ffColors, 3));
  ffGeo.setAttribute('aPhase', new THREE.BufferAttribute(ffPhases, 1));

  const firefliesUniforms = {
    uTime: { value: 0 },
    uNightFactor: { value: 0 },
    uPixelRatio: { value: 1 },
  };
  const ffMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: firefliesUniforms,
      vertexShader: `
        attribute vec3 aColor;
        attribute float aPhase;
        uniform float uTime;
        uniform float uNightFactor;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.x += sin(uTime * 0.42 + aPhase) * 0.85;
          p.y += sin(uTime * 0.68 + aPhase * 1.7) * 0.42;
          p.z += cos(uTime * 0.37 + aPhase * 1.3) * 0.85;
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          float dist = -mvPos.z;
          gl_Position = projectionMatrix * mvPos;

          float distFade = smoothstep(54.0, 22.0, dist) * smoothstep(0.5, 2.0, dist);
          float blink = 0.25 + 0.75 * max(0.0, sin(uTime * 1.55 + aPhase * 3.1));
          vAlpha = distFade * blink * (0.2 + 0.8 * uNightFactor);
          vColor = aColor;

          float rawSize = (18.0 / max(dist, 1.0)) * uPixelRatio;
          gl_PointSize = clamp(floor(rawSize + 0.5), 2.0, 4.0);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          if (vAlpha < 0.04) discard;
          gl_FragColor = vec4(vColor, vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      fog: false,
    })
  );
  const firefliesPoints = new THREE.Points(ffGeo, ffMat);
  firefliesPoints.frustumCulled = false;
  root.add(firefliesPoints);

  return {
    root,
    interactables,
    interactableTargets,
    groundSurfaceTargets,
    plantBeds,
    wildPlants,
    wateringCanProp,
    syncRaincoatRack,
    critters,
    deliveryVisuals,
    npcGroups,
    townResidents,
    townPhotoLandmarks,
    shortcutMarkersGroup,
    dragonflyGroup,
    dragonflyWings,
    dragonflyRestPos,
    dragonflyParcelGroup,
    dragonflyRearRackGroup,
    dragonflyRearParcelGroup,
    dragonflyOilBarrelGroup,
    updateDragonflyParcelTexture,
    updateDragonflyRearParcelTexture,
    dragonflyReinAnchorL,
    dragonflyReinAnchorR,
    dragonflyReinsGroup,
    dragonflyReinSegmentsL,
    dragonflyReinSegmentsR,
    monsters,
    droppedParcelGroup,
    droppedParcelInteractable,
    signposts,
    crossroadsMistMesh,
    cauldronBrew,
    syncCauldronVisual,
    spawnCauldronSplash,
    updateCauldronParticles,
    syncPackingCrate,
    updateRecipePoster,
    oilLevelMesh,
    syncPotionShelf,
    getNearestFreeShelfSlotForHit,
    syncOrderBoard,
    getOrderBoardSlipWorldPose,
    starsPoints,
    sunGroup,
    moonGroup,
    sunHaloMesh,
    moonHaloMesh,
    syncCelestialSprites,
    cabinLight,
    cabinLights: cabinDecor.cabinLights,
    cabinDecor,
    syncStudyDeskKit: cabinDecor.syncStudyDeskKit,
    syncPhotoGalleryBoard: cabinDecor.syncPhotoGalleryBoard,
    firefliesPoints,
    firefliesUniforms,
    ambientLights,
    treeColliders,
    chimneySmokeOrigin: new THREE.Vector3(CABIN_CENTER.x - 2.3, baseY + 6.2, CABIN_CENTER.z - 2.1),
    syncCampfireLocations,
    updateCampfiresAnimation,
    dispose: () => {
      potionKit.dispose();
      geometries.forEach((g) => g.dispose());
      extraMaterials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
