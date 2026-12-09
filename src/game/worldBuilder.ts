import * as THREE from 'three';
import {
  CROSSROADS_FOG_CENTER,
  CROSSROADS_FOG_RADIUS,
  FLIGHT_HAZARD_ZONES,
  isInCrossroadsFog,
  scrambleSignText,
  type MonsterSimState,
} from './nightMonsters';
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
import { buildThreeTowns } from './townBuilder';
import type {
  GardenBedStatus,
  IngredientId,
  InteractableInfo,
  PlantIngredientId,
} from './types';

export interface NightMonsterVisual {
  sim: MonsterSimState;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  coreMat: THREE.MeshLambertMaterial;
  wingMeshes: THREE.Mesh[];
  phase: number;
}

export interface CrossroadsSignpost {
  id: string;
  x: number;
  z: number;
  lines: string[];
  inFogZone: boolean;
  interactable: InteractableInfo;
  refreshSign: (fogActive: boolean, tick: number) => void;
}

export interface YardCritter {
  id: string;
  kind: 'beetle' | 'toad';
  ingredientId: IngredientId;
  group: THREE.Group;
  homeX: number;
  homeZ: number;
  phase: number;
  cooldown: number;
  interactable: InteractableInfo;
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
  plantBeds: Map<string, PlantBedVisual>;
  wildPlants: Map<string, WildPlantNode>;
  wateringCanProp: THREE.Group;
  critters: YardCritter[];
  deliveryVisuals: Map<string, { beacon: THREE.Mesh; parcel: THREE.Mesh }>;
  npcGroups: Array<{ group: THREE.Group; baseY: number; phase: number }>;
  shortcutMarkersGroup: THREE.Group;
  dragonflyGroup: THREE.Group;
  dragonflyWings: THREE.Mesh[];
  dragonflyRestPos: THREE.Vector3;
  monsters: NightMonsterVisual[];
  signposts: CrossroadsSignpost[];
  crossroadsMistMesh: THREE.Mesh;
  cauldronBrew: THREE.Mesh;
  oilLevelMesh: THREE.Mesh;
  starsPoints: THREE.Points;
  ambientLights: THREE.PointLight[];
  chimneySmokeOrigin: THREE.Vector3;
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
  const plantBeds = new Map<string, PlantBedVisual>();
  const wildPlants = new Map<string, WildPlantNode>();
  const critters: YardCritter[] = [];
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

  // 1. Low-poly terrain mesh with vertex heightfield
  const terrainGeo = trackGeo(new THREE.PlaneGeometry(WORLD_RADIUS * 2.2, WORLD_RADIUS * 2.2, 58, 58));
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

