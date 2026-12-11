import * as THREE from 'three';
import {
  BESTIARY_PAGE_CANVAS_HEIGHT,
  BESTIARY_PAGE_CANVAS_WIDTH,
  drawBestiaryCoverCanvas,
  drawBestiarySpreadPages,
  ensureBestiaryPixelFontLoaded,
  renderPolaroidDevelopCanvas,
  resolveIndexCategoryClick,
  type BestiaryEntryId,
} from './bestiary';
import { drawPixelSprite, INGREDIENT_SPRITES } from './ingredientSprites';
import { createPotionModelKit } from './potionModels';
import {
  applyPs1Shader,
  createPs1Uniforms,
  type Ps1Uniforms,
} from './ps1Materials';
import type { BestiarySpreadScreenBounds, IngredientId, PotionId } from './types';

export interface StudyPickupChoreographyPose {
  stage: 1 | 2 | 3 | 4;
  elapsedSec: number;
  bookVisible: boolean;
  bookPos: [number, number, number];
  bookRot: [number, number, number];
  camVisible: boolean;
  camPos: [number, number, number];
  camRot: [number, number, number];
  strapScale: [number, number, number];
  strapRotX: number;
}

export function evaluateStudyPickupChoreography(
  progress: number,
  totalDurationSec = 1.6
): StudyPickupChoreographyPose {
  const p = Math.max(0, Math.min(1, progress));
  const elapsedSec = p * totalDurationSec;
  const smooth = (t: number) => {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  };
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

  // Book slides from desk into lower-left backpack during 0.0s .. 0.56s
  const bookDoneT = Math.min(1, elapsedSec / 0.56);
  const bookSu = smooth(bookDoneT);
  const bookVisible = elapsedSec < 0.58;
  const bookPos: [number, number, number] = [
    lerp(-0.14, -0.35, bookSu),
    lerp(-0.18, -0.54, bookSu) + Math.sin(bookSu * Math.PI) * 0.055,
    lerp(-0.46, -0.34, bookSu),
  ];
  const bookRot: [number, number, number] = [
    0.26 + bookSu * 0.48,
    -0.28 - bookSu * 0.52,
    bookSu * 0.34,
  ];

  // Camera + overhead strap 4 stages across 1.6s:
  // Stage 1 (0.0s - 0.4s): lifts from desk to center FPP, turned facing away (-Z lens), strap arch visible overhead
  // Stage 2 (0.4s - 1.0s): rises over top of head/camera so open strap passes overhead
  // Stage 3 (1.0s - 1.5s): descends smoothly toward chest with gentle pendulum swing
  // Stage 4 (1.5s - 1.6s): settles onto chest below FOV
  let stage: 1 | 2 | 3 | 4 = 1;
  let camPos: [number, number, number] = [0, -0.02, -0.42];
  let camRot: [number, number, number] = [0.06, 0.04, 0];
  let strapScale: [number, number, number] = [0.76, 1.18, 1.0];
  let strapRotX = 0.24;

  if (elapsedSec < 0.4) {
    stage = 1;
    const su = smooth(elapsedSec / 0.4);
    camPos = [
      lerp(0.08, 0.0, su),
      lerp(-0.34, -0.02, su),
      lerp(-0.48, -0.42, su),
    ];
    camRot = [
      lerp(-0.18, 0.06, su),
      lerp(-0.22, 0.04, su),
      lerp(-0.08, 0.0, su),
    ];
    strapScale = [lerp(0.68, 0.8, su), lerp(0.95, 1.24, su), 1.0];
    strapRotX = lerp(0.12, 0.28, su);
  } else if (elapsedSec < 1.0) {
    stage = 2;
    const u = (elapsedSec - 0.4) / 0.6;
    const su = smooth(u);
    const crownBump = Math.sin(su * Math.PI) * 0.06;
    camPos = [
      0.0,
      lerp(-0.02, 0.22, su) + crownBump,
      lerp(-0.42, -0.18, su),
    ];
    camRot = [
      lerp(0.06, 0.56, su),
      lerp(0.04, 0.0, su),
      Math.sin(u * Math.PI) * 0.04,
    ];
    strapScale = [lerp(0.8, 1.02, su), lerp(1.24, 1.42, su), lerp(1.0, 1.22, su)];
    strapRotX = lerp(0.28, 0.46, su);
  } else if (elapsedSec < 1.5) {
    stage = 3;
    const u = (elapsedSec - 1.0) / 0.5;
    const su = smooth(u);
    const pendulum = Math.sin(u * Math.PI * 2.2) * (1 - 0.35 * u);
    camPos = [
      pendulum * 0.026,
      lerp(0.22, -0.54, su),
      lerp(-0.18, -0.28, su),
    ];
    camRot = [
      lerp(0.56, -0.58, su),
      pendulum * 0.08,
      pendulum * 0.14,
    ];
    strapScale = [lerp(1.02, 0.82, su), lerp(1.42, 1.15, su), lerp(1.22, 1.0, su)];
    strapRotX = lerp(0.46, 0.08, su);
  } else {
    stage = 4;
    const u = (elapsedSec - 1.5) / 0.1;
    const su = smooth(u);
    const tailSwing = Math.sin((1 + u * 0.3) * Math.PI * 2.2) * 0.65 * (1 - su);
    camPos = [
      tailSwing * 0.02,
      lerp(-0.54, -0.66, su),
      lerp(-0.28, -0.29, su),
    ];
    camRot = [
      lerp(-0.58, -0.7, su),
      tailSwing * 0.04,
      tailSwing * 0.08,
    ];
    strapScale = [0.82, 1.15, 1.0];
    strapRotX = lerp(0.08, 0.0, su);
  }

  return {
    stage,
    elapsedSec,
    bookVisible,
    bookPos,
    bookRot,
    camVisible: true,
    camPos,
    camRot,
    strapScale,
    strapRotX,
  };
}

export type BestiaryRayHit =
  | { kind: 'cover' }
  | { kind: 'left_page' }
  | { kind: 'right_page' }
  | { kind: 'index_row'; spread: number };

export interface ViewmodelRig {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  uniforms: Ps1Uniforms;
  parcelBoxGroup: THREE.Group;
  potionGroup: THREE.Group;
  emptyFlaskGroup: THREE.Group;
  ingredientGroup: THREE.Group;
  wateringCanGroup: THREE.Group;
  bestiaryGroup: THREE.Group;
  polaroidCamGroup: THREE.Group;
  studyPickupGroup: THREE.Group;
  raincoatGroup: THREE.Group;
  updateParcelBoxTexture: (townName: string, potionName: string, reinforced?: boolean) => void;
  setPolaroidCapturedImage: (source: CanvasImageSource | null) => void;
  refreshBestiarySpread: (
    spread: number,
    discoveredIds: ReadonlyArray<string>,
    photoImages: Partial<Record<BestiaryEntryId, CanvasImageSource>>
  ) => void;
  raycastBestiaryClick: (
    ndcX: number,
    ndcY: number,
    spread: number,
    discoveredIds: ReadonlyArray<string>,
    isBookOpen: boolean
  ) => BestiaryRayHit | null;
  getBestiaryOpenPageBounds: () => BestiarySpreadScreenBounds | null;
  update: (
    elapsed: number,
    walkDistance: number,
    speed: number,
    isMounted: boolean,
    headBobEnabled: boolean,
    isCarryingBox: boolean,
    equippedPotionId: PotionId | null,
    holdingEmptyFlask: boolean,
    equippedIngredientId: IngredientId | null,
    holdingWateringCan: boolean,
    wateringPourProgress: number,
    ps1JitterEnabled: boolean,
    wearingRaincoat?: boolean,
    strafe?: number,
    sneezeProgress?: number,
    holdingBestiary?: boolean,
    bestiaryOpenProgress?: number,
    bestiaryFlipProgress?: number,
    bestiaryFlipDirection?: number,
    polaroidDevelopProgress?: number,
    studyPickupProgress?: number
  ) => void;
  dispose: () => void;
}

