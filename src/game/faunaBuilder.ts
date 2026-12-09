import * as THREE from 'three';
import { CABIN_CENTER, PIER_CENTER, TOWN_A, TOWN_B, TOWN_C } from './physics';
import type { Ps1MaterialSet } from './ps1Materials';
import { distanceToAnyRoad, NARROW_BRIDGES } from './routes';
import type { IngredientId, InteractableInfo, PlantIngredientId } from './types';

export type FaunaSpecies =
  | 'fox'
  | 'deer'
  | 'owl'
  | 'boar'
  | 'beetle'
  | 'frog'
  | 'rabbit'
  | 'squirrel';

export interface FaunaDropMeta {
  label: string;
  hint: string;
  dropLabel: string;
  ingredientId: IngredientId;
  amount: number;
  bonusSeed?: PlantIngredientId;
  bonusLanternOil?: number;
}

export const FAUNA_SPECIES_META: Record<FaunaSpecies, FaunaDropMeta> = {
  fox: {
    label: 'Raposa-Vermelha',
    hint: '[E] Coletar Essência de Brasa (Óleo Luminoso)',
    dropLabel: 'Essência de Brasa',
    ingredientId: 'oleo_luminoso',
    amount: 2,
  },
  deer: {
    label: 'Cervo-da-Clareira',
    hint: '[E] Coletar Musgo de Galhada & Orvalho',
    dropLabel: 'Musgo de Galhada',
    ingredientId: 'flor_orvalho',
    amount: 2,
  },
  owl: {
    label: 'Coruja-do-Bosque',
    hint: '[E] Coletar Penas Noturnas (Folha de Cinza)',
    dropLabel: 'Penas Noturnas',
    ingredientId: 'folha_cinza',
    amount: 2,
  },
  boar: {
    label: 'Javali-das-Raízes',
    hint: '[E] Coletar Trufas & Raízes (Cogumelo Vidro)',
    dropLabel: 'Trufas & Raízes',
    ingredientId: 'cogumelo_vidro',
    amount: 2,
  },
  beetle: {
    label: 'Besouro-Rinoceronte',
    hint: '[E] Coletar Gotas de Óleo Luminoso',
    dropLabel: 'Gotas de Óleo Luminoso',
    ingredientId: 'oleo_luminoso',
    amount: 1,
    bonusLanternOil: 12,
  },
  frog: {
    label: 'Sapo-da-Floresta',
    hint: '[E] Coletar Resina & Muco Mágico',
    dropLabel: 'Resina Mágica',
    ingredientId: 'resina',
    amount: 2,
  },
  rabbit: {
    label: 'Coelho-da-Mata',
    hint: '[E] Coletar Ervas & Semente Silvestre',
    dropLabel: 'Ervas & Semente',
    ingredientId: 'flor_orvalho',
    amount: 1,
    bonusSeed: 'flor_orvalho',
  },
  squirrel: {
    label: 'Esquilo-da-Floresta',
    hint: '[E] Coletar Sementes & Ervas Secas',
    dropLabel: 'Sementes & Ervas',
    ingredientId: 'folha_cinza',
    amount: 1,
    bonusSeed: 'cogumelo_vidro',
  },
};

export interface ForestObstacleCircle {
  x: number;
  z: number;
  radius: number;
}

export interface FaunaPlacement {
  id: string;
  species: FaunaSpecies;
  x: number;
  z: number;
  phase: number;
  roamRadius: number;
}

export interface ForestCritterRig {
  id: string;
  kind: FaunaSpecies;
  ingredientId: IngredientId;
  dropLabel: string;
  amount: number;
  bonusSeed?: PlantIngredientId;
  bonusLanternOil?: number;
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot?: THREE.Group;
  tailPivot?: THREE.Group;
  legs: THREE.Object3D[];
  hindLegs: THREE.Object3D[];
  homeX: number;
  homeZ: number;
  roamRadius: number;
  phase: number;
  cooldown: number;
  interactable: InteractableInfo;
}

