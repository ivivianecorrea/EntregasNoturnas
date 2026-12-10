import * as THREE from 'three';
import { applyPs1Shader, type Ps1ShaderOptions, type Ps1Uniforms } from './ps1Materials';
import type { PotionId } from './types';

export interface PotionVisualSpec {
  potionId: PotionId;
  color: number;
  emissive: number;
  highlightColor: number;
  highlightEmissive: number;
  texHex: string;
  darkHex: string;
  rimHex: string;
}

export const POTION_VISUAL_SPECS: Record<PotionId, PotionVisualSpec> = {
  elixir_orvalho: {
    potionId: 'elixir_orvalho',
    color: 0x68d8ff,
    emissive: 0x1e8ab8,
    highlightColor: 0xbef2ff,
    highlightEmissive: 0x52c8f5,
    texHex: '#3baee0',
    darkHex: '#23669e',
    rimHex: '#e8fbff',
  },
  tonico_nevoa: {
    potionId: 'tonico_nevoa',
    color: 0xb97cff,
    emissive: 0x6934b5,
    highlightColor: 0xe6cfff,
    highlightEmissive: 0xa466f2,
    texHex: '#8d52d9',
    darkHex: '#553287',
    rimHex: '#f4ebff',
  },
  essencia_cinzas: {
    potionId: 'essencia_cinzas',
    color: 0x5ac4a3,
    emissive: 0x1f7359,
    highlightColor: 0xb5ffea,
    highlightEmissive: 0x4ed1a8,
    texHex: '#3da888',
    darkHex: '#21634e',
    rimHex: '#e6fff6',
  },
};

export interface PotionModelKit {
  createBottleMesh: (
    potionId: PotionId,
    options?: {
      scale?: number;
      interactableId?: string;
      shelfSlotIndex?: number;
    }
  ) => {
    group: THREE.Group;
    setHighlighted: (highlighted: boolean) => void;
  };
  createEmptyFlaskMesh: (options?: {
    scale?: number;
    interactableId?: string;
  }) => {
    group: THREE.Group;
    setHighlighted: (highlighted: boolean) => void;
  };
  dispose: () => void;
}

function makePotionPixelTex(
  liquidHex: string,
  darkHex: string,
  rimHex: string,
  textures: THREE.Texture[]
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 16;
  cv.height = 16;
  const ctx = cv.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = darkHex;
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = liquidHex;
  ctx.fillRect(1, 2, 14, 12);
  ctx.fillStyle = rimHex;
  ctx.fillRect(3, 3, 2, 7);
  ctx.fillRect(4, 3, 4, 2);
  ctx.fillStyle = darkHex;
  ctx.fillRect(0, 13, 16, 3);

  const tex = new THREE.CanvasTexture(cv);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  textures.push(tex);
  return tex;
}

