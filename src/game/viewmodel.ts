import * as THREE from 'three';
import {
  applyPs1Shader,
  createPs1Uniforms,
  type Ps1Uniforms,
} from './ps1Materials';
import type { DeliveryOrder, LeftHandItem, PackedBoxInventory } from './types';

export interface ViewmodelRig {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  uniforms: Ps1Uniforms;
  rightHandGroup: THREE.Group;
  lanternPivot: THREE.Group;
  lanternFlame: THREE.Mesh;
  oilFluidMesh: THREE.Mesh;
  leftHandGroup: THREE.Group;
  potionGroup: THREE.Group;
  listGroup: THREE.Group;
  mapGroup: THREE.Group;
  wateringCanGroup: THREE.Group;
  mountedDragonflyGroup: THREE.Group;
  updateDeliveryListTexture: (deliveries: DeliveryOrder[], packedBoxes?: PackedBoxInventory) => void;
  updateMapTexture: (
    playerX: number,
    playerZ: number,
    playerYaw: number,
    deliveries: DeliveryOrder[],
    shortcutsUnlocked?: boolean
  ) => void;
  update: (
    dt: number,
    elapsed: number,
    walkDistance: number,
    speed: number,
    isMounted: boolean,
    headBobEnabled: boolean,
    leftItem: LeftHandItem,
    oilRatio: number,
    lanternState: 'strong' | 'low' | 'off' | 'ember',
    yawDelta: number,
    ps1JitterEnabled: boolean
  ) => void;
  dispose: () => void;
}

function makeViewmodelPixelTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  transparent = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  if (transparent) ctx.clearRect(0, 0, size, size);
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

