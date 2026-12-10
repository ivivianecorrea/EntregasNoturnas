import * as THREE from 'three';
import { drawPixelSprite, INGREDIENT_SPRITES } from './ingredientSprites';
import { createPotionModelKit } from './potionModels';
import {
  applyPs1Shader,
  createPs1Uniforms,
  type Ps1Uniforms,
} from './ps1Materials';
import type { IngredientId, PotionId } from './types';

export interface ViewmodelRig {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  uniforms: Ps1Uniforms;
  parcelBoxGroup: THREE.Group;
  potionGroup: THREE.Group;
  emptyFlaskGroup: THREE.Group;
  ingredientGroup: THREE.Group;
  wateringCanGroup: THREE.Group;
  raincoatGroup: THREE.Group;
  updateParcelBoxTexture: (townName: string, potionName: string, reinforced?: boolean) => void;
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
    sneezeProgress?: number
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
    sneezeProgress = 0
  ) => {
    const rawDt = lastElapsed < 0 ? 0.016 : elapsed - lastElapsed;
    lastElapsed = elapsed;
    const dt = rawDt > 0 && rawDt <= 0.25 ? rawDt : 0.016;

    uniforms.uTime.value = elapsed;
    uniforms.uPs1Jitter.value = ps1JitterEnabled ? 1.0 : 0.0;

    const showBox = isCarryingBox && !isMounted;
    const showPotion = !showBox && !isMounted && equippedPotionId !== null;
    const showEmptyFlask = !showBox && !showPotion && !isMounted && holdingEmptyFlask;
    const showIngredient =
      !showBox && !showPotion && !showEmptyFlask && !isMounted && equippedIngredientId !== null;
    const showWateringCan =
      !showBox && !showPotion && !showEmptyFlask && !showIngredient && !isMounted && holdingWateringCan;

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
    raincoatGroup,
    updateParcelBoxTexture,
    update,
    dispose: () => {
      potionKit.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