export function createPotionModelKit(
  uniforms: Ps1Uniforms,
  shaderOpts: Ps1ShaderOptions = { affineScale: 0.55, snapScale: 0.75 }
): PotionModelKit {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const trackMat = (params: THREE.MeshLambertMaterialParameters): THREE.MeshLambertMaterial => {
    const m = applyPs1Shader(new THREE.MeshLambertMaterial(params), uniforms, shaderOpts);
    materials.push(m);
    return m;
  };

  // Shared glass & cork geometries/materials
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.03, 0.055, 6));
  const rimGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.034, 0.018, 6));
  const corkGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.02, 0.038, 6));

  // 1. Elixir de Orvalho: round / bulbous low-poly flask
  const roundLowerGeo = trackGeo(new THREE.CylinderGeometry(0.082, 0.056, 0.075, 8));
  const roundUpperGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.082, 0.075, 8));

  // 2. Tônico de Névoa: tapered conical alchemist flask
  const conicalBodyGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.086, 0.165, 6));

  // 3. Essência de Cinzas: square apothecary bottle
  const squareBodyGeo = trackGeo(new THREE.BoxGeometry(0.125, 0.145, 0.125));
  const squareShoulderGeo = trackGeo(new THREE.BoxGeometry(0.082, 0.026, 0.082));

  const glassMat = trackMat({
    color: 0xd4ebf2,
    emissive: 0x3b4d54,
    emissiveIntensity: 0.25,
  });
  const glassHighlightMat = trackMat({
    color: 0xffffff,
    emissive: 0x89aab5,
    emissiveIntensity: 0.75,
  });
  const corkMat = trackMat({ color: 0x9e6a3b });

  const bodyMats: Record<PotionId, THREE.MeshLambertMaterial> = {} as Record<
    PotionId,
    THREE.MeshLambertMaterial
  >;
  const bodyHighlightMats: Record<PotionId, THREE.MeshLambertMaterial> = {} as Record<
    PotionId,
    THREE.MeshLambertMaterial
  >;

  for (const pid of ['elixir_orvalho', 'tonico_nevoa', 'essencia_cinzas'] as PotionId[]) {
    const spec = POTION_VISUAL_SPECS[pid];
    const tex = makePotionPixelTex(spec.texHex, spec.darkHex, spec.rimHex, textures);
    bodyMats[pid] = trackMat({
      map: tex,
      color: spec.color,
      emissive: spec.emissive,
      emissiveIntensity: 0.85,
    });
    bodyHighlightMats[pid] = trackMat({
      map: tex,
      color: spec.highlightColor,
      emissive: spec.highlightEmissive,
      emissiveIntensity: 1.75,
    });
  }

  const createBottleMesh: PotionModelKit['createBottleMesh'] = (potionId, options = {}) => {
    const group = new THREE.Group();
    const scale = options.scale ?? 1;
    group.scale.setScalar(scale);

    const bodyMeshes: THREE.Mesh[] = [];
    const glassMeshes: THREE.Mesh[] = [];

    let neckY = 0.19;
    let rimY = 0.22;
    let corkY = 0.245;

    if (potionId === 'elixir_orvalho') {
      // Bulbous sky-blue flask
      const lower = new THREE.Mesh(roundLowerGeo, bodyMats[potionId]);
      lower.position.y = 0.0375;
      const upper = new THREE.Mesh(roundUpperGeo, bodyMats[potionId]);
      upper.position.y = 0.1125;
      group.add(lower, upper);
      bodyMeshes.push(lower, upper);
      neckY = 0.175;
      rimY = 0.205;
      corkY = 0.23;
    } else if (potionId === 'tonico_nevoa') {
      // Tapered conical violet flask
      const cone = new THREE.Mesh(conicalBodyGeo, bodyMats[potionId]);
      cone.position.y = 0.0825;
      group.add(cone);
      bodyMeshes.push(cone);
      neckY = 0.19;
      rimY = 0.22;
      corkY = 0.245;
    } else {
      // Square apothecary mint-green bottle
      const box = new THREE.Mesh(squareBodyGeo, bodyMats[potionId]);
      box.position.y = 0.0725;
      const shoulder = new THREE.Mesh(squareShoulderGeo, bodyMats[potionId]);
      shoulder.position.y = 0.155;
      group.add(box, shoulder);
      bodyMeshes.push(box, shoulder);
      neckY = 0.185;
      rimY = 0.215;
      corkY = 0.24;
    }

    const neck = new THREE.Mesh(neckGeo, glassMat);
    neck.position.y = neckY;
    const rim = new THREE.Mesh(rimGeo, glassMat);
    rim.position.y = rimY;
    const cork = new THREE.Mesh(corkGeo, corkMat);
    cork.position.y = corkY;
    group.add(neck, rim, cork);
    glassMeshes.push(neck, rim);

    if (options.interactableId || options.shelfSlotIndex !== undefined) {
      group.traverse((child) => {
        if (options.interactableId) {
          child.userData.interactableId = options.interactableId;
        }
        if (options.shelfSlotIndex !== undefined) {
          child.userData.shelfSlotIndex = options.shelfSlotIndex;
        }
      });
    }

    const setHighlighted = (highlighted: boolean) => {
      const targetBodyMat = highlighted ? bodyHighlightMats[potionId] : bodyMats[potionId];
      const targetGlassMat = highlighted ? glassHighlightMat : glassMat;
      for (const m of bodyMeshes) {
        if (m.material !== targetBodyMat) m.material = targetBodyMat;
      }
      for (const m of glassMeshes) {
        if (m.material !== targetGlassMat) m.material = targetGlassMat;
      }
    };

    return { group, setHighlighted };
  };

  const emptyFlaskLowerGeo = trackGeo(new THREE.CylinderGeometry(0.076, 0.056, 0.075, 8));
  const emptyFlaskUpperGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.076, 0.075, 8));
  const emptyFlaskGlassMat = trackMat({
    color: 0xc8e4ec,
    emissive: 0x3b5862,
    emissiveIntensity: 0.35,
  });
  const emptyFlaskHighlightMat = trackMat({
    color: 0xf4fcff,
    emissive: 0x8cc2d4,
    emissiveIntensity: 0.95,
  });

  const createEmptyFlaskMesh: PotionModelKit['createEmptyFlaskMesh'] = (options = {}) => {
    const group = new THREE.Group();
    const scale = options.scale ?? 1;
    group.scale.setScalar(scale);

    const lower = new THREE.Mesh(emptyFlaskLowerGeo, emptyFlaskGlassMat);
    lower.position.y = 0.0375;
    const upper = new THREE.Mesh(emptyFlaskUpperGeo, emptyFlaskGlassMat);
    upper.position.y = 0.1125;
    const neck = new THREE.Mesh(neckGeo, glassMat);
    neck.position.y = 0.172;
    const rim = new THREE.Mesh(rimGeo, glassMat);
    rim.position.y = 0.202;
    group.add(lower, upper, neck, rim);

    if (options.interactableId) {
      group.traverse((child) => {
        child.userData.interactableId = options.interactableId;
      });
    }

    const bodyMeshes = [lower, upper];
    const rimMeshes = [neck, rim];
    const setHighlighted = (highlighted: boolean) => {
      const targetBody = highlighted ? emptyFlaskHighlightMat : emptyFlaskGlassMat;
      const targetRim = highlighted ? glassHighlightMat : glassMat;
      for (const m of bodyMeshes) {
        if (m.material !== targetBody) m.material = targetBody;
      }
      for (const m of rimMeshes) {
        if (m.material !== targetRim) m.material = targetRim;
      }
    };

    return { group, setHighlighted };
  };

  return {
    createBottleMesh,
    createEmptyFlaskMesh,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