function makeCratePixelTex(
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

/**
 * Viewmodel rig for held items (Caixa Embalada, Poções, Frasco Vazio, Ingredientes e Regador),
 * with zero hands or arms drawn.
 */
export function createViewmodelRig(): ViewmodelRig {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.05, 10);

  const uniforms = createPs1Uniforms();
  uniforms.uHemiViewDir.value.set(0, 1, 0);
  uniforms.uHemiSkyColor.value.setHex(0x6d84c4);
  uniforms.uHemiGroundColor.value.setHex(0x263830);
  uniforms.uHemiIntensity.value = 1.05;
  uniforms.uSunViewDir.value.set(0.25, 0.75, 0.6).normalize();
  uniforms.uSunColor.value.setHex(0xdbe4ff);
  uniforms.uSunIntensity.value = 0.72;
  // Waist-height warm lantern light below camera illuminates held items subtly
  uniforms.uLanternViewPos.value.set(0.18, -0.62, -0.35);
  uniforms.uLanternColor.value.setHex(0xffa64d);
  uniforms.uLanternIntensity.value = 1.65;
  uniforms.uLanternRadius.value = 4.2;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = (
    params: THREE.MeshLambertMaterialParameters,
    affineScale = 0.65,
    snapScale = 0.7
  ): THREE.MeshLambertMaterial => {
    const m = applyPs1Shader(new THREE.MeshLambertMaterial(params), uniforms, {
      affineScale,
      snapScale,
    });
    materials.push(m);
    return m;
  };

  const parcelCanvas = document.createElement('canvas');
  parcelCanvas.width = 96;
  parcelCanvas.height = 64;
  const parcelCtx = parcelCanvas.getContext('2d')!;
  const parcelLabelTex = new THREE.CanvasTexture(parcelCanvas);
  parcelLabelTex.minFilter = THREE.NearestFilter;
  parcelLabelTex.magFilter = THREE.NearestFilter;
  parcelLabelTex.generateMipmaps = false;
  parcelLabelTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(parcelLabelTex);

  const parcelCrateTex = makeCratePixelTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const plank = y % 8 === 0 || x === 0 || x === s - 1;
        ctx.fillStyle = plank ? '#6e4728' : (x + y) % 5 === 0 ? '#bd8750' : '#9c6b3b';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  textures.push(parcelCrateTex);

  const parcelBoxGroup = new THREE.Group();
  parcelBoxGroup.position.set(0, -0.27, -0.48);
  parcelBoxGroup.rotation.set(-0.22, 0.28, -0.03);
  parcelBoxGroup.visible = false;

  const crateMat = trackMat({ color: 0xffffff, map: parcelCrateTex });
  const crateMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.16, 0.22)), crateMat);
  parcelBoxGroup.add(crateMesh);

  const strawMat = trackMat({ color: 0xe3c26b });
  const strawRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.228, 0.025, 0.228)), strawMat);
  strawRim.position.y = 0.045;
  parcelBoxGroup.add(strawRim);

  const twineMat = trackMat({ color: 0x5c3e26 });
  const twineX = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.232, 0.168, 0.028)), twineMat);
  const twineZ = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.168, 0.232)), twineMat);
  parcelBoxGroup.add(twineX, twineZ);

  const parcelLabelMat = trackMat(
    {
      map: parcelLabelTex,
      emissive: 0x614e35,
      emissiveMap: parcelLabelTex,
      emissiveIntensity: 0.58,
    },
    0.35
  );
  const labelTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.012, 0.11)), parcelLabelMat);
  labelTop.position.set(0, 0.086, 0.01);
  const labelFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.1, 0.012)), parcelLabelMat);
  labelFront.position.set(0, 0.005, 0.116);
  parcelBoxGroup.add(labelTop, labelFront);

  const waxMat = trackMat({
    color: 0xc92c3e,
    emissive: 0x7a1220,
    emissiveIntensity: 0.55,
  });
  const waxSeal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.016, 6)), waxMat);
  waxSeal.position.set(0.045, 0.092, -0.045);
  parcelBoxGroup.add(waxSeal);

  scene.add(parcelBoxGroup);

  // Floating equipped potion bottle in the lower-left corner (no hand/arm drawn)
  const potionKit = createPotionModelKit(uniforms, { affineScale: 0.45, snapScale: 0.65 });
  const potionGroup = new THREE.Group();
  potionGroup.position.set(-0.25, -0.23, -0.44);
  potionGroup.visible = false;

  const potionMeshes: Record<PotionId, THREE.Group> = {
    elixir_orvalho: potionKit.createBottleMesh('elixir_orvalho', { scale: 0.96 }).group,
    tonico_nevoa: potionKit.createBottleMesh('tonico_nevoa', { scale: 0.96 }).group,
    essencia_cinzas: potionKit.createBottleMesh('essencia_cinzas', { scale: 0.96 }).group,
  };
  for (const pid of ['elixir_orvalho', 'tonico_nevoa', 'essencia_cinzas'] as PotionId[]) {
    potionMeshes[pid].visible = false;
    potionGroup.add(potionMeshes[pid]);
  }
  scene.add(potionGroup);

  // Floating empty glass flask in the lower-left corner (no hand/arm drawn)
  const emptyFlaskGroup = potionKit.createEmptyFlaskMesh({ scale: 0.96 }).group;
  emptyFlaskGroup.position.set(-0.25, -0.24, -0.44);
  emptyFlaskGroup.visible = false;
  scene.add(emptyFlaskGroup);

  // Floating equipped ingredient pixel-art sprite in the lower-left corner (no hand/arm drawn)
  const ingredientGroup = new THREE.Group();
  ingredientGroup.position.set(-0.25, -0.24, -0.44);
  ingredientGroup.visible = false;
  const ingredientPlaneGeo = trackGeo(new THREE.PlaneGeometry(0.19, 0.19));
  const ALL_INGREDIENT_IDS: IngredientId[] = [
    'flor_orvalho',
    'cogumelo_vidro',
    'folha_cinza',
    'oleo_luminoso',
    'resina',
    'esporo_dourado',
    'lagrima_espelho',
    'seiva_salgueiro',
  ];
  const ingredientMeshes = {} as Record<IngredientId, THREE.Mesh>;
  for (const id of ALL_INGREDIENT_IDS) {
    const cv = document.createElement('canvas');
    cv.width = 16;
    cv.height = 16;
    const ctx = cv.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 16, 16);
    drawPixelSprite(ctx, INGREDIENT_SPRITES[id], 0, 0, 1);
    const tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    textures.push(tex);
    const mat = applyPs1Shader(
      new THREE.MeshLambertMaterial({
        map: tex,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
        emissive: 0x3b352a,
        emissiveMap: tex,
        emissiveIntensity: 0.45,
      }),
      uniforms,
      { affineScale: 0.35, snapScale: 0.65 }
    );
    materials.push(mat);
    const mesh = new THREE.Mesh(ingredientPlaneGeo, mat);
    mesh.visible = false;
    ingredientGroup.add(mesh);
    ingredientMeshes[id] = mesh;
  }
  scene.add(ingredientGroup);

  // Floating rustic PS1 watering can in the lower-left corner (no hand/arm drawn)
  const canTinTex = makeCratePixelTex(16, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const seam = y === 0 || y === s - 1 || y === 8;
        ctx.fillStyle = seam ? '#4e6975' : (x + y) % 4 === 0 ? '#86a6b5' : '#6c8d9c';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  textures.push(canTinTex);

  const canBrassTex = makeCratePixelTex(16, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        ctx.fillStyle = (x + y) % 3 === 0 ? '#dfb868' : '#b7893a';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  textures.push(canBrassTex);

  const wateringCanGroup = new THREE.Group();
  wateringCanGroup.position.set(-0.27, -0.24, -0.46);
  wateringCanGroup.visible = false;

  const canTinMat = trackMat(
    {
      color: 0xffffff,
      map: canTinTex,
      emissive: 0x1b272e,
      emissiveIntensity: 0.32,
    },
    0.45,
    0.65
  );
  const canDarkWaterMat = trackMat(
    {
      color: 0x2c6380,
      emissive: 0x102838,
      emissiveIntensity: 0.4,
    },
    0.45,
    0.65
  );
  const canBrassMat = trackMat(
    {
      color: 0xffffff,
      map: canBrassTex,
      emissive: 0x3b2a10,
      emissiveIntensity: 0.35,
    },
    0.45,
    0.65
  );

  const canBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.084, 0.098, 0.165, 8)), canTinMat);
  wateringCanGroup.add(canBody);

  const canRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.089, 0.089, 0.015, 8)), canTinMat);
  canRim.position.y = 0.082;
  wateringCanGroup.add(canRim);

  const canWaterSurface = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.008, 8)),
    canDarkWaterMat
  );
  canWaterSurface.position.y = 0.081;
  wateringCanGroup.add(canWaterSurface);

  const canHandle = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.068, 0.012, 4, 8, Math.PI)),
    canTinMat
  );
  canHandle.position.set(-0.01, 0.084, 0);
  canHandle.rotation.y = 0.18;
  wateringCanGroup.add(canHandle);

  const spoutGroup = new THREE.Group();
  spoutGroup.position.set(0.074, -0.02, -0.01);
  spoutGroup.rotation.set(0, 0.34, -0.88);

  const canSpout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.029, 0.155, 6)), canTinMat);
  canSpout.position.y = 0.077;
  spoutGroup.add(canSpout);

  const canRose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.036, 0.038, 6)), canBrassMat);
  canRose.position.y = 0.16;
  canRose.rotation.z = Math.PI;
  spoutGroup.add(canRose);

  const roseOrigin = new THREE.Object3D();
  roseOrigin.position.set(0, 0.182, 0);
  spoutGroup.add(roseOrigin);

  wateringCanGroup.add(spoutGroup);
  scene.add(wateringCanGroup);

  // Blue pixelated water droplets emitted from the watering can spout during pouring
  const DROPLET_COUNT = 28;
  const dropletPositions = new Float32Array(DROPLET_COUNT * 3);
  const dropletVel = new Float32Array(DROPLET_COUNT * 3);
  const dropletAge = new Float32Array(DROPLET_COUNT);
  const dropletMaxAge = new Float32Array(DROPLET_COUNT);
  for (let i = 0; i < DROPLET_COUNT; i++) {
    dropletPositions[i * 3 + 1] = -99;
    dropletAge[i] = 99;
    dropletMaxAge[i] = 0.4;
  }

  const dropletTex = makeCratePixelTex(4, (ctx) => {
    ctx.clearRect(0, 0, 4, 4);
    ctx.fillStyle = '#4ab8f5';
    ctx.fillRect(0, 1, 4, 2);
    ctx.fillRect(1, 0, 2, 4);
    ctx.fillStyle = '#b8f3ff';
    ctx.fillRect(1, 1, 2, 2);
  });
  dropletTex.wrapS = THREE.ClampToEdgeWrapping;
  dropletTex.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(dropletTex);

  const dropletGeo = trackGeo(new THREE.BufferGeometry());
  dropletGeo.setAttribute('position', new THREE.BufferAttribute(dropletPositions, 3));
  const dropletMat = new THREE.PointsMaterial({
    size: 0.036,
    map: dropletTex,
    transparent: true,
    alphaTest: 0.35,
    depthWrite: false,
    sizeAttenuation: true,
    color: 0xffffff,
  });
  materials.push(dropletMat);

  const dropletPoints = new THREE.Points(dropletGeo, dropletMat);
  dropletPoints.frustumCulled = false;
  dropletPoints.visible = false;
  scene.add(dropletPoints);

  // Subtle first-person yellow raincoat shoulder/lapel edges when worn
  const raincoatTex = makeCratePixelTex(16, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const seam = x === 0 || x === s - 1 || y === s - 2;
        ctx.fillStyle = seam ? '#c98812' : (x + y) % 5 === 0 ? '#ffe359' : '#f2c12e';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  textures.push(raincoatTex);

  const raincoatMat = trackMat(
    {
      color: 0xffffff,
      map: raincoatTex,
      emissive: 0x3f2e08,
      emissiveIntensity: 0.38,
    },
    0.4,
    0.6
  );
  const raincoatTrimMat = trackMat(
    {
      color: 0xb87614,
      emissive: 0x2a1a04,
      emissiveIntensity: 0.25,
    },
    0.4,
    0.6
  );

  const raincoatGroup = new THREE.Group();
  raincoatGroup.visible = false;

  const leftLapel = new THREE.Group();
  leftLapel.position.set(-0.34, -0.34, -0.3);
  leftLapel.rotation.set(0.18, 0.42, -0.22);
  const leftCoatMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.22, 0.08)), raincoatMat);
  const leftTrimMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.22, 0.09)), raincoatTrimMat);
  leftTrimMesh.position.x = 0.07;
  leftLapel.add(leftCoatMesh, leftTrimMesh);

  const rightLapel = new THREE.Group();
  rightLapel.position.set(0.34, -0.34, -0.3);
  rightLapel.rotation.set(0.18, -0.42, 0.22);
  const rightCoatMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.22, 0.08)), raincoatMat);
  const rightTrimMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.22, 0.09)), raincoatTrimMat);
  rightTrimMesh.position.x = -0.07;
  rightLapel.add(rightCoatMesh, rightTrimMesh);

  raincoatGroup.add(leftLapel, rightLapel);
  scene.add(raincoatGroup);

  // =========================================================================
  // STUDY KIT PICKUP ANIMATION (Book -> Backpack + Camera Strap Over Head)
  // =========================================================================
  const studyPickupGroup = new THREE.Group();
  studyPickupGroup.visible = false;

  const pickupBookGroup = new THREE.Group();
  const pickupLeatherMat = trackMat({ color: 0x452816, emissive: 0x1a0c04, emissiveIntensity: 0.35 });
  const pickupPaperMat = trackMat({ color: 0xead9b7, emissive: 0x261f14, emissiveIntensity: 0.25 });
  const pickupBrassMat = trackMat({ color: 0xb7893a, emissive: 0x3b2a10, emissiveIntensity: 0.35 });
  const pbCoverA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.01, 0.18)), pickupLeatherMat);
  pbCoverA.position.y = -0.016;
  const pbPages = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.024, 0.17)), pickupPaperMat);
  const pbCoverB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.01, 0.18)), pickupLeatherMat);
  pbCoverB.position.y = 0.016;
  const pbClasp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.008, 0.055)), pickupBrassMat);
  pbClasp.position.y = 0.022;
  pickupBookGroup.add(pbCoverA, pbPages, pbCoverB, pbClasp);
  studyPickupGroup.add(pickupBookGroup);

  const pickupCamGroup = new THREE.Group();
  const camShellMat = trackMat({ color: 0xebe2cf, emissive: 0x262118, emissiveIntensity: 0.32 });
  const camDarkMat = trackMat({ color: 0x222026, emissive: 0x0a090d, emissiveIntensity: 0.25 });
  const camGlassMat = trackMat({ color: 0x5ca4c9, emissive: 0x1f4b66, emissiveIntensity: 0.5 });
  const camRedMat = trackMat({ color: 0xd93829, emissive: 0x4a0f0a, emissiveIntensity: 0.45 });
  const camStrapMat = trackMat({ color: 0x5e3c24, emissive: 0x1a0e07, emissiveIntensity: 0.28 });

  // Built with front lens pointing AWAY (-Z) and rear viewfinder facing the player (+Z)
  const pcTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.085, 0.12)), camShellMat);
  pcTop.position.y = 0.038;
  const pcBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.155, 0.028, 0.14)), camDarkMat);
  pcBase.position.set(0, -0.014, -0.008);
  const pcLens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.034, 0.035, 8)), camDarkMat);
  pcLens.rotation.x = Math.PI / 2;
  pcLens.position.set(0, 0.038, -0.066);
  const pcGlass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 8)), camGlassMat);
  pcGlass.rotation.x = Math.PI / 2;
  pcGlass.position.set(0, 0.038, -0.082);
  const pcViewfinder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.044, 0.036, 0.058)), camDarkMat);
  pcViewfinder.position.set(-0.044, 0.09, 0.024);
  const pcEyepiece = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.022, 0.012)), camGlassMat);
  pcEyepiece.position.set(-0.044, 0.09, 0.054);
  const pcRearLatch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.042, 0.018, 0.012)), camRedMat);
  pcRearLatch.position.set(0.042, 0.042, 0.062);

  const pcStrapLugL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.014, 0.018, 0.018)), camDarkMat);
  pcStrapLugL.position.set(-0.08, 0.052, 0.008);
  const pcStrapLugR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.014, 0.018, 0.018)), camDarkMat);
  pcStrapLugR.position.set(0.08, 0.052, 0.008);

  const pickupStrapGroup = new THREE.Group();
  pickupStrapGroup.position.set(0, 0.052, 0.008);
  const pcStrapLoop = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.132, 0.011, 5, 18, Math.PI * 1.12)),
    camStrapMat
  );
  pcStrapLoop.rotation.z = -Math.PI * 0.06;
  pickupStrapGroup.add(pcStrapLoop);

  pickupCamGroup.add(
    pcTop,
    pcBase,
    pcLens,
    pcGlass,
    pcViewfinder,
    pcEyepiece,
    pcRearLatch,
    pcStrapLugL,
    pcStrapLugR,
    pickupStrapGroup
  );
  studyPickupGroup.add(pickupCamGroup);
  scene.add(studyPickupGroup);

  // =========================================================================
  // 3D POLAROID CAMERA IN HAND (FILM EJECTION & GRADUAL DEVELOPING)
  // =========================================================================
  const polaroidCamGroup = new THREE.Group();
  polaroidCamGroup.visible = false;

  const pBodyTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.095, 0.135)), camShellMat);
  pBodyTop.position.set(0, 0.042, 0);
  const pBodyBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.186, 0.034, 0.155)), camDarkMat);
  pBodyBase.position.set(0, -0.018, 0.012);
  const pViewfinder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.046, 0.042, 0.075)), camDarkMat);
  pViewfinder.position.set(-0.046, 0.098, -0.012);
  const pLensBarrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.04, 0.042, 8)), camDarkMat);
  pLensBarrel.rotation.x = Math.PI / 2;
  pLensBarrel.position.set(0.004, 0.042, 0.072);
  const pLensGlass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 8)), camGlassMat);
  pLensGlass.rotation.x = Math.PI / 2;
  pLensGlass.position.set(0.004, 0.042, 0.09);
  const pShutterBtn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 6)), camRedMat);
  pShutterBtn.rotation.x = Math.PI / 2;
  pShutterBtn.position.set(0.062, 0.062, 0.07);

  // Classic rainbow stripe accent on front face
  const stripeColors = [0xd94b3b, 0xe89c31, 0x57a65c, 0x467ec4];
  stripeColors.forEach((col, i) => {
    const sm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.008, 0.045, 0.01)),
      trackMat({ color: col, emissive: col, emissiveIntensity: 0.25 })
    );
    sm.position.set(-0.012 + i * 0.009, 0.008, 0.07);
    polaroidCamGroup.add(sm);
  });

  // Photo ejection slot + developing Polaroid card
  const polaroidCardCanvas = document.createElement('canvas');
  polaroidCardCanvas.width = 136;
  polaroidCardCanvas.height = 160;
  const polaroidCardTex = new THREE.CanvasTexture(polaroidCardCanvas);
  polaroidCardTex.minFilter = THREE.NearestFilter;
  polaroidCardTex.magFilter = THREE.NearestFilter;
  polaroidCardTex.generateMipmaps = false;
  polaroidCardTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(polaroidCardTex);

  const polaroidCardMat = new THREE.MeshBasicMaterial({
    map: polaroidCardTex,
    side: THREE.DoubleSide,
  });
  materials.push(polaroidCardMat);
  const polaroidCardMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.132, 0.155)), polaroidCardMat);
  polaroidCardMesh.position.set(0, -0.015, 0.095);
  polaroidCardMesh.rotation.x = -0.38;

  polaroidCamGroup.add(
    pBodyTop,
    pBodyBase,
    pViewfinder,
    pLensBarrel,
    pLensGlass,
    pShutterBtn,
    polaroidCardMesh
  );
  scene.add(polaroidCamGroup);

  let lastPolaroidCapturedImage: CanvasImageSource | null = null;
  let lastPolaroidRevealDrawn = -1;
  renderPolaroidDevelopCanvas(polaroidCardCanvas, null, 0);
  polaroidCardTex.needsUpdate = true;

  const setPolaroidCapturedImage = (source: CanvasImageSource | null) => {
    lastPolaroidCapturedImage = source;
    lastPolaroidRevealDrawn = -1;
    renderPolaroidDevelopCanvas(polaroidCardCanvas, source, 0.02);
    polaroidCardTex.needsUpdate = true;
  };

  // =========================================================================
  // 3D READABLE BESTIARY BOOK IN LEFT HAND (HINGED COVER + FLIPPING PAGES)
  // =========================================================================
  const bestiaryGroup = new THREE.Group();
  bestiaryGroup.visible = false;

  const bookSpineGroup = new THREE.Group();
  bestiaryGroup.add(bookSpineGroup);

  const coverCanvas = document.createElement('canvas');
  coverCanvas.width = BESTIARY_PAGE_CANVAS_WIDTH;
  coverCanvas.height = BESTIARY_PAGE_CANVAS_HEIGHT;
  drawBestiaryCoverCanvas(coverCanvas);
  const coverTex = new THREE.CanvasTexture(coverCanvas);
  coverTex.minFilter = THREE.NearestFilter;
  coverTex.magFilter = THREE.NearestFilter;
  coverTex.generateMipmaps = false;
  coverTex.colorSpace = THREE.SRGBColorSpace;
  coverTex.needsUpdate = true;
  textures.push(coverTex);

  const leftPageCanvas = document.createElement('canvas');
  leftPageCanvas.width = BESTIARY_PAGE_CANVAS_WIDTH;
  leftPageCanvas.height = BESTIARY_PAGE_CANVAS_HEIGHT;
  const leftPageTex = new THREE.CanvasTexture(leftPageCanvas);
  leftPageTex.minFilter = THREE.NearestFilter;
  leftPageTex.magFilter = THREE.NearestFilter;
  leftPageTex.generateMipmaps = false;
  leftPageTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(leftPageTex);

  const rightPageCanvas = document.createElement('canvas');
  rightPageCanvas.width = BESTIARY_PAGE_CANVAS_WIDTH;
  rightPageCanvas.height = BESTIARY_PAGE_CANVAS_HEIGHT;
  const rightPageTex = new THREE.CanvasTexture(rightPageCanvas);
  rightPageTex.minFilter = THREE.NearestFilter;
  rightPageTex.magFilter = THREE.NearestFilter;
  rightPageTex.generateMipmaps = false;
  rightPageTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(rightPageTex);

  const coverFaceMat = new THREE.MeshBasicMaterial({ map: coverTex });
  const leftPageMat = new THREE.MeshBasicMaterial({ map: leftPageTex });
  const rightPageMat = new THREE.MeshBasicMaterial({ map: rightPageTex });
  const bookEdgeLeatherMat = new THREE.MeshBasicMaterial({ color: 0x3b2213 });
  const bookEdgePaperMat = new THREE.MeshBasicMaterial({ color: 0xdfd0ae });
  const flipSheetMat = new THREE.MeshBasicMaterial({ color: 0xead9b7, side: THREE.DoubleSide });
  materials.push(coverFaceMat, leftPageMat, rightPageMat, bookEdgeLeatherMat, bookEdgePaperMat, flipSheetMat);

  const PAGE_W = 0.148;
  const PAGE_H = 0.192;
  const COVER_W = 0.156;
  const COVER_H = 0.202;

  // Right side (Back Cover + Page Block + Crisp Right Page)
  const rightSideGroup = new THREE.Group();
  bookSpineGroup.add(rightSideGroup);

  const backCoverMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(COVER_W, COVER_H, 0.008)),
    bookEdgeLeatherMat
  );
  backCoverMesh.position.set(COVER_W * 0.5, 0, -0.006);

  const pageBlockMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(PAGE_W, PAGE_H, 0.014)),
    bookEdgePaperMat
  );
  pageBlockMesh.position.set(PAGE_W * 0.5 + 0.002, 0, 0.005);

  const rightPagePlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(PAGE_W, PAGE_H)),
    rightPageMat
  );
  rightPagePlane.position.set(PAGE_W * 0.5 + 0.002, 0, 0.0135);
  rightSideGroup.add(backCoverMesh, pageBlockMesh, rightPagePlane);

  // Spine strip
  const spineMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.016, COVER_H, 0.026)),
    bookEdgeLeatherMat
  );
  spineMesh.position.set(0, 0, 0.004);
  bookSpineGroup.add(spineMesh);

  // Articulated Front Cover Pivot (hinged at spine x=0, z=+0.016)
  const frontCoverPivot = new THREE.Group();
  frontCoverPivot.position.set(0, 0, 0.016);
  bookSpineGroup.add(frontCoverPivot);

  const frontCoverBoard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(COVER_W, COVER_H, 0.008)),
    bookEdgeLeatherMat
  );
  frontCoverBoard.position.set(COVER_W * 0.5, 0, 0.004);

  const frontCoverGraphic = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(COVER_W - 0.004, COVER_H - 0.004)),
    coverFaceMat
  );
  frontCoverGraphic.position.set(COVER_W * 0.5, 0, 0.0085);

  // Inside Left Page attached to inner face of front cover (faces -Z when closed -> faces +Z when swung open -PI)
  const leftPageBlock = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(PAGE_W, PAGE_H, 0.006)),
    bookEdgePaperMat
  );
  leftPageBlock.position.set(PAGE_W * 0.5 + 0.002, 0, -0.002);

  const leftPagePlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(PAGE_W, PAGE_H)),
    leftPageMat
  );
  leftPagePlane.position.set(PAGE_W * 0.5 + 0.002, 0, -0.0058);
  leftPagePlane.rotation.y = Math.PI;

  frontCoverPivot.add(frontCoverBoard, frontCoverGraphic, leftPageBlock, leftPagePlane);

  // Animated Center-Hinged Page Turn Sheet
  const flipPagePivot = new THREE.Group();
  flipPagePivot.position.set(0.002, 0, 0.0145);
  flipPagePivot.visible = false;
  const flipSheetPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(PAGE_W, PAGE_H)),
    flipSheetMat
  );
  flipSheetPlane.position.set(PAGE_W * 0.5, 0, 0);
  flipPagePivot.add(flipSheetPlane);
  bookSpineGroup.add(flipPagePivot);

  scene.add(bestiaryGroup);

  let rigDisposed = false;
  let lastBestiarySpread = 0;
  let lastBestiaryDiscoveredIds: ReadonlyArray<string> = [];
  let lastBestiaryPhotoImages: Partial<Record<BestiaryEntryId, CanvasImageSource>> = {};

  const refreshBestiarySpread = (
    spread: number,
    discoveredIds: ReadonlyArray<string>,
    photoImages: Partial<Record<BestiaryEntryId, CanvasImageSource>>
  ) => {
    lastBestiarySpread = spread;
    lastBestiaryDiscoveredIds = discoveredIds;
    lastBestiaryPhotoImages = photoImages;
    drawBestiarySpreadPages(leftPageCanvas, rightPageCanvas, spread, discoveredIds, photoImages, {
      drawText: false,
    });
    leftPageTex.needsUpdate = true;
    rightPageTex.needsUpdate = true;
  };
  refreshBestiarySpread(0, [], {});

  void ensureBestiaryPixelFontLoaded().then(() => {
    if (rigDisposed) return;
    drawBestiaryCoverCanvas(coverCanvas);
    coverTex.needsUpdate = true;
    drawBestiarySpreadPages(
      leftPageCanvas,
      rightPageCanvas,
      lastBestiarySpread,
      lastBestiaryDiscoveredIds,
      lastBestiaryPhotoImages,
      { drawText: false }
    );
    leftPageTex.needsUpdate = true;
    rightPageTex.needsUpdate = true;
  });

  const bestiaryRaycaster = new THREE.Raycaster();
  const raycastBestiaryClick = (
    ndcX: number,
    ndcY: number,
    spread: number,
    discoveredIds: ReadonlyArray<string>,
    isBookOpen: boolean
  ): BestiaryRayHit | null => {
    if (!bestiaryGroup.visible) return null;
    bestiaryGroup.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    bestiaryRaycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);

    if (!isBookOpen) {
      const hits = bestiaryRaycaster.intersectObject(frontCoverBoard, false);
      return hits.length > 0 ? { kind: 'cover' } : null;
    }

    const rHits = bestiaryRaycaster.intersectObject(rightPagePlane, false);
    if (rHits.length > 0) {
      const uv = rHits[0].uv;
      if (spread === 0 && uv) {
        const uvYFromTop = 1 - uv.y;
        const targetSpread = resolveIndexCategoryClick(uvYFromTop, discoveredIds);
        if (targetSpread !== null) {
          return { kind: 'index_row', spread: targetSpread };
        }
      }
      return { kind: 'right_page' };
    }

    const lHits = bestiaryRaycaster.intersectObject(leftPagePlane, false);
    if (lHits.length > 0) {
      return { kind: 'left_page' };
    }
    return null;
  };

  const tmpCornerVec = new THREE.Vector3();
  const projectPlaneScreenRect = (plane: THREE.Mesh) => {
    const hw = PAGE_W * 0.5;
    const hh = PAGE_H * 0.5;
    let minX = 1;
    let maxX = -1;
    let minY = 1;
    let maxY = -1;
    const corners: Array<[number, number]> = [
      [-hw, hh],
      [hw, hh],
      [-hw, -hh],
      [hw, -hh],
    ];
    for (const [cx, cy] of corners) {
      tmpCornerVec.set(cx, cy, 0);
      plane.localToWorld(tmpCornerVec);
      tmpCornerVec.project(camera);
      if (tmpCornerVec.x < minX) minX = tmpCornerVec.x;
      if (tmpCornerVec.x > maxX) maxX = tmpCornerVec.x;
      if (tmpCornerVec.y < minY) minY = tmpCornerVec.y;
      if (tmpCornerVec.y > maxY) maxY = tmpCornerVec.y;
    }
    const leftPct = Math.round(((minX + 1) * 0.5) * 1000) / 10;
    const rightPct = Math.round(((maxX + 1) * 0.5) * 1000) / 10;
    const topPct = Math.round(((1 - maxY) * 0.5) * 1000) / 10;
    const bottomPct = Math.round(((1 - minY) * 0.5) * 1000) / 10;
    return {
      leftPct,
      topPct,
      widthPct: Math.max(1, Math.round((rightPct - leftPct) * 10) / 10),
      heightPct: Math.max(1, Math.round((bottomPct - topPct) * 10) / 10),
    };
  };

  let lastBestiaryOpenT = 0;
  const getBestiaryOpenPageBounds = (): BestiarySpreadScreenBounds | null => {
    if (!bestiaryGroup.visible || lastBestiaryOpenT < 0.995) return null;
    bestiaryGroup.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    return {
      left: projectPlaneScreenRect(leftPagePlane),
      right: projectPlaneScreenRect(rightPagePlane),
    };
  };

  let lastElapsed = -1;
  let dropletCursor = 0;
  let dropletSpawnAccum = 0;
  const tmpRosePos = new THREE.Vector3();

  const updateParcelBoxTexture = (townName: string, potionName: string, reinforced = false) => {
    parcelCtx.fillStyle = reinforced ? '#d8e3eb' : '#eddab6';
    parcelCtx.fillRect(0, 0, 96, 64);
    parcelCtx.strokeStyle = reinforced ? '#2a587a' : '#7a3525';
    parcelCtx.lineWidth = 3;
    parcelCtx.strokeRect(2, 2, 92, 60);
    parcelCtx.fillStyle = reinforced ? '#1c405c' : '#631d14';
    parcelCtx.font = 'bold 9px monospace';
    parcelCtx.fillText(reinforced ? 'CAIXA REFORC.' : 'CAIXA EMBAL.', 7, 15);
    parcelCtx.fillStyle = '#24180f';
    parcelCtx.font = 'bold 8px monospace';
    parcelCtx.fillText(townName.slice(0, 14), 7, 32);
    parcelCtx.fillStyle = '#385c3d';
    parcelCtx.fillText(potionName.slice(0, 14), 7, 48);
    parcelLabelTex.needsUpdate = true;
  };
  updateParcelBoxTexture('CLARABOIA', 'ELIXIR', false);

  const update = (
    elapsed: number,
    walkDistance: number,
    speed: number,
    isMounted: boolean,
    headBobEnabled: boolean,
    isCarryingBox: boolean,
    equippedPotionId: PotionId | null,
    holdingEmptyFlask: boolean,
    equippedIngredientId: IngredientId | null,
    holdingWateringCan: boolean,
    wateringPourProgress: number,
    ps1JitterEnabled: boolean,
    wearingRaincoat = false,
    strafe = 0,
    sneezeProgress = 0,
    holdingBestiary = false,
    bestiaryOpenProgress = 0,
    bestiaryFlipProgress = 0,
    bestiaryFlipDirection = 1,
    polaroidDevelopProgress = 0,
    studyPickupProgress = 0
  ) => {
    const rawDt = lastElapsed < 0 ? 0.016 : elapsed - lastElapsed;
    lastElapsed = elapsed;
    const dt = rawDt > 0 && rawDt <= 0.25 ? rawDt : 0.016;

    const readingBookActive = holdingBestiary && bestiaryOpenProgress > 0.02;
    uniforms.uTime.value = elapsed;
    uniforms.uPs1Jitter.value = ps1JitterEnabled && !readingBookActive ? 1.0 : 0.0;

    const showStudyPickup = studyPickupProgress > 0.001 && studyPickupProgress < 0.999;
    const showPolaroid = !showStudyPickup && polaroidDevelopProgress > 0.001 && polaroidDevelopProgress < 0.999;
    const showBestiary = !showStudyPickup && !showPolaroid && holdingBestiary && (!isMounted || readingBookActive);
    const showBox = !showStudyPickup && !showPolaroid && !showBestiary && isCarryingBox && !isMounted;
    const showPotion = !showStudyPickup && !showPolaroid && !showBestiary && !showBox && !isMounted && equippedPotionId !== null;
    const showEmptyFlask = !showStudyPickup && !showPolaroid && !showBestiary && !showBox && !showPotion && !isMounted && holdingEmptyFlask;
    const showIngredient =
      !showStudyPickup &&
      !showPolaroid &&
      !showBestiary &&
      !showBox &&
      !showPotion &&
      !showEmptyFlask &&
      !isMounted &&
      equippedIngredientId !== null;
    const showWateringCan =
      !showStudyPickup &&
      !showPolaroid &&
      !showBestiary &&
      !showBox &&
      !showPotion &&
      !showEmptyFlask &&
      !showIngredient &&
      !isMounted &&
      holdingWateringCan;

    studyPickupGroup.visible = showStudyPickup;
    polaroidCamGroup.visible = showPolaroid;
    bestiaryGroup.visible = showBestiary;
    parcelBoxGroup.visible = showBox;
    potionGroup.visible = showPotion;
    emptyFlaskGroup.visible = showEmptyFlask;
    ingredientGroup.visible = showIngredient;
    wateringCanGroup.visible = showWateringCan;
    raincoatGroup.visible = wearingRaincoat;

    let sneezeDropY = 0;
    let sneezeJoltZ = 0;
    let sneezeJitterX = 0;
    let sneezePitch = 0;
    if (sneezeProgress > 0 && sneezeProgress < 1) {
      if (sneezeProgress < 0.26) {
        const u = sneezeProgress / 0.26;
        sneezeDropY = 0.012 * u;
        sneezePitch = 0.06 * u;
      } else {
        const u = (sneezeProgress - 0.26) / 0.74;
        const decay = Math.exp(-3.8 * u) * Math.sin(u * Math.PI);
        sneezeDropY = -0.042 * decay;
        sneezeJoltZ = 0.025 * decay;
        sneezeJitterX = Math.sin(sneezeProgress * 46) * 0.014 * (1 - u);
        sneezePitch = -0.16 * decay;
      }
    }

    const moveFactor = Math.min(1, speed / 7.5);
    const gaitPhase = walkDistance * 1.45;
    const bobX =
      (headBobEnabled && !isMounted ? Math.cos(gaitPhase * 0.5) * 0.012 * moveFactor : 0) +
      sneezeJitterX;
    const bobY =
      (headBobEnabled && !isMounted
        ? Math.abs(Math.sin(gaitPhase)) * 0.016 * moveFactor
        : Math.sin(elapsed * 2.2) * 0.005) - sneezeDropY;

    if (wearingRaincoat) {
      const coatSwayX = -strafe * 0.018 + bobX * 0.55;
      const coatBobY = -bobY * 0.65 + (isMounted ? Math.sin(elapsed * 4.5) * 0.008 : 0);
      raincoatGroup.position.set(coatSwayX, coatBobY, (isMounted ? -0.02 : 0) + sneezeJoltZ * 0.6);
      raincoatGroup.rotation.z = -strafe * 0.055 - bobX * 0.4;
      raincoatGroup.rotation.x = sneezePitch * 0.45;
    }

    // 1) Study Kit Pickup Choreography (4 stages across 1.6s)
    if (showStudyPickup) {
      const pose = evaluateStudyPickupChoreography(studyPickupProgress);
      pickupBookGroup.visible = pose.bookVisible;
      if (pose.bookVisible) {
        pickupBookGroup.position.set(pose.bookPos[0], pose.bookPos[1], pose.bookPos[2]);
        pickupBookGroup.rotation.set(pose.bookRot[0], pose.bookRot[1], pose.bookRot[2]);
      }

      pickupCamGroup.visible = pose.camVisible;
      pickupCamGroup.position.set(pose.camPos[0], pose.camPos[1], pose.camPos[2]);
      pickupCamGroup.rotation.set(pose.camRot[0], pose.camRot[1], pose.camRot[2]);
      pickupStrapGroup.scale.set(pose.strapScale[0], pose.strapScale[1], pose.strapScale[2]);
      pickupStrapGroup.rotation.x = pose.strapRotX;
    }

    // 2) Polaroid Camera in hand ejecting & developing captured photo
    if (showPolaroid) {
      const p = polaroidDevelopProgress;
      const raiseT = p < 0.14 ? p / 0.14 : p > 0.86 ? (1 - p) / 0.14 : 1;
      const smoothRaise = raiseT * raiseT * (3 - 2 * raiseT);

      // Camera stays low-center-left tilted comfortably so emerging Polaroid photo is center stage
      polaroidCamGroup.position.set(
        THREE.MathUtils.lerp(0.0, 0.04, smoothRaise) + bobX * 0.4,
        THREE.MathUtils.lerp(-0.48, -0.1, smoothRaise) - bobY * 0.45,
        THREE.MathUtils.lerp(-0.34, -0.43, smoothRaise)
      );
      polaroidCamGroup.rotation.set(
        THREE.MathUtils.lerp(-0.3, -0.12, smoothRaise),
        THREE.MathUtils.lerp(0.12, -0.24, smoothRaise),
        0.04 * Math.sin(elapsed * 2.1)
      );

      // Slide film card smoothly out of front roller slot (0.04..0.28)
      const ejectT = Math.max(0, Math.min(1, (p - 0.04) / 0.24));
      const ejectSmooth = ejectT * ejectT * (3 - 2 * ejectT);
      polaroidCardMesh.position.set(
        0,
        THREE.MathUtils.lerp(-0.02, -0.075, ejectSmooth),
        THREE.MathUtils.lerp(0.075, 0.175, ejectSmooth)
      );
      polaroidCardMesh.rotation.x = THREE.MathUtils.lerp(-0.85, -0.22, ejectSmooth);

      // Gradually develop image from dark chemical blue-green into crisp photo
      const developT = Math.max(0.02, Math.min(1, (p - 0.14) / 0.66));
      if (Math.abs(developT - lastPolaroidRevealDrawn) >= 0.045 || (developT >= 0.99 && lastPolaroidRevealDrawn < 0.99)) {
        lastPolaroidRevealDrawn = developT;
        renderPolaroidDevelopCanvas(polaroidCardCanvas, lastPolaroidCapturedImage, developT);
        polaroidCardTex.needsUpdate = true;
      }
    }

    // 3) Readable 3D Bestiary Book in Left Hand
    if (showBestiary) {
      const openT = Math.max(0, Math.min(1, bestiaryOpenProgress));
      lastBestiaryOpenT = openT;
      const smoothOpen = openT * openT * (3 - 2 * openT);

      // Closed pose: tucked neatly in left hand at bottom-left
      // Open pose: closer, centered, and steady so DOM UI text aligns cleanly over 3D parchment
      const closedX = -0.31 + bobX * 0.7;
      const closedY = -0.21 + Math.sin(elapsed * 2.4) * 0.006 - bobY * 0.8;
      const closedZ = -0.44 + sneezeJoltZ;

      const openZ = -0.298;
      const halfFovRad = THREE.MathUtils.degToRad(camera.fov * 0.5);
      const visibleH = 2 * Math.abs(openZ) * Math.tan(halfFovRad);
      const visibleW = visibleH * Math.max(0.45, camera.aspect);
      const targetOpenScale = Math.min(
        1.26,
        Math.max(0.55, Math.min((visibleH * 0.72) / COVER_H, (visibleW * 0.9) / (COVER_W * 2)))
      );
      const swayDamp = 1 - smoothOpen;
      const openX = 0.0;
      const openY = 0.022;

      bestiaryGroup.position.set(
        THREE.MathUtils.lerp(closedX, openX, smoothOpen),
        THREE.MathUtils.lerp(closedY, openY, smoothOpen),
        THREE.MathUtils.lerp(closedZ, openZ + sneezeJoltZ * 0.15 * swayDamp, smoothOpen)
      );
      bestiaryGroup.rotation.set(
        THREE.MathUtils.lerp(-0.42, -0.02, smoothOpen) + sneezePitch * 0.4 * swayDamp,
        THREE.MathUtils.lerp(0.32, 0.0, smoothOpen),
        THREE.MathUtils.lerp(0.18, 0.0, smoothOpen)
      );
      bestiaryGroup.scale.setScalar(THREE.MathUtils.lerp(0.9, targetOpenScale, smoothOpen));

      // Hinged cover swings open ~175 deg toward left (-X) so pages lie nearly coplanar facing camera
      frontCoverPivot.rotation.y = THREE.MathUtils.lerp(0, -Math.PI * 0.975, smoothOpen);
      rightSideGroup.rotation.y = THREE.MathUtils.lerp(0, -0.04, smoothOpen);

      // Animated turning page sheet
      if (bestiaryFlipProgress > 0.01 && bestiaryFlipProgress < 0.99 && smoothOpen > 0.7) {
        flipPagePivot.visible = true;
        const ft = bestiaryFlipProgress;
        const fSmooth = ft * ft * (3 - 2 * ft);
        const startA = bestiaryFlipDirection >= 0 ? -0.04 : -Math.PI * 0.975;
        const endA = bestiaryFlipDirection >= 0 ? -Math.PI * 0.975 : -0.04;
        flipPagePivot.rotation.y = THREE.MathUtils.lerp(startA, endA, fSmooth);
        flipPagePivot.rotation.z = Math.sin(fSmooth * Math.PI) * 0.08 * bestiaryFlipDirection;
      } else {
        flipPagePivot.visible = false;
      }
    } else {
      lastBestiaryOpenT = 0;
    }

    if (showBox) {
      parcelBoxGroup.position.set(-0.08 + bobX, -0.24 - bobY, -0.47 + sneezeJoltZ);
      parcelBoxGroup.rotation.set(-0.22 + bobY * 0.6 + sneezePitch, 0.28, -0.03 - bobX * 0.8);
    }

    const hoverY = Math.sin(elapsed * 2.6) * 0.008;
    const swayRot = Math.sin(elapsed * 1.5) * 0.05;

    if (showPotion && equippedPotionId) {
      for (const pid of ['elixir_orvalho', 'tonico_nevoa', 'essencia_cinzas'] as PotionId[]) {
        potionMeshes[pid].visible = pid === equippedPotionId;
      }
      potionGroup.position.set(-0.25 + bobX * 0.7, -0.24 + hoverY - bobY * 0.85, -0.44 + sneezeJoltZ);
      potionGroup.rotation.set(-0.08 + bobY * 0.5 + sneezePitch, 0.34 + swayRot, -0.06 - bobX * 0.6);
    }

    if (showEmptyFlask) {
      emptyFlaskGroup.position.set(-0.25 + bobX * 0.7, -0.24 + hoverY - bobY * 0.85, -0.44 + sneezeJoltZ);
      emptyFlaskGroup.rotation.set(-0.08 + bobY * 0.5 + sneezePitch, 0.34 + swayRot, -0.06 - bobX * 0.6);
    }

    if (showIngredient && equippedIngredientId) {
      for (const id of ALL_INGREDIENT_IDS) {
        ingredientMeshes[id].visible = id === equippedIngredientId;
      }
      ingredientGroup.position.set(-0.25 + bobX * 0.7, -0.18 + hoverY - bobY * 0.85, -0.44 + sneezeJoltZ);
      ingredientGroup.rotation.set(-0.04 + bobY * 0.4 + sneezePitch, 0.18 + swayRot, -0.04 - bobX * 0.5);
    }

    if (showWateringCan) {
      let tilt = 0;
      if (wateringPourProgress > 0 && wateringPourProgress < 1) {
        if (wateringPourProgress < 0.22) {
          const u = wateringPourProgress / 0.22;
          tilt = u * u * (3 - 2 * u);
        } else if (wateringPourProgress < 0.78) {
          tilt = 1 + Math.sin((wateringPourProgress - 0.22) * Math.PI * 3.5) * 0.05;
        } else {
          const u = (1 - wateringPourProgress) / 0.22;
          tilt = u * u * (3 - 2 * u);
        }
      }

      wateringCanGroup.position.set(
        -0.27 + bobX * 0.7 + tilt * 0.085,
        -0.24 + hoverY - bobY * 0.85 + tilt * 0.045,
        -0.46 - tilt * 0.055
      );
      wateringCanGroup.rotation.set(
        -0.06 + bobY * 0.45 - tilt * 0.28,
        0.26 + swayRot * 0.65 + tilt * 0.14,
        -0.04 - bobX * 0.5 - tilt * 0.74
      );
      wateringCanGroup.updateMatrixWorld(true);
    }

    // Update blue pixelated water droplets
    if (!showWateringCan) {
      dropletSpawnAccum = 0;
      for (let i = 0; i < DROPLET_COUNT; i++) {
        dropletAge[i] = 99;
        dropletPositions[i * 3 + 1] = -99;
      }
      dropletPoints.visible = false;
    } else {
      const pouringActive = wateringPourProgress > 0.14 && wateringPourProgress < 0.86;
      if (pouringActive) {
        roseOrigin.getWorldPosition(tmpRosePos);
        dropletSpawnAccum += dt * 38;
        while (dropletSpawnAccum >= 1) {
          dropletSpawnAccum -= 1;
          const idx = dropletCursor;
          dropletCursor = (dropletCursor + 1) % DROPLET_COUNT;
          const p3 = idx * 3;
          dropletPositions[p3] = tmpRosePos.x + (Math.random() - 0.5) * 0.036;
          dropletPositions[p3 + 1] = tmpRosePos.y + (Math.random() - 0.5) * 0.02;
          dropletPositions[p3 + 2] = tmpRosePos.z + (Math.random() - 0.5) * 0.036;
          dropletVel[p3] = 0.18 + (Math.random() - 0.5) * 0.22;
          dropletVel[p3 + 1] = -0.18 - Math.random() * 0.18;
          dropletVel[p3 + 2] = -0.14 + (Math.random() - 0.5) * 0.18;
          dropletAge[idx] = 0;
          dropletMaxAge[idx] = 0.28 + Math.random() * 0.14;
        }
      } else {
        dropletSpawnAccum = 0;
      }

      let anyAlive = false;
      for (let i = 0; i < DROPLET_COUNT; i++) {
        if (dropletAge[i] < dropletMaxAge[i]) {
          anyAlive = true;
          dropletAge[i] += dt;
          const p3 = i * 3;
          dropletVel[p3 + 1] -= 2.8 * dt;
          dropletPositions[p3] += dropletVel[p3] * dt;
          dropletPositions[p3 + 1] += dropletVel[p3 + 1] * dt;
          dropletPositions[p3 + 2] += dropletVel[p3 + 2] * dt;
          if (dropletAge[i] >= dropletMaxAge[i] || dropletPositions[p3 + 1] < -0.68) {
            dropletAge[i] = 99;
            dropletPositions[p3 + 1] = -99;
          }
        }
      }
      dropletPoints.visible = anyAlive;
      if (anyAlive) {
        (dropletGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }
    }
  };

  return {
    scene,
    camera,
    uniforms,
    parcelBoxGroup,
    potionGroup,
    emptyFlaskGroup,
    ingredientGroup,
    wateringCanGroup,
    bestiaryGroup,
    polaroidCamGroup,
    studyPickupGroup,
    raincoatGroup,
    updateParcelBoxTexture,
    setPolaroidCapturedImage,
    refreshBestiarySpread,
    raycastBestiaryClick,
    getBestiaryOpenPageBounds,
    update,
    dispose: () => {
      rigDisposed = true;
      potionKit.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

