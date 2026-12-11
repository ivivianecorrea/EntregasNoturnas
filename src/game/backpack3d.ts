import * as THREE from 'three';
import { INGREDIENT_NAMES, POTION_NAMES } from './alchemy';
import { drawPixelSprite, INGREDIENT_SPRITES } from './ingredientSprites';
import { createPotionModelKit } from './potionModels';
import { applyPs1Shader, type Ps1Uniforms } from './ps1Materials';
import type { IngredientId, IngredientInventory, PotionId, PotionInventory } from './types';

export type BackpackItemKind =
  | 'potion'
  | 'healing_potion'
  | 'empty_flask'
  | 'ingredient'
  | 'watering_can'
  | 'bestiary'
  | 'raincoat';

export interface BackpackItemEntry {
  key: string;
  kind: BackpackItemKind;
  potionId?: PotionId;
  ingredientId?: IngredientId;
  name: string;
  count: number;
}

export interface BackpackInventoryState {
  craftedPotions: PotionInventory;
  healingPotions?: number;
  emptyFlasks: number;
  ingredients: IngredientInventory;
  hasWateringCan: boolean;
  hasBestiaryKit: boolean;
  hasRaincoat?: boolean;
  wearingRaincoat?: boolean;
}

export interface Backpack3DRig {
  root: THREE.Group;
  hitTargets: THREE.Object3D[];
  syncInventory: (inv: BackpackInventoryState) => BackpackItemEntry[];
  setPose: (
    worldPos: THREE.Vector3,
    yaw: number,
    animProgress: number,
    hoveredKey: string | null,
    elapsed: number
  ) => void;
  getEntryByObject: (obj: THREE.Object3D) => BackpackItemEntry | null;
  getItemScreenPos: (
    key: string,
    camera: THREE.Camera,
    viewportW: number,
    viewportH: number
  ) => { x: number; y: number } | null;
  dispose: () => void;
}

const ALL_POTIONS: PotionId[] = ['elixir_orvalho', 'tonico_nevoa', 'essencia_cinzas'];
const ALL_INGREDIENTS: IngredientId[] = [
  'flor_orvalho',
  'cogumelo_vidro',
  'folha_cinza',
  'oleo_luminoso',
  'resina',
  'esporo_dourado',
  'lagrima_espelho',
  'seiva_salgueiro',
];

export const BACKPACK_GROUND_CLEARANCE = 0.04;
export const BACKPACK_BASE_HALF_WIDTH = 0.31;
export const BACKPACK_BASE_BACK_EXTENT = 0.245;
export const BACKPACK_BASE_FRONT_EXTENT = 0.27;

/**
 * Computes world-space XZ sample offsets covering the center, corners, and edges
 * of the backpack's base footprint rotated by `yaw` (Three.js Y-up rotation).
 */
export function getBackpackBaseSampleOffsets(yaw: number): Array<{ dx: number; dz: number }> {
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const localPoints: Array<[number, number]> = [
    [0, 0],
    [-BACKPACK_BASE_HALF_WIDTH, -BACKPACK_BASE_BACK_EXTENT],
    [BACKPACK_BASE_HALF_WIDTH, -BACKPACK_BASE_BACK_EXTENT],
    [-BACKPACK_BASE_HALF_WIDTH, BACKPACK_BASE_FRONT_EXTENT],
    [BACKPACK_BASE_HALF_WIDTH, BACKPACK_BASE_FRONT_EXTENT],
    [0, -BACKPACK_BASE_BACK_EXTENT],
    [0, BACKPACK_BASE_FRONT_EXTENT],
    [-BACKPACK_BASE_HALF_WIDTH, 0],
    [BACKPACK_BASE_HALF_WIDTH, 0],
  ];
  return localPoints.map(([lx, lz]) => ({
    dx: lx * cosY + lz * sinY,
    dz: -lx * sinY + lz * cosY,
  }));
}

/**
 * Picks the highest valid ground Y detected beneath the backpack's base footprint
 * so the horizontally level backpack never clips into slopes or floor thresholds.
 */
export function resolveBackpackSurfaceY(sampledYs: readonly number[], fallbackY: number): number {
  let maxY = Number.NEGATIVE_INFINITY;
  for (const y of sampledYs) {
    if (Number.isFinite(y) && y > maxY) {
      maxY = y;
    }
  }
  return Number.isFinite(maxY) ? maxY : fallbackY;
}

