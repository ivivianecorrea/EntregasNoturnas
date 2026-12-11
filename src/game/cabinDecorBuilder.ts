import * as THREE from 'three';
import {
  drawCabinPhotoGalleryCanvas,
  ensureBestiaryPixelFontLoaded,
  PHOTO_GALLERY_CANVAS_HEIGHT,
  PHOTO_GALLERY_CANVAS_WIDTH,
  type BestiaryEntryId,
  type ScenicPolaroidPhoto,
} from './bestiary';
import type { Ps1MaterialSet } from './ps1Materials';
import { computeCabinWindowAppearance } from './timeCycle';
import type { InteractableInfo } from './types';

export interface CabinLampPullPhysics {
  lampAngleX: number;
  lampAngleZ: number;
  lampVelX: number;
  lampVelZ: number;
  cordAngleX: number;
  cordAngleZ: number;
  cordVelX: number;
  cordVelZ: number;
  cordPullOffset: number;
  cordPullVel: number;
}

export function createCabinLampPullPhysics(): CabinLampPullPhysics {
  return {
    lampAngleX: 0,
    lampAngleZ: 0,
    lampVelX: 0,
    lampVelZ: 0,
    cordAngleX: 0,
    cordAngleZ: 0,
    cordVelX: 0,
    cordVelZ: 0,
    cordPullOffset: 0,
    cordPullVel: 0,
  };
}

export function impulseCabinLampPull(phys: CabinLampPullPhysics, dirBias = 1): void {
  const s = dirBias >= 0 ? 1 : -1;
  phys.cordPullOffset = Math.max(-0.085, phys.cordPullOffset - 0.068);
  phys.cordPullVel = 0.42;
  phys.cordVelZ += 1.45 * s;
  phys.cordVelX += 0.68;
  phys.lampVelZ += 0.34 * s;
  phys.lampVelX += 0.16;
}

export function stepCabinLampPullPhysics(
  phys: CabinLampPullPhysics,
  dt: number,
  elapsed: number
): void {
  const safeDt = Math.min(Math.max(dt, 0.001), 0.05);

  // Subtle constant indoor air-draft equilibrium target
  const breezeLampX = Math.sin(elapsed * 0.95) * 0.011;
  const breezeLampZ = Math.cos(elapsed * 0.78) * 0.013;
  const breezeCordX = Math.sin(elapsed * 1.45 + 0.6) * 0.022;
  const breezeCordZ = Math.cos(elapsed * 1.18 + 0.2) * 0.026;

  // Damped spring pendulum for main lamp fixture
  const kLamp = 14.0;
  const dLamp = 2.6;
  phys.lampVelX += ((breezeLampX - phys.lampAngleX) * kLamp - phys.lampVelX * dLamp) * safeDt;
  phys.lampVelZ += ((breezeLampZ - phys.lampAngleZ) * kLamp - phys.lampVelZ * dLamp) * safeDt;
  phys.lampAngleX += phys.lampVelX * safeDt;
  phys.lampAngleZ += phys.lampVelZ * safeDt;

  // Secondary faster spring pendulum for braided pull cord
  const kCord = 26.0;
  const dCord = 3.4;
  phys.cordVelX += ((breezeCordX - phys.cordAngleX) * kCord - phys.cordVelX * dCord) * safeDt;
  phys.cordVelZ += ((breezeCordZ - phys.cordAngleZ) * kCord - phys.cordVelZ * dCord) * safeDt;
  phys.cordAngleX += phys.cordVelX * safeDt;
  phys.cordAngleZ += phys.cordVelZ * safeDt;

  // Vertical tug rebound spring
  const kPull = 82.0;
  const dPull = 11.5;
  phys.cordPullVel += (-phys.cordPullOffset * kPull - phys.cordPullVel * dPull) * safeDt;
  phys.cordPullOffset += phys.cordPullVel * safeDt;
}

export interface CabinDoorAndKeychainPhysics {
  isOpen: boolean;
  openProgress: number; // 0 = closed, 1 = open
  doorVel: number;
  keychainAngleX: number;
  keychainAngleZ: number;
  keychainVelX: number;
  keychainVelZ: number;
}

export function createCabinDoorAndKeychainPhysics(isOpen = false): CabinDoorAndKeychainPhysics {
  return {
    isOpen,
    openProgress: isOpen ? 1 : 0,
    doorVel: 0,
    keychainAngleX: 0,
    keychainAngleZ: 0,
    keychainVelX: 0,
    keychainVelZ: 0,
  };
}

export function stepCabinDoorAndKeychainPhysics(
  phys: CabinDoorAndKeychainPhysics,
  dt: number,
  elapsed: number
): void {
  const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
  const target = phys.isOpen ? 1 : 0;
  const prevProgress = phys.openProgress;
  const prevVel = phys.doorVel;

  phys.openProgress += (target - phys.openProgress) * (1 - Math.exp(-8.2 * safeDt));
  if (Math.abs(target - phys.openProgress) < 0.002) {
    phys.openProgress = target;
  }

  const nextVel = (phys.openProgress - prevProgress) / safeDt;
  const doorAccel = (nextVel - prevVel) / safeDt;
  phys.doorVel = nextVel;

  // Keychain inertia reacts to door angular swing + subtle indoor air draft
  const draftX = Math.sin(elapsed * 1.35 + 0.4) * 0.02 + Math.abs(nextVel) * 0.055;
  const draftZ = Math.cos(elapsed * 1.05 + 1.1) * 0.018;
  const inertiaKickX = -doorAccel * 0.0085 - nextVel * 0.05;
  const inertiaKickZ = doorAccel * 0.007 + nextVel * 0.035;

  const kKey = 30.0;
  const dKey = 3.7;
  phys.keychainVelX += ((draftX - phys.keychainAngleX) * kKey - phys.keychainVelX * dKey + inertiaKickX) * safeDt;
  phys.keychainVelZ += ((draftZ - phys.keychainAngleZ) * kKey - phys.keychainVelZ * dKey + inertiaKickZ) * safeDt;
  phys.keychainAngleX = Math.max(-0.55, Math.min(0.65, phys.keychainAngleX + phys.keychainVelX * safeDt));
  phys.keychainAngleZ = Math.max(-0.5, Math.min(0.5, phys.keychainAngleZ + phys.keychainVelZ * safeDt));
}

export interface CabinWindowController {
  id: string;
  label: string;
  isOpen: boolean;
  curtainProgress: number; // 0 = open, 1 = closed
  paneMat: THREE.MeshLambertMaterial;
  leftCurtain: THREE.Mesh;
  rightCurtain: THREE.Mesh;
  bounceLight: THREE.PointLight;
}

export interface CabinDecorRefs {
  cabinLights: THREE.PointLight[];
  windowControllers: Map<string, CabinWindowController>;
  triggerLampPull: () => void;
  toggleWindowCurtain: (windowId: string) => boolean | null;
  toggleDoor: () => boolean;
  isDoorOpen: () => boolean;
  setDoorOpenImmediate: (open: boolean) => void;
  getDoorOpenProgress: () => number;
  syncStudyDeskKit: (availableOnDesk: boolean) => void;
  syncPhotoGalleryBoard: (
    discoveredIds: ReadonlyArray<string>,
    photoImages: Partial<Record<BestiaryEntryId, CanvasImageSource>>,
    scenicPhotos?: ReadonlyArray<ScenicPolaroidPhoto>
  ) => void;
  updateCabinAtmosphere: (params: {
    dt: number;
    elapsed: number;
    hourFloat: number;
    rainIntensity: number;
    lightningFlash: number;
    isInCabin: boolean;
    lampBrightness: number;
    cauldronActive: boolean;
  }) => void;
}

interface BuildCabinDecorInput {
  cabinGroup: THREE.Group;
  baseY: number;
  mats: Ps1MaterialSet;
  hitProxyMat: THREE.MeshBasicMaterial;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  textures: THREE.Texture[];
  interactables: InteractableInfo[];
  interactableTargets: THREE.Object3D[];
  centerLampGroup: THREE.Group;
  lampCoreMat: THREE.MeshBasicMaterial;
  cabinLight: THREE.PointLight;
  bedGroup: THREE.Group;
}

function hash2d(x: number, y: number, seed = 41): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function makePixelTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  textures: THREE.Texture[],
  transparent = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  if (transparent) {
    ctx.clearRect(0, 0, w, h);
  }
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textures.push(tex);
  return tex;
}

function tagObj(obj: THREE.Object3D, id: string) {
  obj.traverse((child) => {
    child.userData.interactableId = id;
  });
}