function hash2d(x: number, y: number, seed = 401): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function makeNearestTex(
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

export function generateForestFaunaPlacements(
  obstacles: ForestObstacleCircle[],
  rand: () => number
): FaunaPlacement[] {
  const schedule: FaunaSpecies[] = [
    'fox',
    'fox',
    'fox',
    'deer',
    'deer',
    'deer',
    'owl',
    'owl',
    'owl',
    'boar',
    'boar',
    'boar',
    'beetle',
    'beetle',
    'beetle',
    'frog',
    'frog',
    'frog',
    'rabbit',
    'rabbit',
    'squirrel',
    'squirrel',
  ];

  const placements: FaunaPlacement[] = [];

  const isSpotSafe = (x: number, z: number): boolean => {
    // Strictly keep outside cabin yard & garden beds so animals never stick to cabin walls
    if (Math.hypot(x - CABIN_CENTER.x, z - CABIN_CENTER.z) < 17.5) return false;
    // Keep outside pier & pond water body
    if (Math.hypot(x - PIER_CENTER.x, z - PIER_CENTER.z) < 11.5) return false;
    if (Math.hypot(x - PIER_CENTER.x, z - (PIER_CENTER.z + 6.5)) < 9.5) return false;
    // Keep outside town perimeters & narrow bridges
    if (Math.hypot(x - TOWN_A.x, z - TOWN_A.z) < 22) return false;
    if (Math.hypot(x - TOWN_B.x, z - TOWN_B.z) < 22) return false;
    if (Math.hypot(x - TOWN_C.x, z - TOWN_C.z) < 22) return false;
    for (const b of NARROW_BRIDGES) {
      if (Math.hypot(x - b.x, z - b.z) < 12) return false;
    }
    // Sit in forest glades/bushes off cobblestone paths
    if (distanceToAnyRoad(x, z) < 3.6) return false;

    for (const ob of obstacles) {
      if (Math.hypot(x - ob.x, z - ob.z) < ob.radius + 1.85) return false;
    }
    for (const prev of placements) {
      if (Math.hypot(x - prev.x, z - prev.z) < 4.5) return false;
    }
    return true;
  };

  schedule.forEach((species, idx) => {
    const roamRadius =
      species === 'owl' ? 0 : species === 'frog' || species === 'beetle' ? 1.8 : species === 'deer' ? 3.8 : 2.9;

    let chosenX = 0;
    let chosenZ = 0;
    let found = false;

    for (let attempt = 0; attempt < 180; attempt++) {
      const baseAngle = ((idx / schedule.length) * Math.PI * 2) + (rand() - 0.5) * 0.85;
      const dist =
        species === 'owl'
          ? 20 + rand() * 34
          : species === 'deer' || species === 'boar' || species === 'fox'
          ? 22 + rand() * 44
          : 18 + rand() * 34;
      const tx = Math.cos(baseAngle) * dist;
      const tz = Math.sin(baseAngle) * dist + 14;
      if (isSpotSafe(tx, tz)) {
        chosenX = tx;
        chosenZ = tz;
        found = true;
        break;
      }
    }

    if (!found) {
      // Deterministic safe fallback ring in outer forest clearings
      const fallbackAngle = (idx / schedule.length) * Math.PI * 2 + 0.35;
      const fallbackDist = 26 + (idx % 4) * 9;
      chosenX = Math.cos(fallbackAngle) * fallbackDist;
      chosenZ = Math.sin(fallbackAngle) * fallbackDist + 16;
    }

    placements.push({
      id: `fauna-${species}-${idx + 1}`,
      species,
      x: chosenX,
      z: chosenZ,
      phase: rand() * Math.PI * 2,
      roamRadius,
    });
  });

  return placements;
}

export function buildForestFauna(
  root: THREE.Group,
  mats: Ps1MaterialSet,
  obstacles: ForestObstacleCircle[],
  groundHeightAt: (x: number, z: number) => number,
  interactables: InteractableInfo[],
  interactableTargets: THREE.Object3D[],
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  hitProxyMat: THREE.Material,
  tagInteractable: (obj: THREE.Object3D, id: string) => void,
  textures: THREE.Texture[],
  rand: () => number
): ForestCritterRig[] {
  // 32x32 / 64x64 procedural nearest-neighbor pixel textures for all 7 animal families
  const foxFurTex = makeNearestTex(64, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, y, 501);
        ctx.fillStyle = n > 0.72 ? '#d9652b' : n > 0.3 ? '#b8491e' : '#8f3112';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const deerCoatTex = makeNearestTex(64, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const spot = hash2d(Math.floor(x / 4), Math.floor(y / 4), 509) > 0.87;
        const n = hash2d(x, y, 521);
        ctx.fillStyle = spot ? '#e6d3b3' : n > 0.65 ? '#9c6e46' : n > 0.25 ? '#7d5333' : '#5e3b22';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const owlPlumageTex = makeNearestTex(64, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const bar = y % 6 < 2;
        const n = hash2d(x, Math.floor(y / 2), 541);
        ctx.fillStyle = bar ? '#d9cab2' : n > 0.6 ? '#7a6352' : n > 0.25 ? '#594538' : '#3d2e26';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const boarHideTex = makeNearestTex(64, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const bristle = hash2d(x, Math.floor(y / 3), 557);
        ctx.fillStyle = bristle > 0.7 ? '#4a3a35' : bristle > 0.3 ? '#332624' : '#1f1617';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const beetleShellTex = makeNearestTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const seam = x === 15 || x === 16;
        const n = hash2d(x, y, 569);
        ctx.fillStyle = seam ? '#121b2b' : n > 0.72 ? '#2b5e73' : n > 0.32 ? '#1e4259' : '#162c42';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const frogSkinTex = makeNearestTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const wart = hash2d(Math.floor(x / 3), Math.floor(y / 3), 577) > 0.82;
        const n = hash2d(x, y, 587);
        ctx.fillStyle = wart ? '#7da852' : n > 0.6 ? '#4e8048' : '#365e38';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const rabbitFurTex = makeNearestTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, y, 593);
        ctx.fillStyle = n > 0.7 ? '#b8a997' : n > 0.3 ? '#968776' : '#736557';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const squirrelFurTex = makeNearestTex(32, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = hash2d(x, y, 601);
        ctx.fillStyle = n > 0.68 ? '#a85b32' : n > 0.3 ? '#874523' : '#633018';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  textures.push(
    foxFurTex,
    deerCoatTex,
    owlPlumageTex,
    boarHideTex,
    beetleShellTex,
    frogSkinTex,
    rabbitFurTex,
    squirrelFurTex
  );

  // Shared PS1 materials for fauna
  const foxMat = mats.makeMat({ color: 0xffffff, map: foxFurTex });
  const deerMat = mats.makeMat({ color: 0xffffff, map: deerCoatTex });
  const owlMat = mats.makeMat({ color: 0xffffff, map: owlPlumageTex });
  const boarMat = mats.makeMat({ color: 0xffffff, map: boarHideTex });
  const beetleMat = mats.makeMat({ color: 0xffffff, map: beetleShellTex });
  const frogMat = mats.makeMat({ color: 0xffffff, map: frogSkinTex });
  const rabbitMat = mats.makeMat({ color: 0xffffff, map: rabbitFurTex });
  const squirrelMat = mats.makeMat({ color: 0xffffff, map: squirrelFurTex });

  const creamFurMat = mats.makeMat({ color: 0xe8dfd0 });
  const darkHoofMat = mats.makeMat({ color: 0x1d1921 });
  const antlerMat = mats.makeMat({ color: 0xcab99b });
  const tuskMat = mats.makeMat({ color: 0xf0e9d2 });
  const amberEyeMat = mats.makeMat({
    color: 0xffc857,
    emissive: 0xd98a16,
    emissiveIntensity: 0.7,
  });
  const glowAmberSacMat = mats.makeMat({
    color: 0xffb84d,
    emissive: 0xff8c1a,
    emissiveIntensity: 1.4,
  });
  const glowResinMat = mats.makeMat({
    color: 0x8cf07a,
    emissive: 0x3b9e38,
    emissiveIntensity: 0.9,
  });

  // Helper to build a top-pivoted articulated limb (shoulder/hip at y=0, extends downward)
  const makeLeg = (rTop: number, rBot: number, len: number, mat: THREE.Material, footMat?: THREE.Material) => {
    const pivot = new THREE.Group();
    const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rTop, rBot, len, 5)), mat);
    shaft.position.y = -len * 0.5;
    pivot.add(shaft);
    if (footMat) {
      const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rBot * 1.15, rBot * 1.35, len * 0.24, 5)), footMat);
      foot.position.y = -len * 0.9;
      pivot.add(foot);
    }
    return pivot;
  };

  const placements = generateForestFaunaPlacements(obstacles, rand);
  const rigs: ForestCritterRig[] = [];

  for (const p of placements) {
    const gy = groundHeightAt(p.x, p.z);
    const meta = FAUNA_SPECIES_META[p.species];
    const g = new THREE.Group();
    g.position.set(p.x, gy, p.z);

    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    let headPivot: THREE.Group | undefined;
    let tailPivot: THREE.Group | undefined;
    const legs: THREE.Object3D[] = [];
    const hindLegs: THREE.Object3D[] = [];

    if (p.species === 'fox') {
      // Anatomical low-poly Fox: chest + slender waist, raised neck, angular head with snout & pointed ears, 4 socks legs, bushy tail
      const chest = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.14, 0.48, 7)), foxMat);
      chest.rotation.x = Math.PI / 2;
      chest.position.set(0, 0.42, 0.08);
      const rump = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.38, 7)), foxMat);
      rump.rotation.x = Math.PI / 2;
      rump.position.set(0, 0.41, -0.22);
      const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 0.28, 6)), foxMat);
      neck.position.set(0, 0.57, 0.3);
      neck.rotation.x = 0.42;
      const bib = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.24, 5)), creamFurMat);
      bib.position.set(0, 0.46, 0.34);
      bib.rotation.x = Math.PI * 0.88;

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.69, 0.38);
      const cranium = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.14, 0)), foxMat);
      const muzzle = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.085, 0.24, 5)), foxMat);
      muzzle.rotation.x = Math.PI / 2;
      muzzle.position.set(0, -0.02, 0.19);
      const nose = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.03, 0)), darkHoofMat);
      nose.position.set(0, -0.02, 0.31);
      const earGeo = trackGeo(new THREE.ConeGeometry(0.055, 0.15, 4));
      const earL = new THREE.Mesh(earGeo, foxMat);
      earL.position.set(-0.085, 0.14, -0.02);
      earL.rotation.z = 0.18;
      const earR = new THREE.Mesh(earGeo, foxMat);
      earR.position.set(0.085, 0.14, -0.02);
      earR.rotation.z = -0.18;
      const eyeGeo = trackGeo(new THREE.OctahedronGeometry(0.022, 0));
      const eyeL = new THREE.Mesh(eyeGeo, amberEyeMat);
      eyeL.position.set(-0.075, 0.03, 0.1);
      const eyeR = new THREE.Mesh(eyeGeo, amberEyeMat);
      eyeR.position.set(0.075, 0.03, 0.1);
      headPivot.add(cranium, muzzle, nose, earL, earR, eyeL, eyeR);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.42, -0.4);
      const tailMain = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.48, 6)), foxMat);
      tailMain.rotation.x = -Math.PI * 0.62;
      tailMain.position.set(0, -0.06, -0.2);
      const tailTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.18, 5)), creamFurMat);
      tailTip.rotation.x = Math.PI * 0.38;
      tailTip.position.set(0, -0.17, -0.42);
      tailPivot.add(tailMain, tailTip);

      const legFL = makeLeg(0.045, 0.032, 0.36, foxMat, darkHoofMat);
      legFL.position.set(-0.11, 0.36, 0.22);
      const legFR = makeLeg(0.045, 0.032, 0.36, foxMat, darkHoofMat);
      legFR.position.set(0.11, 0.36, 0.22);
      const legBL = makeLeg(0.055, 0.034, 0.36, foxMat, darkHoofMat);
      legBL.position.set(-0.11, 0.36, -0.28);
      const legBR = makeLeg(0.055, 0.034, 0.36, foxMat, darkHoofMat);
      legBR.position.set(0.11, 0.36, -0.28);
      legs.push(legFL, legFR, legBL, legBR);

      bodyPivot.add(chest, rump, neck, bib, headPivot, tailPivot, legFL, legFR, legBL, legBR);
    } else if (p.species === 'deer') {
      // Anatomical low-poly Deer: deep chest, long raised neck, angular antlers, 4 long legs + hooves
      const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.25, 1.05, 7)), deerMat);
      torso.rotation.x = Math.PI / 2;
      torso.position.set(0, 0.92, 0);
      const rumpPatch = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.16, 0)), creamFurMat);
      rumpPatch.position.set(0, 0.92, -0.5);
      const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.19, 0.62, 6)), deerMat);
      neck.position.set(0, 1.24, 0.48);
      neck.rotation.x = 0.36;

      headPivot = new THREE.Group();
      headPivot.position.set(0, 1.54, 0.62);
      const skull = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.16, 0)), deerMat);
      const snout = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.26, 5)), deerMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.03, 0.22);
      const nose = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.032, 0)), darkHoofMat);
      nose.position.set(0, -0.02, 0.34);
      const earGeo = trackGeo(new THREE.ConeGeometry(0.055, 0.18, 4));
      const earL = new THREE.Mesh(earGeo, deerMat);
      earL.position.set(-0.14, 0.12, -0.04);
      earL.rotation.z = 0.65;
      const earR = new THREE.Mesh(earGeo, deerMat);
      earR.position.set(0.14, 0.12, -0.04);
      earR.rotation.z = -0.65;

      // Angular branching antlers
      for (const side of [-1, 1]) {
        const beam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.03, 0.44, 5)), antlerMat);
        beam.position.set(side * 0.12, 0.3, -0.02);
        beam.rotation.z = -side * 0.38;
        beam.rotation.x = -0.22;
        const tine1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.02, 0.2, 4)), antlerMat);
        tine1.position.set(side * 0.2, 0.42, 0.08);
        tine1.rotation.x = 0.45;
        const tine2 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.018, 0.18, 4)), antlerMat);
        tine2.position.set(side * 0.22, 0.48, -0.08);
        tine2.rotation.z = -side * 0.25;
        headPivot.add(beam, tine1, tine2);
      }
      headPivot.add(skull, snout, nose, earL, earR);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.96, -0.54);
      const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.18, 4)), creamFurMat);
      tail.rotation.x = -2.2;
      tailPivot.add(tail);

      const legFL = makeLeg(0.055, 0.036, 0.78, deerMat, darkHoofMat);
      legFL.position.set(-0.15, 0.82, 0.36);
      const legFR = makeLeg(0.055, 0.036, 0.78, deerMat, darkHoofMat);
      legFR.position.set(0.15, 0.82, 0.36);
      const legBL = makeLeg(0.065, 0.038, 0.78, deerMat, darkHoofMat);
      legBL.position.set(-0.15, 0.82, -0.36);
      const legBR = makeLeg(0.065, 0.038, 0.78, deerMat, darkHoofMat);
      legBR.position.set(0.15, 0.82, -0.36);
      legs.push(legFL, legFR, legBL, legBR);

      bodyPivot.add(torso, rumpPatch, neck, headPivot, tailPivot, legFL, legFR, legBL, legBR);
    } else if (p.species === 'owl') {
      // Anatomical low-poly Owl perched on a mossy branch stump / boulder with rotating head & folded wings
      const perchStump = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.36, 1.05, 6)), mats.barkMat);
      perchStump.position.y = 0.52;
      const perchBranch = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 5)), mats.barkMat);
      perchBranch.rotation.z = Math.PI / 2 - 0.15;
      perchBranch.position.set(0.2, 0.98, 0);
      g.add(perchStump, perchBranch);

      bodyPivot.position.set(0, 1.04, 0);
      const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.42, 7)), owlMat);
      torso.position.y = 0.24;
      const belly = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.17, 0)), creamFurMat);
      belly.scale.set(0.9, 1.15, 0.65);
      belly.position.set(0, 0.22, 0.09);

      const wingGeo = trackGeo(new THREE.ConeGeometry(0.13, 0.42, 5));
      const wingL = new THREE.Mesh(wingGeo, owlMat);
      wingL.position.set(-0.19, 0.24, -0.02);
      wingL.rotation.z = -0.22;
      wingL.rotation.x = Math.PI;
      const wingR = new THREE.Mesh(wingGeo, owlMat);
      wingR.position.set(0.19, 0.24, -0.02);
      wingR.rotation.z = 0.22;
      wingR.rotation.x = Math.PI;

      const tailFeathers = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.1, 0.24, 5)), owlMat);
      tailFeathers.position.set(0, 0.04, -0.18);
      tailFeathers.rotation.x = 2.4;

      const talonGeo = trackGeo(new THREE.ConeGeometry(0.04, 0.12, 4));
      const talL = new THREE.Mesh(talonGeo, darkHoofMat);
      talL.position.set(-0.08, 0.02, 0.05);
      const talR = new THREE.Mesh(talonGeo, darkHoofMat);
      talR.position.set(0.08, 0.02, 0.05);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.48, 0.02);
      const headDome = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.18, 0)), owlMat);
      const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 7)), creamFurMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(0, 0, 0.14);
      const eyeGeo = trackGeo(new THREE.OctahedronGeometry(0.042, 0));
      const eyeL = new THREE.Mesh(eyeGeo, amberEyeMat);
      eyeL.position.set(-0.068, 0.02, 0.17);
      const eyeR = new THREE.Mesh(eyeGeo, amberEyeMat);
      eyeR.position.set(0.068, 0.02, 0.17);
      const beak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.032, 0.09, 4)), darkHoofMat);
      beak.rotation.x = Math.PI * 0.72;
      beak.position.set(0, -0.03, 0.19);
      const tuftGeo = trackGeo(new THREE.ConeGeometry(0.045, 0.12, 4));
      const tuftL = new THREE.Mesh(tuftGeo, owlMat);
      tuftL.position.set(-0.12, 0.16, 0.04);
      tuftL.rotation.z = 0.45;
      const tuftR = new THREE.Mesh(tuftGeo, owlMat);
      tuftR.position.set(0.12, 0.16, 0.04);
      tuftR.rotation.z = -0.45;
      headPivot.add(headDome, disc, eyeL, eyeR, beak, tuftL, tuftR);

      bodyPivot.add(torso, belly, wingL, wingR, tailFeathers, talL, talR, headPivot);
    } else if (p.species === 'boar') {
      // Anatomical low-poly Wild Boar: heavy barrel body, dorsal bristle ridge, wide flat snout & curved ivory tusks
      const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.24, 0.72, 7)), boarMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.44, 0);
      const crest = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.1, 0.56, 4)), boarMat);
      crest.rotation.x = Math.PI / 2;
      crest.position.set(0, 0.7, 0.02);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.48, 0.42);
      const skull = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.22, 0)), boarMat);
      const snout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.15, 0.24, 6)), boarMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.05, 0.22);
      const noseDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.04, 6)), creamFurMat);
      noseDisc.rotation.x = Math.PI / 2;
      noseDisc.position.set(0, -0.05, 0.35);
      const tuskGeo = trackGeo(new THREE.ConeGeometry(0.024, 0.16, 4));
      const tuskL = new THREE.Mesh(tuskGeo, tuskMat);
      tuskL.position.set(-0.095, -0.04, 0.28);
      tuskL.rotation.z = 0.52;
      tuskL.rotation.x = 0.35;
      const tuskR = new THREE.Mesh(tuskGeo, tuskMat);
      tuskR.position.set(0.095, -0.04, 0.28);
      tuskR.rotation.z = -0.52;
      tuskR.rotation.x = 0.35;
      const earGeo = trackGeo(new THREE.ConeGeometry(0.06, 0.13, 4));
      const earL = new THREE.Mesh(earGeo, boarMat);
      earL.position.set(-0.14, 0.18, -0.02);
      earL.rotation.z = 0.35;
      const earR = new THREE.Mesh(earGeo, boarMat);
      earR.position.set(0.14, 0.18, -0.02);
      earR.rotation.z = -0.35;
      headPivot.add(skull, snout, noseDisc, tuskL, tuskR, earL, earR);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.5, -0.38);
      const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.035, 0.2, 4)), boarMat);
      tail.rotation.x = -2.1;
      tailPivot.add(tail);

      const legFL = makeLeg(0.065, 0.042, 0.32, boarMat, darkHoofMat);
      legFL.position.set(-0.16, 0.32, 0.22);
      const legFR = makeLeg(0.065, 0.042, 0.32, boarMat, darkHoofMat);
      legFR.position.set(0.16, 0.32, 0.22);
      const legBL = makeLeg(0.07, 0.042, 0.32, boarMat, darkHoofMat);
      legBL.position.set(-0.16, 0.32, -0.22);
      const legBR = makeLeg(0.07, 0.042, 0.32, boarMat, darkHoofMat);
      legBR.position.set(0.16, 0.32, -0.22);
      legs.push(legFL, legFR, legBL, legBR);

      bodyPivot.add(barrel, crest, headPivot, tailPivot, legFL, legFR, legBL, legBR);
    } else if (p.species === 'beetle') {
      // Anatomical low-poly Rhinoceros Beetle: segmented thorax + domed iridescent elytra + curved frontal horn + 6 articulated legs
      const abdomen = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.28, 0)), beetleMat);
      abdomen.scale.set(1.05, 0.72, 1.25);
      abdomen.position.set(0, 0.22, -0.06);
      const thorax = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.22, 6)), beetleMat);
      thorax.rotation.x = Math.PI / 2;
      thorax.position.set(0, 0.22, 0.25);
      const headShield = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.13, 0)), darkHoofMat);
      headShield.position.set(0, 0.19, 0.38);
      const hornBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.055, 0.22, 5)), mats.brassMat);
      hornBase.rotation.x = Math.PI * 0.32;
      hornBase.position.set(0, 0.28, 0.48);
      const hornTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.032, 0.16, 5)), mats.brassMat);
      hornTip.rotation.x = -0.15;
      hornTip.position.set(0, 0.4, 0.56);
      const lanternSac = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.14, 0)), glowAmberSacMat);
      lanternSac.position.set(0, 0.21, -0.36);

      // 6 articulated scuttling legs (3 per side)
      for (const lz of [0.22, 0.02, -0.18]) {
        for (const side of [-1, 1]) {
          const legGroup = new THREE.Group();
          legGroup.position.set(side * 0.22, 0.18, lz);
          const femur = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.022, 0.18, 4)), darkHoofMat);
          femur.rotation.z = side * 1.15;
          femur.position.set(side * 0.08, 0.02, 0);
          const tibia = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.014, 0.2, 4)), darkHoofMat);
          tibia.rotation.z = -side * 0.25;
          tibia.position.set(side * 0.17, -0.08, 0);
          legGroup.add(femur, tibia);
          legs.push(legGroup);
          bodyPivot.add(legGroup);
        }
      }

      bodyPivot.add(abdomen, thorax, headShield, hornBase, hornTip, lanternSac);
    } else if (p.species === 'frog') {
      // Anatomical low-poly Forest Frog: angled crouched body, broad head, protruding eyes, glowing resin throat sac, bent hind legs for jumping
      const torso = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.24, 0)), frogMat);
      torso.scale.set(1.05, 0.72, 1.2);
      torso.rotation.x = -0.32;
      torso.position.set(0, 0.2, -0.02);
      const head = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 0.18, 6)), frogMat);
      head.rotation.x = Math.PI / 2;
      head.position.set(0, 0.28, 0.19);
      const throatSac = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.12, 0)), glowResinMat);
      throatSac.position.set(0, 0.18, 0.24);
      const eyeGeo = trackGeo(new THREE.OctahedronGeometry(0.055, 0));
      const eyeL = new THREE.Mesh(eyeGeo, amberEyeMat);
      eyeL.position.set(-0.11, 0.36, 0.2);
      const eyeR = new THREE.Mesh(eyeGeo, amberEyeMat);
      eyeR.position.set(0.11, 0.36, 0.2);

      // Front supportive legs
      const fLegL = makeLeg(0.032, 0.024, 0.22, frogMat);
      fLegL.position.set(-0.16, 0.2, 0.16);
      const fLegR = makeLeg(0.032, 0.024, 0.22, frogMat);
      fLegR.position.set(0.16, 0.2, 0.16);
      legs.push(fLegL, fLegR);

      // Folded Z-bent hind legs that extend during hops
      for (const side of [-1, 1]) {
        const hindPivot = new THREE.Group();
        hindPivot.position.set(side * 0.2, 0.14, -0.14);
        const thigh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.04, 0.22, 5)), frogMat);
        thigh.rotation.x = -0.95;
        thigh.position.set(0, 0.05, -0.08);
        const shin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.025, 0.24, 5)), frogMat);
        shin.rotation.x = 0.85;
        shin.position.set(0, -0.04, -0.08);
        const foot = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.14, 4)), frogMat);
        foot.rotation.x = Math.PI / 2;
        foot.position.set(0, -0.12, 0.04);
        hindPivot.add(thigh, shin, foot);
        hindLegs.push(hindPivot);
        bodyPivot.add(hindPivot);
      }

      bodyPivot.add(torso, head, throatSac, eyeL, eyeR, fLegL, fLegR);
    } else if (p.species === 'rabbit') {
      // Anatomical low-poly Rabbit: compact haunches, long tall angled ears, cotton tail, bent hind legs
      const haunch = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.2, 0)), rabbitMat);
      haunch.scale.set(0.95, 0.9, 1.25);
      haunch.position.set(0, 0.22, -0.04);
      const chest = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.15, 0.22, 6)), rabbitMat);
      chest.rotation.x = Math.PI * 0.38;
      chest.position.set(0, 0.28, 0.14);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.37, 0.22);
      const skull = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.11, 0)), rabbitMat);
      const nose = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.024, 0)), creamFurMat);
      nose.position.set(0, -0.01, 0.12);
      const earGeo = trackGeo(new THREE.ConeGeometry(0.04, 0.26, 4));
      const earL = new THREE.Mesh(earGeo, rabbitMat);
      earL.position.set(-0.055, 0.19, -0.02);
      earL.rotation.x = -0.2;
      earL.rotation.z = 0.16;
      const earR = new THREE.Mesh(earGeo, rabbitMat);
      earR.position.set(0.055, 0.19, -0.02);
      earR.rotation.x = -0.2;
      earR.rotation.z = -0.16;
      const eyeGeo = trackGeo(new THREE.OctahedronGeometry(0.018, 0));
      const eyeL = new THREE.Mesh(eyeGeo, darkHoofMat);
      eyeL.position.set(-0.065, 0.02, 0.08);
      const eyeR = new THREE.Mesh(eyeGeo, darkHoofMat);
      eyeR.position.set(0.065, 0.02, 0.08);
      headPivot.add(skull, nose, earL, earR, eyeL, eyeR);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.2, -0.28);
      const cottonTail = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.075, 0)), creamFurMat);
      tailPivot.add(cottonTail);

      const fLegL = makeLeg(0.028, 0.02, 0.18, rabbitMat);
      fLegL.position.set(-0.08, 0.18, 0.15);
      const fLegR = makeLeg(0.028, 0.02, 0.18, rabbitMat);
      fLegR.position.set(0.08, 0.18, 0.15);
      legs.push(fLegL, fLegR);

      for (const side of [-1, 1]) {
        const hind = new THREE.Group();
        hind.position.set(side * 0.12, 0.16, -0.1);
        const thigh = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.08, 0)), rabbitMat);
        thigh.scale.set(0.7, 0.9, 1.3);
        const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.032, 0.18, 4)), rabbitMat);
        foot.rotation.x = Math.PI / 2;
        foot.position.set(0, -0.12, 0.06);
        hind.add(thigh, foot);
        hindLegs.push(hind);
        bodyPivot.add(hind);
      }

      bodyPivot.add(haunch, chest, headPivot, tailPivot, fLegL, fLegR);
    } else {
      // Anatomical low-poly Forest Squirrel: agile arched body, cream belly, nimble paws, curved S-tail
      const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.13, 0.34, 6)), squirrelMat);
      torso.rotation.x = Math.PI * 0.42;
      torso.position.set(0, 0.2, 0.02);
      const belly = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.095, 0)), creamFurMat);
      belly.position.set(0, 0.18, 0.05);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.32, 0.18);
      const skull = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.095, 0)), squirrelMat);
      const earGeo = trackGeo(new THREE.ConeGeometry(0.03, 0.085, 4));
      const earL = new THREE.Mesh(earGeo, squirrelMat);
      earL.position.set(-0.05, 0.09, -0.02);
      const earR = new THREE.Mesh(earGeo, squirrelMat);
      earR.position.set(0.05, 0.09, -0.02);
      const eyeGeo = trackGeo(new THREE.OctahedronGeometry(0.018, 0));
      const eyeL = new THREE.Mesh(eyeGeo, darkHoofMat);
      eyeL.position.set(-0.055, 0.02, 0.075);
      const eyeR = new THREE.Mesh(eyeGeo, darkHoofMat);
      eyeR.position.set(0.055, 0.02, 0.075);
      headPivot.add(skull, earL, earR, eyeL, eyeR);

      // Multi-segment S-curved bushy tail arcing up behind squirrel
      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.16, -0.15);
      const t1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.04, 0.22, 5)), squirrelMat);
      t1.rotation.x = -0.35;
      t1.position.set(0, 0.1, -0.06);
      const t2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.055, 0.24, 5)), squirrelMat);
      t2.rotation.x = 0.25;
      t2.position.set(0, 0.28, -0.08);
      const t3 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.18, 5)), squirrelMat);
      t3.rotation.x = 0.78;
      t3.position.set(0, 0.42, 0.0);
      tailPivot.add(t1, t2, t3);

      const fL = makeLeg(0.024, 0.016, 0.14, squirrelMat);
      fL.position.set(-0.06, 0.14, 0.12);
      const fR = makeLeg(0.024, 0.016, 0.14, squirrelMat);
      fR.position.set(0.06, 0.14, 0.12);
      const bL = makeLeg(0.032, 0.02, 0.16, squirrelMat);
      bL.position.set(-0.08, 0.16, -0.1);
      const bR = makeLeg(0.032, 0.02, 0.16, squirrelMat);
      bR.position.set(0.08, 0.16, -0.1);
      legs.push(fL, fR, bL, bR);

      bodyPivot.add(torso, belly, headPivot, tailPivot, fL, fR, bL, bR);
    }

    // Raycast hit proxy tailored cleanly to species silhouette
    const proxyH = p.species === 'deer' || p.species === 'owl' ? 1.65 : 1.0;
    const hitProxy = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.65, 0.65, proxyH, 6)),
      hitProxyMat
    );
    hitProxy.position.y = proxyH * 0.5;
    g.add(hitProxy);

    tagInteractable(g, p.id);
    root.add(g);
    interactableTargets.push(g);

    const info: InteractableInfo = {
      id: p.id,
      kind: 'critter',
      label: meta.label,
      hint: meta.hint,
      x: p.x,
      y: gy + (p.species === 'owl' ? 1.25 : 0.55),
      z: p.z,
      radius: 3.6,
      ingredientId: meta.ingredientId,
    };
    interactables.push(info);

    rigs.push({
      id: p.id,
      kind: p.species,
      ingredientId: meta.ingredientId,
      dropLabel: meta.dropLabel,
      amount: meta.amount,
      bonusSeed: meta.bonusSeed,
      bonusLanternOil: meta.bonusLanternOil,
      group: g,
      bodyPivot,
      headPivot,
      tailPivot,
      legs,
      hindLegs,
      homeX: p.x,
      homeZ: p.z,
      roamRadius: p.roamRadius,
      phase: p.phase,
      cooldown: 0,
      interactable: info,
    });
  }

  return rigs;
}