export function buildBackpackInventoryEntries(inv: BackpackInventoryState): BackpackItemEntry[] {
  const entries: BackpackItemEntry[] = [];

  const healingCount = Math.max(0, Math.floor(inv.healingPotions ?? 0));
  if (healingCount > 0) {
    entries.push({
      key: 'healing_potion',
      kind: 'healing_potion',
      name: 'Beber Poção de Cura',
      count: healingCount,
    });
  }

  for (const pid of ALL_POTIONS) {
    const count = inv.craftedPotions[pid] ?? 0;
    if (count > 0) {
      entries.push({
        key: `potion:${pid}`,
        kind: 'potion',
        potionId: pid,
        name: POTION_NAMES[pid],
        count,
      });
    }
  }

  if (inv.emptyFlasks > 0) {
    entries.push({
      key: 'empty_flask',
      kind: 'empty_flask',
      name: 'Frasco Vazio',
      count: inv.emptyFlasks,
    });
  }

  if (inv.hasRaincoat && !inv.wearingRaincoat) {
    entries.push({
      key: 'raincoat',
      kind: 'raincoat',
      name: 'Capa de Chuva (Vestir)',
      count: 1,
    });
  }

  if (inv.hasWateringCan) {
    entries.push({
      key: 'watering_can',
      kind: 'watering_can',
      name: 'Regador',
      count: 1,
    });
  }

  if (inv.hasBestiaryKit) {
    entries.push({
      key: 'bestiary',
      kind: 'bestiary',
      name: 'Livro Bestiário',
      count: 1,
    });
  }

  for (const id of ALL_INGREDIENTS) {
    const count = inv.ingredients[id] ?? 0;
    if (count > 0) {
      entries.push({
        key: `ingredient:${id}`,
        kind: 'ingredient',
        ingredientId: id,
        name: INGREDIENT_NAMES[id],
        count,
      });
    }
  }

  return entries;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function makePixelTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  textures: THREE.Texture[]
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
  textures.push(tex);
  return tex;
}

interface SlotNode {
  key: string;
  slotGroup: THREE.Group;
  visualGroup: THREE.Group;
  hitMesh: THREE.Mesh;
  basePos: THREE.Vector3;
  baseScale: number;
  hoverOffsetY: number;
  setHighlighted: (hovered: boolean) => void;
}

