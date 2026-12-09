import * as THREE from 'three';
import {
  applyPs1Shader,
  createPs1Uniforms,
  type Ps1Uniforms,
} from './ps1Materials';

export interface ViewmodelRig {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  uniforms: Ps1Uniforms;
  parcelBoxGroup: THREE.Group;
  updateParcelBoxTexture: (townName: string, potionName: string, reinforced?: boolean) => void;
  update: (
    elapsed: number,
    walkDistance: number,
    speed: number,
    isMounted: boolean,
    headBobEnabled: boolean,
    isCarryingBox: boolean,
    ps1JitterEnabled: boolean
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
 * Viewmodel rig strictly limited to the carried Caixa Embalada (isCarryingBox === true).
 * All other items (lantern, map, loose potion, delivery list, watering can) have no 3D camera meshes.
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
  // Waist-height warm lantern light below camera illuminates the carried crate subtly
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
    ps1JitterEnabled: boolean
  ) => {
    uniforms.uTime.value = elapsed;
    uniforms.uPs1Jitter.value = ps1JitterEnabled ? 1.0 : 0.0;
    parcelBoxGroup.visible = isCarryingBox && !isMounted;
    if (!parcelBoxGroup.visible) return;

    const moveFactor = Math.min(1, speed / 7.5);
    const gaitPhase = walkDistance * 1.45;
    const bobX = headBobEnabled && !isMounted ? Math.cos(gaitPhase * 0.5) * 0.012 * moveFactor : 0;
    const bobY =
      headBobEnabled && !isMounted
        ? Math.abs(Math.sin(gaitPhase)) * 0.016 * moveFactor
        : Math.sin(elapsed * 2.2) * 0.005;

    parcelBoxGroup.position.set(-0.08 + bobX, -0.24 - bobY, -0.47);
    parcelBoxGroup.rotation.set(-0.22 + bobY * 0.6, 0.28, -0.03 - bobX * 0.8);
  };

  return {
    scene,
    camera,
    uniforms,
    parcelBoxGroup,
    updateParcelBoxTexture,
    update,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