export function updateForestFaunaAnimations(
  critters: ForestCritterRig[],
  elapsed: number,
  dt: number,
  isNightWindow: boolean,
  groundHeightAt: (x: number, z: number) => number
) {
  for (const c of critters) {
    c.phase += dt;
    c.cooldown = Math.max(0, c.cooldown - dt);

    // Daytime-exclusive wildlife safely hides in burrows at night (except perched owls)
    const activeVisible = !isNightWindow || c.kind === 'owl';
    c.group.visible = activeVisible;
    if (!activeVisible) continue;

    if (c.kind === 'owl') {
      // Perched owl stays grounded on its branch stump and swivels head vigilantly
      const gy = groundHeightAt(c.homeX, c.homeZ);
      c.group.position.set(c.homeX, gy, c.homeZ);
      if (c.headPivot) {
        c.headPivot.rotation.y = Math.sin(elapsed * 1.15 + c.phase) * 0.95;
        c.headPivot.rotation.z = Math.sin(elapsed * 2.4 + c.phase) * 0.08;
      }
      c.bodyPivot.rotation.x = Math.sin(elapsed * 1.8 + c.phase) * 0.04;
      continue;
    }

    if (c.kind === 'frog' || c.kind === 'rabbit') {
      // Periodic hop wave with extended hind legs during airborne arc
      const cycle = (c.phase * (c.kind === 'rabbit' ? 1.9 : 1.35)) % (Math.PI * 2);
      const rawHop = Math.max(0, Math.sin(cycle));
      const hopHeight = rawHop * (c.kind === 'rabbit' ? 0.42 : 0.34);
      const orbitAngle = c.phase * (c.kind === 'rabbit' ? 0.65 : 0.32);
      const cx = c.homeX + Math.sin(orbitAngle) * c.roamRadius;
      const cz = c.homeZ + Math.cos(orbitAngle * 0.85) * c.roamRadius * 0.8;
      const dx = Math.cos(orbitAngle) * c.roamRadius * (c.kind === 'rabbit' ? 0.65 : 0.32);
      const dz = -Math.sin(orbitAngle * 0.85) * c.roamRadius * 0.8 * 0.85 * (c.kind === 'rabbit' ? 0.65 : 0.32);

      const gy = groundHeightAt(cx, cz);
      c.group.position.set(cx, gy + hopHeight, cz);
      c.group.rotation.y = Math.atan2(dx, dz);

      c.bodyPivot.rotation.x = -rawHop * 0.25;
      c.hindLegs.forEach((hl) => {
        hl.rotation.x = rawHop * 0.72;
      });
      c.legs.forEach((fl, idx) => {
        fl.rotation.x = -rawHop * 0.45 * (idx % 2 === 0 ? 1 : 0.85);
      });
      if (c.headPivot) {
        c.headPivot.rotation.y = Math.sin(c.phase * 3.1) * 0.12;
      }
      c.interactable.x = cx;
      c.interactable.y = gy + 0.45 + hopHeight;
      c.interactable.z = cz;
      continue;
    }

    // Quadruped / 6-legged gait roaming around clearing home coordinate
    const speedRate =
      c.kind === 'squirrel' ? 0.95 : c.kind === 'fox' ? 0.58 : c.kind === 'beetle' ? 0.55 : 0.36;
    const t = c.phase * speedRate;
    const cx = c.homeX + Math.cos(t) * c.roamRadius;
    const cz = c.homeZ + Math.sin(t * 1.25) * c.roamRadius * 0.75;
    const vx = -Math.sin(t) * c.roamRadius * speedRate;
    const vz = Math.cos(t * 1.25) * 1.25 * c.roamRadius * 0.75 * speedRate;

    const gy = groundHeightAt(cx, cz);
    c.group.position.set(cx, gy, cz);
    c.group.rotation.y = Math.atan2(vx, vz);

    const gaitFreq = c.kind === 'beetle' ? 14 : c.kind === 'squirrel' ? 11 : 6.5;
    const gaitAmp = c.kind === 'beetle' ? 0.32 : 0.42;
    c.legs.forEach((leg, i) => {
      const sidePhase = i % 2 === 0 ? 0 : Math.PI;
      const pairPhase = i >= 2 ? Math.PI * 0.65 : 0;
      leg.rotation.x = Math.sin(c.phase * gaitFreq + sidePhase + pairPhase) * gaitAmp;
    });

    if (c.tailPivot) {
      c.tailPivot.rotation.y = Math.sin(c.phase * 4.2) * 0.25;
      c.tailPivot.rotation.x = Math.sin(c.phase * 2.5) * 0.08;
    }
    if (c.headPivot) {
      c.headPivot.rotation.x = Math.sin(c.phase * 1.9) * 0.09;
      c.headPivot.rotation.y = Math.sin(c.phase * 1.3) * 0.14;
    }

    c.interactable.x = cx;
    c.interactable.y = gy + (c.kind === 'deer' ? 1.05 : 0.5);
    c.interactable.z = cz;
  }
}