  // 2. Winding cobblestone paths connecting Cabin -> Yard/Pier -> 3 Towns
  const addRoadSegment = (x1: number, z1: number, x2: number, z2: number, width: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(2, Math.ceil(len / 4));
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const mx = THREE.MathUtils.lerp(x1, x2, (t0 + t1) * 0.5);
      const mz = THREE.MathUtils.lerp(z1, z2, (t0 + t1) * 0.5);
      const segLen = len / steps + 0.3;
      const segGeo = trackGeo(new THREE.PlaneGeometry(width, segLen));
      segGeo.rotateX(-Math.PI / 2);
      const seg = new THREE.Mesh(segGeo, mats.roadMat);
      seg.position.set(mx, groundHeightAt(mx, mz) + 0.03, mz);
      seg.rotation.y = Math.atan2(x2 - x1, z2 - z1);
      seg.receiveShadow = true;
      root.add(seg);
    }
  };
  addRoadSegment(CABIN_CENTER.x, CABIN_CENTER.z + 3.5, PIER_CENTER.x, PIER_CENTER.z - 2.5, 2.8);
  addRoadSegment(PIER_CENTER.x, PIER_CENTER.z + 2, -18, 32, 3.2);
  addRoadSegment(-18, 32, TOWN_A.x + 6, TOWN_A.z - 12, 3.2);
  addRoadSegment(PIER_CENTER.x, PIER_CENTER.z + 2, 20, 34, 3.2);
  addRoadSegment(20, 34, TOWN_B.x - 6, TOWN_B.z - 12, 3.2);
  addRoadSegment(PIER_CENTER.x, PIER_CENTER.z + 4, TOWN_C.x, TOWN_C.z - 12, 3.0);

  // 3. Alchemist Cabin at (0, 0) with Porch & Open Doorway
  const cabinGroup = new THREE.Group();
  const baseY = groundHeightAt(CABIN_CENTER.x, CABIN_CENTER.z);
  cabinGroup.position.set(CABIN_CENTER.x, baseY, CABIN_CENTER.z);

  const foundation = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.8, 0.25, 7.8)), mats.stoneMat);
  foundation.position.set(0, 0.04, 0);
  foundation.receiveShadow = true;
  cabinGroup.add(foundation);

  // Front Porch Deck extending out to z = +5.2
  const porchDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.4, 0.16, 1.8)), mats.cabinFloorMat);
  porchDeck.position.set(0, 0.1, 4.4);
  porchDeck.receiveShadow = true;
  cabinGroup.add(porchDeck);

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

  const winGeo = trackGeo(new THREE.BoxGeometry(1.0, 0.9, 0.42));
  const mullionVGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.94, 0.48));
  const mullionHGeo = trackGeo(new THREE.BoxGeometry(1.04, 0.09, 0.48));
  for (const wx of [-2.35, 2.35]) {
    const win = new THREE.Mesh(winGeo, mats.warmWindowMat);
    win.position.set(wx, 1.85, 3.46);
    const mv = new THREE.Mesh(mullionVGeo, mats.cabinWallMat);
    mv.position.set(wx, 1.85, 3.46);
    const mh = new THREE.Mesh(mullionHGeo, mats.cabinWallMat);
    mh.position.set(wx, 1.85, 3.46);
    cabinGroup.add(win, mv, mh);
  }

  const porchLanternBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.38, 0.28)), mats.warmWindowMat);
  porchLanternBody.position.set(1.55, 2.55, 5.15);
  cabinGroup.add(porchLanternBody);

  const cabinLight = new THREE.PointLight(0xffb45c, 2.8, 17, 1.5);
  cabinLight.position.set(0, 2.6, 0.6);
  cabinGroup.add(cabinLight);
  ambientLights.push(cabinLight);

  // Interior Prop A: Mural de Pedidos (mounted on back wall between Cauldron and Oil Barrel)
  const boardCanvas = document.createElement('canvas');
  boardCanvas.width = 64;
  boardCanvas.height = 48;
  const bCtx = boardCanvas.getContext('2d')!;
  bCtx.fillStyle = '#523826';
  bCtx.fillRect(0, 0, 64, 48);
  bCtx.strokeStyle = '#2e1d12';
  bCtx.lineWidth = 3;
  bCtx.strokeRect(1, 1, 62, 46);
  // 3 pinned parchment order slips
  for (let i = 0; i < 3; i++) {
    const nx = 6 + i * 19;
    bCtx.fillStyle = '#e0cfa9';
    bCtx.fillRect(nx, 8, 15, 28);
    bCtx.fillStyle = i === 1 ? '#b83c4c' : '#c97b2c';
    bCtx.fillRect(nx + 6, 9, 3, 3);
    bCtx.fillStyle = '#402c1f';
    bCtx.fillRect(nx + 2, 16, 11, 2);
    bCtx.fillRect(nx + 2, 21, 9, 2);
    bCtx.fillRect(nx + 2, 26, 10, 2);
  }
  const boardTex = new THREE.CanvasTexture(boardCanvas);
  boardTex.minFilter = THREE.NearestFilter;
  boardTex.magFilter = THREE.NearestFilter;
  boardTex.generateMipmaps = false;
  boardTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(boardTex);

  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 1.8, -3.2);
  const boardMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.75, 1.25, 0.12)),
    mats.makeMat({ map: boardTex }, { affineScale: 0.35 })
  );
  boardGroup.add(boardMesh);
  const boardProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 1.7, 0.7)), hitProxyMat);
  boardGroup.add(boardProxy);
  tagInteractable(boardGroup, 'order_board');
  cabinGroup.add(boardGroup);
  interactableTargets.push(boardGroup);
  interactables.push({
    id: 'order_board',
    kind: 'order_board',
    label: 'Mural de Pedidos',
    hint: '[E] Ler 3 Encomendas das Cidades',
    x: 0,
    y: baseY + 1.8,
    z: -3.2,
    radius: 3.4,
  });

  // Interior Prop B: Caldeirão (Alchemy Cauldron Workbench)
  const cauldronGroup = new THREE.Group();
  const benchTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.85, 1.0)), mats.cabinWallMat);
  benchTable.position.set(-2.3, 0.62, -2.35);
  cauldronGroup.add(benchTable);

  const cauldronBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.4, 0.3, 0.52, 8)), mats.stoneMat);
  cauldronBase.position.set(-2.3, 1.3, -2.35);
  cauldronGroup.add(cauldronBase);

  const brewMat = mats.makeMat({
    color: 0x4df59c,
    emissive: 0x1fc472,
    emissiveIntensity: 1.45,
  });
  const cauldronBrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 8)), brewMat);
  cauldronBrew.position.set(-2.3, 1.54, -2.35);
  cauldronGroup.add(cauldronBrew);

  const cauldronProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 1.8, 1.6)), hitProxyMat);
  cauldronProxy.position.set(-2.3, 1.0, -2.35);
  cauldronGroup.add(cauldronProxy);

  tagInteractable(cauldronGroup, 'cauldron');
  cabinGroup.add(cauldronGroup);
  interactableTargets.push(cauldronGroup);
  interactables.push({
    id: 'cauldron',
    kind: 'cauldron',
    label: 'Caldeirão do Alquimista',
    hint: '[E] Misturar Ingredientes e Preparar Poções',
    x: -2.3,
    y: baseY + 1.2,
    z: -2.35,
    radius: 3.2,
  });

  // Interior Prop C: Barril de Óleo Solar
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
    hint: '[E] Reabastecer Óleo do Lampião',
    x: 2.35,
    y: baseY + 1.0,
    z: -2.35,
    radius: 3.2,
  });

  // Interior Prop D: Cama
  const bedGroup = new THREE.Group();
  const bedFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 0.42, 2.05)), mats.cabinWallMat);
  bedFrame.position.set(-2.4, 0.4, 1.45);
  bedGroup.add(bedFrame);

  const blanketMat = mats.makeMat({ color: 0x3b3366, map: mats.townWallMat.map });
  const bedBlanket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.16, 1.45)), blanketMat);
  bedBlanket.position.set(-2.4, 0.65, 1.2);
  bedGroup.add(bedBlanket);

  const pillowMat = mats.makeMat({ color: 0xd9d2c5 });
  const pillow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.16, 0.42)), pillowMat);
  pillow.position.set(-2.4, 0.67, 2.15);
  bedGroup.add(pillow);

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
    z: 1.45,
    radius: 3.0,
  });

  // Interior Prop E: Estação de Embalagem (Bancada com caixas, palha, barbante e cera)
  const packGroup = new THREE.Group();
  const packBench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 0.86, 1.75)), mats.cabinWallMat);
  packBench.position.set(2.45, 0.62, 1.3);
  packGroup.add(packBench);

  const boxMat = mats.makeMat({ color: 0xa67a4e, map: mats.cabinWallMat.map });
  const strawMat = mats.makeMat({ color: 0xe3c268 });
  const twineMat = mats.makeMat({ color: 0xc9b48d });
  const waxMat = mats.makeMat({ color: 0xb82c3a, emissive: 0x5c1018, emissiveIntensity: 0.45 });

  const openCrate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.34, 0.48)), boxMat);
  openCrate.position.set(2.38, 1.22, 0.95);
  packGroup.add(openCrate);

  const strawBed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.14, 0.4)), strawMat);
  strawBed.position.set(2.38, 1.38, 0.95);
  packGroup.add(strawBed);

  const sealedBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.32, 0.42)), boxMat);
  sealedBox.position.set(2.5, 1.21, 1.62);
  sealedBox.rotation.y = 0.22;
  packGroup.add(sealedBox);

  const waxSeal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 6)), waxMat);
  waxSeal.position.set(2.5, 1.38, 1.62);
  packGroup.add(waxSeal);

  const twineSpool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 6)), twineMat);
  twineSpool.position.set(2.1, 1.14, 1.48);
  packGroup.add(twineSpool);

  const packProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 1.7, 2.0)), hitProxyMat);
  packProxy.position.set(2.45, 1.0, 1.3);
  packGroup.add(packProxy);

  tagInteractable(packGroup, 'packing_station');
  cabinGroup.add(packGroup);
  interactableTargets.push(packGroup);
  interactables.push({
    id: 'packing_station',
    kind: 'packing_station',
    label: 'Estação de Embalagem',
    hint: '[E] Embalar Poção com Palha, Barbante e Cera',
    x: 2.45,
    y: baseY + 1.1,
    z: 1.3,
    radius: 3.3,
  });

  // Porch Prop: Regador ao lado da porta de entrada da casa
  const wateringCanProp = new THREE.Group();
  wateringCanProp.position.set(1.68, 0.24, 3.88);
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
  const canProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.95, 0.95)), hitProxyMat);
  canProxy.position.y = 0.35;
  wateringCanProp.add(canProxy);

  tagInteractable(wateringCanProp, 'watering_can');
  cabinGroup.add(wateringCanProp);
  interactableTargets.push(wateringCanProp);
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
        const growthScale = status.stage === 'growing' && status.nightsRemaining <= 1 ? 1.45 : 0.75;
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

  // 4B. WILD FOREST PLANTS (Ensina o jogador a coletar mudas na floresta para replantar nos canteiros)
  const wildConfigs: Array<{ id: string; species: PlantIngredientId; label: string; x: number; z: number }> = [
    { id: 'wild-1', species: 'flor_orvalho', label: 'Flor-de-Orvalho Silvestre', x: -3.8, z: 12.6 },
    { id: 'wild-2', species: 'cogumelo_vidro', label: 'Cogumelo Vidro Silvestre', x: 4.1, z: 13.4 },
    { id: 'wild-3', species: 'folha_cinza', label: 'Folha de Cinza Silvestre', x: -5.4, z: 17.5 },
    { id: 'wild-4', species: 'flor_orvalho', label: 'Flor-de-Orvalho Silvestre', x: 7.2, z: 20.5 },
    { id: 'wild-5', species: 'cogumelo_vidro', label: 'Cogumelo Vidro Silvestre', x: -9.5, z: 24.0 },
    { id: 'wild-6', species: 'folha_cinza', label: 'Folha de Cinza Silvestre', x: 11.4, z: 27.5 },
    { id: 'wild-7', species: 'flor_orvalho', label: 'Flor-de-Orvalho Silvestre', x: -16.5, z: 37.5 },
    { id: 'wild-8', species: 'cogumelo_vidro', label: 'Cogumelo Vidro Silvestre', x: 17.0, z: 38.5 },
    { id: 'wild-9', species: 'folha_cinza', label: 'Folha de Cinza Silvestre', x: -6.2, z: 45.0 },
    { id: 'wild-10', species: 'flor_orvalho', label: 'Flor-de-Orvalho Silvestre', x: -28.0, z: 43.0 },
    { id: 'wild-11', species: 'cogumelo_vidro', label: 'Cogumelo Vidro Silvestre', x: 28.5, z: 46.5 },
    { id: 'wild-12', species: 'folha_cinza', label: 'Folha de Cinza Silvestre', x: 8.5, z: 54.0 },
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

  // 5. QUINTAL: 3 Gentle Magical Critters (2 Besouros-Lanterna, 1 Sapo-de-Musgo)
  const addBeetle = (id: string, x: number, z: number, phase: number) => {
    const gy = groundHeightAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, gy, z);

    const shellMat = mats.makeMat({ color: 0x26354d });
    const glowMat = mats.makeMat({
      color: 0xffb84d,
      emissive: 0xff8c1a,
      emissiveIntensity: 1.5,
    });

    const carapace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.28, 0.56)), shellMat);
    carapace.position.set(0, 0.22, 0.06);
    g.add(carapace);

    const lanternTail = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.22, 0)), glowMat);
    lanternTail.position.set(0, 0.24, -0.32);
    g.add(lanternTail);

    const horn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.22, 5)), mats.brassMat);
    horn.rotation.x = Math.PI / 3;
    horn.position.set(0, 0.28, 0.4);
    g.add(horn);

    // Invisible slightly larger raycast proxy so moving critters are easy to target with center crosshair
    const hitProxy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.0, 0.9, 1.1)),
      hitProxyMat
    );
    hitProxy.position.y = 0.42;
    g.add(hitProxy);

    tagInteractable(g, id);
    root.add(g);
    interactableTargets.push(g);

    const info: InteractableInfo = {
      id,
      kind: 'critter',
      label: 'Besouro-Lanterna',
      hint: '[E] Coletar Óleo Luminoso',
      x,
      y: gy + 0.35,
      z,
      radius: 3.4,
      ingredientId: 'oleo_luminoso',
    };
    interactables.push(info);
    critters.push({
      id,
      kind: 'beetle',
      ingredientId: 'oleo_luminoso',
      group: g,
      homeX: x,
      homeZ: z,
      phase,
      cooldown: 0,
      interactable: info,
    });
  };

  const addToad = (id: string, x: number, z: number, phase: number) => {
    const gy = groundHeightAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, gy, z);

    const toadMat = mats.makeMat({ color: 0x45804f });
    const resinMat = mats.makeMat({
      color: 0x8cf07a,
      emissive: 0x3b9e38,
      emissiveIntensity: 0.9,
    });

    const body = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.32, 0)), toadMat);
    body.scale.set(1.15, 0.8, 1.2);
    body.position.y = 0.25;
    g.add(body);

    const sac = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), resinMat);
    sac.position.set(0, 0.18, 0.28);
    g.add(sac);

    const eyeGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.09, 0.09));
    const eyeMat = mats.makeMat({ color: 0xffd166, emissive: 0xd99b26, emissiveIntensity: 0.8 });
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.15, 0.44, 0.2);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.15, 0.44, 0.2);
    g.add(eyeL, eyeR);

    const hitProxy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.0, 0.9, 1.0)),
      hitProxyMat
    );
    hitProxy.position.y = 0.42;
    g.add(hitProxy);

    tagInteractable(g, id);
    root.add(g);
    interactableTargets.push(g);

    const info: InteractableInfo = {
      id,
      kind: 'critter',
      label: 'Sapo-de-Musgo',
      hint: '[E] Coletar Resina de Musgo',
      x,
      y: gy + 0.35,
      z,
      radius: 3.4,
      ingredientId: 'resina',
    };
    interactables.push(info);
    critters.push({
      id,
      kind: 'toad',
      ingredientId: 'resina',
      group: g,
      homeX: x,
      homeZ: z,
      phase,
      cooldown: 0,
      interactable: info,
    });
  };

  addBeetle('critter-beetle-1', 3.6, 7.6, 0.3);
  addBeetle('critter-beetle-2', -3.0, 8.6, 2.2);
  addToad('critter-toad-1', 2.4, 9.6, 1.1);

  // 6. Misty Pond, Pier & Giant Dragonfly waiting near the cabin
  const pierY = groundHeightAt(PIER_CENTER.x, PIER_CENTER.z);
  const pond = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(7.8, 16)), mats.waterMat);
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(PIER_CENTER.x, pierY + 0.05, PIER_CENTER.z + 6.5);
  root.add(pond);

  const pierGroup = new THREE.Group();
  pierGroup.position.set(PIER_CENTER.x, pierY, PIER_CENTER.z);

  const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.22, 6.2)), mats.cabinWallMat);
  deck.position.set(0, 0.42, 0);
  deck.receiveShadow = true;
  pierGroup.add(deck);

  const pilingGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 1.1, 6));
  for (const px of [-1.4, 1.4]) {
    for (const pz of [-2.4, 0, 2.4]) {
      const piling = new THREE.Mesh(pilingGeo, mats.barkMat);
      piling.position.set(px, 0.25, pz);
      pierGroup.add(piling);
    }
  }

  const pierLight = new THREE.PointLight(0xff9b42, 2.0, 16, 1.7);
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

  const dragonflyWings: THREE.Mesh[] = [];
  const wingGeo = trackGeo(new THREE.PlaneGeometry(2.6, 0.68));
  wingGeo.translate(1.3, 0, 0);
  const wingConfigs = [
    { x: 0.32, y: 0.42, z: 0.25, side: 1, sweep: 0.15 },
    { x: -0.32, y: 0.42, z: 0.25, side: -1, sweep: 0.15 },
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
    hint: '[E] Avançar ao Anoitecer e Montar',
    x: dragonflyRestPos.x,
    y: dragonflyRestPos.y,
    z: dragonflyRestPos.z,
    radius: 4.5,
  });

  // 7. Instanced Pine Forest + Outer Cliffs + Ambient Glow Mushrooms
  const treeCoords: Array<{ x: number; z: number; s: number }> = [];
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 200; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 17 + rand() * 76;
    const tx = Math.cos(angle) * dist;
    const tz = Math.sin(angle) * dist;

    if (Math.hypot(tx - CABIN_CENTER.x, tz - CABIN_CENTER.z) < 12) continue;
    if (Math.hypot(tx - PIER_CENTER.x, tz - PIER_CENTER.z) < 11) continue;
    if (Math.hypot(tx - TOWN_A.x, tz - TOWN_A.z) < 19) continue;
    if (Math.hypot(tx - TOWN_B.x, tz - TOWN_B.z) < 19) continue;
    if (Math.hypot(tx - TOWN_C.x, tz - TOWN_C.z) < 19) continue;
    if (Math.abs(tx) < 3.8 && tz > -2 && tz < 78) continue;

    treeCoords.push({ x: tx, z: tz, s: 0.85 + rand() * 0.55 });
  }

  // Octagonal tree trunks + Crossed Alpha-Test Foliage Planes (authentic PS1 cutout trees, zero soft alpha)
  const buildCrossedFoliageGeo = (w: number, h: number, yCenter: number) => {
    const hw = w * 0.5;
    const hh = h * 0.5;
    // 2 perpendicular vertical planes rotated by +-45 deg around Y
    const c = Math.SQRT1_2;
    const positions = new Float32Array([
      // Plane A
      -hw * c, yCenter - hh, -hw * c,
      hw * c, yCenter - hh, hw * c,
      hw * c, yCenter + hh, hw * c,
      -hw * c, yCenter + hh, -hw * c,
      // Plane B
      -hw * c, yCenter - hh, hw * c,
      hw * c, yCenter - hh, -hw * c,
      hw * c, yCenter + hh, -hw * c,
      -hw * c, yCenter + hh, hw * c,
    ]);
    const normals = new Float32Array([
      -c, 0.25, c, -c, 0.25, c, -c, 0.25, c, -c, 0.25, c,
      c, 0.25, c, c, 0.25, c, c, 0.25, c, c, 0.25, c,
    ]);
    const uvs = new Float32Array([
      0, 0, 1, 0, 1, 1, 0, 1,
      0, 0, 1, 0, 1, 1, 0, 1,
    ]);
    const indices = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return trackGeo(geo);
  };

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.48, 3.4, 8));
  trunkGeo.translate(0, 1.7, 0);
  const boughsLowGeo = buildCrossedFoliageGeo(4.4, 4.2, 3.9);
  const boughsTopGeo = buildCrossedFoliageGeo(3.2, 3.5, 6.0);

  const count = treeCoords.length;
  const trunks = new THREE.InstancedMesh(trunkGeo, mats.barkMat, count);
  const canopiesLow = new THREE.InstancedMesh(boughsLowGeo, mats.foliageCrossMat, count);
  const canopiesTop = new THREE.InstancedMesh(boughsTopGeo, mats.foliageCrossMat, count);
  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();

  treeCoords.forEach((tc, idx) => {
    const gy = groundHeightAt(tc.x, tc.z);
    dummy.position.set(tc.x, gy - 0.15, tc.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(tc.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
    canopiesLow.setMatrixAt(idx, dummy.matrix);
    canopiesTop.setMatrixAt(idx, dummy.matrix);

    const shade = 0.8 + rand() * 0.35;
    tintColor.setRGB(shade * 0.9, shade * 1.05, shade * 0.95);
    canopiesLow.setColorAt(idx, tintColor);
    canopiesTop.setColorAt(idx, tintColor);
  });
  trunks.computeBoundingSphere();
  canopiesLow.computeBoundingSphere();
  canopiesTop.computeBoundingSphere();
  root.add(trunks, canopiesLow, canopiesTop);

  // Scattered Crossed Alpha-Test Forest Fern / Grass Tufts
  const fernCoords: Array<{ x: number; z: number; s: number; rot: number }> = [];
  for (let i = 0; i < 140; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 7 + rand() * 72;
    const fx = Math.cos(angle) * dist;
    const fz = Math.sin(angle) * dist;
    if (Math.hypot(fx - CABIN_CENTER.x, fz - CABIN_CENTER.z) < 6.5) continue;
    if (Math.hypot(fx - TOWN_A.x, fz - TOWN_A.z) < 14) continue;
    if (Math.hypot(fx - TOWN_B.x, fz - TOWN_B.z) < 14) continue;
    if (Math.hypot(fx - TOWN_C.x, fz - TOWN_C.z) < 14) continue;
    fernCoords.push({ x: fx, z: fz, s: 0.75 + rand() * 0.65, rot: rand() * Math.PI });
  }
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

  const cliffGeo = trackGeo(new THREE.ConeGeometry(8, 18, 5));
  const cliffCount = 26;
  const cliffs = new THREE.InstancedMesh(cliffGeo, mats.stoneMat, cliffCount);
  for (let i = 0; i < cliffCount; i++) {
    const a = (i / cliffCount) * Math.PI * 2;
    const r = WORLD_RADIUS + 4;
    dummy.position.set(Math.cos(a) * r, 5.5, Math.sin(a) * r);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(1.3 + (i % 3) * 0.3, 0.9 + (i % 4) * 0.25, 1.3);
    dummy.updateMatrix();
    cliffs.setMatrixAt(i, dummy.matrix);
  }
  cliffs.computeBoundingSphere();
  root.add(cliffs);

  // 8. Three Modular 4-Block Towns (Clarabóia dos Cogumelos, Ponte do Espelho d'Água, Raiz Oca do Salgueiro)
  const { deliveryVisuals, npcGroups, shortcutMarkersGroup } = buildThreeTowns(
    root,
    mats,
    interactables,
    interactableTargets,
    ambientLights,
    trackGeo,
    trackMat,
    hitProxyMat,
    tagInteractable,
    textures
  );

  // 9. Dense Canopy Branch Arches (Forced Dragonfly Landing Zones)
  for (const zone of FLIGHT_HAZARD_ZONES) {
    if (!zone.id.startsWith('canopy-')) continue;
    const gy = groundHeightAt(zone.x, zone.z);
    const canopyGroup = new THREE.Group();
    canopyGroup.position.set(zone.x, gy, zone.z);

    for (const side of [-1, 1]) {
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.65, 5.2, 6)), mats.barkMat);
      trunk.position.set(side * 3.4, 2.5, 0);
      trunk.rotation.z = side * 0.24;
      canopyGroup.add(trunk);

      const branch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.5, 0.55)), mats.barkMat);
      branch.position.set(side * 1.4, 4.3, 0.4 * side);
      branch.rotation.z = side * -0.18;
      canopyGroup.add(branch);

      const leaves = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.1, 0)), mats.foliageMat);
      leaves.scale.set(1.3, 0.65, 1.3);
      leaves.position.set(side * 1.6, 5.1, 0);
      canopyGroup.add(leaves);
    }
    root.add(canopyGroup);
  }

  // 10. Névoa da Encruzilhada & Placas de Direção
  const mistMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x5c6ea6,
      transparent: true,
      opacity: 0.24,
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

  const signposts: CrossroadsSignpost[] = [];
  const signConfigs: Array<{ id: string; x: number; z: number; rotY: number; lines: string[] }> = [
    {
      id: 'sign-crossroads',
      x: -2.4,
      z: 30.2,
      rotY: 0.28,
      lines: ['<- CLARABOIA COGUM.', "-> ESPELHO D'AGUA", '^ RAIZ SALGUEIRO'],
    },
    {
      id: 'sign-west',
      x: -18.5,
      z: 34.0,
      rotY: -0.35,
      lines: ['<- CLARABOIA COGUM.', '-> ENCRUZILHADA'],
    },
    {
      id: 'sign-east',
      x: 20.5,
      z: 36.0,
      rotY: 0.42,
      lines: ["-> ESPELHO D'AGUA", '<- ENCRUZILHADA'],
    },
  ];

  for (const cfg of signConfigs) {
    const sy = groundHeightAt(cfg.x, cfg.z);
    const sg = new THREE.Group();
    sg.position.set(cfg.x, sy, cfg.z);
    sg.rotation.y = cfg.rotY;

    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.3, 0.18)), mats.barkMat);
    post.position.y = 1.15;
    sg.add(post);

    const signCanvas = document.createElement('canvas');
    signCanvas.width = 144;
    signCanvas.height = 84;
    const sCtx = signCanvas.getContext('2d')!;
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.minFilter = THREE.NearestFilter;
    signTex.magFilter = THREE.NearestFilter;
    signTex.generateMipmaps = false;
    signTex.colorSpace = THREE.SRGBColorSpace;
    textures.push(signTex);

    const signBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.65, 0.96, 0.1)),
      mats.makeMat(
        {
          map: signTex,
          emissive: 0x383229,
          emissiveMap: signTex,
          emissiveIntensity: 0.45,
        },
        { affineScale: 0.35 }
      )
    );
    signBoard.position.y = 1.88;
    sg.add(signBoard);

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
    const refreshSign = (fogActive: boolean, tick: number) => {
      const displayLines = fogActive
        ? cfg.lines.map((l, idx) => scrambleSignText(l, tick + idx))
        : cfg.lines;
      const key = `${fogActive ? '1' : '0'}:${displayLines.join('|')}`;
      if (key === lastRenderedKey) return;
      lastRenderedKey = key;

      sCtx.fillStyle = fogActive ? '#343045' : '#4f3824';
      sCtx.fillRect(0, 0, 144, 84);
      sCtx.strokeStyle = fogActive ? '#7f89c4' : '#2b1c10';
      sCtx.lineWidth = 4;
      sCtx.strokeRect(2, 2, 140, 80);

      sCtx.fillStyle = fogActive ? '#b3c4ff' : '#f0dfc0';
      sCtx.font = 'bold 10px monospace';
      displayLines.forEach((line, idx) => {
        sCtx.fillText(line.slice(0, 20), 8, 22 + idx * 22);
      });
      signTex.needsUpdate = true;
      info.label = fogActive ? 'Placa na Névoa (Embaralhada)' : 'Placa de Direção';
      info.hint = displayLines.join(' · ');
    };
    refreshSign(isInCrossroadsFog(cfg.x, cfg.z), 0);

    signposts.push({
      id: cfg.id,
      x: cfg.x,
      z: cfg.z,
      lines: cfg.lines,
      inFogZone: isInCrossroadsFog(cfg.x, cfg.z),
      interactable: info,
      refreshSign,
    });
  }

  // 11. Nocturnal First-Person Monsters (4 Distinct Archetypes)
  const monsters: NightMonsterVisual[] = [];
  const monsterConfigs: Array<{
    id: string;
    archetype: 'moss_statue' | 'dew_tracker' | 'thorn_runner' | 'magpie_fairy';
    x: number;
    z: number;
  }> = [
    // First wave (active even early in Anoitecer)
    { id: 'ms-1', archetype: 'moss_statue', x: -13, z: 26 },
    { id: 'dt-1', archetype: 'dew_tracker', x: 5, z: 43 },
    { id: 'tr-1', archetype: 'thorn_runner', x: -23, z: 49 },
    { id: 'mf-1', archetype: 'magpie_fairy', x: -8, z: 22 },
    // Mid-night escalation
    { id: 'ms-2', archetype: 'moss_statue', x: 16, z: 29 },
    { id: 'dt-2', archetype: 'dew_tracker', x: -28, z: 40 },
    { id: 'tr-2', archetype: 'thorn_runner', x: 25, z: 54 },
    // Late-night & Madrugada escalation
    { id: 'ms-3', archetype: 'moss_statue', x: -5, z: 55 },
    { id: 'dt-3', archetype: 'dew_tracker', x: 30, z: 44 },
    { id: 'mf-2', archetype: 'magpie_fairy', x: 11, z: 34 },
  ];

  const statueBodyGeo = trackGeo(new THREE.BoxGeometry(0.95, 2.25, 0.85));
  const statueHeadGeo = trackGeo(new THREE.DodecahedronGeometry(0.46, 0));
  const statueArmGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.95, 0.24));
  const monsterEyeGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.08, 0.1));
  const dewBodyGeo = trackGeo(new THREE.OctahedronGeometry(0.55, 0));
  const thornBodyGeo = trackGeo(new THREE.DodecahedronGeometry(0.62, 0));
  const thornSpikeGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.65, 4));
  const fairyBodyGeo = trackGeo(new THREE.OctahedronGeometry(0.22, 0));
  const fairyWingGeo = trackGeo(new THREE.PlaneGeometry(0.52, 0.22));
  fairyWingGeo.translate(0.26, 0, 0);

  monsterConfigs.forEach((cfg, idx) => {
    const g = new THREE.Group();
    const wingMeshes: THREE.Mesh[] = [];
    let coreMesh: THREE.Mesh;
    let coreMat: THREE.MeshLambertMaterial;

    if (cfg.archetype === 'moss_statue') {
      coreMat = mats.makeMat({
        color: 0x7effb2,
        emissive: 0x32b86d,
        emissiveIntensity: 1.5,
      });
      const torso = new THREE.Mesh(statueBodyGeo, mats.mossStatueMat);
      torso.position.y = 1.12;
      const head = new THREE.Mesh(statueHeadGeo, mats.mossStatueMat);
      head.position.y = 2.45;
      const armL = new THREE.Mesh(statueArmGeo, mats.mossStatueMat);
      armL.position.set(-0.62, 1.45, 0.35);
      armL.rotation.x = -0.9;
      const armR = new THREE.Mesh(statueArmGeo, mats.mossStatueMat);
      armR.position.set(0.62, 1.45, 0.35);
      armR.rotation.x = -0.9;
      coreMesh = new THREE.Mesh(monsterEyeGeo, coreMat);
      coreMesh.position.set(-0.16, 2.48, 0.42);
      const eyeR = new THREE.Mesh(monsterEyeGeo, coreMat);
      eyeR.position.set(0.16, 2.48, 0.42);
      g.add(torso, head, armL, armR, coreMesh, eyeR);
    } else if (cfg.archetype === 'dew_tracker') {
      coreMat = mats.makeMat({
        color: 0x62f2eb,
        emissive: 0x22a3ad,
        emissiveIntensity: 1.45,
      });
      const body = new THREE.Mesh(dewBodyGeo, mats.dewTrackerMat);
      body.scale.set(0.95, 1.65, 0.95);
      body.position.y = 1.25;
      coreMesh = new THREE.Mesh(monsterEyeGeo, coreMat);
      coreMesh.position.set(0, 1.75, 0.45);
      const antL = new THREE.Mesh(thornSpikeGeo, coreMat);
      antL.position.set(-0.28, 2.15, 0.1);
      antL.rotation.z = 0.35;
      const antR = new THREE.Mesh(thornSpikeGeo, coreMat);
      antR.position.set(0.28, 2.15, 0.1);
      antR.rotation.z = -0.35;
      g.add(body, coreMesh, antL, antR);
    } else if (cfg.archetype === 'thorn_runner') {
      coreMat = mats.makeMat({
        color: 0xff5468,
        emissive: 0xd92647,
        emissiveIntensity: 1.45,
      });
      const body = new THREE.Mesh(thornBodyGeo, mats.thornRunnerMat);
      body.scale.set(1.15, 0.85, 1.45);
      body.position.y = 1.1;
      coreMesh = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.28, 0)), coreMat);
      coreMesh.position.set(0, 1.15, 0.52);
      g.add(body, coreMesh);
      for (const sx of [-0.45, 0, 0.45]) {
        const spike = new THREE.Mesh(thornSpikeGeo, mats.thornRunnerMat);
        spike.position.set(sx, 1.68, -0.1);
        spike.rotation.x = -0.35;
        g.add(spike);
      }
    } else {
      // magpie_fairy
      coreMat = mats.makeMat({
        color: 0xc973ff,
        emissive: 0x8d35db,
        emissiveIntensity: 1.7,
      });
      coreMesh = new THREE.Mesh(fairyBodyGeo, coreMat);
      const hood = new THREE.Mesh(fairyBodyGeo, mats.magpieFairyMat);
      hood.position.set(0, 0.12, -0.04);
      const wL = new THREE.Mesh(fairyWingGeo, coreMat);
      wL.scale.x = -1;
      const wR = new THREE.Mesh(fairyWingGeo, coreMat);
      g.add(coreMesh, hood, wL, wR);
      wingMeshes.push(wL, wR);
    }

    const gy = groundHeightAt(cfg.x, cfg.z);
    g.position.set(cfg.x, gy, cfg.z);
    g.visible = false;
    root.add(g);

    monsters.push({
      sim: {
        id: cfg.id,
        archetype: cfg.archetype,
        homeX: cfg.x,
        homeZ: cfg.z,
        x: cfg.x,
        z: cfg.z,
        yaw: 0,
        state: 'idle',
        timer: 0,
        cooldown: 0,
        stillTimer: 0,
        stealProgress: 0,
        chargeVx: 0,
        chargeVz: 0,
      },
      group: g,
      coreMesh,
      coreMat,
      wingMeshes,
      phase: idx * 0.9,
    });
  });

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

  return {
    root,
    interactables,
    interactableTargets,
    plantBeds,
    wildPlants,
    wateringCanProp,
    critters,
    deliveryVisuals,
    npcGroups,
    shortcutMarkersGroup,
    dragonflyGroup,
    dragonflyWings,
    dragonflyRestPos,
    monsters,
    signposts,
    crossroadsMistMesh,
    cauldronBrew,
    oilLevelMesh,
    starsPoints,
    ambientLights,
    chimneySmokeOrigin: new THREE.Vector3(CABIN_CENTER.x - 2.3, baseY + 6.2, CABIN_CENTER.z - 2.1),
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      extraMaterials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