export function createBackpack3DRig(uniforms: Ps1Uniforms): Backpack3DRig {
  const root = new THREE.Group();
  root.visible = false;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = (
    params: THREE.MeshLambertMaterialParameters,
    affineScale = 0.55,
    snapScale = 0.72
  ): THREE.MeshLambertMaterial => {
    const m = applyPs1Shader(new THREE.MeshLambertMaterial(params), uniforms, {
      affineScale,
      snapScale,
    });
    materials.push(m);
    return m;
  };

  // 1. Procedural PS1 Leather, Canvas, Interior Lining & Brass Textures
  const canvasTex = makePixelTex(
    16,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const seam = x === 0 || x === s - 1 || y === 0 || y === s - 1;
          const weave = (x + y) % 2 === 0;
          ctx.fillStyle = seam ? '#453523' : weave ? '#755f42' : '#634f36';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures
  );

  const leatherTex = makePixelTex(
    16,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const stitch =
            (x === 1 || x === s - 2) && y % 3 === 0 ? true : (y === 1 || y === s - 2) && x % 3 === 0;
          ctx.fillStyle = stitch
            ? '#8c6137'
            : (x * 3 + y * 5) % 7 === 0
            ? '#522f18'
            : '#3d210f';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures
  );

  const liningTex = makePixelTex(
    16,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = (x + y) % 3 === 0 ? '#2b1a10' : '#21130b';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures
  );

  const brassTex = makePixelTex(
    8,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = (x + y) % 3 === 0 ? '#e3be68' : '#b58838';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures
  );

  const tinTex = makePixelTex(
    16,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const seam = y === 0 || y === s - 1 || y === 8;
          ctx.fillStyle = seam ? '#4c6773' : (x + y) % 4 === 0 ? '#89aab9' : '#6f90a0';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures
  );

  const canvasMat = trackMat({ color: 0xffffff, map: canvasTex, emissive: 0x1e160d, emissiveIntensity: 0.35 });
  const leatherMat = trackMat({ color: 0xffffff, map: leatherTex, emissive: 0x180c06, emissiveIntensity: 0.35 });
  const liningMat = trackMat({ color: 0xffffff, map: liningTex, emissive: 0x160d07, emissiveIntensity: 0.4 });
  const brassMat = trackMat({ color: 0xffffff, map: brassTex, emissive: 0x3b2a10, emissiveIntensity: 0.4 });

  // 2. Rustic Open-Cavity Leather/Canvas Backpack Body (0.62m wide x 0.44m deep)
  // Bottom of bottomBase sits at packBody y=0 (box center 0.02 = half height 0.04/2),
  // raised by BACKPACK_GROUND_CLEARANCE above groundY so the cavity never clips into floors/slopes.
  const packBody = new THREE.Group();
  packBody.position.y = BACKPACK_GROUND_CLEARANCE;
  root.add(packBody);

  const bottomBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.04, 0.44)), leatherMat);
  bottomBase.position.y = 0.02;
  packBody.add(bottomBase);

  const interiorFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.02, 0.37)), liningMat);
  interiorFloor.position.y = 0.045;
  packBody.add(interiorFloor);

  // 4 cavity walls so items sit cleanly inside an open compartment
  const frontWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.16, 0.036)), canvasMat);
  frontWall.position.set(0, 0.12, 0.202);
  const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.21, 0.036)), canvasMat);
  backWall.position.set(0, 0.145, -0.202);
  const leftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.185, 0.37)), canvasMat);
  leftWall.position.set(-0.292, 0.132, 0);
  const rightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.185, 0.37)), canvasMat);
  rightWall.position.set(0.292, 0.132, 0);
  packBody.add(frontWall, backWall, leftWall, rightWall);

  // Leather rim trim & front pouch accent
  const frontPouch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.11, 0.055)), leatherMat);
  frontPouch.position.set(0, 0.09, 0.242);
  const pouchButton = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.032, 0.02)), brassMat);
  pouchButton.position.set(0, 0.115, 0.272);
  packBody.add(frontPouch, pouchButton);

  // Curled leather shoulder straps on the back edge
  const strapBackLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.14, 0.03)), leatherMat);
  strapBackLeft.position.set(-0.17, 0.11, -0.23);
  const strapBackRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.14, 0.03)), leatherMat);
  strapBackRight.position.set(0.17, 0.11, -0.23);
  packBody.add(strapBackLeft, strapBackRight);

  // 3. Articulated Top Leather Flap (hinged along the back upper rim)
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 0.245, -0.202);
  packBody.add(flapPivot);

  const flapTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.64, 0.036, 0.45)), leatherMat);
  flapTop.position.set(0, 0, 0.215);
  flapPivot.add(flapTop);

  const flapLip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.64, 0.095, 0.032)), leatherMat);
  flapLip.position.set(0, -0.048, 0.432);
  flapPivot.add(flapLip);

  const strapTopLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.014, 0.39)), canvasMat);
  strapTopLeft.position.set(-0.17, 0.022, 0.22);
  const strapTopRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.014, 0.39)), canvasMat);
  strapTopRight.position.set(0.17, 0.022, 0.22);
  const buckleLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.034, 0.038)), brassMat);
  buckleLeft.position.set(-0.17, -0.04, 0.442);
  const buckleRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.034, 0.038)), brassMat);
  buckleRight.position.set(0.17, -0.04, 0.442);
  flapPivot.add(strapTopLeft, strapTopRight, buckleLeft, buckleRight);

  // 4. Interior Items Root (sits inside the open cavity on interiorFloor y=0.055)
  const itemsRoot = new THREE.Group();
  itemsRoot.position.y = 0.055;
  packBody.add(itemsRoot);

  const hitProxyMat = new THREE.MeshBasicMaterial({ visible: false });
  materials.push(hitProxyMat);
  const slotHitGeo = trackGeo(new THREE.BoxGeometry(0.115, 0.19, 0.115));

  const potionKit = createPotionModelKit(uniforms, { affineScale: 0.4, snapScale: 0.65 });

  const slotsByKey = new Map<string, SlotNode>();
  const entryByHitUuid = new Map<string, BackpackItemEntry>();
  const activeEntries: BackpackItemEntry[] = [];
  const hitTargets: THREE.Object3D[] = [];

  const registerSlot = (
    key: string,
    visualGroup: THREE.Group,
    hoverOffsetY: number,
    setHighlighted: (hovered: boolean) => void
  ) => {
    const slotGroup = new THREE.Group();
    slotGroup.visible = false;
    slotGroup.add(visualGroup);

    const hitMesh = new THREE.Mesh(slotHitGeo, hitProxyMat);
    hitMesh.position.set(0, 0.085, 0);
    hitMesh.userData.backpackKey = key;
    slotGroup.add(hitMesh);

    itemsRoot.add(slotGroup);
    slotsByKey.set(key, {
      key,
      slotGroup,
      visualGroup,
      hitMesh,
      basePos: new THREE.Vector3(),
      baseScale: 1,
      hoverOffsetY,
      setHighlighted,
    });
  };

  // Pre-build 3 Potion bottle slots
  for (const pid of ALL_POTIONS) {
    const bottle = potionKit.createBottleMesh(pid, { scale: 0.72 });
    registerSlot(`potion:${pid}`, bottle.group, 0.17, bottle.setHighlighted);
  }

  // Pre-build Crimson Healing Potion bottle slot
  const healTex = makePixelTex(
    16,
    (ctx, s) => {
      ctx.fillStyle = '#7a101d';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#db2538';
      ctx.fillRect(1, 2, s - 2, s - 4);
      ctx.fillStyle = '#ffb3be';
      ctx.fillRect(3, 3, 2, 7);
      ctx.fillRect(4, 3, 4, 2);
      ctx.fillStyle = '#630b15';
      ctx.fillRect(0, 13, s, 3);
    },
    textures
  );
  const healBodyMat = trackMat({
    map: healTex,
    color: 0xff4b5e,
    emissive: 0x73101d,
    emissiveIntensity: 0.9,
  });
  const healBodyHoverMat = trackMat({
    map: healTex,
    color: 0xff9aa5,
    emissive: 0xff4d64,
    emissiveIntensity: 1.75,
  });
  const healGlassMat = trackMat({
    color: 0xd4ebf2,
    emissive: 0x3b4d54,
    emissiveIntensity: 0.25,
  });
  const healGlassHoverMat = trackMat({
    color: 0xffffff,
    emissive: 0x89aab5,
    emissiveIntensity: 0.75,
  });
  const healCorkMat = trackMat({ color: 0x9e6a3b });

  const healBottleGroup = new THREE.Group();
  healBottleGroup.scale.setScalar(0.72);
  const healLower = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.082, 0.056, 0.075, 8)),
    healBodyMat
  );
  healLower.position.y = 0.0375;
  const healUpper = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.044, 0.082, 0.075, 8)),
    healBodyMat
  );
  healUpper.position.y = 0.1125;
  const healNeck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.025, 0.03, 0.055, 6)),
    healGlassMat
  );
  healNeck.position.y = 0.175;
  const healRim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.034, 0.018, 6)),
    healGlassMat
  );
  healRim.position.y = 0.205;
  const healCork = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.024, 0.02, 0.038, 6)),
    healCorkMat
  );
  healCork.position.y = 0.23;
  healBottleGroup.add(healLower, healUpper, healNeck, healRim, healCork);

  registerSlot('healing_potion', healBottleGroup, 0.17, (hovered) => {
    const bMat = hovered ? healBodyHoverMat : healBodyMat;
    const gMat = hovered ? healGlassHoverMat : healGlassMat;
    healLower.material = bMat;
    healUpper.material = bMat;
    healNeck.material = gMat;
    healRim.material = gMat;
  });

  // Pre-build Empty Flask slot
  const emptyFlask = potionKit.createEmptyFlaskMesh({ scale: 0.72 });
  registerSlot('empty_flask', emptyFlask.group, 0.17, emptyFlask.setHighlighted);

  // Pre-build 8 Ingredient pixel-art upright cards
  const ingGeo = trackGeo(new THREE.PlaneGeometry(0.095, 0.095));
  const ingBackingGeo = trackGeo(new THREE.BoxGeometry(0.085, 0.018, 0.085));
  const ingBaseMat = trackMat({ color: 0x4b311b, emissive: 0x1a1008, emissiveIntensity: 0.35 });
  const ingBaseHighlightMat = trackMat({ color: 0x855a34, emissive: 0x4d351d, emissiveIntensity: 0.85 });

  for (const id of ALL_INGREDIENTS) {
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

    const normalMat = applyPs1Shader(
      new THREE.MeshLambertMaterial({
        map: tex,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
        emissive: 0x524a3a,
        emissiveMap: tex,
        emissiveIntensity: 0.65,
      }),
      uniforms,
      { affineScale: 0.3, snapScale: 0.65 }
    );
    const hoverMat = applyPs1Shader(
      new THREE.MeshLambertMaterial({
        map: tex,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
        color: 0xffffff,
        emissive: 0xfff0c2,
        emissiveMap: tex,
        emissiveIntensity: 1.5,
      }),
      uniforms,
      { affineScale: 0.3, snapScale: 0.65 }
    );
    materials.push(normalMat, hoverMat);

    const g = new THREE.Group();
    const pedestal = new THREE.Mesh(ingBackingGeo, ingBaseMat);
    pedestal.position.y = 0.009;
    const spriteMesh = new THREE.Mesh(ingGeo, normalMat);
    spriteMesh.position.set(0, 0.068, 0);
    spriteMesh.rotation.x = -0.35;
    g.add(pedestal, spriteMesh);

    registerSlot(`ingredient:${id}`, g, 0.145, (hovered) => {
      spriteMesh.material = hovered ? hoverMat : normalMat;
      pedestal.material = hovered ? ingBaseHighlightMat : ingBaseMat;
    });
  }

  // Pre-build 3D Low-Poly Miniature Watering Can slot
  const canTinMat = trackMat({
    color: 0xffffff,
    map: tinTex,
    emissive: 0x202d36,
    emissiveIntensity: 0.45,
  });
  const canTinHoverMat = trackMat({
    color: 0xdff6ff,
    map: tinTex,
    emissive: 0x6ca9c4,
    emissiveIntensity: 1.15,
  });
  const canBrassHoverMat = trackMat({
    color: 0xfff3c4,
    map: brassTex,
    emissive: 0xb88c32,
    emissiveIntensity: 1.25,
  });

  const canGroup = new THREE.Group();
  const canBodyMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.048, 0.056, 0.095, 8)),
    canTinMat
  );
  canBodyMesh.position.y = 0.048;
  const canSpoutMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.01, 0.018, 0.092, 6)),
    canTinMat
  );
  canSpoutMesh.position.set(0.056, 0.068, 0);
  canSpoutMesh.rotation.z = -0.86;
  const canRoseMesh = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.022, 0.024, 6)), brassMat);
  canRoseMesh.position.set(0.092, 0.1, 0);
  canRoseMesh.rotation.z = -0.86 + Math.PI;
  const canHandleMesh = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.04, 0.008, 4, 8, Math.PI)),
    canTinMat
  );
  canHandleMesh.position.set(-0.005, 0.095, 0);
  canGroup.add(canBodyMesh, canSpoutMesh, canRoseMesh, canHandleMesh);
  canGroup.rotation.y = -0.45;

  registerSlot('watering_can', canGroup, 0.155, (hovered) => {
    const tin = hovered ? canTinHoverMat : canTinMat;
    canBodyMesh.material = tin;
    canSpoutMesh.material = tin;
    canHandleMesh.material = tin;
    canRoseMesh.material = hovered ? canBrassHoverMat : brassMat;
  });

  // Pre-build 3D Low-Poly Miniature Bestiary Book slot
  const bookCoverMat = trackMat({
    color: 0xffffff,
    map: leatherTex,
    emissive: 0x261409,
    emissiveIntensity: 0.45,
  });
  const bookCoverHoverMat = trackMat({
    color: 0xffe4be,
    map: leatherTex,
    emissive: 0x73411a,
    emissiveIntensity: 1.05,
  });
  const bookPagesMat = trackMat({
    color: 0xe6d3aa,
    emissive: 0x3b311e,
    emissiveIntensity: 0.35,
  });

  const bookSlotGroup = new THREE.Group();
  const bkBottom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.108, 0.008, 0.132)), bookCoverMat);
  bkBottom.position.y = 0.008;
  const bkPages = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.098, 0.022, 0.122)), bookPagesMat);
  bkPages.position.y = 0.022;
  const bkTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.108, 0.008, 0.132)), bookCoverMat);
  bkTop.position.y = 0.036;
  const bkClasp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.038, 0.007, 0.048)), brassMat);
  bkClasp.position.set(0, 0.042, 0);
  bookSlotGroup.add(bkBottom, bkPages, bkTop, bkClasp);
  bookSlotGroup.rotation.set(0.32, -0.25, 0);
  bookSlotGroup.position.y = 0.04;

  registerSlot('bestiary', bookSlotGroup, 0.145, (hovered) => {
    const cov = hovered ? bookCoverHoverMat : bookCoverMat;
    bkBottom.material = cov;
    bkTop.material = cov;
    bkClasp.material = hovered ? canBrassHoverMat : brassMat;
  });

  // Pre-build 3D Low-Poly Folded Yellow Raincoat slot
  const raincoatTex = makePixelTex(
    16,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const seam = x === 0 || x === s - 1 || y === 7 || y === 8;
          ctx.fillStyle = seam ? '#a8780e' : (x + y) % 3 === 0 ? '#f7d147' : '#dfa91e';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures
  );
  const raincoatMat = trackMat({
    color: 0xffffff,
    map: raincoatTex,
    emissive: 0x3b2c06,
    emissiveIntensity: 0.45,
  });
  const raincoatHoverMat = trackMat({
    color: 0xfff7cc,
    map: raincoatTex,
    emissive: 0xc2931d,
    emissiveIntensity: 1.15,
  });

  const raincoatGroup = new THREE.Group();
  const coatFoldBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.112, 0.036, 0.118)),
    raincoatMat
  );
  coatFoldBase.position.y = 0.018;
  const coatFoldTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.098, 0.022, 0.098)),
    raincoatMat
  );
  coatFoldTop.position.set(0, 0.044, -0.004);
  const coatHoodRoll = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.024, 0.088, 6)),
    raincoatMat
  );
  coatHoodRoll.rotation.z = Math.PI * 0.5;
  coatHoodRoll.position.set(0, 0.064, -0.022);
  const coatClasp = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.034, 0.012, 0.032)),
    brassMat
  );
  coatClasp.position.set(0, 0.056, 0.022);
  raincoatGroup.add(coatFoldBase, coatFoldTop, coatHoodRoll, coatClasp);
  raincoatGroup.rotation.y = 0.25;

  registerSlot('raincoat', raincoatGroup, 0.145, (hovered) => {
    const rMat = hovered ? raincoatHoverMat : raincoatMat;
    coatFoldBase.material = rMat;
    coatFoldTop.material = rMat;
    coatHoodRoll.material = rMat;
    coatClasp.material = hovered ? canBrassHoverMat : brassMat;
  });

  const syncInventory = (inv: BackpackInventoryState): BackpackItemEntry[] => {
    activeEntries.length = 0;
    hitTargets.length = 0;
    entryByHitUuid.clear();

    for (const slot of slotsByKey.values()) {
      slot.slotGroup.visible = false;
      slot.setHighlighted(false);
    }

    activeEntries.push(...buildBackpackInventoryEntries(inv));

    const total = activeEntries.length;
    if (total === 0) return activeEntries;

    // Distribute items across up to 3 neat rows inside the 0.50m x 0.33m cavity
    const cols = total <= 3 ? total : total <= 8 ? 4 : total <= 15 ? 5 : 6;
    const rows = Math.ceil(total / cols);
    const xSpan = cols > 1 ? Math.min(0.44, (cols - 1) * 0.11) : 0;
    const zSpan = rows > 1 ? Math.min(0.24, (rows - 1) * 0.115) : 0;

    for (let i = 0; i < total; i++) {
      const entry = activeEntries[i];
      const slot = slotsByKey.get(entry.key);
      if (!slot) continue;

      const row = Math.floor(i / cols);
      const rowStart = row * cols;
      const itemsInRow = Math.min(cols, total - rowStart);
      const col = i - rowStart;

      const x =
        itemsInRow > 1
          ? -xSpan * 0.5 + (col / (itemsInRow - 1)) * xSpan
          : 0;
      const z =
        rows > 1
          ? -zSpan * 0.5 + (row / (rows - 1)) * zSpan
          : 0;

      slot.basePos.set(x, 0, z);
      slot.slotGroup.position.copy(slot.basePos);
      slot.slotGroup.scale.setScalar(1);
      slot.slotGroup.visible = true;

      hitTargets.push(slot.hitMesh);
      entryByHitUuid.set(slot.hitMesh.uuid, entry);
    }

    return activeEntries;
  };

  const setPose = (
    worldPos: THREE.Vector3,
    yaw: number,
    animProgress: number,
    hoveredKey: string | null,
    elapsed: number
  ) => {
    const p = Math.max(0, Math.min(1, animProgress));
    root.visible = p > 0.002;
    if (!root.visible) return;

    const slideT = smoothstep(0.0, 0.58, p);
    const flapT = smoothstep(0.36, 1.0, p);

    // Slide from player's left-rear hip onto the ground ahead
    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    const rightX = cosY;
    const rightZ = -sinY;
    const fwdX = -sinY;
    const fwdZ = -cosY;

    const backStartX = worldPos.x - rightX * 0.45 - fwdX * 0.95;
    const backStartZ = worldPos.z - rightZ * 0.45 - fwdZ * 0.95;
    const backStartY = worldPos.y + 0.55;

    const curX = THREE.MathUtils.lerp(backStartX, worldPos.x, slideT);
    const curZ = THREE.MathUtils.lerp(backStartZ, worldPos.z, slideT);
    const arcLift = Math.sin(slideT * Math.PI) * 0.08;
    const curY = THREE.MathUtils.lerp(backStartY, worldPos.y, slideT) + arcLift;

    root.position.set(curX, curY, curZ);
    root.rotation.set(0, yaw + (1 - slideT) * 0.6, 0);

    flapPivot.rotation.x = -2.08 * flapT;

    const itemScale = THREE.MathUtils.clamp((flapT - 0.06) / 0.36, 0.01, 1);
    itemsRoot.visible = flapT > 0.08;
    itemsRoot.scale.setScalar(itemScale);

    if (itemsRoot.visible) {
      for (const entry of activeEntries) {
        const slot = slotsByKey.get(entry.key);
        if (!slot) continue;
        const hovered = hoveredKey === entry.key;
        slot.setHighlighted(hovered);
        const lift = hovered ? 0.026 + Math.sin(elapsed * 5.2) * 0.004 : 0;
        const sc = hovered ? 1.16 : 1.0;
        slot.slotGroup.position.set(slot.basePos.x, slot.basePos.y + lift, slot.basePos.z);
        slot.slotGroup.scale.setScalar(sc);
      }
    }

    root.updateMatrixWorld(true);
  };

  const getEntryByObject = (obj: THREE.Object3D): BackpackItemEntry | null => {
    return entryByHitUuid.get(obj.uuid) ?? null;
  };

  const _projVec = new THREE.Vector3();
  const getItemScreenPos = (
    key: string,
    camera: THREE.Camera,
    viewportW: number,
    viewportH: number
  ): { x: number; y: number } | null => {
    const slot = slotsByKey.get(key);
    if (!slot || !slot.slotGroup.visible || !itemsRoot.visible) return null;
    root.updateMatrixWorld(true);
    _projVec.set(0, slot.hoverOffsetY, 0);
    slot.slotGroup.localToWorld(_projVec);
    _projVec.project(camera);
    if (_projVec.z > 1) return null;
    const x = ((_projVec.x + 1) * 0.5) * viewportW;
    const y = ((-_projVec.y + 1) * 0.5) * viewportH;
    return {
      x: Math.max(90, Math.min(viewportW - 90, x)),
      y: Math.max(52, Math.min(viewportH - 60, y)),
    };
  };

  return {
    root,
    hitTargets,
    syncInventory,
    setPose,
    getEntryByObject,
    getItemScreenPos,
    dispose: () => {
      potionKit.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