export function createViewmodelRig(): ViewmodelRig {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.05, 10);

  // Dedicated viewmodel PS1 uniforms (view space is camera-local)
  const uniforms = createPs1Uniforms();
  uniforms.uHemiViewDir.value.set(0, 1, 0);
  uniforms.uHemiSkyColor.value.setHex(0x6d84c4);
  uniforms.uHemiGroundColor.value.setHex(0x263830);
  uniforms.uHemiIntensity.value = 1.05;
  uniforms.uSunViewDir.value.set(0.25, 0.75, 0.6).normalize();
  uniforms.uSunColor.value.setHex(0xdbe4ff);
  uniforms.uSunIntensity.value = 0.75;
  uniforms.uLanternViewPos.value.set(0.24, -0.22, -0.52);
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

  const sleeveTex = makeViewmodelPixelTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const weave = (x + y) % 4 === 0;
        ctx.fillStyle = weave ? '#4c4875' : '#353257';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const gloveTex = makeViewmodelPixelTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const stitch = x % 6 === 0 || y % 6 === 0;
        ctx.fillStyle = stitch ? '#614233' : '#855f4c';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const brassTex = makeViewmodelPixelTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const band = y % 5 === 0;
        ctx.fillStyle = band ? '#9e7030' : (x + y) % 3 === 0 ? '#e3b668' : '#c79144';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const dfChitinTex = makeViewmodelPixelTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const seg = y % 6 === 0;
        ctx.fillStyle = seg ? '#144239' : (x * 3 + y) % 5 === 0 ? '#3aa18c' : '#226b5c';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const dfWingTex = makeViewmodelPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const border = x === 0 || x === s - 1 || y === 0 || y === s - 1;
          const vein = y === 15 || (x % 6 === 0 && y > 3 && y < s - 3);
          const stipple = (x + y) % 2 === 0;
          if (border || vein) {
            ctx.fillStyle = '#c4f2ff';
            ctx.fillRect(x, y, 1, 1);
          } else if (stipple) {
            ctx.fillStyle = '#73b8d9';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    },
    true
  );
  textures.push(sleeveTex, gloveTex, brassTex, dfChitinTex, dfWingTex);

  const sleeveMat = trackMat({ color: 0xffffff, map: sleeveTex });
  const gloveMat = trackMat({ color: 0xffffff, map: gloveTex });
  const brassMat = trackMat({ color: 0xffffff, map: brassTex });
  const flameMat = trackMat({
    color: 0xffe08a,
    emissive: 0xff8c2b,
    emissiveIntensity: 1.85,
  });
  const oilFluidMat = trackMat({
    color: 0xff9f2e,
    emissive: 0xb85c0b,
    emissiveIntensity: 0.85,
  });
  const glassMat = trackMat({
    color: 0xffcf87,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });

  // RIGHT HAND + LANTERN
  const rightHandGroup = new THREE.Group();
  rightHandGroup.position.set(0.3, -0.17, -0.54);

  const rightArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.09, 0.34)), sleeveMat);
  rightArm.position.set(0.04, -0.065, 0.09);
  rightArm.rotation.set(-0.22, -0.18, 0);
  rightHandGroup.add(rightArm);

  const rightGlove = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.062, 0.075)), gloveMat);
  rightGlove.position.set(-0.014, -0.012, -0.058);
  rightHandGroup.add(rightGlove);

  // Swinging Lantern Pivot
  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(-0.02, -0.01, -0.07);

  const hookRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.028, 0.007, 4, 6)), brassMat);
  hookRing.position.set(0, -0.028, 0);
  lanternPivot.add(hookRing);

  const lanternCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.072, 0.05, 6)), brassMat);
  lanternCap.position.set(0, -0.06, 0);
  lanternPivot.add(lanternCap);

  const lanternCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.045, 0.105, 6)), glassMat);
  lanternCore.position.set(0, -0.125, 0);
  lanternPivot.add(lanternCore);

  // Visible Oil Reservoir Level inside the glass chamber
  const oilFluidGeo = trackGeo(new THREE.CylinderGeometry(0.041, 0.039, 0.055, 6));
  oilFluidGeo.translate(0, 0.0275, 0);
  const oilFluidMesh = new THREE.Mesh(oilFluidGeo, oilFluidMat);
  oilFluidMesh.position.set(0, -0.17, 0);
  lanternPivot.add(oilFluidMesh);

  const lanternFlame = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.026, 0)), flameMat);
  lanternFlame.position.set(0, -0.115, 0);
  lanternPivot.add(lanternFlame);

  const lanternBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.068, 0.03, 6)), brassMat);
  lanternBase.position.set(0, -0.185, 0);
  lanternPivot.add(lanternBase);

  // Brass protective cage bars
  const barGeo = trackGeo(new THREE.BoxGeometry(0.009, 0.11, 0.009));
  for (const [bx, bz] of [[0.048, 0], [-0.048, 0], [0, 0.048], [0, -0.048]]) {
    const bar = new THREE.Mesh(barGeo, brassMat);
    bar.position.set(bx, -0.125, bz);
    lanternPivot.add(bar);
  }

  rightHandGroup.add(lanternPivot);
  scene.add(rightHandGroup);

  // LEFT HAND (Potion / Delivery List / Map)
  const leftHandGroup = new THREE.Group();
  leftHandGroup.position.set(-0.34, -0.65, -0.52);

  const leftArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.11, 0.34)), sleeveMat);
  leftArm.position.set(-0.05, -0.08, 0.15);
  leftArm.rotation.set(-0.18, 0.15, 0);
  leftHandGroup.add(leftArm);

  const leftGlove = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.1, 0.11)), gloveMat);
  leftHandGroup.add(leftGlove);

  // 1) Potion Flask
  const potionGroup = new THREE.Group();
  potionGroup.position.set(0.02, 0.09, -0.02);
  const flaskBodyMat = trackMat({
    color: 0x5effa8,
    emissive: 0x1e8f52,
    emissiveIntensity: 1.0,
  });
  const flaskBody = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.075, 0)), flaskBodyMat);
  potionGroup.add(flaskBody);
  const flaskNeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.03, 0.05, 6)), glassMat);
  flaskNeck.position.y = 0.075;
  potionGroup.add(flaskNeck);
  const corkMat = trackMat({ color: 0x8a5e3c });
  const cork = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.018, 0.025, 6)), corkMat);
  cork.position.y = 0.105;
  potionGroup.add(cork);
  leftHandGroup.add(potionGroup);

  // 2) Delivery List Canvas Texture
  const listCanvas = document.createElement('canvas');
  listCanvas.width = 128;
  listCanvas.height = 160;
  const listCtx = listCanvas.getContext('2d')!;
  const listTex = new THREE.CanvasTexture(listCanvas);
  listTex.minFilter = THREE.NearestFilter;
  listTex.magFilter = THREE.NearestFilter;
  listTex.generateMipmaps = false;
  listTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(listTex);

  const listGroup = new THREE.Group();
  listGroup.position.set(0.04, 0.12, -0.03);
  listGroup.rotation.set(-0.22, 0.24, -0.04);
  const listMat = trackMat(
    {
      map: listTex,
      emissive: 0x5c4b34,
      emissiveMap: listTex,
      emissiveIntensity: 0.55,
    },
    0.35
  );
  const listBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.29, 0.015)), listMat);
  listGroup.add(listBoard);
  leftHandGroup.add(listGroup);

  // 3) Region Map Canvas Texture
  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = 64;
  mapCanvas.height = 64;
  const mapCtx = mapCanvas.getContext('2d')!;
  const mapTex = new THREE.CanvasTexture(mapCanvas);
  mapTex.minFilter = THREE.NearestFilter;
  mapTex.magFilter = THREE.NearestFilter;
  mapTex.generateMipmaps = false;
  mapTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(mapTex);

  const mapGroup = new THREE.Group();
  mapGroup.position.set(0.05, 0.12, -0.03);
  mapGroup.rotation.set(-0.3, 0.22, 0.04);
  const mapMat = trackMat(
    {
      map: mapTex,
      emissive: 0x5c4e36,
      emissiveMap: mapTex,
      emissiveIntensity: 0.55,
    },
    0.35
  );
  const mapSheet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.24, 0.014)), mapMat);
  mapGroup.add(mapSheet);
  leftHandGroup.add(mapGroup);

  // 4) Low-Poly Copper/Tin Watering Can (Regador)
  const wateringCanGroup = new THREE.Group();
  wateringCanGroup.position.set(0.03, 0.09, -0.05);
  wateringCanGroup.rotation.set(-0.18, 0.22, -0.08);
  const tinMat = trackMat({ color: 0x6f8b96, map: brassTex });
  const canBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.075, 0.14, 8)), tinMat);
  wateringCanGroup.add(canBody);
  const canSpout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.024, 0.13, 6)), tinMat);
  canSpout.position.set(0.055, 0.035, -0.085);
  canSpout.rotation.set(-0.95, 0, -0.3);
  wateringCanGroup.add(canSpout);
  const canRose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.03, 0.028, 6)), brassMat);
  canRose.position.set(0.085, 0.07, -0.145);
  canRose.rotation.set(Math.PI * 0.65, 0, -0.25);
  wateringCanGroup.add(canRose);
  const canHandle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.055, 0.011, 4, 8, Math.PI)), tinMat);
  canHandle.position.set(0, 0.075, 0.03);
  canHandle.rotation.y = Math.PI / 2;
  wateringCanGroup.add(canHandle);
  leftHandGroup.add(wateringCanGroup);

  scene.add(leftHandGroup);

  // 4) MOUNTED GIANT DRAGONFLY FIRST-PERSON VIEW (head + alpha-test stipple-veined wings at screen edges)
  const mountedDragonflyGroup = new THREE.Group();
  mountedDragonflyGroup.visible = false;

  const dfBodyMat = trackMat({ color: 0xffffff, map: dfChitinTex });
  const dfSaddleMat = trackMat({ color: 0xffffff, map: gloveTex });
  const dfEyeMat = trackMat({
    color: 0xffb347,
    emissive: 0xd96b1c,
    emissiveIntensity: 0.95,
  });
  const dfWingMat = trackMat({
    color: 0xffffff,
    map: dfWingTex,
    emissive: 0x3b869e,
    emissiveIntensity: 0.45,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });

  const dfSaddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.055, 0.24)), dfSaddleMat);
  dfSaddle.position.set(0, -0.32, -0.58);
  mountedDragonflyGroup.add(dfSaddle);

  const dfThorax = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.17, 0)), dfBodyMat);
  dfThorax.scale.set(0.95, 0.82, 1.35);
  dfThorax.position.set(0, -0.28, -0.78);
  mountedDragonflyGroup.add(dfThorax);

  const dfHead = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.13, 0)), dfBodyMat);
  dfHead.position.set(0, -0.24, -1.03);
  mountedDragonflyGroup.add(dfHead);

  const dfEyeGeo = trackGeo(new THREE.OctahedronGeometry(0.068, 0));
  const dfEyeL = new THREE.Mesh(dfEyeGeo, dfEyeMat);
  dfEyeL.position.set(-0.088, -0.21, -1.07);
  const dfEyeR = new THREE.Mesh(dfEyeGeo, dfEyeMat);
  dfEyeR.position.set(0.088, -0.21, -1.07);
  mountedDragonflyGroup.add(dfEyeL, dfEyeR);

  const dfWingGeo = trackGeo(new THREE.PlaneGeometry(0.86, 0.22));
  dfWingGeo.translate(0.43, 0, 0);
  const dfWingConfigs = [
    { x: 0.11, y: -0.2, z: -0.74, side: 1, sweep: 0.28 },
    { x: -0.11, y: -0.2, z: -0.74, side: -1, sweep: 0.28 },
    { x: 0.11, y: -0.22, z: -0.6, side: 1, sweep: -0.18 },
    { x: -0.11, y: -0.22, z: -0.6, side: -1, sweep: -0.18 },
  ];
  const dfWings: Array<{ mesh: THREE.Mesh; side: number }> = [];
  for (const cfg of dfWingConfigs) {
    const w = new THREE.Mesh(dfWingGeo, dfWingMat);
    w.position.set(cfg.x, cfg.y, cfg.z);
    if (cfg.side < 0) w.scale.x = -1;
    w.rotation.y = cfg.sweep * cfg.side;
    mountedDragonflyGroup.add(w);
    dfWings.push({ mesh: w, side: cfg.side });
  }
  scene.add(mountedDragonflyGroup);

  const updateDeliveryListTexture = (deliveries: DeliveryOrder[], packedBoxes?: PackedBoxInventory) => {
    listCtx.fillStyle = '#e3d3b3';
    listCtx.fillRect(0, 0, 128, 160);
    listCtx.strokeStyle = '#5c432e';
    listCtx.lineWidth = 4;
    listCtx.strokeRect(2, 2, 124, 156);

    listCtx.fillStyle = '#291c14';
    listCtx.font = 'bold 10px monospace';
    listCtx.fillText('ENTREGAS', 10, 20);
    listCtx.fillRect(10, 24, 108, 2);

    deliveries.slice(0, 3).forEach((d, idx) => {
      const y = 42 + idx * 38;
      const isPacked = (packedBoxes?.[d.townId] ?? 0) > 0;
      listCtx.fillStyle = d.delivered ? '#18693e' : isPacked ? '#944a12' : '#241810';
      listCtx.font = 'bold 8px monospace';
      const prefix = d.delivered ? '[OK]' : isPacked ? '[CX]' : '[  ]';
      listCtx.fillText(`#${d.orderNumber} ${prefix} ${d.townName.slice(0, 12)}`, 8, y);
      listCtx.font = '8px monospace';
      listCtx.fillStyle = '#5a3d28';
      listCtx.fillText(d.potionName.slice(0, 19), 10, y + 11);
      listCtx.fillStyle = '#853c28';
      listCtx.fillText(isPacked ? 'Caixa lacrada!' : d.tag, 10, y + 21);
    });
    listTex.needsUpdate = true;
  };

  const updateMapTexture = (
    playerX: number,
    playerZ: number,
    _playerYaw: number,
    deliveries: DeliveryOrder[],
    shortcutsUnlocked = false
  ) => {
    mapCtx.fillStyle = '#c9b793';
    mapCtx.fillRect(0, 0, 64, 64);
    mapCtx.strokeStyle = '#4f3a27';
    mapCtx.lineWidth = 2;
    mapCtx.strokeRect(1, 1, 62, 62);

    const toPx = (wx: number, wz: number) => ({
      px: Math.round(32 + wx * 0.45),
      py: Math.round(8 + wz * 0.58),
    });

    const cab = toPx(0, 0);
    const pier = toPx(0, 14);
    const tA = toPx(-46, 54);
    const tB = toPx(50, 62);
    const tC = toPx(2, 76);
    mapCtx.strokeStyle = '#7d6647';
    mapCtx.lineWidth = 2;
    mapCtx.beginPath();
    mapCtx.moveTo(cab.px, cab.py);
    mapCtx.lineTo(pier.px, pier.py);
    mapCtx.lineTo(tA.px, tA.py);
    mapCtx.moveTo(pier.px, pier.py);
    mapCtx.lineTo(tB.px, tB.py);
    mapCtx.moveTo(pier.px, pier.py);
    mapCtx.lineTo(tC.px, tC.py);
    mapCtx.stroke();

    if (shortcutsUnlocked) {
      mapCtx.save();
      mapCtx.setLineDash([2, 2]);
      mapCtx.strokeStyle = '#1b8f6e';
      mapCtx.lineWidth = 1.5;
      mapCtx.beginPath();
      const sW = toPx(-22, 31);
      const sE = toPx(25, 36);
      mapCtx.moveTo(pier.px, pier.py);
      mapCtx.lineTo(sW.px, sW.py);
      mapCtx.lineTo(tA.px, tA.py);
      mapCtx.moveTo(pier.px, pier.py);
      mapCtx.lineTo(sE.px, sE.py);
      mapCtx.lineTo(tB.px, tB.py);
      mapCtx.moveTo(tA.px, tA.py);
      mapCtx.lineTo(tC.px, tC.py);
      mapCtx.lineTo(tB.px, tB.py);
      mapCtx.stroke();
      mapCtx.restore();
    }

    mapCtx.fillStyle = '#a84f2b';
    mapCtx.fillRect(cab.px - 2, cab.py - 2, 4, 4);

    deliveries.forEach((d) => {
      const pt = toPx(d.x, d.z);
      mapCtx.fillStyle = d.delivered ? '#2e804f' : '#5e2ca5';
      mapCtx.fillRect(pt.px - 3, pt.py - 3, 6, 6);
    });

    const pl = toPx(playerX, playerZ);
    mapCtx.fillStyle = '#ff9838';
    mapCtx.fillRect(
      Math.max(3, Math.min(58, pl.px - 2)),
      Math.max(3, Math.min(58, pl.py - 2)),
      4,
      4
    );
    mapTex.needsUpdate = true;
  };

  let leftRaise = 0;
  let lanternSwayZ = 0;
  let lanternSwayX = 0;

  const update = (
    dt: number,
    elapsed: number,
    walkDistance: number,
    speed: number,
    isMounted: boolean,
    headBobEnabled: boolean,
    leftItem: LeftHandItem,
    oilRatio: number,
    lanternState: 'strong' | 'low' | 'off' | 'ember',
    yawDelta: number,
    ps1JitterEnabled: boolean
  ) => {
    uniforms.uTime.value = elapsed;
    uniforms.uPs1Jitter.value = ps1JitterEnabled ? 1.0 : 0.0;

    const moveFactor = Math.min(1, speed / 7.5);
    const gaitPhase = walkDistance * 1.45;

    const bobX = headBobEnabled && !isMounted ? Math.cos(gaitPhase * 0.5) * 0.018 * moveFactor : 0;
    const bobY =
      headBobEnabled && !isMounted
        ? Math.abs(Math.sin(gaitPhase)) * 0.022 * moveFactor
        : Math.sin(elapsed * 2.2) * 0.006;

    rightHandGroup.position.set(
      (isMounted ? 0.33 : 0.29) + bobX,
      (isMounted ? -0.17 : -0.13) - bobY + Math.sin(elapsed * 1.9) * 0.005,
      -0.52
    );

    const targetSwayZ = THREE.MathUtils.clamp(-yawDelta * 0.45 + bobX * 3.5, -0.35, 0.35);
    const targetSwayX = THREE.MathUtils.clamp(moveFactor * 0.14 + Math.sin(elapsed * 2.5) * 0.03, -0.25, 0.35);
    const damp = 1 - Math.exp(-9 * dt);
    lanternSwayZ += (targetSwayZ - lanternSwayZ) * damp;
    lanternSwayX += (targetSwayX - lanternSwayX) * damp;
    lanternPivot.rotation.set(lanternSwayX, 0, lanternSwayZ);

    uniforms.uLanternViewPos.value.set(
      rightHandGroup.position.x - 0.02,
      rightHandGroup.position.y - 0.12,
      rightHandGroup.position.z - 0.07
    );

    // Physical Oil Fluid inside glass chamber
    const clampedOil = Math.max(0, Math.min(1, oilRatio));
    oilFluidMesh.visible = clampedOil > 0.01;
    oilFluidMesh.scale.y = Math.max(0.05, clampedOil);

    // Flame & Glass Emissive matching Strong / Low / Off / Ember
    const flicker = 0.88 + Math.sin(elapsed * 17) * 0.09 + Math.cos(elapsed * 29) * 0.07;
    if (lanternState === 'off') {
      lanternFlame.visible = false;
      uniforms.uLanternIntensity.value = 0.08;
      glassMat.opacity = 0.18;
      oilFluidMat.color.setHex(0x634523);
      oilFluidMat.emissive.setHex(0x1f1407);
      oilFluidMat.emissiveIntensity = 0.02;
    } else if (lanternState === 'ember') {
      lanternFlame.visible = true;
      lanternFlame.scale.setScalar(0.32 * flicker);
      flameMat.color.setHex(0xff5e24);
      flameMat.emissive.setHex(0xc93510);
      flameMat.emissiveIntensity = 1.15 * flicker;
      uniforms.uLanternIntensity.value = 0.55 * flicker;
      uniforms.uLanternColor.value.setHex(0xff6b2e);
      glassMat.opacity = 0.24;
      oilFluidMat.color.setHex(0x9e5420);
      oilFluidMat.emissive.setHex(0x6b280b);
      oilFluidMat.emissiveIntensity = 0.25 * flicker;
    } else if (lanternState === 'low') {
      lanternFlame.visible = true;
      lanternFlame.scale.setScalar(0.62 * flicker);
      flameMat.color.setHex(0xffc978);
      flameMat.emissive.setHex(0xe87b22);
      flameMat.emissiveIntensity = 1.45 * flicker;
      uniforms.uLanternIntensity.value = 1.35 * flicker;
      uniforms.uLanternColor.value.setHex(0xff9f45);
      glassMat.opacity = 0.28;
      oilFluidMat.color.setHex(0xe88b27);
      oilFluidMat.emissive.setHex(0x944808);
      oilFluidMat.emissiveIntensity = 0.48 * flicker;
    } else {
      lanternFlame.visible = true;
      lanternFlame.scale.setScalar(1.08 * flicker);
      flameMat.color.setHex(0xffe69c);
      flameMat.emissive.setHex(0xff942e);
      flameMat.emissiveIntensity = 2.2 * flicker;
      uniforms.uLanternIntensity.value = 2.4 * flicker;
      uniforms.uLanternColor.value.setHex(0xffa64d);
      glassMat.opacity = 0.34;
      oilFluidMat.color.setHex(0xffa636);
      oilFluidMat.emissive.setHex(0xc96910);
      oilFluidMat.emissiveIntensity = 0.95 * flicker;
    }

    // Left hand raise/lower transition
    const targetLeft = leftItem === 'none' ? 0 : 1;
    leftRaise += (targetLeft - leftRaise) * (1 - Math.exp(-11 * dt));
    leftHandGroup.visible = leftRaise > 0.02;
    leftHandGroup.position.set(
      -0.29 - bobX * 0.6,
      THREE.MathUtils.lerp(-0.68, -0.17 - bobY * 0.7, leftRaise),
      -0.48
    );

    potionGroup.visible = leftItem === 'potion';
    listGroup.visible = leftItem === 'list';
    mapGroup.visible = leftItem === 'map';
    wateringCanGroup.visible = leftItem === 'watering_can';

    // Mounted Giant Dragonfly foreground alpha-test wings & head
    mountedDragonflyGroup.visible = isMounted;
    if (isMounted) {
      const hoverY = Math.sin(elapsed * 4.2) * 0.012 - 0.04;
      const bankZ = THREE.MathUtils.clamp(-yawDelta * 2.6, -0.18, 0.18);
      mountedDragonflyGroup.position.set(0, hoverY, 0);
      mountedDragonflyGroup.rotation.set(0, 0, bankZ);
      dfWings.forEach((w, idx) => {
        w.mesh.rotation.z = Math.sin(elapsed * 34 + idx * 0.6) * 0.32 * w.side;
      });
    }
  };

  return {
    scene,
    camera,
    uniforms,
    rightHandGroup,
    lanternPivot,
    lanternFlame,
    oilFluidMesh,
    leftHandGroup,
    potionGroup,
    listGroup,
    mapGroup,
    wateringCanGroup,
    mountedDragonflyGroup,
    updateDeliveryListTexture,
    updateMapTexture,
    update,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