export function buildCozyCabinDecor(input: BuildCabinDecorInput): CabinDecorRefs {
  const {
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
  } = input;

  // =========================================================================
  // 1. WOVEN PIXEL-ART RUGS & FRINGES (Zero collision height)
  // =========================================================================
  const centralRugTex = makePixelTex(
    48,
    56,
    (ctx, w, h) => {
      // Base terracotta weave
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const weft = (x + y) % 2 === 0;
          const n = hash2d(x, y, 12);
          ctx.fillStyle = weft
            ? n > 0.6
              ? '#9c3e2e'
              : '#8a3225'
            : n > 0.55
              ? '#782920'
              : '#853024';
          ctx.fillRect(x, y, 1, 1);
        }
      }
      // Wine outer border & warm cream inner border
      ctx.strokeStyle = '#521b22';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.strokeStyle = '#e5cfa5';
      ctx.lineWidth = 2;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.strokeStyle = '#c98838';
      ctx.lineWidth = 1;
      ctx.strokeRect(9, 9, w - 18, h - 18);

      // Woven diamond pattern & alchemist moon-star medallion in center
      const cx = w / 2;
      const cy = h / 2;
      for (let y = 11; y < h - 11; y++) {
        for (let x = 11; x < w - 11; x++) {
          const dx = Math.abs(x - cx + 0.5);
          const dy = Math.abs(y - cy + 0.5);
          const manh = dx + dy * 0.85;
          if (Math.abs(manh - 14) < 1.2) {
            ctx.fillStyle = '#e5cfa5';
            ctx.fillRect(x, y, 1, 1);
          } else if (Math.abs(manh - 11) < 1.0) {
            ctx.fillStyle = '#632128';
            ctx.fillRect(x, y, 1, 1);
          } else if (manh < 8) {
            ctx.fillStyle = (x + y) % 2 === 0 ? '#5c2029' : '#4a1820';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      // Gold star + crescent in medallion
      ctx.fillStyle = '#f2c86b';
      ctx.fillRect(cx - 1, cy - 5, 2, 10);
      ctx.fillRect(cx - 5, cy - 1, 10, 2);
      ctx.fillRect(cx - 3, cy - 3, 6, 6);
      ctx.fillStyle = '#5c2029';
      ctx.fillRect(cx - 1, cy - 2, 2, 4);
      // Corner geometric motifs
      for (const [mx, my] of [
        [12, 12],
        [w - 15, 12],
        [12, h - 15],
        [w - 15, h - 15],
      ]) {
        ctx.fillStyle = '#e5cfa5';
        ctx.fillRect(mx, my, 3, 3);
        ctx.fillStyle = '#c98838';
        ctx.fillRect(mx + 1, my + 1, 1, 1);
      }
    },
    textures
  );

  const fringeTex = makePixelTex(
    32,
    6,
    (ctx, w, h) => {
      for (let x = 0; x < w; x++) {
        if (x % 2 === 0) {
          const len = 3 + ((x * 3) % 3);
          for (let y = 0; y < Math.min(h, len); y++) {
            ctx.fillStyle = y % 2 === 0 ? '#e3cea6' : '#c9b083';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    },
    textures,
    true
  );

  const centralRugMat = mats.makeMat({ color: 0xffffff, map: centralRugTex }, { affineScale: 0.5 });
  const fringeMat = mats.makeMat({
    color: 0xffffff,
    map: fringeTex,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
  });

  const centralRugGroup = new THREE.Group();
  centralRugGroup.position.set(0, 0.207, 0.26);
  const centralRugMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.012, 2.75)), centralRugMat);
  centralRugGroup.add(centralRugMesh);
  const fringeGeoMain = trackGeo(new THREE.PlaneGeometry(2.15, 0.14));
  const fringeN = new THREE.Mesh(fringeGeoMain, fringeMat);
  fringeN.rotation.x = -Math.PI / 2;
  fringeN.position.set(0, -0.002, -1.44);
  const fringeS = new THREE.Mesh(fringeGeoMain, fringeMat);
  fringeS.rotation.x = -Math.PI / 2;
  fringeS.rotation.z = Math.PI;
  fringeS.position.set(0, -0.002, 1.44);
  centralRugGroup.add(fringeN, fringeS);
  cabinGroup.add(centralRugGroup);

  // Bedside Rug (under wake-up stand pos x=-1.32, z=1.45)
  const bedsideRugTex = makePixelTex(
    24,
    36,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const stripe = y % 6 === 0 || y % 6 === 1;
          const n = hash2d(x, y, 31);
          if (x < 3 || x >= w - 3 || y < 3 || y >= h - 3) {
            ctx.fillStyle = n > 0.5 ? '#8c372b' : '#732920';
          } else if (stripe) {
            ctx.fillStyle = '#d9be91';
          } else {
            ctx.fillStyle = n > 0.5 ? '#c47d3b' : '#b36b2e';
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.strokeStyle = '#4f1d22';
      ctx.lineWidth = 1;
      ctx.strokeRect(4, 4, w - 8, h - 8);
    },
    textures
  );
  const bedsideRugGroup = new THREE.Group();
  bedsideRugGroup.position.set(-1.32, 0.207, 2.23);
  const bedsideRugMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.78, 0.012, 1.62)),
    mats.makeMat({ color: 0xffffff, map: bedsideRugTex }, { affineScale: 0.45 })
  );
  bedsideRugGroup.add(bedsideRugMesh);
  const fringeGeoBed = trackGeo(new THREE.PlaneGeometry(0.78, 0.11));
  const bFringeN = new THREE.Mesh(fringeGeoBed, fringeMat);
  bFringeN.rotation.x = -Math.PI / 2;
  bFringeN.position.set(0, -0.002, -0.86);
  const bFringeS = new THREE.Mesh(fringeGeoBed, fringeMat);
  bFringeS.rotation.x = -Math.PI / 2;
  bFringeS.rotation.z = Math.PI;
  bFringeS.position.set(0, -0.002, 0.86);
  bedsideRugGroup.add(bFringeN, bFringeS);
  cabinGroup.add(bedsideRugGroup);

  // =========================================================================
  // 2. UPGRADED COZY BED TEXTILES (Pillow + Quilted Blanket + Folded Throw)
  // =========================================================================
  const quiltTex = makePixelTex(
    32,
    40,
    (ctx, w, h) => {
      const palette = ['#483c73', '#8c3b36', '#c4833b', '#3b5c58'];
      for (let py = 0; py < 5; py++) {
        for (let px = 0; px < 4; px++) {
          const baseCol = palette[(px + py * 2) % palette.length];
          ctx.fillStyle = baseCol;
          ctx.fillRect(px * 8, py * 8, 8, 8);
          ctx.strokeStyle = '#e3cea6';
          ctx.lineWidth = 1;
          ctx.strokeRect(px * 8 + 0.5, py * 8 + 0.5, 7, 7);
        }
      }
      // Pixel fabric fold shadows near top & bottom edges
      ctx.fillStyle = 'rgba(20, 12, 18, 0.25)';
      ctx.fillRect(0, 4, w, 2);
      ctx.fillRect(0, h - 6, w, 3);
    },
    textures
  );
  const pillowTex = makePixelTex(
    24,
    16,
    (ctx, w, h) => {
      ctx.fillStyle = '#efe5cf';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#c4b18e';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      // Soft pillow center crease & corner stitching
      ctx.fillStyle = '#d6c5a3';
      ctx.fillRect(5, 7, w - 10, 2);
      ctx.fillStyle = '#9e4334';
      ctx.fillRect(3, 3, 2, 2);
      ctx.fillRect(w - 5, 3, 2, 2);
      ctx.fillRect(3, h - 5, 2, 2);
      ctx.fillRect(w - 5, h - 5, 2, 2);
    },
    textures
  );
  const foldedThrowTex = makePixelTex(
    24,
    16,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const foldShadow = y === 4 || y === 10 || y === 15;
          const stripe = y >= 6 && y <= 8;
          ctx.fillStyle = foldShadow ? '#59201f' : stripe ? '#e3c078' : '#963830';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures
  );

  // Crisp headboard & footboard planks tucked tightly inside existing bed bounds
  const headboard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.26, 0.52, 0.08)), mats.barkMat);
  headboard.position.set(-2.4, 0.72, 2.44);
  const footboard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.26, 0.34, 0.08)), mats.barkMat);
  footboard.position.set(-2.4, 0.62, 0.44);
  const mattressSheet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.14, 0.08, 1.9)),
    mats.makeMat({ color: 0xe6dac1 })
  );
  mattressSheet.position.set(-2.4, 0.61, 1.44);
  const quiltedBlanket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.2, 0.14, 1.38)),
    mats.makeMat({ color: 0xffffff, map: quiltTex }, { affineScale: 0.4 })
  );
  quiltedBlanket.position.set(-2.4, 0.68, 1.15);
  const blanketTopCuff = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.21, 0.15, 0.16)),
    mats.makeMat({ color: 0xe8d9bc })
  );
  blanketTopCuff.position.set(-2.4, 0.695, 1.82);
  const foldedBlanket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.22, 0.11, 0.36)),
    mats.makeMat({ color: 0xffffff, map: foldedThrowTex }, { affineScale: 0.4 })
  );
  foldedBlanket.position.set(-2.4, 0.785, 0.68);
  const plumpPillow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.84, 0.17, 0.42)),
    mats.makeMat({ color: 0xffffff, map: pillowTex }, { affineScale: 0.35 })
  );
  plumpPillow.position.set(-2.4, 0.71, 2.16);
  plumpPillow.rotation.x = 0.16;
  bedGroup.add(
    headboard,
    footboard,
    mattressSheet,
    quiltedBlanket,
    blanketTopCuff,
    foldedBlanket,
    plumpPillow
  );

  // =========================================================================
  // 3. THREE RUSTIC WINDOWS + INTERACTIVE CLOTH CURTAINS + WEATHER SKY LIGHT
  // =========================================================================
  const windowGlassTex = makePixelTex(
    16,
    16,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const glint = (x === 3 && y >= 2 && y <= 5) || (x === 4 && y === 2) || (x === 11 && y >= 9 && y <= 11);
          const frost = (x + y) % 5 === 0;
          ctx.fillStyle = glint ? '#ffffff' : frost ? '#e8e4d8' : '#d2d4d9';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures
  );

  const curtainTex = makePixelTex(
    16,
    24,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const pleat = x % 4 === 0;
          const hem = y >= h - 3 || y === 1;
          const stripe = (x + y) % 6 === 0;
          if (hem) ctx.fillStyle = '#e5cfa5';
          else if (pleat) ctx.fillStyle = '#5e2123';
          else if (stripe) ctx.fillStyle = '#a84735';
          else ctx.fillStyle = '#8c3229';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures
  );
  const curtainMat = mats.makeMat(
    { color: 0xffffff, map: curtainTex, side: THREE.DoubleSide },
    { affineScale: 0.4 }
  );

  const winPaneGeo = trackGeo(new THREE.BoxGeometry(1.0, 0.9, 0.42));
  const mullionVGeo = trackGeo(new THREE.BoxGeometry(0.085, 0.94, 0.47));
  const mullionHGeo = trackGeo(new THREE.BoxGeometry(1.04, 0.085, 0.47));
  const frameHGeo = trackGeo(new THREE.BoxGeometry(1.22, 0.09, 0.49));
  const frameVGeo = trackGeo(new THREE.BoxGeometry(0.09, 1.04, 0.49));
  const curtainRodGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 1.38, 6));
  const finialGeo = trackGeo(new THREE.SphereGeometry(0.04, 5, 5));
  const curtainPanelGeo = trackGeo(new THREE.BoxGeometry(0.51, 1.04, 0.055));
  const curtainHitGeo = trackGeo(new THREE.BoxGeometry(1.36, 1.24, 0.56));

  const windowSpecs: Array<{
    id: string;
    label: string;
    x: number;
    y: number;
    z: number;
    rotY: number;
    bounceOffset: [number, number, number];
  }> = [
    {
      id: 'window_curtain_front_left',
      label: 'Janela da Frente (Cama)',
      x: -2.35,
      y: 1.85,
      z: 3.46,
      rotY: 0,
      bounceOffset: [-2.35, 1.85, 2.9],
    },
    {
      id: 'window_curtain_front_right',
      label: 'Janela da Frente (Bancada)',
      x: 2.35,
      y: 1.85,
      z: 3.46,
      rotY: 0,
      bounceOffset: [2.35, 1.85, 2.9],
    },
    {
      id: 'window_curtain_east',
      label: 'Janela Lateral da Cabana',
      x: 3.45,
      y: 1.85,
      z: -0.65,
      rotY: Math.PI / 2,
      bounceOffset: [2.9, 1.85, -0.65],
    },
  ];

  const windowControllers = new Map<string, CabinWindowController>();
  const windowBounceLights: THREE.PointLight[] = [];

  for (const spec of windowSpecs) {
    const winGroup = new THREE.Group();
    winGroup.position.set(spec.x, spec.y, spec.z);
    winGroup.rotation.y = spec.rotY;

    const paneMat = mats.makeMat({
      color: 0xffdca1,
      map: windowGlassTex,
      emissive: 0xe8a45c,
      emissiveIntensity: 0.82,
    });

    const pane = new THREE.Mesh(winPaneGeo, paneMat);
    const mv = new THREE.Mesh(mullionVGeo, mats.barkMat);
    const mh = new THREE.Mesh(mullionHGeo, mats.barkMat);
    const sill = new THREE.Mesh(frameHGeo, mats.barkMat);
    sill.position.y = -0.49;
    const lintel = new THREE.Mesh(frameHGeo, mats.barkMat);
    lintel.position.y = 0.49;
    const stileL = new THREE.Mesh(frameVGeo, mats.barkMat);
    stileL.position.x = -0.54;
    const stileR = new THREE.Mesh(frameVGeo, mats.barkMat);
    stileR.position.x = 0.54;

    // Curtain rod & brass finials on the interior side (-Z in local window coords)
    const rod = new THREE.Mesh(curtainRodGeo, mats.barkMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, 0.56, -0.26);
    const finialL = new THREE.Mesh(finialGeo, mats.brassMat);
    finialL.position.set(-0.7, 0.56, -0.26);
    const finialR = new THREE.Mesh(finialGeo, mats.brassMat);
    finialR.position.set(0.7, 0.56, -0.26);

    const leftCurtain = new THREE.Mesh(curtainPanelGeo, curtainMat);
    leftCurtain.position.set(-0.44, 0.02, -0.25);
    leftCurtain.scale.set(0.36, 1, 1);

    const rightCurtain = new THREE.Mesh(curtainPanelGeo, curtainMat);
    rightCurtain.position.set(0.44, 0.02, -0.25);
    rightCurtain.scale.set(0.36, 1, 1);

    const hitProxy = new THREE.Mesh(curtainHitGeo, hitProxyMat);
    hitProxy.position.set(0, 0.04, -0.24);

    winGroup.add(
      pane,
      mv,
      mh,
      sill,
      lintel,
      stileL,
      stileR,
      rod,
      finialL,
      finialR,
      leftCurtain,
      rightCurtain,
      hitProxy
    );

    tagObj(winGroup, spec.id);
    cabinGroup.add(winGroup);
    interactableTargets.push(winGroup);

    const bounceLight = new THREE.PointLight(0xffcf88, 0.55, 3.6, 1.5);
    bounceLight.position.set(spec.bounceOffset[0], spec.bounceOffset[1], spec.bounceOffset[2]);
    cabinGroup.add(bounceLight);
    windowBounceLights.push(bounceLight);

    windowControllers.set(spec.id, {
      id: spec.id,
      label: spec.label,
      isOpen: true,
      curtainProgress: 0,
      paneMat,
      leftCurtain,
      rightCurtain,
      bounceLight,
    });

    interactables.push({
      id: spec.id,
      kind: 'window_curtain',
      label: spec.label,
      hint: '[E] Fechar Cortina',
      x: spec.bounceOffset[0] * 0.92,
      y: baseY + spec.y,
      z: spec.bounceOffset[2] * 0.92,
      radius: 2.85,
    });
  }

  // =========================================================================
  // 4. ALCHEMIST DECOR: LOW BOOKCASE, STUDY DESK, HANGING HERBS, KETTLES & CRATES
  // =========================================================================
  // A. Low Bookcase tucked neatly into West wall gap between Potion Shelf and Bed
  const bookcaseGroup = new THREE.Group();
  bookcaseGroup.position.set(-3.02, 0.2, 0.6);
  bookcaseGroup.rotation.y = -Math.PI / 2;
  bookcaseGroup.scale.set(0.76, 1, 1);

  const bcBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.96, 0.05)), mats.barkMat);
  bcBack.position.set(0, 0.48, -0.16);
  const bcSideGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.96, 0.36));
  const bcSideL = new THREE.Mesh(bcSideGeo, mats.cabinWallMat);
  bcSideL.position.set(-0.62, 0.48, 0);
  const bcSideR = new THREE.Mesh(bcSideGeo, mats.cabinWallMat);
  bcSideR.position.set(0.62, 0.48, 0);
  const bcPlankGeo = trackGeo(new THREE.BoxGeometry(1.34, 0.06, 0.38));
  const bcTop = new THREE.Mesh(bcPlankGeo, mats.cabinWallMat);
  bcTop.position.set(0, 0.94, 0);
  const bcMid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.05, 0.34)), mats.cabinWallMat);
  bcMid.position.set(0, 0.49, 0);
  const bcBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 0.08, 0.36)), mats.barkMat);
  bcBot.position.set(0, 0.04, 0);
  bookcaseGroup.add(bcBack, bcSideL, bcSideR, bcTop, bcMid, bcBot);

  const bookColors = [0x7d2929, 0x2d4f43, 0x5c3a69, 0x99652b, 0x2f3b5c, 0x693424];
  const bookMats = bookColors.map((col, idx) =>
    mats.makeMat({
      color: col,
      emissive: idx % 2 === 0 ? 0x1a0e08 : 0x000000,
      emissiveIntensity: 0.22,
    })
  );
  // Top & bottom shelf antique books
  const bookSpecs: Array<[number, number, number, number, number, number, number]> = [
    [-0.48, 0.66, 0.02, 0.07, 0.28, 0.22, 0],
    [-0.4, 0.65, 0.01, 0.065, 0.25, 0.22, 1],
    [-0.32, 0.67, 0.02, 0.075, 0.3, 0.22, 2],
    [-0.22, 0.64, 0.01, 0.07, 0.24, 0.22, 3],
    [0.14, 0.65, 0.02, 0.065, 0.26, 0.22, 4],
    [0.22, 0.67, 0.01, 0.07, 0.29, 0.22, 5],
    [0.32, 0.63, 0.03, 0.07, 0.22, 0.22, 0],
    [-0.42, 0.21, 0.01, 0.07, 0.27, 0.22, 4],
    [-0.33, 0.22, 0.02, 0.075, 0.29, 0.22, 2],
    [-0.24, 0.2, 0.01, 0.065, 0.24, 0.22, 1],
    [0.18, 0.14, 0.02, 0.24, 0.07, 0.2, 3], // Horizontal stacked tome
    [0.19, 0.21, 0.01, 0.21, 0.065, 0.18, 5],
  ];
  for (const [bx, by, bz, bw, bh, bd, mIdx] of bookSpecs) {
    const book = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw, bh, bd)), bookMats[mIdx]);
    book.position.set(bx, by, bz);
    bookcaseGroup.add(book);
  }
  // Tiny colorful apothecary flasks on top & shelf
  const tinyVialSpecs: Array<[number, number, number, number]> = [
    [-0.04, 0.59, 0.04, 0x62d9b8],
    [0.04, 0.58, -0.02, 0xeb9b44],
    [-0.36, 1.04, 0.04, 0xb37ce8],
    [-0.26, 1.03, -0.02, 0x6bd4ff],
    [0.02, 0.16, 0.03, 0xf27d63],
  ];
  for (const [vx, vy, vz, vCol] of tinyVialSpecs) {
    const vialMat = mats.makeMat({ color: vCol, emissive: vCol, emissiveIntensity: 0.45 });
    const vial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.048, 0.14, 6)), vialMat);
    vial.position.set(vx, vy, vz);
    const cork = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.024, 0.04, 5)), mats.barkMat);
    cork.position.set(vx, vy + 0.085, vz);
    bookcaseGroup.add(vial, cork);
  }
  // Open parchment diary resting flat on top of bookcase
  const openBook = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.04, 0.22)),
    mats.makeMat({ color: 0xe6d4af })
  );
  openBook.position.set(0.14, 0.99, 0.03);
  openBook.rotation.y = 0.22;
  bookcaseGroup.add(openBook);
  cabinGroup.add(bookcaseGroup);

  // A2. Study Desk + Wooden Chair beneath East lateral window with Polaroid Camera & Bestiary Book
  const studyDeskGroup = new THREE.Group();
  studyDeskGroup.position.set(2.74, 0.2, -0.65);
  studyDeskGroup.rotation.y = -Math.PI / 2; // local +Z faces into cabin (-X), local -Z toward East window

  const deskWoodMat = mats.makeMat({ color: 0x6f4528, map: mats.cabinWallMat.map });
  const deskDarkMat = mats.makeMat({ color: 0x452917, map: mats.barkMat.map });
  const deskBlotterMat = mats.makeMat({ color: 0x2a4536 });
  const parchmentMat = mats.makeMat({ color: 0xead8b1 });

  const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.06, 0.64)), deskWoodMat);
  deskTop.position.set(0, 0.74, 0);
  const deskApron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.1, 0.54)), deskDarkMat);
  deskApron.position.set(0, 0.66, 0);
  const deskPedestal = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.64, 0.56)), deskDarkMat);
  deskPedestal.position.set(-0.39, 0.34, 0);
  const drawerA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.17, 0.03)), deskWoodMat);
  drawerA.position.set(-0.39, 0.52, 0.285);
  const drawerB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.17, 0.03)), deskWoodMat);
  drawerB.position.set(-0.39, 0.3, 0.285);
  const knobA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.03, 0.03)), mats.brassMat);
  knobA.position.set(-0.39, 0.52, 0.31);
  const knobB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.03, 0.03)), mats.brassMat);
  knobB.position.set(-0.39, 0.3, 0.31);

  const legGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.72, 0.07));
  const deskLegR1 = new THREE.Mesh(legGeo, deskDarkMat);
  deskLegR1.position.set(0.54, 0.36, 0.26);
  const deskLegR2 = new THREE.Mesh(legGeo, deskDarkMat);
  deskLegR2.position.set(0.54, 0.36, -0.26);

  // Desk blotter, notes & stacked alchemy research props
  const blotter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.012, 0.38)), deskBlotterMat);
  blotter.position.set(0.04, 0.776, 0.04);

  const noteSheetA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.01, 0.25)), parchmentMat);
  noteSheetA.position.set(0.38, 0.778, -0.08);
  noteSheetA.rotation.y = -0.24;
  const noteSheetB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.01, 0.22)), parchmentMat);
  noteSheetB.position.set(0.35, 0.785, -0.05);
  noteSheetB.rotation.y = 0.14;

  // Stacked books + brass research flask + inkwell on left side of desk
  const stackBook1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.055, 0.19)), bookMats[0]);
  stackBook1.position.set(-0.42, 0.798, -0.14);
  stackBook1.rotation.y = 0.12;
  const stackBook2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.21, 0.05, 0.17)), bookMats[1]);
  stackBook2.position.set(-0.41, 0.85, -0.13);
  stackBook2.rotation.y = -0.15;
  const inkwell = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.04, 0.06, 6)),
    mats.makeMat({ color: 0x202736 })
  );
  inkwell.position.set(0.46, 0.8, 0.16);
  const quill = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.016, 0.17, 4)),
    mats.makeMat({ color: 0xf4ecd8 })
  );
  quill.position.set(0.48, 0.88, 0.16);
  quill.rotation.z = -0.35;

  const researchVial = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.058, 0.14, 6)),
    mats.makeMat({ color: 0x67d8b5, emissive: 0x1a6852, emissiveIntensity: 0.45 })
  );
  researchVial.position.set(-0.45, 0.84, 0.15);
  const brassStand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.03, 6)),
    mats.brassMat
  );
  brassStand.position.set(-0.45, 0.785, 0.15);

  studyDeskGroup.add(
    deskTop,
    deskApron,
    deskPedestal,
    drawerA,
    drawerB,
    knobA,
    knobB,
    deskLegR1,
    deskLegR2,
    blotter,
    noteSheetA,
    noteSheetB,
    stackBook1,
    stackBook2,
    inkwell,
    quill,
    researchVial,
    brassStand
  );

  // Wooden study chair slightly angled in front of desk
  const chairGroup = new THREE.Group();
  chairGroup.position.set(-0.04, 0, 0.52);
  chairGroup.rotation.y = Math.PI + 0.26;
  const chairSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.05, 0.44)), deskWoodMat);
  chairSeat.position.y = 0.45;
  const chairCushion = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.035, 0.36)),
    mats.makeMat({ color: 0x7c342b })
  );
  chairCushion.position.y = 0.49;
  const cLegGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.44, 0.05));
  [
    [-0.17, 0.22, -0.17],
    [0.17, 0.22, -0.17],
    [-0.17, 0.22, 0.17],
    [0.17, 0.22, 0.17],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(cLegGeo, deskDarkMat);
    leg.position.set(lx, ly, lz);
    chairGroup.add(leg);
  });
  const backPostL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.52, 0.05)), deskDarkMat);
  backPostL.position.set(-0.17, 0.72, -0.18);
  const backPostR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.52, 0.05)), deskDarkMat);
  backPostR.position.set(0.17, 0.72, -0.18);
  const backRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.14, 0.045)), deskWoodMat);
  backRail.position.set(0, 0.9, -0.18);
  const backMid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.08, 0.04)), deskWoodMat);
  backMid.position.set(0, 0.7, -0.18);
  chairGroup.add(chairSeat, chairCushion, backPostL, backPostR, backRail, backMid);
  studyDeskGroup.add(chairGroup);

  // Collectible Study Kit on top of Desk: 3D Polaroid Camera (with strap) + Bestiary Book
  const studyDeskKitGroup = new THREE.Group();
  studyDeskKitGroup.position.set(0.04, 0.782, 0.06);

  // 1) Polaroid Camera with rainbow stripe & neck strap
  const deskCamGroup = new THREE.Group();
  deskCamGroup.position.set(0.13, 0.05, 0.02);
  deskCamGroup.rotation.y = -0.34;
  const camBodyWhite = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.095, 0.13)),
    mats.makeMat({ color: 0xebe2cf, emissive: 0x262118, emissiveIntensity: 0.25 })
  );
  camBodyWhite.position.y = 0.045;
  const camBaseDark = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.165, 0.032, 0.15)),
    mats.makeMat({ color: 0x222026 })
  );
  camBaseDark.position.set(0, -0.015, 0.01);
  const camLens = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.04, 8)),
    mats.makeMat({ color: 0x16181f })
  );
  camLens.rotation.x = Math.PI / 2;
  camLens.position.set(0, 0.042, 0.072);
  const camLensGlass = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 8)),
    mats.makeMat({ color: 0x5aa3c8, emissive: 0x204d66, emissiveIntensity: 0.55 })
  );
  camLensGlass.rotation.x = Math.PI / 2;
  camLensGlass.position.set(0, 0.042, 0.09);
  const camRedBtn = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 6)),
    mats.makeMat({ color: 0xd93829, emissive: 0x450d08, emissiveIntensity: 0.45 })
  );
  camRedBtn.rotation.x = Math.PI / 2;
  camRedBtn.position.set(0.052, 0.064, 0.068);
  const camStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.016, 0.05, 0.012)),
    mats.makeMat({ color: 0xe68c32, emissive: 0x592f0b, emissiveIntensity: 0.35 })
  );
  camStripe.position.set(0, 0.014, 0.068);
  const camStrap = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.095, 0.01, 4, 10, Math.PI * 1.15)),
    mats.makeMat({ color: 0x5e3c24 })
  );
  camStrap.rotation.x = Math.PI / 2 - 0.14;
  camStrap.position.set(-0.02, -0.022, -0.04);
  deskCamGroup.add(camBodyWhite, camBaseDark, camLens, camLensGlass, camRedBtn, camStripe, camStrap);

  // 2) Bestiary Book resting right beside the Polaroid camera
  const deskBookGroup = new THREE.Group();
  deskBookGroup.position.set(-0.15, 0.028, 0.02);
  deskBookGroup.rotation.y = 0.22;
  const dbCoverMat = mats.makeMat({
    color: 0x472917,
    emissive: 0x1a0d05,
    emissiveIntensity: 0.28,
  });
  const dbCoverBottom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.21, 0.012, 0.26)), dbCoverMat);
  dbCoverBottom.position.y = -0.02;
  const dbPages = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.19, 0.032, 0.24)), parchmentMat);
  const dbCoverTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.21, 0.012, 0.26)), dbCoverMat);
  dbCoverTop.position.y = 0.022;
  const dbEmblem = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.008, 0.09)), mats.brassMat);
  dbEmblem.position.set(0, 0.028, 0);
  deskBookGroup.add(dbCoverBottom, dbPages, dbCoverTop, dbEmblem);

  studyDeskKitGroup.add(deskCamGroup, deskBookGroup);
  studyDeskGroup.add(studyDeskKitGroup);

  const studyDeskProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 1.15, 0.85)), hitProxyMat);
  studyDeskProxy.position.set(0, 0.62, 0.04);
  studyDeskGroup.add(studyDeskProxy);

  tagObj(studyDeskGroup, 'cabin_study_desk');
  cabinGroup.add(studyDeskGroup);
  interactableTargets.push(studyDeskGroup);
  interactables.push({
    id: 'cabin_study_desk',
    kind: 'study_desk',
    label: 'Escrivaninha de Estudos',
    hint: '[E] Pegar Câmera Polaroid e Bestiário',
    x: 2.66,
    y: baseY + 1.0,
    z: -0.65,
    radius: 3.0,
  });

  const syncStudyDeskKit = (visible: boolean) => {
    studyDeskKitGroup.visible = visible;
  };

  // B. Ceiling Cross-Beams & Hanging Dried Herb Bundles near Workbench
  const beamGeo = trackGeo(new THREE.BoxGeometry(7.0, 0.18, 0.18));
  for (const bz of [-2.15, 0.85]) {
    const beam = new THREE.Mesh(beamGeo, mats.barkMat);
    beam.position.set(0, 3.42, bz);
    cabinGroup.add(beam);
  }

  const driedHerbTex = makePixelTex(
    16,
    24,
    (ctx, w, h) => {
      // Twine tie at top
      ctx.fillStyle = '#c4a876';
      ctx.fillRect(6, 1, 4, 2);
      // Dried stems + sage/lavender/golden marigold blossoms hanging upside down
      for (let stem = 0; stem < 4; stem++) {
        const sx = 4 + stem * 2;
        ctx.fillStyle = '#63593a';
        ctx.fillRect(sx, 3, 1, 13);
        ctx.fillStyle = stem % 2 === 0 ? '#748a5b' : '#9c6b94';
        ctx.fillRect(sx - 1, 10 + (stem % 3), 3, 5);
        ctx.fillStyle = stem === 1 ? '#d9a44e' : '#586e47';
        ctx.fillRect(sx, 14 + (stem % 2) * 2, 2, 4);
      }
      ctx.fillStyle = '#473e28';
      ctx.fillRect(5, 3, 6, 1);
      void w;
      void h;
    },
    textures,
    true
  );
  const driedHerbMat = mats.makeMat({
    color: 0xffffff,
    map: driedHerbTex,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
  });
  const herbCardGeo = trackGeo(new THREE.PlaneGeometry(0.32, 0.48));
  const herbLineGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 4));
  const hangingHerbPivots: Array<{ pivot: THREE.Group; phase: number }> = [];

  for (const [hx, hy, hz, phase] of [
    [-2.35, 3.34, -2.1, 0.3],
    [-1.72, 3.34, -2.18, 1.7],
    [-2.86, 3.34, -1.68, 2.9],
    [2.52, 3.34, -2.08, 4.1],
  ] as Array<[number, number, number, number]>) {
    const pivot = new THREE.Group();
    pivot.position.set(hx, hy, hz);
    const line = new THREE.Mesh(herbLineGeo, mats.makeMat({ color: 0xc2ab80 }));
    line.position.y = -0.12;
    const cardA = new THREE.Mesh(herbCardGeo, driedHerbMat);
    cardA.position.y = -0.34;
    const cardB = new THREE.Mesh(herbCardGeo, driedHerbMat);
    cardB.position.y = -0.34;
    cardB.rotation.y = Math.PI / 2;
    pivot.add(line, cardA, cardB);
    cabinGroup.add(pivot);
    hangingHerbPivots.push({ pivot, phase });
  }

  // C. Copper Kettle & Glazed Mugs on Workbench / Packing Bench (Clear of crates & cauldron)
  const copperMat = mats.makeMat({ color: 0xb8663b, map: mats.brassMat.map });
  const mugMat = mats.makeMat({ color: 0xd9c2a3 });
  const teaLiquidMat = mats.makeMat({ color: 0x8f4920, emissive: 0x3b1a09, emissiveIntensity: 0.35 });

  // Kettle on right back of cauldron bench (-1.56, 1.045, -2.62)
  const kettleGroup = new THREE.Group();
  kettleGroup.position.set(-1.56, 1.045, -2.62);
  const kBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.18, 7)), copperMat);
  kBody.position.y = 0.09;
  const kLid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.09, 0.04, 7)), mats.brassMat);
  kLid.position.y = 0.2;
  const kSpout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.028, 0.13, 5)), copperMat);
  kSpout.position.set(-0.12, 0.13, 0);
  kSpout.rotation.z = 0.72;
  const kHandle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.095, 0.014, 4, 7, Math.PI)), mats.barkMat);
  kHandle.position.y = 0.19;
  kettleGroup.add(kBody, kLid, kSpout, kHandle);
  cabinGroup.add(kettleGroup);

  // Ceramic mug beside kettle (-1.84, 1.045, -2.66) + second mug on packing bench (2.78, 1.05, 1.84)
  const buildMug = (mx: number, my: number, mz: number) => {
    const mg = new THREE.Group();
    mg.position.set(mx, my, mz);
    const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.048, 0.11, 7)), mugMat);
    cup.position.y = 0.055;
    const tea = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.012, 6)), teaLiquidMat);
    tea.position.y = 0.1;
    const handle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.032, 0.01, 4, 6, Math.PI)), mugMat);
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(0.052, 0.055, 0);
    mg.add(cup, tea, handle);
    cabinGroup.add(mg);
  };
  buildMug(-1.84, 1.045, -2.66);
  buildMug(2.78, 1.05, 1.84);

  // D. Corner Crates & Woven Baskets tucked in unused dead corners (Zero walkway blocking)
  const crateMat = mats.makeMat({ color: 0x8a5d3b, map: mats.cabinWallMat.map });
  const wickerMat = mats.makeMat({ color: 0xba8f4a, map: mats.cabinWallMat.map });
  const buildCornerCrate = (cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, rotY = 0) => {
    const crate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sx, sy, sz)), crateMat);
    crate.position.set(cx, cy + sy / 2, cz);
    crate.rotation.y = rotY;
    const rim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sx + 0.03, 0.04, sz + 0.03)), mats.barkMat);
    rim.position.set(cx, cy + sy - 0.02, cz);
    rim.rotation.y = rotY;
    cabinGroup.add(crate, rim);
  };
  const buildFloorBasket = (bx: number, by: number, bz: number, rad = 0.2) => {
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rad, rad * 0.82, 0.28, 7)), wickerMat);
    body.position.y = 0.14;
    const contents = new THREE.Mesh(
      trackGeo(new THREE.DodecahedronGeometry(rad * 0.72, 0)),
      mats.makeMat({ color: 0x5c7849 })
    );
    contents.position.y = 0.26;
    contents.scale.y = 0.5;
    bg.add(body, contents);
    cabinGroup.add(bg);
  };
  // Right-front corner behind packing bench
  buildCornerCrate(2.92, 0.2, 2.9, 0.48, 0.42, 0.48, 0.14);
  buildFloorBasket(2.44, 0.2, 2.98, 0.19);
  // Back-right tucked next to oil barrel stand
  buildFloorBasket(1.42, 0.2, -2.92, 0.18);
  // Back-left tucked between cauldron bench & back wall
  buildCornerCrate(-1.26, 0.2, -2.95, 0.42, 0.34, 0.38, -0.1);

  // =========================================================================
  // 5. WARM HEARTH BRAZIER & CANDLES (Secondary Cozy PS1 Light Sources)
  // =========================================================================
  // Hearth glowing log stove alcove at front face of cauldron bench (-2.62, 0.48, -1.80)
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(-2.62, 0.2, -1.82);
  const hearthFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.56, 0.16)), mats.stoneMat);
  hearthFrame.position.y = 0.28;
  const emberGlowMat = mats.makeMat({
    color: 0xff6e24,
    emissive: 0xff4512,
    emissiveIntensity: 1.55,
  });
  const emberBed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.22, 0.19)), emberGlowMat);
  emberBed.position.y = 0.2;
  const logGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.05, 0.38, 5));
  const logA = new THREE.Mesh(logGeo, mats.barkMat);
  logA.rotation.z = Math.PI / 2;
  logA.rotation.y = 0.2;
  logA.position.set(0, 0.22, 0.09);
  const logB = new THREE.Mesh(logGeo, mats.barkMat);
  logB.rotation.z = Math.PI / 2;
  logB.rotation.y = -0.25;
  logB.position.set(0, 0.28, 0.08);
  hearthGroup.add(hearthFrame, emberBed, logA, logB);
  cabinGroup.add(hearthGroup);

  const hearthLight = new THREE.PointLight(0xff7828, 1.5, 4.9, 1.45);
  hearthLight.position.set(-2.54, 0.85, -1.58);
  cabinGroup.add(hearthLight);

  // Candles with brass holders & flickering warm pixel flames
  const waxCandleMat = mats.makeMat({ color: 0xf2e3c2 });
  const candleFlameMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd166,
      fog: false,
    })
  );
  const candleFlames: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];

  const addCozyCandle = (cx: number, cy: number, cz: number, phase: number) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    const saucer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.095, 0.024, 6)), mats.brassMat);
    saucer.position.y = 0.012;
    const wax = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.14, 6)), waxCandleMat);
    wax.position.y = 0.09;
    const flame = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.032, 0)), candleFlameMat);
    flame.position.y = 0.19;
    flame.scale.set(0.85, 1.35, 0.85);
    cg.add(saucer, wax, flame);
    cabinGroup.add(cg);
    candleFlames.push({ mesh: flame, baseY: 0.19, phase });
  };

  // Packing bench candle
  addCozyCandle(2.86, 1.05, 0.66, 0.4);
  const packCandleLight = new THREE.PointLight(0xffad4d, 1.08, 4.3, 1.45);
  packCandleLight.position.set(2.8, 1.34, 0.68);
  cabinGroup.add(packCandleLight);

  // Small wall sconce shelf & bedside candle above bedhead
  const sconceShelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.05, 0.24)), mats.barkMat);
  sconceShelf.position.set(-3.14, 1.24, 3.0);
  cabinGroup.add(sconceShelf);
  addCozyCandle(-3.12, 1.265, 3.0, 2.1);
  const bedCandleLight = new THREE.PointLight(0xffb55c, 1.0, 4.2, 1.45);
  bedCandleLight.position.set(-2.82, 1.56, 2.96);
  cabinGroup.add(bedCandleLight);

  // Relocated Bookcase top candle + warm desk lamp candle
  addCozyCandle(-3.0, 1.17, 0.98, 3.8);
  const bookcaseCandleLight = new THREE.PointLight(0xffaa48, 0.92, 3.9, 1.45);
  bookcaseCandleLight.position.set(-2.82, 1.46, 0.96);
  cabinGroup.add(bookcaseCandleLight);

  // Study desk candle illumination
  addCozyCandle(2.94, 0.97, -1.06, 5.1);
  const studyCandleLight = new THREE.PointLight(0xffba63, 1.05, 4.1, 1.45);
  studyCandleLight.position.set(2.74, 1.32, -0.96);
  cabinGroup.add(studyCandleLight);

  // =========================================================================
  // 6. INTERACTIVE CENTRAL LAMP PULL CORD + PENDULUM PHYSICS
  // =========================================================================
  // centerLampGroup is anchored at ceiling mount (0, 5.02, 0), lamp core sits at local y = -2.18
  const pullCordTex = makePixelTex(
    8,
    32,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const braid = (x + y) % 3 === 0;
          ctx.fillStyle = braid ? '#e8d7b5' : '#bfaa82';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    textures
  );
  const cordMat = mats.makeMat({ color: 0xffffff, map: pullCordTex });
  const pendantWoodMat = mats.makeMat({ color: 0x693e24, map: mats.barkMat.map });

  const lampCordPivot = new THREE.Group();
  // Offset slightly right-front from lamp core so cord hangs visibly next to the fixture
  lampCordPivot.position.set(0.18, -2.18, 0.1);
  const cordSlideGroup = new THREE.Group();
  lampCordPivot.add(cordSlideGroup);

  const cordLength = 0.9;
  const cordMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.011, 0.011, cordLength, 5)),
    cordMat
  );
  cordMesh.position.y = -cordLength / 2;

  const brassCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.02, 0.028, 0.036, 6)),
    mats.brassMat
  );
  brassCollar.position.y = -cordLength;

  // Carved wooden acorn/teardrop pendant at reachable height (y ~ 1.50 in cabin local space)
  const woodBead = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.044, 0)),
    pendantWoodMat
  );
  woodBead.scale.set(0.88, 1.35, 0.88);
  woodBead.position.y = -cordLength - 0.048;

  const woodTip = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.022, 0.035, 5)),
    mats.brassMat
  );
  woodTip.rotation.x = Math.PI;
  woodTip.position.y = -cordLength - 0.11;

  const cordHitProxy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 1.1, 0.46)),
    hitProxyMat
  );
  cordHitProxy.position.y = -cordLength * 0.56;

  cordSlideGroup.add(cordMesh, brassCollar, woodBead, woodTip, cordHitProxy);
  tagObj(lampCordPivot, 'cabin_lamp_cord');
  centerLampGroup.add(lampCordPivot);
  interactableTargets.push(lampCordPivot);

  interactables.push({
    id: 'cabin_lamp_cord',
    kind: 'lamp_cord',
    label: 'Cordão da Luminária',
    hint: '[E] Puxar Cordão (Apagar Luz Central)',
    x: 0.18,
    y: baseY + 1.9,
    z: 0.1,
    radius: 2.25,
  });

  const lampPhysics = createCabinLampPullPhysics();

  // =========================================================================
  // 7. INTERIOR PARTICLES: DUST MOTES, HEARTH EMBERS & KETTLE STEAM
  // =========================================================================
  const dustCount = 6;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 3.4;
    dustPos[i * 3 + 1] = 0.75 + Math.random() * 2.05;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 3.4;
    dustSeed[i * 3] = Math.random() * Math.PI * 2;
    dustSeed[i * 3 + 1] = 0.25 + Math.random() * 0.35;
    dustSeed[i * 3 + 2] = Math.random() * Math.PI * 2;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xffdf99,
      size: 0.048,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      sizeAttenuation: true,
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  cabinGroup.add(dustPoints);

  const emberCount = 16;
  const emberPos = new Float32Array(emberCount * 3);
  const emberLife = new Float32Array(emberCount);
  const emberSpeed = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    emberPos[i * 3] = -2.62 + (Math.random() - 0.5) * 0.36;
    emberPos[i * 3 + 1] = 0.38 + Math.random() * 1.1;
    emberPos[i * 3 + 2] = -1.78 + (Math.random() - 0.5) * 0.18;
    emberLife[i] = Math.random();
    emberSpeed[i] = 0.35 + Math.random() * 0.32;
  }
  const emberGeo = trackGeo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xff8533,
      size: 0.055,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      sizeAttenuation: true,
    })
  );
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  emberPoints.frustumCulled = false;
  cabinGroup.add(emberPoints);

  const steamCount = 14;
  const steamPos = new Float32Array(steamCount * 3);
  const steamLife = new Float32Array(steamCount);
  const steamSourceIsBench = new Uint8Array(steamCount);
  for (let i = 0; i < steamCount; i++) {
    steamSourceIsBench[i] = i >= 9 ? 1 : 0;
    steamLife[i] = Math.random();
    const isBench = steamSourceIsBench[i] === 1;
    steamPos[i * 3] = isBench ? 2.78 : -1.68;
    steamPos[i * 3 + 1] = (isBench ? 1.16 : 1.24) + steamLife[i] * 0.45;
    steamPos[i * 3 + 2] = isBench ? 1.84 : -2.62;
  }
  const steamGeo = trackGeo(new THREE.BufferGeometry());
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const steamMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xf7efe1,
      size: 0.068,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      sizeAttenuation: true,
    })
  );
  const steamPoints = new THREE.Points(steamGeo, steamMat);
  steamPoints.frustumCulled = false;
  cabinGroup.add(steamPoints);

  // =========================================================================
  // 8. RUSTIC INTERACTIVE DOOR + IRON HINGES + KEY & DRAGONFLY/MUSHROOM KEYCHAIN
  // =========================================================================
  const doorPlankTex = makePixelTex(
    36,
    64,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const plankIdx = Math.floor(x / 9);
          const seam = x % 9 === 0;
          const grain = hash2d(x, Math.floor(y / 3), 211 + plankIdx);
          if (seam) {
            ctx.fillStyle = '#24150e';
          } else {
            ctx.fillStyle = grain > 0.72 ? '#6e452b' : grain > 0.34 ? '#583520' : '#452817';
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }
      // Subtle iron nail studs along top/bottom brace rows
      ctx.fillStyle = '#1f2229';
      for (let px = 4; px < w; px += 9) {
        ctx.fillRect(px, 8, 2, 2);
        ctx.fillRect(px, h - 10, 2, 2);
      }
    },
    textures
  );
  const ironMat = mats.makeMat({ color: 0x2a2e38 });
  const doorPlankMat = mats.makeMat({ color: 0xffffff, map: doorPlankTex }, { affineScale: 0.45 });
  const trimWoodMat = mats.makeMat({ color: 0x3b2316, map: mats.barkMat.map });
  const sidelightGlassMat = mats.makeMat({
    color: 0xffd796,
    emissive: 0xc97f36,
    emissiveIntensity: 0.48,
  });

  // Door Frame Jambs, Threshold, Lintel & Narrow Rustic Sidelights framing [-0.76, +0.76]
  const frameGroup = new THREE.Group();
  const jambGeo = trackGeo(new THREE.BoxGeometry(0.11, 2.48, 0.42));
  const jambL = new THREE.Mesh(jambGeo, trimWoodMat);
  jambL.position.set(-0.79, 1.44, 3.45);
  const jambR = new THREE.Mesh(jambGeo, trimWoodMat);
  jambR.position.set(0.79, 1.44, 3.45);
  const lintelBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.74, 0.14, 0.45)), trimWoodMat);
  lintelBeam.position.set(0, 2.71, 3.45);
  const thresholdSill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.72, 0.045, 0.44)), mats.stoneMat);
  thresholdSill.position.set(0, 0.215, 3.45);
  frameGroup.add(jambL, jambR, lintelBeam, thresholdSill);

  const sidePanelGeo = trackGeo(new THREE.BoxGeometry(0.5, 2.46, 0.3));
  const sideDiamondGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.18, 0.34));
  for (const sx of [-1.09, 1.09]) {
    const sp = new THREE.Mesh(sidePanelGeo, mats.cabinWallMat);
    sp.position.set(sx, 1.43, 3.45);
    const diamond = new THREE.Mesh(sideDiamondGeo, sidelightGlassMat);
    diamond.position.set(sx, 1.82, 3.45);
    diamond.rotation.z = Math.PI / 4;
    frameGroup.add(sp, diamond);
  }
  cabinGroup.add(frameGroup);

  // Hinged Swinging Door Leaf Pivot at left jamb (-0.75, 0.23, 3.45)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.75, 0.23, 3.45);

  const doorLeaf = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.5, 2.42, 0.11)),
    doorPlankMat
  );
  doorLeaf.position.set(0.75, 1.21, 0);
  doorPivot.add(doorLeaf);

  // 3D Z-brace rails & diagonal timber batten on both sides
  const railGeo = trackGeo(new THREE.BoxGeometry(1.44, 0.14, 0.14));
  const topRail = new THREE.Mesh(railGeo, trimWoodMat);
  topRail.position.set(0.75, 2.1, 0);
  const botRail = new THREE.Mesh(railGeo, trimWoodMat);
  botRail.position.set(0.75, 0.34, 0);
  const diagBrace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 2.02, 0.13)), trimWoodMat);
  diagBrace.position.set(0.75, 1.22, 0);
  diagBrace.rotation.z = -0.62;
  doorPivot.add(topRail, botRail, diagBrace);

  // Small rustic upper peep-window inset on the door
  const peepFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.36, 0.135)), trimWoodMat);
  peepFrame.position.set(0.75, 1.76, 0);
  const peepGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.26, 0.145)), sidelightGlassMat);
  peepGlass.position.set(0.75, 1.76, 0);
  const peepCrossV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.28, 0.155)), trimWoodMat);
  peepCrossV.position.set(0.75, 1.76, 0);
  const peepCrossH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.035, 0.155)), trimWoodMat);
  peepCrossH.position.set(0.75, 1.76, 0);
  doorPivot.add(peepFrame, peepGlass, peepCrossV, peepCrossH);

  // 3 Wrought-Iron Strap Hinges + Rivets + Knuckle Barrels
  const hingeStrapGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.075, 0.132));
  const hingeBarrelGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.14, 6));
  const rivetGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.024, 0.145));
  for (const hy of [0.42, 1.22, 2.04]) {
    const strap = new THREE.Mesh(hingeStrapGeo, ironMat);
    strap.position.set(0.2, hy, 0);
    const barrel = new THREE.Mesh(hingeBarrelGeo, ironMat);
    barrel.position.set(0.015, hy, 0.045);
    const r1 = new THREE.Mesh(rivetGeo, mats.brassMat);
    r1.position.set(0.14, hy, 0);
    const r2 = new THREE.Mesh(rivetGeo, mats.brassMat);
    r2.position.set(0.31, hy, 0);
    doorPivot.add(strap, barrel, r1, r2);
  }

  // Brass Handles & Interior Lock Escutcheon Plate
  const handleBackplateGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.3, 0.14));
  const handleBackplate = new THREE.Mesh(handleBackplateGeo, ironMat);
  handleBackplate.position.set(1.33, 1.08, 0);
  const leverStemGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.08, 5));
  const leverBarGeo = trackGeo(new THREE.BoxGeometry(0.13, 0.028, 0.028));
  for (const sideSign of [-1, 1]) {
    const stem = new THREE.Mesh(leverStemGeo, mats.brassMat);
    stem.rotation.x = Math.PI / 2;
    stem.position.set(1.33, 1.15, sideSign * 0.085);
    const bar = new THREE.Mesh(leverBarGeo, mats.brassMat);
    bar.position.set(1.275, 1.15, sideSign * 0.118);
    doorPivot.add(stem, bar);
  }

  // Interior Brass Key in Keyhole (local -Z face = cabin interior side)
  const keyGroup = new THREE.Group();
  keyGroup.position.set(1.33, 0.99, -0.072);
  const keyShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.075, 5)),
    mats.brassMat
  );
  keyShaft.rotation.x = Math.PI / 2;
  keyShaft.position.z = -0.032;
  const keyBow = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.026, 0.008, 4, 8)),
    mats.brassMat
  );
  keyBow.rotation.y = Math.PI / 2;
  keyBow.position.z = -0.078;
  keyGroup.add(keyShaft, keyBow);
  doorPivot.add(keyGroup);

  // Keychain Pivot hanging from the brass key bow: Dragonfly & Mushroom pixel-art charms
  const keychainPivot = new THREE.Group();
  keychainPivot.position.set(1.33, 0.972, -0.15);

  const keyRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.018, 0.0045, 4, 8)),
    mats.brassMat
  );
  const charmCordL = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.055, 4)),
    trimWoodMat
  );
  charmCordL.position.set(-0.014, -0.03, 0);
  charmCordL.rotation.z = -0.26;
  const charmCordR = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.078, 4)),
    trimWoodMat
  );
  charmCordR.position.set(0.014, -0.042, 0);
  charmCordR.rotation.z = 0.22;
  keychainPivot.add(keyRing, charmCordL, charmCordR);

  // Charm 1: Pixel-Art / Low-Poly Dragonfly Pendant
  const dfCharmGroup = new THREE.Group();
  dfCharmGroup.position.set(-0.026, -0.068, 0);
  dfCharmGroup.rotation.z = 0.14;
  const dfCharmWingTex = makePixelTex(
    16,
    10,
    (ctx, w, h) => {
      ctx.fillStyle = '#c8efff';
      ctx.fillRect(1, 2, w - 2, h - 4);
      ctx.fillStyle = '#7bb8e0';
      ctx.fillRect(2, 4, w - 5, 2);
      ctx.strokeStyle = '#eefaff';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 1.5, w - 1, h - 3);
    },
    textures,
    true
  );
  const dfCharmWingMat = mats.makeMat({
    color: 0xffffff,
    map: dfCharmWingTex,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
  });
  const dfCharmBodyMat = mats.makeMat({ color: 0x35ab8f });
  const dfCharmEyeMat = mats.makeMat({ color: 0xffd259, emissive: 0x805a10, emissiveIntensity: 0.35 });

  const dfCharmHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.018, 0.02)), dfCharmBodyMat);
  dfCharmHead.position.y = 0.016;
  const dfCharmEyeL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.009, 0.009, 0.009)), dfCharmEyeMat);
  dfCharmEyeL.position.set(-0.01, 0.019, -0.006);
  const dfCharmEyeR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.009, 0.009, 0.009)), dfCharmEyeMat);
  dfCharmEyeR.position.set(0.01, 0.019, -0.006);
  const dfCharmBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.009, 0.0045, 0.055, 5)), dfCharmBodyMat);
  dfCharmBody.position.y = -0.014;
  const dfCharmWingGeo = trackGeo(new THREE.PlaneGeometry(0.044, 0.022));
  for (const [wx, wy, rz] of [
    [-0.024, 0.005, 0.24],
    [0.024, 0.005, -0.24],
    [-0.02, -0.01, -0.18],
    [0.02, -0.01, 0.18],
  ]) {
    const wMesh = new THREE.Mesh(dfCharmWingGeo, dfCharmWingMat);
    wMesh.position.set(wx, wy, -0.002);
    wMesh.rotation.z = rz;
    dfCharmGroup.add(wMesh);
  }
  dfCharmGroup.add(dfCharmHead, dfCharmEyeL, dfCharmEyeR, dfCharmBody);
  keychainPivot.add(dfCharmGroup);

  // Charm 2: Pixel-Art / Low-Poly Spotted Mushroom Pendant
  const mushCharmGroup = new THREE.Group();
  mushCharmGroup.position.set(0.025, -0.095, 0);
  mushCharmGroup.rotation.z = -0.12;
  const mushCapTex = makePixelTex(
    16,
    12,
    (ctx, w, h) => {
      ctx.fillStyle = '#a83244';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#751f2d';
      ctx.fillRect(0, h - 3, w, 3);
      // Cream polka dots
      ctx.fillStyle = '#f2e4ca';
      ctx.fillRect(2, 2, 3, 3);
      ctx.fillRect(9, 1, 3, 3);
      ctx.fillRect(6, 5, 2, 2);
      ctx.fillRect(12, 5, 2, 2);
    },
    textures
  );
  const mushStem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.012, 0.015, 0.032, 6)),
    mats.makeMat({ color: 0xe8dac0 })
  );
  mushStem.position.y = -0.016;
  const mushCap = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.03, 0.028, 7)),
    mats.makeMat({ color: 0xffffff, map: mushCapTex })
  );
  mushCap.position.y = 0.004;
  mushCharmGroup.add(mushStem, mushCap);
  keychainPivot.add(mushCharmGroup);

  doorPivot.add(handleBackplate, keychainPivot);

  const doorHitProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.62, 2.48, 0.62)), hitProxyMat);
  doorHitProxy.position.set(0.75, 1.22, 0);
  doorPivot.add(doorHitProxy);

  tagObj(doorPivot, 'cabin_door');
  cabinGroup.add(doorPivot);
  interactableTargets.push(doorPivot);

  interactables.push({
    id: 'cabin_door',
    kind: 'cabin_door',
    label: 'Porta da Cabana',
    hint: '[E] Abrir Porta da Cabana',
    x: 0,
    y: baseY + 1.25,
    z: 3.45,
    radius: 2.75,
  });

  const doorPhys = createCabinDoorAndKeychainPhysics(false);

  // =========================================================================
  // 9. COZY DRAGONFLY PLUSHIE ON THE BED QUILT (Non-blocking decor)
  // =========================================================================
  const plushBodyTex = makePixelTex(
    24,
    24,
    (ctx, w, h) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const knit = (x + y) % 2 === 0;
          const n = hash2d(x, y, 73);
          ctx.fillStyle = knit ? (n > 0.5 ? '#48b397' : '#3d9e85') : '#348c75';
          ctx.fillRect(x, y, 1, 1);
        }
      }
      // Soft cream stitched belly stripe & cross-stitch seam
      ctx.fillStyle = '#efe0c4';
      ctx.fillRect(7, 14, 10, 9);
      ctx.fillStyle = '#256151';
      for (let i = 3; i < 20; i += 4) {
        ctx.fillRect(11, i, 2, 1);
        ctx.fillRect(12, i + 1, 1, 1);
      }
    },
    textures
  );
  const plushWingTex = makePixelTex(
    20,
    12,
    (ctx, w, h) => {
      ctx.fillStyle = '#f2e8d5';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#b9dce8';
      ctx.fillRect(2, 2, w - 4, h - 4);
      // Stitched dashed edge border
      ctx.fillStyle = '#876d50';
      for (let x = 1; x < w - 1; x += 3) {
        ctx.fillRect(x, 1, 2, 1);
        ctx.fillRect(x, h - 2, 2, 1);
      }
      for (let y = 1; y < h - 1; y += 3) {
        ctx.fillRect(1, y, 1, 2);
        ctx.fillRect(w - 2, y, 1, 2);
      }
    },
    textures
  );

  const plushMat = mats.makeMat({ color: 0xffffff, map: plushBodyTex }, { affineScale: 0.35 });
  const plushBellyMat = mats.makeMat({ color: 0xefe0c4 });
  const plushWingMat = mats.makeMat({
    color: 0xffffff,
    map: plushWingTex,
    side: THREE.DoubleSide,
  });
  const plushEyeMat = mats.makeMat({ color: 0x1b1514 });
  const plushEyeGlintMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff5dc, fog: false }));
  const plushBlushMat = mats.makeMat({ color: 0xe68a8a });

  const dragonflyPlushGroup = new THREE.Group();
  // Nestled snugly on the folded blanket at the foot-corner of the bed (inside existing bed bounds)
  dragonflyPlushGroup.position.set(-2.06, 0.85, 0.78);
  dragonflyPlushGroup.rotation.set(0.08, 0.74, -0.06);

  // Chubby plush thorax & upturned plush segmented tail
  const plushThorax = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.11, 0)), plushMat);
  plushThorax.scale.set(1.0, 0.95, 1.25);
  plushThorax.position.set(0, 0.09, 0);

  const plushBellyPatch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.06, 0.16)), plushBellyMat);
  plushBellyPatch.position.set(0, 0.04, 0.01);

  const plushTailSeg1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.09, 0.12)), plushMat);
  plushTailSeg1.position.set(0, 0.095, -0.13);
  plushTailSeg1.rotation.x = 0.24;
  const plushTailSeg2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.085, 0.075, 0.11)), plushBellyMat);
  plushTailSeg2.position.set(0, 0.125, -0.22);
  plushTailSeg2.rotation.x = 0.42;
  const plushTailTip = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.055, 0)), plushMat);
  plushTailTip.position.set(0, 0.165, -0.29);

  // Cute round plush head + button eyes + rosy cheeks + stubby felt antennae
  const plushHead = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.115, 0)), plushMat);
  plushHead.position.set(0, 0.165, 0.135);

  const pEyeGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.042, 0.025));
  const pGlintGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.014, 0.01));
  const pBlushGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.018, 0.018));
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(pEyeGeo, plushEyeMat);
    eye.position.set(sx * 0.056, 0.185, 0.225);
    const glint = new THREE.Mesh(pGlintGeo, plushEyeGlintMat);
    glint.position.set(sx * 0.05 + 0.006, 0.195, 0.236);
    const blush = new THREE.Mesh(pBlushGeo, plushBlushMat);
    blush.position.set(sx * 0.072, 0.145, 0.205);
    const antStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.01, 0.075, 4)), plushBellyMat);
    antStem.position.set(sx * 0.042, 0.275, 0.155);
    antStem.rotation.set(0.32, 0, -sx * 0.35);
    const antTip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.022, 0.022)), plushMat);
    antTip.position.set(sx * 0.06, 0.31, 0.175);
    dragonflyPlushGroup.add(eye, glint, blush, antStem, antTip);
  }

  // 4 quilted plush felt wings splayed softly on the back
  const plushWingGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.018, 0.11));
  for (const [wx, wy, wz, ry, rz] of [
    [-0.17, 0.17, 0.03, 0.22, 0.24],
    [0.17, 0.17, 0.03, -0.22, -0.24],
    [-0.15, 0.15, -0.09, -0.2, 0.18],
    [0.15, 0.15, -0.09, 0.2, -0.18],
  ]) {
    const pw = new THREE.Mesh(plushWingGeo, plushWingMat);
    pw.position.set(wx, wy, wz);
    pw.rotation.set(0.08, ry, rz);
    dragonflyPlushGroup.add(pw);
  }

  // Tiny stubby stuffed plush legs tucked beneath
  const pLegGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.045, 0.055));
  for (const [lx, lz] of [
    [-0.075, 0.07],
    [0.075, 0.07],
    [-0.075, -0.04],
    [0.075, -0.04],
  ]) {
    const leg = new THREE.Mesh(pLegGeo, plushBellyMat);
    leg.position.set(lx, 0.02, lz);
    dragonflyPlushGroup.add(leg);
  }

  dragonflyPlushGroup.add(
    plushThorax,
    plushBellyPatch,
    plushTailSeg1,
    plushTailSeg2,
    plushTailTip,
    plushHead
  );
  bedGroup.add(dragonflyPlushGroup);

  // =========================================================================
  // 10. POLAROID PHOTO GALLERY BOARD (Mural de Fotos Acima da Cama - Parede Oeste)
  // =========================================================================
  const galleryCanvas = document.createElement('canvas');
  galleryCanvas.width = PHOTO_GALLERY_CANVAS_WIDTH;
  galleryCanvas.height = PHOTO_GALLERY_CANVAS_HEIGHT;

  const galleryTex = new THREE.CanvasTexture(galleryCanvas);
  galleryTex.minFilter = THREE.NearestFilter;
  galleryTex.magFilter = THREE.NearestFilter;
  galleryTex.generateMipmaps = false;
  galleryTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(galleryTex);

  const photoGalleryGroup = new THREE.Group();
  // West wall inner surface sits at x = -3.275; offset cleanly into the room (+X) to eliminate any wall Z-fighting
  photoGalleryGroup.position.set(-3.185, 2.36, 2.06);
  photoGalleryGroup.rotation.y = Math.PI / 2; // local +Z faces cabin interior (+X) above the bed

  const galleryWoodMat = mats.makeMat({ color: 0x5c3720, map: mats.barkMat.map });
  const galleryTrimMat = mats.makeMat({ color: 0x3b2213, map: mats.barkMat.map });
  const galleryDisplayMat = mats.makeMat(
    {
      color: 0xffffff,
      map: galleryTex,
      emissive: 0xffe4b8,
      emissiveMap: galleryTex,
      emissiveIntensity: 0.22,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    },
    { affineScale: 0.14 }
  );

  // Rear wooden mounting cleats anchoring the offset frame cleanly onto the West wall
  const cleatGeo = trackGeo(new THREE.BoxGeometry(0.11, 1.32, 0.056));
  for (const cx of [-0.9, 0.9]) {
    const cleat = new THREE.Mesh(cleatGeo, galleryTrimMat);
    cleat.position.set(cx, 0, -0.064);
    photoGalleryGroup.add(cleat);
  }

  // Thick dark-oak 3D backing slab & solid 3D corkboard display slab
  const galleryBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.14, 1.48, 0.075)),
    galleryTrimMat
  );
  galleryBack.position.set(0, 0, 0);

  const galleryCorkFace = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.04, 1.4, 0.032)),
    [
      galleryWoodMat,
      galleryWoodMat,
      galleryWoodMat,
      galleryWoodMat,
      galleryDisplayMat,
      galleryWoodMat,
    ]
  );
  galleryCorkFace.position.set(0, 0, 0.052);

  // 4 mitered 3D wooden frame rails + deeper bottom memorabilia ledge
  const frameTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.24, 0.085, 0.115)),
    galleryWoodMat
  );
  frameTop.position.set(0, 0.74, 0.034);

  const frameBottomLedge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.24, 0.08, 0.175)),
    galleryWoodMat
  );
  frameBottomLedge.position.set(0, -0.74, 0.064);

  const frameSideGeo = trackGeo(new THREE.BoxGeometry(0.085, 1.42, 0.115));
  const frameLeft = new THREE.Mesh(frameSideGeo, galleryWoodMat);
  frameLeft.position.set(-1.075, 0, 0.034);
  const frameRight = new THREE.Mesh(frameSideGeo, galleryWoodMat);
  frameRight.position.set(1.075, 0, 0.034);

  // 4 brass corner brackets proud of the frame rails
  const cornerGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.11, 0.125));
  for (const [cx, cy] of [
    [-1.07, 0.74],
    [1.07, 0.74],
    [-1.07, -0.74],
    [1.07, -0.74],
  ]) {
    const bracket = new THREE.Mesh(cornerGeo, mats.brassMat);
    bracket.position.set(cx, cy, 0.038);
    photoGalleryGroup.add(bracket);
  }

  // Overhanging brass gallery sconce light bar above the board
  const sconceArmGeo = trackGeo(new THREE.BoxGeometry(0.035, 0.035, 0.16));
  for (const ax of [-0.42, 0.42]) {
    const arm = new THREE.Mesh(sconceArmGeo, mats.brassMat);
    arm.position.set(ax, 0.785, 0.115);
    photoGalleryGroup.add(arm);
  }
  const sconceHood = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.06, 0.045, 0.095)),
    mats.brassMat
  );
  sconceHood.position.set(0, 0.8, 0.185);
  sconceHood.rotation.x = 0.25;
  const sconceBulb = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.96, 0.022, 0.055)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xffdf9a, fog: false }))
  );
  sconceBulb.position.set(0, 0.78, 0.185);
  photoGalleryGroup.add(sconceHood, sconceBulb);

  // Bottom ledge souvenirs: spare Polaroid film box + brass pushpin tin
  const spareFilmBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.12, 0.036, 0.075)),
    mats.makeMat({ color: 0xe8dfd0 })
  );
  spareFilmBox.position.set(-0.68, -0.682, 0.105);
  spareFilmBox.rotation.y = 0.14;
  const spareFilmStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.032, 0.038, 0.077)),
    mats.makeMat({ color: 0xd96b27 })
  );
  spareFilmStripe.position.set(-0.65, -0.682, 0.105);
  spareFilmStripe.rotation.y = 0.14;

  const pinTin = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.046, 0.028, 6)),
    mats.brassMat
  );
  pinTin.position.set(0.68, -0.686, 0.11);
  const redTackCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 5)),
    mats.makeMat({ color: 0xb8322c })
  );
  redTackCap.position.set(0.675, -0.668, 0.106);

  const galleryHitProxy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.26, 1.58, 0.44)),
    hitProxyMat
  );
  galleryHitProxy.position.set(0, 0, 0.16);

  photoGalleryGroup.add(
    galleryBack,
    galleryCorkFace,
    frameTop,
    frameBottomLedge,
    frameLeft,
    frameRight,
    spareFilmBox,
    spareFilmStripe,
    pinTin,
    redTackCap,
    galleryHitProxy
  );

  tagObj(photoGalleryGroup, 'photo_gallery_board');
  cabinGroup.add(photoGalleryGroup);
  interactableTargets.push(photoGalleryGroup);
  interactables.push({
    id: 'photo_gallery_board',
    kind: 'photo_gallery',
    label: 'Mural de Fotos Polaroid',
    hint: '[E] Ver Mural de Fotos',
    x: -3.05,
    y: baseY + 2.25,
    z: 2.06,
    radius: 3.1,
  });

  let lastGalleryDiscovered: ReadonlyArray<string> = [];
  let lastGalleryPhotos: Partial<Record<BestiaryEntryId, CanvasImageSource>> = {};
  let lastGalleryScenic: ReadonlyArray<ScenicPolaroidPhoto> = [];

  const syncPhotoGalleryBoard = (
    discoveredIds: ReadonlyArray<string>,
    photoImages: Partial<Record<BestiaryEntryId, CanvasImageSource>>,
    scenicPhotos: ReadonlyArray<ScenicPolaroidPhoto> = []
  ) => {
    lastGalleryDiscovered = [...discoveredIds];
    lastGalleryPhotos = photoImages;
    lastGalleryScenic = scenicPhotos;
    drawCabinPhotoGalleryCanvas(
      galleryCanvas,
      discoveredIds,
      photoImages,
      scenicPhotos
    );
    galleryTex.needsUpdate = true;
  };

  syncPhotoGalleryBoard([], {}, []);
  void ensureBestiaryPixelFontLoaded().then((loaded) => {
    if (loaded) {
      syncPhotoGalleryBoard(lastGalleryDiscovered, lastGalleryPhotos, lastGalleryScenic);
    }
  });

  const tmpColor = new THREE.Color();
  const lampOffColor = new THREE.Color(0x473828);
  const lampOnColor = new THREE.Color(0xffdf9a);
  const cabinLights: THREE.PointLight[] = [
    cabinLight,
    hearthLight,
    packCandleLight,
    bedCandleLight,
    bookcaseCandleLight,
    ...windowBounceLights,
  ];

  const triggerLampPull = () => {
    impulseCabinLampPull(lampPhysics, Math.random() > 0.5 ? 1 : -1);
  };

  const toggleWindowCurtain = (windowId: string): boolean | null => {
    const ctrl = windowControllers.get(windowId);
    if (!ctrl) return null;
    ctrl.isOpen = !ctrl.isOpen;
    return ctrl.isOpen;
  };

  const toggleDoor = (): boolean => {
    doorPhys.isOpen = !doorPhys.isOpen;
    return doorPhys.isOpen;
  };

  const isDoorOpen = (): boolean => doorPhys.isOpen;

  const setDoorOpenImmediate = (open: boolean) => {
    doorPhys.isOpen = open;
    doorPhys.openProgress = open ? 1 : 0;
    doorPhys.doorVel = 0;
    doorPhys.keychainAngleX = 0;
    doorPhys.keychainAngleZ = 0;
    doorPhys.keychainVelX = 0;
    doorPhys.keychainVelZ = 0;
    doorPivot.rotation.y = -doorPhys.openProgress * 1.62;
    keychainPivot.rotation.set(0, 0, 0);
  };

  const getDoorOpenProgress = (): number => doorPhys.openProgress;

  const updateCabinAtmosphere = (params: {
    dt: number;
    elapsed: number;
    hourFloat: number;
    rainIntensity: number;
    lightningFlash: number;
    isInCabin: boolean;
    lampBrightness: number;
    cauldronActive: boolean;
  }) => {
    const {
      dt,
      elapsed,
      hourFloat,
      rainIntensity,
      lightningFlash,
      isInCabin,
      lampBrightness,
      cauldronActive,
    } = params;

    // 1. Central Lamp & Pull Cord Sway + Core Glow
    stepCabinLampPullPhysics(lampPhysics, dt, elapsed);
    centerLampGroup.rotation.set(lampPhysics.lampAngleX, 0, lampPhysics.lampAngleZ);
    lampCordPivot.rotation.set(lampPhysics.cordAngleX, 0, lampPhysics.cordAngleZ);
    cordSlideGroup.position.y = lampPhysics.cordPullOffset;

    const lb = Math.max(0, Math.min(1, lampBrightness));
    tmpColor.copy(lampOffColor).lerp(lampOnColor, lb);
    lampCoreMat.color.copy(tmpColor);

    // 1b. Cabin Door Hinge Swing & Keychain Pendulum Inertia
    stepCabinDoorAndKeychainPhysics(doorPhys, dt, elapsed);
    doorPivot.rotation.y = -doorPhys.openProgress * 1.62;
    keychainPivot.rotation.set(doorPhys.keychainAngleX, 0, doorPhys.keychainAngleZ);

    // 2. Gentle sway on hanging dried herbs
    for (const h of hangingHerbPivots) {
      h.pivot.rotation.z = Math.sin(elapsed * 1.35 + h.phase) * 0.038;
      h.pivot.rotation.x = Math.cos(elapsed * 1.05 + h.phase * 1.3) * 0.025;
    }

    // 3. Hearth & candle gentle warm flicker
    const hearthPulse = 0.88 + Math.sin(elapsed * 9.2) * 0.07 + Math.sin(elapsed * 14.7) * 0.05;
    hearthLight.intensity = (cauldronActive ? 1.72 : 1.38) * hearthPulse;
    emberGlowMat.emissiveIntensity = 1.25 + hearthPulse * 0.55;

    const candleLights = [packCandleLight, bedCandleLight, bookcaseCandleLight, studyCandleLight];
    const baseCandleIntensities = [1.05, 0.96, 0.9, 1.02];
    for (let i = 0; i < candleFlames.length; i++) {
      const f = candleFlames[i];
      const wave = Math.sin(elapsed * 8.4 + f.phase * 2.1) * 0.1 + Math.cos(elapsed * 13.5 + f.phase) * 0.05;
      f.mesh.scale.set(0.84 - wave * 0.3, 1.32 + wave * 0.9, 0.84 - wave * 0.3);
      f.mesh.position.y = f.baseY + wave * 0.03;
      if (i < candleLights.length) {
        candleLights[i].intensity = baseCandleIntensities[i] * (0.92 + wave * 0.45);
      }
    }

    // 4. Windows reflect outdoor time, weather, lightning & curtains open/closed
    windowControllers.forEach((ctrl) => {
      const targetProgress = ctrl.isOpen ? 0 : 1;
      ctrl.curtainProgress +=
        (targetProgress - ctrl.curtainProgress) * (1 - Math.exp(-9.5 * dt));

      const p = ctrl.curtainProgress;
      const sx = 0.36 + p * 0.64;
      const offsetX = 0.44 - p * 0.185;
      ctrl.leftCurtain.scale.x = sx;
      ctrl.leftCurtain.position.x = -offsetX;
      ctrl.rightCurtain.scale.x = sx;
      ctrl.rightCurtain.position.x = offsetX;

      const app = computeCabinWindowAppearance(
        hourFloat,
        rainIntensity,
        p < 0.5,
        lightningFlash
      );
      ctrl.paneMat.color.setHex(app.glassColorHex);
      ctrl.paneMat.emissive.setHex(app.glassEmissiveHex);
      ctrl.paneMat.emissiveIntensity = app.glassEmissiveIntensity;
      ctrl.bounceLight.color.setHex(app.bounceColorHex);
      ctrl.bounceLight.intensity = app.bounceIntensity;
    });

    // 5. Interior dust motes, hearth embers & kettle steam (animated when inside/near cabin)
    dustPoints.visible = isInCabin;
    emberPoints.visible = isInCabin;
    steamPoints.visible = isInCabin;
    if (!isInCabin) return;

    dustMat.opacity = 0.22 + lb * 0.44;
    for (let i = 0; i < dustCount; i++) {
      const idx = i * 3;
      const ph = dustSeed[idx];
      const spd = dustSeed[idx + 1];
      dustPos[idx] += Math.sin(elapsed * 0.3 + ph) * 0.018 * dt;
      dustPos[idx + 1] += (Math.cos(elapsed * 0.22 + ph * 1.4) * 0.014 + 0.005 * spd) * dt;
      dustPos[idx + 2] += Math.cos(elapsed * 0.25 + dustSeed[idx + 2]) * 0.018 * dt;
      if (dustPos[idx + 1] > 2.85) dustPos[idx + 1] = 0.72;
    }
    dustGeo.attributes.position.needsUpdate = true;

    for (let i = 0; i < emberCount; i++) {
      emberLife[i] += dt * emberSpeed[i];
      if (emberLife[i] >= 1) {
        emberLife[i] = 0;
        emberPos[i * 3] = -2.62 + (Math.random() - 0.5) * 0.34;
        emberPos[i * 3 + 1] = 0.38;
        emberPos[i * 3 + 2] = -1.76 + (Math.random() - 0.5) * 0.14;
      } else {
        emberPos[i * 3] += Math.sin(elapsed * 4.5 + i) * 0.14 * dt;
        emberPos[i * 3 + 1] += dt * (0.45 + emberSpeed[i] * 0.45);
        emberPos[i * 3 + 2] += Math.cos(elapsed * 3.8 + i) * 0.09 * dt;
      }
    }
    emberGeo.attributes.position.needsUpdate = true;

    for (let i = 0; i < steamCount; i++) {
      steamLife[i] += dt * 0.52;
      const isBench = steamSourceIsBench[i] === 1;
      if (steamLife[i] >= 1) {
        steamLife[i] = 0;
        steamPos[i * 3] = (isBench ? 2.78 : i % 2 === 0 ? -1.68 : -1.84) + (Math.random() - 0.5) * 0.04;
        steamPos[i * 3 + 1] = isBench ? 1.16 : 1.24;
        steamPos[i * 3 + 2] = (isBench ? 1.84 : -2.64) + (Math.random() - 0.5) * 0.04;
      } else {
        steamPos[i * 3] += Math.sin(elapsed * 2.2 + i) * 0.07 * dt;
        steamPos[i * 3 + 1] += dt * 0.32;
        steamPos[i * 3 + 2] += Math.cos(elapsed * 1.9 + i) * 0.06 * dt;
      }
    }
    steamGeo.attributes.position.needsUpdate = true;
  };

  return {
    cabinLights,
    windowControllers,
    triggerLampPull,
    toggleWindowCurtain,
    toggleDoor,
    isDoorOpen,
    setDoorOpenImmediate,
    getDoorOpenProgress,
    syncStudyDeskKit,
    syncPhotoGalleryBoard,
    updateCabinAtmosphere,
  };
}
