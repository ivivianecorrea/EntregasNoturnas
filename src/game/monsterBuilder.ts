import * as THREE from 'three';
import { createMonsterSimState, type MonsterSimState } from './nightMonsters';
import { groundHeightAt } from './physics';
import type { Ps1MaterialSet, Ps1ShaderOptions } from './ps1Materials';
import type { MonsterArchetype } from './types';

export interface NightMonsterVisual {
  sim: MonsterSimState;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  coreMat: THREE.MeshLambertMaterial;
  haloMesh?: THREE.Mesh;
  haloMat?: THREE.MeshBasicMaterial;
  torsoGroup?: THREE.Group;
  headGroup?: THREE.Group;
  eyeTrackGroup?: THREE.Group;
  jawGroup?: THREE.Group;
  leftArm?: THREE.Group;
  rightArm?: THREE.Group;
  legsGroup?: THREE.Group;
  disguiseGroup?: THREE.Group;
  carriedParcelGroup?: THREE.Group;
  extraParts?: THREE.Object3D[];
  wingMeshes: THREE.Mesh[];
  phase: number;
  eyeOffsetY: number;
}

export interface MonsterBuilderDeps {
  mats: Ps1MaterialSet;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
}

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function makeMonsterPixelTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  transparent = false,
  repeat = false
): THREE.Texture {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return trackTex(tex);
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  if (transparent) {
    ctx.clearRect(0, 0, size, size);
  }
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return trackTex(tex);
}

function jaggedGeo<T extends THREE.BufferGeometry>(
  geo: T,
  ampX: number,
  ampY: number,
  ampZ: number,
  seed: number
): T {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const hx = Math.sin(vx * 17.3 + vy * 31.7 + vz * 13.1 + seed) * ampX;
    const hy = Math.cos(vx * 23.1 - vy * 19.4 + vz * 27.9 + seed * 1.7) * ampY;
    const hz = Math.sin(vx * 29.7 + vy * 11.3 - vz * 37.3 + seed * 2.3) * ampZ;
    pos.setXYZ(i, vx + hx, vy + hy, vz + hz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildClawHand(
  clawCount: number,
  clawLength: number,
  spread: number,
  mat: THREE.Material,
  trackGeo: MonsterBuilderDeps['trackGeo'],
  seed: number
): THREE.Group {
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(
    jaggedGeo(trackGeo(new THREE.BoxGeometry(0.14, 0.16, 0.11)), 0.02, 0.02, 0.02, seed),
    mat
  );
  hand.add(palm);

  const clawGeo = jaggedGeo(
    trackGeo(new THREE.ConeGeometry(0.026, clawLength, 4)),
    0.008,
    0.01,
    0.008,
    seed + 9
  );
  clawGeo.translate(0, -clawLength * 0.5, 0);

  for (let i = 0; i < clawCount; i++) {
    const t = clawCount === 1 ? 0.5 : i / (clawCount - 1);
    const finger = new THREE.Mesh(clawGeo, mat);
    finger.position.set((t - 0.5) * spread, -0.06, 0.03 + (i % 2) * 0.02);
    finger.rotation.x = 0.34 + (i % 2) * 0.16;
    finger.rotation.z = (t - 0.5) * -0.45;
    hand.add(finger);
  }
  return hand;
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function buildNightMonsters(deps: MonsterBuilderDeps): NightMonsterVisual[] {
  const { mats, trackGeo, trackMat, trackTex } = deps;
  const makePs1Mat = (
    params: THREE.MeshLambertMaterialParameters,
    opts?: Ps1ShaderOptions
  ): THREE.MeshLambertMaterial => mats.makeMat(params, opts);

  // =========================================================================
  // Bespoke 16x16 / 32x32 Pixel-Art Monster Textures (Zero Smoothing)
  // =========================================================================
  const voidShadowTex = makeMonsterPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = hash2d(x, y, 2101);
          const streak = hash2d(Math.floor(x / 2), Math.floor(y / 4), 2107);
          ctx.fillStyle =
            streak > 0.84 && n > 0.65
              ? '#0b0a12'
              : n > 0.45
              ? '#040408'
              : '#010103';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    trackTex,
    false,
    true
  );

  const voidRagTex = makeMonsterPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = hash2d(x, y, 2121);
          const shred = y / s + n * 0.38;
          const hole = hash2d(Math.floor(x / 2), Math.floor(y / 2), 2129);
          if (shred < 0.94 && (y < 14 || hole > 0.34)) {
            ctx.fillStyle = n > 0.65 ? '#0a0810' : '#020205';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    },
    trackTex,
    true
  );

  // Staring crimson pixel-art eye for "Vulto Preto de Olhos Vermelhos"
  const redEyeTex = makeMonsterPixelTex(
    16,
    (ctx, s) => {
      ctx.fillStyle = '#040103';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const dx = (x - 7.5) / 6.5;
          const dy = (y - 7.5) / 5.4;
          const d = dx * dx + dy * dy;
          if (d <= 1.0) {
            // Crimson sclera with dark veins
            const vein = hash2d(x, y, 2203) > 0.8 && d > 0.45;
            ctx.fillStyle = vein ? '#5e0512' : d > 0.72 ? '#a60a1e' : '#f21b33';
            ctx.fillRect(x, y, 1, 1);
          }
          if (d <= 0.34) {
            ctx.fillStyle = '#ff384d';
            ctx.fillRect(x, y, 1, 1);
          }
          // Wide-open pinpoint black void pupil + jagged highlight
          if (Math.abs(x - 7.5) <= 1.2 && Math.abs(y - 7.5) <= 2.2) {
            ctx.fillStyle = '#020002';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      ctx.fillStyle = '#ff99a8';
      ctx.fillRect(5, 5, 2, 1);
    },
    trackTex
  );

  // Pixel-dithered crimson aura halo around the red eyes
  const redEyeHaloTex = makeMonsterPixelTex(
    16,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const dx = (x - 7.5) / 7.5;
          const dy = (y - 7.5) / 7.5;
          const d = Math.hypot(dx, dy);
          const checker = (x + y) % 2 === 0;
          if (d < 0.96 && d > 0.25) {
            if (d < 0.56 || (checker && d < 0.86)) {
              ctx.fillStyle = d < 0.52 ? '#ff1f38' : '#8f081b';
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }
      }
    },
    trackTex,
    true
  );

  const giantPaleEyeTex = makeMonsterPixelTex(
    16,
    (ctx, s) => {
      ctx.fillStyle = '#09090d';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const dx = (x - 7.5) / 6.8;
          const dy = (y - 7.5) / 6.8;
          const d = dx * dx + dy * dy;
          if (d <= 1.0) {
            const vein = hash2d(x, y, 2307) > 0.78 && d > 0.45;
            ctx.fillStyle = vein ? '#91636b' : d > 0.78 ? '#b3bcc9' : '#eef5ff';
            ctx.fillRect(x, y, 1, 1);
          }
          if (Math.abs(x - 7.5) <= 1.1 && Math.abs(y - 7.5) <= 1.1) {
            ctx.fillStyle = '#030308';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, 4, 1, 1);
    },
    trackTex
  );

  const waxFleshTex = makeMonsterPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = hash2d(x, y, 2401);
          const blotch = hash2d(Math.floor(x / 4), Math.floor(y / 4), 2411);
          const seam = x === 16 && y % 3 !== 0;
          ctx.fillStyle = seam
            ? '#6e655f'
            : blotch > 0.75
            ? '#a89f96'
            : n > 0.55
            ? '#cfc7bb'
            : '#bfb5a8';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    trackTex,
    false,
    true
  );

  const tatteredCoatTex = makeMonsterPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = hash2d(x, y, 2441);
          const fray = y > 24 && (hash2d(x, y, 2449) > 0.45 || (x + y) % 3 === 0);
          if (!fray) {
            ctx.fillStyle = n > 0.72 ? '#211f29' : n > 0.35 ? '#15141c' : '#0b0a10';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    },
    trackTex,
    true
  );

  const goblinSkinTex = makeMonsterPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = hash2d(x, y, 2501);
          const wart = hash2d(Math.floor(x / 3), Math.floor(y / 3), 2513) > 0.84;
          ctx.fillStyle = wart
            ? '#525e3b'
            : n > 0.68
            ? '#8f966e'
            : n > 0.32
            ? '#6f7853'
            : '#4e543b';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    trackTex,
    false,
    true
  );

  const gnomeHoodTex = makeMonsterPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = hash2d(x, y, 2541);
          const stitch = (x === 8 || x === 24) && y % 4 === 0;
          const moss = hash2d(Math.floor(x / 4), Math.floor(y / 4), 2551) > 0.82;
          ctx.fillStyle = stitch
            ? '#8a7a5c'
            : moss
            ? '#2e4529'
            : n > 0.65
            ? '#5e1f26'
            : n > 0.3
            ? '#3d131a'
            : '#240b10';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    trackTex,
    false,
    true
  );

  const yellowTeethTex = makeMonsterPixelTex(
    16,
    (ctx, s) => {
      ctx.fillStyle = '#170709';
      ctx.fillRect(0, 0, s, s);
      for (let x = 1; x < s - 1; x += 3) {
        const h = x % 2 === 0 ? 11 : 8;
        ctx.fillStyle = x % 5 === 0 ? '#9e8f58' : '#d4c88c';
        ctx.fillRect(x, 2, 2, h);
        ctx.fillStyle = '#473d22';
        ctx.fillRect(x, 2, 2, 2);
      }
    },
    trackTex
  );

  const mossStoneDetailTex = makeMonsterPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = hash2d(x, y, 2601);
          const mossPatch = hash2d(Math.floor(x / 3), Math.floor(y / 3), 2617) > 0.62;
          const crack = (x + Math.floor(y / 2)) % 13 === 0 && n > 0.35;
          ctx.fillStyle = crack
            ? '#131715'
            : mossPatch
            ? n > 0.5
              ? '#4b6e3f'
              : '#2f4a29'
            : n > 0.65
            ? '#5c665f'
            : '#3d4540';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    trackTex,
    false,
    true
  );

  const verdigrisEyeTex = makeMonsterPixelTex(
    16,
    (ctx, s) => {
      ctx.fillStyle = '#0c1410';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#298f59';
      ctx.fillRect(2, 5, 12, 6);
      ctx.fillStyle = '#87ffbe';
      ctx.fillRect(4, 6, 8, 4);
      ctx.fillStyle = '#06140c';
      ctx.fillRect(7, 5, 2, 6);
    },
    trackTex
  );

  const dewSlimeTex = makeMonsterPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = hash2d(x, y, 2701);
          const slime = hash2d(Math.floor(x / 2), Math.floor(y / 5), 2711) > 0.72;
          const pustule = hash2d(Math.floor(x / 4), Math.floor(y / 4), 2723) > 0.86;
          ctx.fillStyle = pustule
            ? '#64d6d1'
            : slime
            ? '#2d636e'
            : n > 0.5
            ? '#183640'
            : '#0c1d24';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    trackTex,
    false,
    true
  );

  const thornBarkTex = makeMonsterPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = hash2d(x, Math.floor(y / 2), 2801);
          const blood = hash2d(Math.floor(x / 3), Math.floor(y / 3), 2819) > 0.78;
          ctx.fillStyle = blood
            ? '#6e1422'
            : n > 0.65
            ? '#472027'
            : n > 0.3
            ? '#2b1318'
            : '#17090d';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    trackTex,
    false,
    true
  );

  const boneRibTex = makeMonsterPixelTex(
    16,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = hash2d(x, y, 2851);
          ctx.fillStyle = n > 0.72 ? '#d9cfb8' : n > 0.35 ? '#a89b82' : '#6e5c4c';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    trackTex,
    false,
    true
  );

  const magpieFeatherTex = makeMonsterPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = hash2d(x, y, 2901);
          const quill = x % 4 === 0 && y > 4;
          ctx.fillStyle = quill
            ? '#4d3a70'
            : n > 0.65
            ? '#2a1d42'
            : n > 0.25
            ? '#160e26'
            : '#0a0612';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    trackTex,
    false,
    true
  );

  const magpieWingTex = makeMonsterPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const tip = x / s;
          const notch = hash2d(x, y, 2931);
          const featherEdge = y < 4 || (y > s - 6 && (x % 4 === 0 || notch > 0.55));
          const hole = notch > 0.86 && x > 8;
          if (!hole && (!featherEdge || tip < 0.75)) {
            const vein = y === 6 || (x % 6 === 0 && y > 6);
            ctx.fillStyle = vein ? '#9a5ce6' : notch > 0.5 ? '#352052' : '#180e29';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    },
    trackTex,
    true
  );

  const sporeCapDetailTex = makeMonsterPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = hash2d(x, y, 3001);
          const spot = hash2d(Math.floor(x / 4), Math.floor(y / 4), 3013) > 0.83;
          ctx.fillStyle = spot
            ? '#d98cff'
            : n > 0.65
            ? '#5c2a75'
            : n > 0.3
            ? '#3e1a52'
            : '#240d33';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    trackTex,
    false,
    true
  );

  const drownedCorpseTex = makeMonsterPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = hash2d(x, y, 3101);
          const bruise = hash2d(Math.floor(x / 4), Math.floor(y / 4), 3119) > 0.74;
          const barnacle = hash2d(x, y, 3137) > 0.94;
          ctx.fillStyle = barnacle
            ? '#c9d4d9'
            : bruise
            ? '#3b4f61'
            : n > 0.55
            ? '#7c96ab'
            : '#5c758a';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    trackTex,
    false,
    true
  );

  const pondweedRagTex = makeMonsterPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const strand = x % 3 !== 0 && hash2d(Math.floor(x / 2), Math.floor(y / 6), 3151) > 0.25;
          if (strand && y < 28 + (x % 4)) {
            ctx.fillStyle = hash2d(x, y, 3163) > 0.5 ? '#264234' : '#15261e';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    },
    trackTex,
    true
  );

  const mirrorRippleTex = makeMonsterPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const dx = (x - 15.5) / 14.8;
          const dy = (y - 15.5) / 14.8;
          const r = Math.hypot(dx, dy);
          const wobble = hash2d(x, y, 3181) * 0.12;
          if (r + wobble < 1.0) {
            const ring = Math.abs((r * 7) % 1 - 0.5) < 0.14;
            ctx.fillStyle = ring ? '#3a6f8f' : r < 0.55 ? '#060c17' : '#0f1d33';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    },
    trackTex,
    true
  );

  const willowShroudTex = makeMonsterPixelTex(
    32,
    (ctx, s) => {
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const n = hash2d(x, y, 3201);
          const shred = y > 22 && hash2d(x, Math.floor(y / 2), 3209) > 0.42;
          if (!shred) {
            ctx.fillStyle = n > 0.72 ? '#4d4a33' : n > 0.35 ? '#2d2b1d' : '#18170f';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    },
    trackTex,
    true
  );

  const amberEyeTex = makeMonsterPixelTex(
    16,
    (ctx, s) => {
      ctx.fillStyle = '#120d05';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#b87614';
      ctx.fillRect(3, 5, 10, 6);
      ctx.fillStyle = '#ffe573';
      ctx.fillRect(4, 6, 8, 4);
      ctx.fillStyle = '#080502';
      ctx.fillRect(7, 5, 2, 6);
    },
    trackTex
  );

  // =========================================================================
  // Shared PS1 Monster Materials
  // =========================================================================
  const voidShadowMat = makePs1Mat({ color: 0xffffff, map: voidShadowTex });
  const voidRagMat = makePs1Mat({
    color: 0xffffff,
    map: voidRagTex,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });
  const waxFleshMat = makePs1Mat({ color: 0xffffff, map: waxFleshTex, emissive: 0x161412, emissiveIntensity: 0.22 });
  const tatteredCoatMat = makePs1Mat({
    color: 0xffffff,
    map: tatteredCoatTex,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });
  const goblinSkinMat = makePs1Mat({ color: 0xffffff, map: goblinSkinTex, emissive: 0x12170d, emissiveIntensity: 0.2 });
  const gnomeHoodMat = makePs1Mat({ color: 0xffffff, map: gnomeHoodTex });
  const yellowTeethMat = makePs1Mat({ color: 0xffffff, map: yellowTeethTex, emissive: 0x1c1709, emissiveIntensity: 0.25 });
  const mossStoneDetailMat = makePs1Mat({ color: 0xffffff, map: mossStoneDetailTex });
  const dewSlimeMat = makePs1Mat({ color: 0xffffff, map: dewSlimeTex });
  const thornBarkMat = makePs1Mat({ color: 0xffffff, map: thornBarkTex });
  const boneRibMat = makePs1Mat({ color: 0xffffff, map: boneRibTex, emissive: 0x1a1712, emissiveIntensity: 0.2 });
  const magpieFeatherMat = makePs1Mat({ color: 0xffffff, map: magpieFeatherTex });
  const magpieWingMat = makePs1Mat({
    color: 0xffffff,
    map: magpieWingTex,
    emissive: 0x451a78,
    emissiveIntensity: 0.55,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });
  const sporeCapDetailMat = makePs1Mat({ color: 0xffffff, map: sporeCapDetailTex });
  const drownedCorpseMat = makePs1Mat({
    color: 0xffffff,
    map: drownedCorpseTex,
    emissive: 0x11202e,
    emissiveIntensity: 0.3,
  });
  const pondweedRagMat = makePs1Mat({
    color: 0xffffff,
    map: pondweedRagTex,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });
  const mirrorRippleMat = makePs1Mat({
    color: 0xffffff,
    map: mirrorRippleTex,
    emissive: 0x0c2138,
    emissiveIntensity: 0.45,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });
  const willowShroudMat = makePs1Mat({
    color: 0xffffff,
    map: willowShroudTex,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });
  const stolenCrateMat = makePs1Mat({ color: 0x9c6e44 });
  const stolenWaxMat = makePs1Mat({ color: 0xb0282c, emissive: 0x260808, emissiveIntensity: 0.25 });

  // Shared low-poly helper geometries
  const shadowDiscGeo = trackGeo(new THREE.CircleGeometry(0.95, 10));
  shadowDiscGeo.rotateX(-Math.PI / 2);

  const archetypes: MonsterArchetype[] = [
    'distant_silhouette',
    'peeking_gnome',
    'tall_big_eyes',
    'smooth_watcher',
    'shadow_puller',
    'moss_statue',
    'dew_tracker',
    'thorn_runner',
    'magpie_fairy',
    'spore_crawler',
    'drowned_reflection',
    'vine_hanged',
    'parcel_thief',
    'jumpscare_stalker',
  ];

  const monsters: NightMonsterVisual[] = [];

  archetypes.forEach((archetype, idx) => {
    const g = new THREE.Group();
    const wingMeshes: THREE.Mesh[] = [];
    const extraParts: THREE.Object3D[] = [];
    let coreMesh: THREE.Mesh;
    let coreMat: THREE.MeshLambertMaterial;
    let haloMesh: THREE.Mesh | undefined;
    let haloMat: THREE.MeshBasicMaterial | undefined;
    let torsoGroup: THREE.Group | undefined;
    let headGroup: THREE.Group | undefined;
    let eyeTrackGroup: THREE.Group | undefined;
    let jawGroup: THREE.Group | undefined;
    let leftArm: THREE.Group | undefined;
    let rightArm: THREE.Group | undefined;
    let legsGroup: THREE.Group | undefined;
    let disguiseGroup: THREE.Group | undefined;
    let carriedParcelGroup: THREE.Group | undefined;
    let eyeOffsetY = 2.0;

    if (archetype === 'distant_silhouette') {
      // Entrega 1: Tall crooked void silhouette with tattered mist rags and dim red pinprick glints
      eyeOffsetY = 2.95;
      coreMat = makePs1Mat({
        color: 0xff283e,
        emissive: 0x990b1d,
        emissiveIntensity: 0.85,
      });

      torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 1.35, 0);

      const lowerBody = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.18, 0.42, 1.85, 6)), 0.04, 0.04, 0.04, 11),
        voidShadowMat
      );
      lowerBody.position.y = -0.35;

      const hunchedUpper = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.28, 0.16, 1.35, 6)), 0.05, 0.04, 0.05, 19),
        voidShadowMat
      );
      hunchedUpper.position.set(0.04, 0.82, 0.08);
      hunchedUpper.rotation.x = 0.24;
      hunchedUpper.rotation.z = -0.09;

      const ragSkirt = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.32, 0.62, 1.45, 7, 1, true)),
        voidRagMat
      );
      ragSkirt.position.y = -0.58;

      leftArm = new THREE.Group();
      leftArm.position.set(-0.32, 1.32, 0.12);
      const dArmL = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.05, 0.025, 1.85, 5)), 0.02, 0.02, 0.02, 23),
        voidShadowMat
      );
      dArmL.position.y = -0.92;
      leftArm.add(dArmL, buildClawHand(3, 0.24, 0.12, voidShadowMat, trackGeo, 24));

      rightArm = new THREE.Group();
      rightArm.position.set(0.34, 1.24, 0.08);
      const dArmR = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.045, 0.02, 2.05, 5)), 0.02, 0.02, 0.02, 25),
        voidShadowMat
      );
      dArmR.position.y = -1.02;
      rightArm.add(dArmR, buildClawHand(3, 0.26, 0.13, voidShadowMat, trackGeo, 26));

      headGroup = new THREE.Group();
      headGroup.position.set(0.03, 1.56, 0.24);
      const skull = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.DodecahedronGeometry(0.26, 0)), 0.04, 0.08, 0.04, 29),
        voidShadowMat
      );
      skull.scale.set(0.84, 1.38, 0.92);

      eyeTrackGroup = new THREE.Group();
      eyeTrackGroup.position.set(0, 0.04, 0.21);
      const pinGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.035, 0.03));
      coreMesh = new THREE.Mesh(pinGeo, coreMat);
      coreMesh.position.set(-0.075, 0.02, 0);
      const eyeR = new THREE.Mesh(pinGeo, coreMat);
      eyeR.position.set(0.075, -0.01, 0);
      eyeTrackGroup.add(coreMesh, eyeR);

      headGroup.add(skull, eyeTrackGroup);
      torsoGroup.add(lowerBody, hunchedUpper, ragSkirt, leftArm, rightArm, headGroup);
      g.add(torsoGroup);
    } else if (archetype === 'peeking_gnome') {
      // Twisted warty goblin clutching a hollow gnarled trunk
      eyeOffsetY = 0.78;
      coreMat = makePs1Mat({
        color: 0xffd27d,
        emissive: 0x4f320d,
        emissiveIntensity: 0.7,
      });

      const coverTrunk = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.32, 0.48, 3.6, 7, 3)), 0.06, 0.04, 0.06, 31),
        mats.barkMat
      );
      coverTrunk.position.set(-0.56, 1.8, -0.18);

      const trunkRoot = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.ConeGeometry(0.34, 0.85, 5)), 0.04, 0.04, 0.04, 33),
        mats.mossStatueMat
      );
      trunkRoot.position.set(-0.56, 0.35, 0.16);
      trunkRoot.rotation.x = 0.45;

      torsoGroup = new THREE.Group();
      torsoGroup.position.set(0.04, 0.04, 0.02);

      const hunchedBody = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.ConeGeometry(0.31, 0.72, 6)), 0.04, 0.03, 0.04, 37),
        gnomeHoodMat
      );
      hunchedBody.position.set(0.02, 0.36, 0.02);
      hunchedBody.rotation.z = -0.16;

      // Knobby clutching hand grabbing tree trunk edge
      leftArm = new THREE.Group();
      leftArm.position.set(-0.22, 0.56, 0.08);
      const clutchArm = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.05, 0.04, 0.34, 5)),
        goblinSkinMat
      );
      clutchArm.rotation.z = 1.2;
      clutchArm.position.set(-0.12, 0.05, 0.05);
      const gripHand = buildClawHand(4, 0.12, 0.11, goblinSkinMat, trackGeo, 39);
      gripHand.position.set(-0.26, 0.1, 0.08);
      gripHand.rotation.z = 0.7;
      leftArm.add(clutchArm, gripHand);

      headGroup = new THREE.Group();
      headGroup.position.set(0.08, 0.76, 0.1);

      const goblinSkull = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.BoxGeometry(0.32, 0.28, 0.28)), 0.03, 0.025, 0.03, 41),
        goblinSkinMat
      );
      // Giant crooked bulbous nose
      const hookedNose = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.ConeGeometry(0.065, 0.24, 5)), 0.012, 0.015, 0.012, 43),
        goblinSkinMat
      );
      hookedNose.position.set(0.01, -0.02, 0.2);
      hookedNose.rotation.x = Math.PI * 0.58;
      hookedNose.rotation.z = 0.18;

      // Pointed crooked ears
      const earGeo = trackGeo(new THREE.ConeGeometry(0.05, 0.22, 4));
      const earL = new THREE.Mesh(earGeo, goblinSkinMat);
      earL.position.set(-0.2, 0.02, 0);
      earL.rotation.z = 1.15;
      const earR = new THREE.Mesh(earGeo, goblinSkinMat);
      earR.position.set(0.21, 0.05, 0);
      earR.rotation.z = -1.05;

      // Crooked tattered hat
      const crookedHat = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.ConeGeometry(0.26, 0.62, 6, 2)), 0.04, 0.03, 0.04, 45),
        gnomeHoodMat
      );
      crookedHat.position.set(-0.02, 0.34, -0.02);
      crookedHat.rotation.z = 0.22;
      crookedHat.rotation.x = -0.14;

      // Asymmetric eyes + snaggle-toothed grinning jaw
      eyeTrackGroup = new THREE.Group();
      eyeTrackGroup.position.set(0, 0.05, 0.14);
      const gEyeGeo = trackGeo(new THREE.OctahedronGeometry(0.048, 0));
      coreMesh = new THREE.Mesh(gEyeGeo, coreMat);
      coreMesh.scale.set(1.2, 1.35, 0.7);
      coreMesh.position.set(-0.08, 0.01, 0.01);
      const gEyeR = new THREE.Mesh(gEyeGeo, coreMat);
      gEyeR.scale.set(0.85, 0.65, 0.7); // one eye squinted!
      gEyeR.position.set(0.08, -0.01, 0.01);
      eyeTrackGroup.add(coreMesh, gEyeR);

      jawGroup = new THREE.Group();
      jawGroup.position.set(0, -0.1, 0.08);
      const mouthBlock = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.2, 0.08, 0.12)),
        yellowTeethMat
      );
      jawGroup.add(mouthBlock);

      headGroup.add(goblinSkull, hookedNose, earL, earR, crookedHat, eyeTrackGroup, jawGroup);
      torsoGroup.add(hunchedBody, leftArm, headGroup);

      const shadowDisc = new THREE.Mesh(shadowDiscGeo, mats.shadowDiscMat);
      shadowDisc.position.set(0.04, 0.03, 0.04);
      shadowDisc.scale.setScalar(0.75);
      g.add(coverTrunk, trunkRoot, torsoGroup, shadowDisc);
    } else if (archetype === 'tall_big_eyes') {
      // Unnaturally tall stick-aberration with knobby joints, unhinged jaw & huge staring milky eyes
      eyeOffsetY = 3.4;
      coreMat = makePs1Mat({
        color: 0xffffff,
        map: giantPaleEyeTex,
        emissive: 0xd9ecff,
        emissiveMap: giantPaleEyeTex,
        emissiveIntensity: 1.9,
      });

      const legGeo = jaggedGeo(
        trackGeo(new THREE.CylinderGeometry(0.075, 0.045, 1.85, 5, 2)),
        0.025,
        0.02,
        0.025,
        51
      );
      legsGroup = new THREE.Group();
      const legL = new THREE.Mesh(legGeo, voidShadowMat);
      legL.position.set(-0.2, 0.92, -0.06);
      legL.rotation.z = -0.05;
      legL.rotation.x = 0.08;
      const legR = new THREE.Mesh(legGeo, voidShadowMat);
      legR.position.set(0.22, 0.92, 0.04);
      legR.rotation.z = 0.06;
      legR.rotation.x = -0.06;
      legsGroup.add(legL, legR);

      torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 1.78, 0);

      const spine = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.18, 0.12, 1.55, 5, 3)), 0.04, 0.03, 0.04, 53),
        voidShadowMat
      );
      spine.position.set(0, 0.72, 0.05);
      spine.rotation.x = 0.16;
      torsoGroup.add(spine);

      // Protruding crooked rib bars
      for (let r = 0; r < 4; r++) {
        const rib = new THREE.Mesh(
          jaggedGeo(trackGeo(new THREE.BoxGeometry(0.56 - r * 0.06, 0.06, 0.24)), 0.015, 0.01, 0.02, 55 + r),
          voidShadowMat
        );
        rib.position.set(0, 0.55 + r * 0.22, 0.08 + r * 0.02);
        rib.rotation.z = (r % 2 === 0 ? 1 : -1) * 0.09;
        torsoGroup.add(rib);
      }

      const longArmGeo = jaggedGeo(
        trackGeo(new THREE.CylinderGeometry(0.055, 0.03, 2.15, 5, 2)),
        0.025,
        0.02,
        0.025,
        59
      );
      leftArm = new THREE.Group();
      leftArm.position.set(-0.34, 1.38, 0.14);
      const tArmL = new THREE.Mesh(longArmGeo, voidShadowMat);
      tArmL.position.y = -1.04;
      const tHandL = buildClawHand(4, 0.34, 0.18, voidShadowMat, trackGeo, 61);
      tHandL.position.y = -2.08;
      leftArm.add(tArmL, tHandL);

      rightArm = new THREE.Group();
      rightArm.position.set(0.36, 1.32, 0.1);
      const tArmR = new THREE.Mesh(longArmGeo, voidShadowMat);
      tArmR.position.y = -1.04;
      const tHandR = buildClawHand(4, 0.36, 0.18, voidShadowMat, trackGeo, 63);
      tHandR.position.y = -2.08;
      rightArm.add(tArmR, tHandR);

      headGroup = new THREE.Group();
      headGroup.position.set(0, 1.58, 0.22);
      const tallSkull = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.BoxGeometry(0.42, 0.44, 0.38)), 0.035, 0.04, 0.035, 65),
        voidShadowMat
      );
      tallSkull.position.y = 0.1;

      jawGroup = new THREE.Group();
      jawGroup.position.set(0, -0.1, 0.06);
      const unhingedJaw = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.BoxGeometry(0.24, 0.26, 0.26)), 0.02, 0.03, 0.02, 67),
        voidShadowMat
      );
      unhingedJaw.position.y = -0.1;
      jawGroup.add(unhingedJaw);

      eyeTrackGroup = new THREE.Group();
      eyeTrackGroup.position.set(0, 0.14, 0.2);
      const bigEyeGeo = trackGeo(new THREE.SphereGeometry(0.125, 8, 6));
      coreMesh = new THREE.Mesh(bigEyeGeo, coreMat);
      coreMesh.position.set(-0.12, 0.03, 0.01);
      coreMesh.rotation.y = -Math.PI * 0.5;
      const eyeR = new THREE.Mesh(bigEyeGeo, coreMat);
      eyeR.scale.setScalar(1.16); // unnerving asymmetric size
      eyeR.position.set(0.12, -0.02, 0.02);
      eyeR.rotation.y = -Math.PI * 0.5;
      eyeTrackGroup.add(coreMesh, eyeR);

      headGroup.add(tallSkull, jawGroup, eyeTrackGroup);
      torsoGroup.add(leftArm, rightArm, headGroup);

      const shadowDisc = new THREE.Mesh(shadowDiscGeo, mats.shadowDiscMat);
      shadowDisc.position.y = 0.03;
      g.add(legsGroup, torsoGroup, shadowDisc);
    } else if (archetype === 'smooth_watcher') {
      // Uncanny faceless wax-flesh figure in tattered dark coat with crooked spine & uneven arms
      eyeOffsetY = 2.42;
      coreMat = waxFleshMat;

      legsGroup = new THREE.Group();
      const sLegGeo = jaggedGeo(trackGeo(new THREE.BoxGeometry(0.15, 1.18, 0.16)), 0.015, 0.01, 0.015, 71);
      const legL = new THREE.Mesh(sLegGeo, voidShadowMat);
      legL.position.set(-0.16, 0.59, 0);
      const legR = new THREE.Mesh(sLegGeo, voidShadowMat);
      legR.position.set(0.17, 0.59, 0.04);
      legsGroup.add(legL, legR);

      torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 1.15, 0);

      const coatBody = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.24, 0.39, 1.25, 7, 2)), 0.03, 0.02, 0.03, 73),
        tatteredCoatMat
      );
      coatBody.position.y = 0.52;

      const hunchedShoulder = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.BoxGeometry(0.72, 0.24, 0.36)), 0.03, 0.03, 0.03, 75),
        tatteredCoatMat
      );
      hunchedShoulder.position.set(-0.03, 1.02, 0.04);
      hunchedShoulder.rotation.z = 0.14;

      leftArm = new THREE.Group();
      leftArm.position.set(-0.37, 0.98, 0.04);
      const sArmL = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.065, 0.045, 1.18, 5)), 0.015, 0.01, 0.015, 77),
        tatteredCoatMat
      );
      sArmL.position.y = -0.58;
      const paleHandL = buildClawHand(4, 0.2, 0.14, waxFleshMat, trackGeo, 78);
      paleHandL.position.y = -1.14;
      leftArm.add(sArmL, paleHandL);

      rightArm = new THREE.Group();
      rightArm.position.set(0.37, 0.92, 0.06);
      const sArmR = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.06, 0.04, 1.32, 5)), 0.015, 0.01, 0.015, 79),
        tatteredCoatMat
      );
      sArmR.position.y = -0.65;
      const paleHandR = buildClawHand(5, 0.22, 0.15, waxFleshMat, trackGeo, 80);
      paleHandR.position.y = -1.28;
      rightArm.add(sArmR, paleHandR);

      headGroup = new THREE.Group();
      headGroup.position.set(0, 1.12, 0.06);
      const neck = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 0.28, 6)),
        waxFleshMat
      );
      neck.position.y = 0.1;
      coreMesh = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.DodecahedronGeometry(0.26, 0)), 0.025, 0.035, 0.02, 81),
        coreMat
      );
      coreMesh.scale.set(0.82, 1.34, 0.88);
      coreMesh.position.y = 0.34;
      headGroup.add(neck, coreMesh);

      torsoGroup.add(coatBody, hunchedShoulder, leftArm, rightArm, headGroup);
      const shadowDisc = new THREE.Mesh(shadowDiscGeo, mats.shadowDiscMat);
      shadowDisc.position.y = 0.03;
      g.add(legsGroup, torsoGroup, shadowDisc);
    } else if (archetype === 'shadow_puller') {
      // =========================================================================
      // ARCHETYPE: "VULTO PRETO DE OLHOS VERMELHOS" (Puxador das Sombras)
      // Pitch-black jagged abyssal horror blending into night darkness,
      // highlighting wide staring crimson pixel-art eyes tracking the player!
      // =========================================================================
      eyeOffsetY = 2.42;
      coreMat = makePs1Mat({
        color: 0xffffff,
        map: redEyeTex,
        emissive: 0xff1e34,
        emissiveMap: redEyeTex,
        emissiveIntensity: 2.35,
      });
      haloMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: redEyeHaloTex,
          color: 0xff2238,
          transparent: true,
          opacity: 0.78,
          alphaTest: 0.15,
          depthWrite: false,
        })
      );

      legsGroup = new THREE.Group();
      const legGeo = jaggedGeo(
        trackGeo(new THREE.CylinderGeometry(0.11, 0.05, 1.05, 5)),
        0.03,
        0.02,
        0.03,
        91
      );
      const sLegL = new THREE.Mesh(legGeo, voidShadowMat);
      sLegL.position.set(-0.24, 0.52, -0.08);
      const sLegR = new THREE.Mesh(legGeo, voidShadowMat);
      sLegR.position.set(0.24, 0.52, 0.04);
      legsGroup.add(sLegL, sLegR);

      torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 1.02, 0);

      // Jagged hunched void body + ragged shadow wisps
      const voidChest = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.DodecahedronGeometry(0.56, 0)), 0.08, 0.09, 0.07, 93),
        voidShadowMat
      );
      voidChest.scale.set(1.02, 1.48, 0.88);
      voidChest.position.set(0, 0.68, 0.04);

      const shroudCloak = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.38, 0.86, 1.68, 7, 1, true)),
        voidRagMat
      );
      shroudCloak.position.set(0, 0.12, -0.02);

      // Jagged shadow spikes erupting unevenly from hunched back
      for (let i = 0; i < 4; i++) {
        const wisp = new THREE.Mesh(
          jaggedGeo(trackGeo(new THREE.ConeGeometry(0.14, 0.65 + (i % 2) * 0.25, 4)), 0.03, 0.02, 0.03, 95 + i),
          voidShadowMat
        );
        wisp.position.set((i - 1.5) * 0.22, 1.24 + (i % 2) * 0.12, -0.22);
        wisp.rotation.x = -0.62 - (i % 2) * 0.2;
        wisp.rotation.z = (i - 1.5) * -0.18;
        torsoGroup.add(wisp);
      }

      // Elongated asymmetrical reaching shadow claw-arms
      leftArm = new THREE.Group();
      leftArm.position.set(-0.56, 1.1, 0.16);
      const upperL = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.11, 0.06, 0.92, 5)), 0.03, 0.02, 0.03, 99),
        voidShadowMat
      );
      upperL.position.set(-0.04, -0.44, 0.22);
      upperL.rotation.x = -0.65;
      const foreL = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.065, 0.04, 0.92, 5)), 0.02, 0.02, 0.02, 100),
        voidShadowMat
      );
      foreL.position.set(-0.04, -0.68, 0.78);
      foreL.rotation.x = -1.28;
      const handL = buildClawHand(5, 0.36, 0.22, voidShadowMat, trackGeo, 101);
      handL.position.set(-0.04, -0.78, 1.2);
      handL.rotation.x = -1.1;
      leftArm.add(upperL, foreL, handL);

      rightArm = new THREE.Group();
      rightArm.position.set(0.56, 1.04, 0.14);
      const upperR = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.1, 0.055, 1.0, 5)), 0.03, 0.02, 0.03, 102),
        voidShadowMat
      );
      upperR.position.set(0.05, -0.46, 0.2);
      upperR.rotation.x = -0.6;
      const foreR = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.06, 0.038, 0.96, 5)), 0.02, 0.02, 0.02, 103),
        voidShadowMat
      );
      foreR.position.set(0.05, -0.7, 0.78);
      foreR.rotation.x = -1.3;
      const handR = buildClawHand(5, 0.38, 0.22, voidShadowMat, trackGeo, 104);
      handR.position.set(0.05, -0.82, 1.22);
      handR.rotation.x = -1.1;
      rightArm.add(upperR, foreR, handR);

      // Pitch-black jagged head + wide staring crimson pixel eyes + subtle red aura
      headGroup = new THREE.Group();
      headGroup.position.set(0, 1.38, 0.26);

      const blackHead = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.DodecahedronGeometry(0.36, 0)), 0.05, 0.06, 0.05, 105),
        voidShadowMat
      );
      blackHead.scale.set(0.95, 1.18, 0.98);

      // Crooked jaw silhouette with dark shadow fangs
      jawGroup = new THREE.Group();
      jawGroup.position.set(0, -0.18, 0.16);
      const voidJaw = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.BoxGeometry(0.28, 0.18, 0.24)), 0.03, 0.02, 0.03, 106),
        voidShadowMat
      );
      jawGroup.add(voidJaw);

      // Eye tracking pivot facing +Z toward the player camera
      eyeTrackGroup = new THREE.Group();
      eyeTrackGroup.position.set(0, 0.04, 0.32);

      const eyePlaneGeo = trackGeo(new THREE.PlaneGeometry(0.19, 0.16));
      coreMesh = new THREE.Mesh(eyePlaneGeo, coreMat);
      coreMesh.position.set(-0.125, 0.02, 0.03);
      const eyeR = new THREE.Mesh(eyePlaneGeo, coreMat);
      eyeR.scale.set(1.1, 1.12, 1); // slight eerie asymmetry
      eyeR.position.set(0.125, 0.0, 0.03);

      const haloPlaneGeo = trackGeo(new THREE.PlaneGeometry(0.34, 0.32));
      haloMesh = new THREE.Mesh(haloPlaneGeo, haloMat);
      haloMesh.position.set(-0.125, 0.02, 0.015);
      const haloR = new THREE.Mesh(haloPlaneGeo, haloMat);
      haloR.position.set(0.125, 0.0, 0.015);
      extraParts.push(haloR);

      eyeTrackGroup.add(coreMesh, eyeR, haloMesh, haloR);
      headGroup.add(blackHead, jawGroup, eyeTrackGroup);
      torsoGroup.add(voidChest, shroudCloak, leftArm, rightArm, headGroup);

      const shadowDisc = new THREE.Mesh(shadowDiscGeo, mats.shadowDiscMat);
      shadowDisc.position.y = 0.03;
      shadowDisc.scale.setScalar(1.25);
      g.add(legsGroup, torsoGroup, shadowDisc);
    } else if (archetype === 'moss_statue') {
      // Grotesque weeping mossy stone gargoyle with broken wing stump & verdigris slit-eyes
      eyeOffsetY = 2.48;
      coreMat = makePs1Mat({
        color: 0xffffff,
        map: verdigrisEyeTex,
        emissive: 0x35e88e,
        emissiveMap: verdigrisEyeTex,
        emissiveIntensity: 1.55,
      });

      const plinthBase = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.55, 0.68, 0.42, 6)), 0.05, 0.03, 0.05, 111),
        mossStoneDetailMat
      );
      plinthBase.position.y = 0.21;

      torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 0.4, 0);

      const stoneTorso = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.BoxGeometry(0.92, 1.72, 0.78)), 0.07, 0.06, 0.07, 113),
        mossStoneDetailMat
      );
      stoneTorso.position.y = 0.86;
      stoneTorso.rotation.z = -0.06;

      // Broken asymmetric stone wing stub on left shoulder, jagged spike on right
      const brokenWing = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.BoxGeometry(0.22, 0.88, 0.56)), 0.04, 0.06, 0.04, 115),
        mossStoneDetailMat
      );
      brokenWing.position.set(-0.48, 1.48, -0.32);
      brokenWing.rotation.set(0.35, -0.25, 0.42);

      const wingStub = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.ConeGeometry(0.18, 0.48, 4)), 0.03, 0.03, 0.03, 117),
        mossStoneDetailMat
      );
      wingStub.position.set(0.45, 1.52, -0.24);
      wingStub.rotation.set(-0.4, 0, -0.5);

      const stoneArmGeo = jaggedGeo(
        trackGeo(new THREE.BoxGeometry(0.26, 1.08, 0.26)),
        0.04,
        0.04,
        0.04,
        119
      );
      leftArm = new THREE.Group();
      leftArm.position.set(-0.56, 1.42, 0.14);
      const mArmL = new THREE.Mesh(stoneArmGeo, mossStoneDetailMat);
      mArmL.position.set(0, -0.32, 0.35);
      mArmL.rotation.x = -0.98;
      const mHandL = buildClawHand(4, 0.24, 0.16, mossStoneDetailMat, trackGeo, 120);
      mHandL.position.set(0, -0.62, 0.76);
      mHandL.rotation.x = -0.9;
      leftArm.add(mArmL, mHandL);

      rightArm = new THREE.Group();
      rightArm.position.set(0.56, 1.46, 0.12);
      const mArmR = new THREE.Mesh(stoneArmGeo, mossStoneDetailMat);
      mArmR.position.set(0, -0.32, 0.35);
      mArmR.rotation.x = -0.92;
      const mHandR = buildClawHand(4, 0.24, 0.16, mossStoneDetailMat, trackGeo, 121);
      mHandR.position.set(0, -0.62, 0.76);
      mHandR.rotation.x = -0.9;
      rightArm.add(mArmR, mHandR);

      headGroup = new THREE.Group();
      headGroup.position.set(0, 1.92, 0.08);
      const stoneHead = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.DodecahedronGeometry(0.46, 0)), 0.05, 0.06, 0.05, 123),
        mossStoneDetailMat
      );
      stoneHead.scale.set(0.95, 1.15, 0.96);

      // Broken horn crown
      const hornL = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.ConeGeometry(0.11, 0.42, 4)), 0.02, 0.02, 0.02, 125),
        mossStoneDetailMat
      );
      hornL.position.set(-0.24, 0.48, -0.05);
      hornL.rotation.z = 0.35;

      jawGroup = new THREE.Group();
      jawGroup.position.set(0, -0.22, 0.22);
      const screamJaw = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.BoxGeometry(0.32, 0.2, 0.22)), 0.03, 0.02, 0.03, 127),
        mossStoneDetailMat
      );
      jawGroup.add(screamJaw);

      eyeTrackGroup = new THREE.Group();
      eyeTrackGroup.position.set(0, 0.1, 0.39);
      const slitEyeGeo = trackGeo(new THREE.PlaneGeometry(0.15, 0.11));
      coreMesh = new THREE.Mesh(slitEyeGeo, coreMat);
      coreMesh.position.set(-0.15, 0.02, 0);
      const eyeR = new THREE.Mesh(slitEyeGeo, coreMat);
      eyeR.position.set(0.15, -0.01, 0);
      eyeTrackGroup.add(coreMesh, eyeR);

      headGroup.add(stoneHead, hornL, jawGroup, eyeTrackGroup);
      torsoGroup.add(stoneTorso, brokenWing, wingStub, leftArm, rightArm, headGroup);

      const shadowDisc = new THREE.Mesh(shadowDiscGeo, mats.shadowDiscMat);
      shadowDisc.position.y = 0.03;
      shadowDisc.scale.setScalar(1.3);
      g.add(plinthBase, torsoGroup, shadowDisc);
    } else if (archetype === 'dew_tracker') {
      // Wet bloated blind amphibious/insectoid stalker with pulsing gill sacs & 3 feelers
      eyeOffsetY = 1.65;
      coreMat = makePs1Mat({
        color: 0x62f2eb,
        emissive: 0x22a3ad,
        emissiveIntensity: 1.5,
      });

      legsGroup = new THREE.Group();
      const dLegGeo = jaggedGeo(
        trackGeo(new THREE.CylinderGeometry(0.08, 0.05, 0.75, 5)),
        0.02,
        0.02,
        0.02,
        131
      );
      for (const [lx, lz, rz] of [
        [-0.36, 0.28, 0.32],
        [0.36, 0.28, -0.32],
        [-0.42, -0.28, 0.28],
        [0.42, -0.28, -0.28],
      ]) {
        const leg = new THREE.Mesh(dLegGeo, dewSlimeMat);
        leg.position.set(lx, 0.36, lz);
        leg.rotation.z = rz;
        legsGroup.add(leg);
      }

      torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 0.65, 0);

      const bloatedBody = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.DodecahedronGeometry(0.62, 0)), 0.06, 0.07, 0.06, 133),
        dewSlimeMat
      );
      bloatedBody.scale.set(0.95, 1.38, 1.05);
      bloatedBody.position.set(0, 0.52, 0);
      bloatedBody.rotation.x = 0.28;

      // Pulsing translucent-looking flank gill sacs
      const sacGeo = jaggedGeo(trackGeo(new THREE.OctahedronGeometry(0.22, 0)), 0.02, 0.02, 0.02, 135);
      const sacL = new THREE.Mesh(sacGeo, coreMat);
      sacL.position.set(-0.56, 0.58, 0.08);
      const sacR = new THREE.Mesh(sacGeo, coreMat);
      sacR.position.set(0.56, 0.48, -0.05);
      extraParts.push(sacL, sacR);

      leftArm = new THREE.Group();
      leftArm.position.set(-0.42, 0.45, 0.32);
      const hookL = buildClawHand(3, 0.32, 0.16, dewSlimeMat, trackGeo, 137);
      hookL.rotation.x = -0.8;
      leftArm.add(hookL);

      rightArm = new THREE.Group();
      rightArm.position.set(0.42, 0.45, 0.32);
      const hookR = buildClawHand(3, 0.32, 0.16, dewSlimeMat, trackGeo, 138);
      hookR.rotation.x = -0.8;
      rightArm.add(hookR);

      headGroup = new THREE.Group();
      headGroup.position.set(0, 0.98, 0.38);

      const frogHead = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.BoxGeometry(0.54, 0.34, 0.44)), 0.04, 0.03, 0.04, 139),
        dewSlimeMat
      );

      // Cluster of 4 asymmetrical blind milky-cyan eye nodes
      coreMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.09, 0.08)), coreMat);
      coreMesh.position.set(-0.16, 0.08, 0.22);
      for (const [ex, ey, sc] of [
        [0.14, 0.1, 1.15],
        [-0.04, 0.13, 0.72],
        [0.24, 0.02, 0.68],
      ]) {
        const subEye = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.08, 0.08)), coreMat);
        subEye.position.set(ex, ey, 0.21);
        subEye.scale.setScalar(sc);
        headGroup.add(subEye);
      }

      // 3 Twitching sensory feelers with glowing dew bulbs
      const antGeo = trackGeo(new THREE.ConeGeometry(0.05, 0.68, 4));
      antGeo.translate(0, 0.34, 0);
      for (const [ax, az, rz, rx] of [
        [-0.26, 0.05, 0.45, 0.25],
        [0.24, 0.02, -0.48, 0.2],
        [0.04, -0.06, 0.12, -0.35],
      ]) {
        const feeler = new THREE.Mesh(antGeo, coreMat);
        feeler.position.set(ax, 0.14, az);
        feeler.rotation.set(rx, 0, rz);
        headGroup.add(feeler);
        extraParts.push(feeler);
      }

      headGroup.add(frogHead, coreMesh);
      torsoGroup.add(bloatedBody, sacL, sacR, leftArm, rightArm, headGroup);

      const shadowDisc = new THREE.Mesh(shadowDiscGeo, mats.shadowDiscMat);
      shadowDisc.position.y = 0.03;
      shadowDisc.scale.setScalar(1.2);
      g.add(legsGroup, torsoGroup, shadowDisc);
    } else if (archetype === 'thorn_runner') {
      // Feral bramble hound-beast with exposed ribcage, glowing crimson core & jagged spines
      eyeOffsetY = 1.25;
      coreMat = makePs1Mat({
        color: 0xff3b52,
        emissive: 0xd91432,
        emissiveIntensity: 1.75,
      });

      legsGroup = new THREE.Group();
      const houndLegGeo = jaggedGeo(
        trackGeo(new THREE.CylinderGeometry(0.085, 0.045, 0.85, 5)),
        0.02,
        0.02,
        0.02,
        141
      );
      const legFL = new THREE.Mesh(houndLegGeo, thornBarkMat);
      legFL.position.set(-0.42, 0.42, 0.48);
      legFL.rotation.x = 0.25;
      const legFR = new THREE.Mesh(houndLegGeo, thornBarkMat);
      legFR.position.set(0.42, 0.42, 0.48);
      legFR.rotation.x = -0.2;
      const legBL = new THREE.Mesh(houndLegGeo, thornBarkMat);
      legBL.position.set(-0.38, 0.44, -0.52);
      legBL.rotation.x = -0.3;
      const legBR = new THREE.Mesh(houndLegGeo, thornBarkMat);
      legBR.position.set(0.38, 0.44, -0.52);
      legBR.rotation.x = 0.25;
      legsGroup.add(legFL, legFR, legBL, legBR);
      extraParts.push(legFL, legFR, legBL, legBR);

      torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 0.88, 0);

      const houndBody = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.DodecahedronGeometry(0.58, 0)), 0.07, 0.05, 0.08, 143),
        thornBarkMat
      );
      houndBody.scale.set(0.98, 0.84, 1.48);

      // Exposed white bone rib bars + glowing red heart core inside
      coreMesh = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.28, 0)), coreMat);
      coreMesh.position.set(0, 0.02, 0.25);

      for (let i = 0; i < 4; i++) {
        const rib = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.76, 0.07, 0.07)),
          boneRibMat
        );
        rib.position.set(0, -0.05, -0.35 + i * 0.25);
        rib.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
        torsoGroup.add(rib);
      }

      // Jagged dorsal thorns erupting along spine
      const spikeGeo = jaggedGeo(trackGeo(new THREE.ConeGeometry(0.11, 0.68, 4)), 0.02, 0.02, 0.02, 145);
      for (let i = 0; i < 6; i++) {
        const spike = new THREE.Mesh(spikeGeo, thornBarkMat);
        spike.position.set((i % 2 === 0 ? -1 : 1) * 0.18, 0.56, -0.55 + i * 0.21);
        spike.rotation.x = -0.45 + i * 0.06;
        spike.rotation.z = (i % 2 === 0 ? 0.3 : -0.3);
        torsoGroup.add(spike);
        extraParts.push(spike);
      }

      headGroup = new THREE.Group();
      headGroup.position.set(0, 0.26, 0.78);
      const beastSkull = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.BoxGeometry(0.42, 0.3, 0.52)), 0.04, 0.03, 0.04, 147),
        boneRibMat
      );
      const tEyeGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.07, 0.06));
      const tEyeL = new THREE.Mesh(tEyeGeo, coreMat);
      tEyeL.position.set(-0.14, 0.08, 0.22);
      const tEyeR = new THREE.Mesh(tEyeGeo, coreMat);
      tEyeR.position.set(0.14, 0.06, 0.22);

      jawGroup = new THREE.Group();
      jawGroup.position.set(0, -0.14, 0.08);
      const fangedJaw = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.BoxGeometry(0.34, 0.12, 0.44)), 0.02, 0.02, 0.02, 149),
        yellowTeethMat
      );
      jawGroup.add(fangedJaw);

      headGroup.add(beastSkull, tEyeL, tEyeR, jawGroup);
      torsoGroup.add(houndBody, coreMesh, headGroup);

      const shadowDisc = new THREE.Mesh(shadowDiscGeo, mats.shadowDiscMat);
      shadowDisc.position.y = 0.03;
      shadowDisc.scale.setScalar(1.35);
      g.add(legsGroup, torsoGroup, shadowDisc);
    } else if (archetype === 'magpie_fairy') {
      // Shriveled feathered scavengers with crow-skull mask, talons & 4 frayed moth-magpie wings
      eyeOffsetY = 0.25;
      coreMat = makePs1Mat({
        color: 0xd175ff,
        emissive: 0x9935e8,
        emissiveIntensity: 1.75,
      });

      torsoGroup = new THREE.Group();
      const dollBody = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.OctahedronGeometry(0.24, 0)), 0.03, 0.04, 0.03, 151),
        magpieFeatherMat
      );
      dollBody.scale.set(0.85, 1.35, 0.85);

      headGroup = new THREE.Group();
      headGroup.position.set(0, 0.28, 0.08);
      const birdSkull = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.BoxGeometry(0.22, 0.22, 0.24)), 0.02, 0.02, 0.02, 153),
        boneRibMat
      );
      const beak = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.055, 0.26, 4)),
        boneRibMat
      );
      beak.position.set(0, -0.02, 0.2);
      beak.rotation.x = Math.PI * 0.52;

      coreMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, 0.05)), coreMat);
      coreMesh.position.set(-0.07, 0.04, 0.12);
      const fEyeR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, 0.05)), coreMat);
      fEyeR.position.set(0.07, 0.04, 0.12);
      headGroup.add(birdSkull, beak, coreMesh, fEyeR);

      // Grasping bird talons
      leftArm = buildClawHand(3, 0.22, 0.12, boneRibMat, trackGeo, 155);
      leftArm.position.set(-0.14, -0.22, 0.08);
      rightArm = buildClawHand(3, 0.22, 0.12, boneRibMat, trackGeo, 156);
      rightArm.position.set(0.14, -0.22, 0.08);

      // 4 frayed dark moth-crow wings
      const upperWingGeo = trackGeo(new THREE.PlaneGeometry(0.68, 0.3));
      upperWingGeo.translate(0.34, 0, 0);
      const lowerWingGeo = trackGeo(new THREE.PlaneGeometry(0.48, 0.22));
      lowerWingGeo.translate(0.24, -0.04, 0);

      const wUL = new THREE.Mesh(upperWingGeo, magpieWingMat);
      wUL.scale.x = -1;
      wUL.position.set(-0.12, 0.12, -0.08);
      const wUR = new THREE.Mesh(upperWingGeo, magpieWingMat);
      wUR.position.set(0.12, 0.12, -0.08);
      const wLL = new THREE.Mesh(lowerWingGeo, magpieWingMat);
      wLL.scale.x = -1;
      wLL.position.set(-0.1, -0.04, -0.1);
      const wLR = new THREE.Mesh(lowerWingGeo, magpieWingMat);
      wLR.position.set(0.1, -0.04, -0.1);

      torsoGroup.add(dollBody, headGroup, leftArm, rightArm, wUL, wUR, wLL, wLR);
      wingMeshes.push(wUL, wUR, wLL, wLR);
      g.add(torsoGroup);
    } else if (archetype === 'spore_crawler') {
      // Looks like an oversized roadside violet mushroom cap until 6 chitinous spider-legs & eye-maw erupt!
      eyeOffsetY = 1.05;
      coreMat = makePs1Mat({
        color: 0xdc7dff,
        emissive: 0x9930f0,
        emissiveIntensity: 1.25,
      });

      torsoGroup = new THREE.Group();
      const stem = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.44, 0.64, 1.28, 7, 2)), 0.04, 0.03, 0.04, 161),
        mats.mushroomStemMat
      );
      stem.position.y = 0.64;

      headGroup = new THREE.Group();
      headGroup.position.set(0, 1.38, 0);
      const cap = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.ConeGeometry(1.42, 0.98, 8, 2)), 0.08, 0.05, 0.08, 163),
        sporeCapDetailMat
      );
      cap.position.y = 0.22;
      headGroup.add(cap);

      // Cluster of 5 fungal eyes & jagged maw tucked beneath cap
      coreMesh = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.2, 0)), coreMat);
      coreMesh.position.set(0, 0.96, 0.45);
      for (const [ex, ey, sc] of [
        [-0.22, 0.9, 0.72],
        [0.22, 0.9, 0.72],
        [-0.12, 1.08, 0.58],
        [0.14, 1.06, 0.58],
      ]) {
        const sEye = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.14, 0)), coreMat);
        sEye.position.set(ex, ey, 0.43);
        sEye.scale.setScalar(sc);
        torsoGroup.add(sEye);
      }

      // 6 Crooked jointed chitinous spider-legs hidden while disguised as idle mushroom
      disguiseGroup = new THREE.Group();
      const sLegUpperGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.85, 0.14));
      const sLegTipGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.82, 4));
      for (let i = 0; i < 6; i++) {
        const side = i < 3 ? -1 : 1;
        const zOff = ((i % 3) - 1) * 0.42;
        const legPivot = new THREE.Group();
        legPivot.position.set(side * 0.44, 0.72, zOff);
        legPivot.rotation.y = side * ((i % 3) - 1) * -0.4;

        const upper = new THREE.Mesh(sLegUpperGeo, mats.sporeBodyMat);
        upper.position.set(side * 0.34, 0.18, 0);
        upper.rotation.z = side * -1.05;

        const tip = new THREE.Mesh(sLegTipGeo, thornBarkMat);
        tip.position.set(side * 0.74, -0.32, 0);
        tip.rotation.z = side * 0.18;
        tip.rotation.x = Math.PI;

        legPivot.add(upper, tip);
        disguiseGroup.add(legPivot);
      }
      disguiseGroup.visible = false;

      torsoGroup.add(stem, headGroup, coreMesh, disguiseGroup);
      const shadowDisc = new THREE.Mesh(shadowDiscGeo, mats.shadowDiscMat);
      shadowDisc.position.y = 0.03;
      shadowDisc.scale.setScalar(1.35);
      g.add(torsoGroup, shadowDisc);
    } else if (archetype === 'drowned_reflection') {
      // Bloated waterlogged corpse with draped pondweed hair & reaching claws rising from mirror puddle
      eyeOffsetY = 1.98;
      coreMat = makePs1Mat({
        color: 0x99f2ff,
        emissive: 0x269ec2,
        emissiveIntensity: 1.55,
      });

      const poolRing = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(1.55, 12)),
        mirrorRippleMat
      );
      poolRing.rotation.x = -Math.PI / 2;
      poolRing.position.y = 0.04;
      extraParts.push(poolRing);

      torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 0.15, 0);

      const bloatedTorso = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.DodecahedronGeometry(0.56, 0)), 0.06, 0.07, 0.05, 171),
        drownedCorpseMat
      );
      bloatedTorso.scale.set(0.95, 1.36, 0.65);
      bloatedTorso.position.y = 0.78;

      const algaeShroud = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.32, 0.54, 1.1, 7, 1, true)),
        pondweedRagMat
      );
      algaeShroud.position.y = 0.88;

      leftArm = new THREE.Group();
      leftArm.position.set(-0.46, 1.18, 0.12);
      const dArmL = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.085, 0.05, 1.15, 5)), 0.02, 0.02, 0.02, 173),
        drownedCorpseMat
      );
      dArmL.position.set(0, -0.35, 0.36);
      dArmL.rotation.x = -0.82;
      const dHandL = buildClawHand(4, 0.28, 0.18, drownedCorpseMat, trackGeo, 174);
      dHandL.position.set(0, -0.68, 0.78);
      dHandL.rotation.x = -0.85;
      leftArm.add(dArmL, dHandL);

      rightArm = new THREE.Group();
      rightArm.position.set(0.46, 1.15, 0.12);
      const dArmR = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.08, 0.048, 1.22, 5)), 0.02, 0.02, 0.02, 175),
        drownedCorpseMat
      );
      dArmR.position.set(0, -0.35, 0.38);
      dArmR.rotation.x = -0.88;
      const dHandR = buildClawHand(4, 0.28, 0.18, drownedCorpseMat, trackGeo, 176);
      dHandR.position.set(0, -0.7, 0.82);
      dHandR.rotation.x = -0.85;
      rightArm.add(dArmR, dHandR);

      headGroup = new THREE.Group();
      headGroup.position.set(0, 1.65, 0.08);
      const bloatedHead = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.DodecahedronGeometry(0.32, 0)), 0.04, 0.05, 0.04, 177),
        drownedCorpseMat
      );
      const hairDrape = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.38, 0.72, 6, 1, true)),
        pondweedRagMat
      );
      hairDrape.position.set(-0.04, 0.06, -0.02);

      jawGroup = new THREE.Group();
      jawGroup.position.set(0, -0.18, 0.14);
      const slackJaw = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.BoxGeometry(0.24, 0.16, 0.22)), 0.02, 0.02, 0.02, 178),
        drownedCorpseMat
      );
      jawGroup.add(slackJaw);

      eyeTrackGroup = new THREE.Group();
      eyeTrackGroup.position.set(0, 0.04, 0.27);
      const wEyeGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.08, 0.06));
      coreMesh = new THREE.Mesh(wEyeGeo, coreMat);
      coreMesh.position.set(-0.11, 0.02, 0);
      const eyeR = new THREE.Mesh(wEyeGeo, coreMat);
      eyeR.position.set(0.11, -0.01, 0);
      eyeTrackGroup.add(coreMesh, eyeR);

      headGroup.add(bloatedHead, hairDrape, jawGroup, eyeTrackGroup);
      torsoGroup.add(bloatedTorso, algaeShroud, leftArm, rightArm, headGroup);
      g.add(poolRing, torsoGroup);
    } else if (archetype === 'vine_hanged') {
      // vine_hanged: knotted hangman's vine-noose effigy with snapped crooked neck & amber slit-eyes
      eyeOffsetY = 2.08;
      coreMat = makePs1Mat({
        color: 0xffffff,
        map: amberEyeTex,
        emissive: 0xe89a1e,
        emissiveMap: amberEyeTex,
        emissiveIntensity: 1.45,
      });

      const rope = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.055, 0.085, 4.6, 5, 3)), 0.025, 0.02, 0.025, 181),
        mats.willowRootMat
      );
      rope.position.y = 4.25;

      const nooseKnot = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.TorusGeometry(0.16, 0.055, 5, 8)), 0.02, 0.02, 0.02, 183),
        mats.willowRootMat
      );
      nooseKnot.rotation.x = Math.PI * 0.5;
      nooseKnot.position.set(0, 1.92, 0);

      torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 1.18, 0);

      const rootTorso = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.24, 0.16, 1.48, 6, 2)), 0.04, 0.03, 0.04, 185),
        mats.willowRootMat
      );
      const shroud = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.56, 1.55, 7, 1, true)),
        willowShroudMat
      );
      shroud.position.y = -0.08;

      // Limp dangling arms
      const limpArmGeo = jaggedGeo(
        trackGeo(new THREE.CylinderGeometry(0.055, 0.03, 1.38, 5)),
        0.02,
        0.02,
        0.02,
        187
      );
      leftArm = new THREE.Group();
      leftArm.position.set(-0.3, 0.62, 0.04);
      const hArmL = new THREE.Mesh(limpArmGeo, willowShroudMat);
      hArmL.position.y = -0.68;
      const hHandL = buildClawHand(3, 0.22, 0.12, mats.willowRootMat, trackGeo, 188);
      hHandL.position.y = -1.36;
      leftArm.add(hArmL, hHandL);

      rightArm = new THREE.Group();
      rightArm.position.set(0.3, 0.58, 0.04);
      const hArmR = new THREE.Mesh(limpArmGeo, willowShroudMat);
      hArmR.position.y = -0.68;
      const hHandR = buildClawHand(3, 0.22, 0.12, mats.willowRootMat, trackGeo, 189);
      hHandR.position.y = -1.36;
      rightArm.add(hArmR, hHandR);

      // Snapped crooked neck/head drooping sharply sideways
      headGroup = new THREE.Group();
      headGroup.position.set(0, 0.88, 0.08);
      headGroup.rotation.z = 0.42;

      const hangedHead = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.DodecahedronGeometry(0.28, 0)), 0.03, 0.04, 0.03, 191),
        waxFleshMat
      );
      const rootHair = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.34, 0.62, 6, 1, true)),
        willowShroudMat
      );
      rootHair.position.y = 0.08;

      eyeTrackGroup = new THREE.Group();
      eyeTrackGroup.position.set(0, 0.02, 0.25);
      const vEyeGeo = trackGeo(new THREE.PlaneGeometry(0.11, 0.08));
      coreMesh = new THREE.Mesh(vEyeGeo, coreMat);
      coreMesh.position.set(-0.085, 0.02, 0);
      const eyeR = new THREE.Mesh(vEyeGeo, coreMat);
      eyeR.position.set(0.085, -0.01, 0);
      eyeTrackGroup.add(coreMesh, eyeR);

      headGroup.add(hangedHead, rootHair, eyeTrackGroup);
      torsoGroup.add(rootTorso, shroud, leftArm, rightArm, headGroup);
      g.add(rope, nooseKnot, torsoGroup);
    } else if (archetype === 'parcel_thief') {
      // Nimble nocturnal forest bandit-goblin that snatches player's parcel box and flees visibly holding it
      eyeOffsetY = 1.48;
      coreMat = makePs1Mat({
        color: 0xffffff,
        map: amberEyeTex,
        emissive: 0xffb830,
        emissiveMap: amberEyeTex,
        emissiveIntensity: 1.65,
      });

      legsGroup = new THREE.Group();
      const thiefLegGeo = jaggedGeo(
        trackGeo(new THREE.CylinderGeometry(0.085, 0.055, 0.72, 5)),
        0.02,
        0.02,
        0.02,
        201
      );
      const tLegL = new THREE.Mesh(thiefLegGeo, goblinSkinMat);
      tLegL.position.set(-0.2, 0.36, 0);
      const tLegR = new THREE.Mesh(thiefLegGeo, goblinSkinMat);
      tLegR.position.set(0.2, 0.36, 0);
      legsGroup.add(tLegL, tLegR);
      extraParts.push(tLegL, tLegR);

      torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 0.72, 0);

      const thiefBody = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.BoxGeometry(0.56, 0.74, 0.4)), 0.04, 0.04, 0.04, 203),
        tatteredCoatMat
      );
      thiefBody.position.y = 0.36;
      thiefBody.rotation.x = 0.24;

      const thiefSatchel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.22, 0.28, 0.32)),
        stolenCrateMat
      );
      thiefSatchel.position.set(-0.32, 0.28, -0.06);
      thiefSatchel.rotation.z = 0.2;

      const thiefArmGeo = jaggedGeo(
        trackGeo(new THREE.CylinderGeometry(0.06, 0.04, 0.68, 5)),
        0.015,
        0.02,
        0.015,
        205
      );
      leftArm = new THREE.Group();
      leftArm.position.set(-0.34, 0.62, 0.14);
      const thArmL = new THREE.Mesh(thiefArmGeo, goblinSkinMat);
      thArmL.position.set(0, -0.26, 0.14);
      thArmL.rotation.x = -0.58;
      const thHandL = buildClawHand(3, 0.16, 0.1, goblinSkinMat, trackGeo, 206);
      thHandL.position.set(0, -0.54, 0.3);
      leftArm.add(thArmL, thHandL);

      rightArm = new THREE.Group();
      rightArm.position.set(0.34, 0.62, 0.14);
      const thArmR = new THREE.Mesh(thiefArmGeo, goblinSkinMat);
      thArmR.position.set(0, -0.26, 0.14);
      thArmR.rotation.x = -0.58;
      const thHandR = buildClawHand(3, 0.16, 0.1, goblinSkinMat, trackGeo, 207);
      thHandR.position.set(0, -0.54, 0.3);
      rightArm.add(thArmR, thHandR);

      // Visible stolen parcel box clutched in arms while fleeing
      carriedParcelGroup = new THREE.Group();
      carriedParcelGroup.position.set(0, 0.44, 0.52);
      const stolenCrate = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.46, 0.38, 0.46)),
        stolenCrateMat
      );
      const stolenRibbon = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.48, 0.08, 0.48)),
        stolenWaxMat
      );
      const stolenWax = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 6)),
        stolenWaxMat
      );
      stolenWax.position.set(0, 0.21, 0);
      carriedParcelGroup.add(stolenCrate, stolenRibbon, stolenWax);
      carriedParcelGroup.visible = false;

      headGroup = new THREE.Group();
      headGroup.position.set(0, 0.84, 0.24);
      const thiefHead = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.DodecahedronGeometry(0.28, 0)), 0.03, 0.03, 0.03, 209),
        goblinSkinMat
      );
      const thiefHood = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.ConeGeometry(0.36, 0.58, 6)), 0.03, 0.03, 0.03, 211),
        tatteredCoatMat
      );
      thiefHood.position.set(0, 0.18, -0.05);
      thiefHood.rotation.x = -0.25;

      jawGroup = new THREE.Group();
      jawGroup.position.set(0, -0.14, 0.12);
      const thiefGrin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.24, 0.09, 0.18)),
        yellowTeethMat
      );
      jawGroup.add(thiefGrin);

      eyeTrackGroup = new THREE.Group();
      eyeTrackGroup.position.set(0, 0.04, 0.25);
      const thEyeGeo = trackGeo(new THREE.PlaneGeometry(0.13, 0.09));
      coreMesh = new THREE.Mesh(thEyeGeo, coreMat);
      coreMesh.position.set(-0.1, 0.01, 0);
      const thEyeR = new THREE.Mesh(thEyeGeo, coreMat);
      thEyeR.position.set(0.1, 0.01, 0);
      eyeTrackGroup.add(coreMesh, thEyeR);

      headGroup.add(thiefHead, thiefHood, jawGroup, eyeTrackGroup);
      torsoGroup.add(thiefBody, thiefSatchel, leftArm, rightArm, carriedParcelGroup, headGroup);

      const shadowDisc = new THREE.Mesh(shadowDiscGeo, mats.shadowDiscMat);
      shadowDisc.position.y = 0.03;
      g.add(legsGroup, torsoGroup, shadowDisc);
    } else {
      // jumpscare_stalker: gaunt weeping pale-masked stalker for advanced nights
      eyeOffsetY = 2.28;
      coreMat = makePs1Mat({
        color: 0xff2844,
        emissive: 0xe60e2c,
        emissiveIntensity: 2.8,
      });
      haloMat = new THREE.MeshBasicMaterial({
        color: 0xff112e,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });

      legsGroup = new THREE.Group();
      const sLegGeo = jaggedGeo(
        trackGeo(new THREE.CylinderGeometry(0.08, 0.045, 1.15, 5)),
        0.025,
        0.02,
        0.025,
        221
      );
      const sLegL = new THREE.Mesh(sLegGeo, voidShadowMat);
      sLegL.position.set(-0.22, 0.56, 0);
      const sLegR = new THREE.Mesh(sLegGeo, voidShadowMat);
      sLegR.position.set(0.22, 0.56, 0);
      legsGroup.add(sLegL, sLegR);
      extraParts.push(sLegL, sLegR);

      torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 1.12, 0);

      const stalkerTorso = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.CylinderGeometry(0.32, 0.18, 1.18, 6)), 0.05, 0.04, 0.05, 223),
        voidShadowMat
      );
      stalkerTorso.position.y = 0.56;
      const stalkerShroud = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.56, 1.38, 7, 1, true)),
        voidRagMat
      );
      stalkerShroud.position.y = 0.16;

      const sArmGeo = jaggedGeo(
        trackGeo(new THREE.CylinderGeometry(0.055, 0.03, 1.35, 5)),
        0.02,
        0.02,
        0.02,
        225
      );
      leftArm = new THREE.Group();
      leftArm.position.set(-0.36, 1.02, 0.12);
      const stArmL = new THREE.Mesh(sArmGeo, voidShadowMat);
      stArmL.position.set(0, -0.45, 0.34);
      stArmL.rotation.x = -0.78;
      const stHandL = buildClawHand(4, 0.3, 0.16, waxFleshMat, trackGeo, 226);
      stHandL.position.set(0, -0.96, 0.72);
      stHandL.rotation.x = -0.65;
      leftArm.add(stArmL, stHandL);

      rightArm = new THREE.Group();
      rightArm.position.set(0.36, 1.02, 0.12);
      const stArmR = new THREE.Mesh(sArmGeo, voidShadowMat);
      stArmR.position.set(0, -0.45, 0.34);
      stArmR.rotation.x = -0.78;
      const stHandR = buildClawHand(4, 0.3, 0.16, waxFleshMat, trackGeo, 227);
      stHandR.position.set(0, -0.96, 0.72);
      stHandR.rotation.x = -0.65;
      rightArm.add(stArmR, stHandR);

      headGroup = new THREE.Group();
      headGroup.position.set(0, 1.24, 0.18);

      const paleMask = new THREE.Mesh(
        jaggedGeo(trackGeo(new THREE.DodecahedronGeometry(0.34, 0)), 0.035, 0.05, 0.035, 229),
        waxFleshMat
      );
      paleMask.scale.set(0.9, 1.24, 0.88);

      // Black tear streaks streaming down pale weeping face
      const tearGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.24, 0.04));
      const tearL = new THREE.Mesh(tearGeo, voidShadowMat);
      tearL.position.set(-0.11, -0.07, 0.27);
      const tearR = new THREE.Mesh(tearGeo, voidShadowMat);
      tearR.position.set(0.11, -0.07, 0.27);

      jawGroup = new THREE.Group();
      jawGroup.position.set(0, -0.2, 0.14);
      const gapingMouth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.16)),
        voidShadowMat
      );
      jawGroup.add(gapingMouth);

      eyeTrackGroup = new THREE.Group();
      eyeTrackGroup.position.set(0, 0.07, 0.28);
      const hollowGeo = trackGeo(new THREE.PlaneGeometry(0.15, 0.14));
      const hollowL = new THREE.Mesh(hollowGeo, voidShadowMat);
      hollowL.position.set(-0.11, 0, 0);
      const hollowR = new THREE.Mesh(hollowGeo, voidShadowMat);
      hollowR.position.set(0.11, 0, 0);

      const pupilGeo = trackGeo(new THREE.PlaneGeometry(0.075, 0.075));
      coreMesh = new THREE.Mesh(pupilGeo, coreMat);
      coreMesh.position.set(-0.11, 0, 0.012);
      const sEyeR = new THREE.Mesh(pupilGeo, coreMat);
      sEyeR.position.set(0.11, 0, 0.012);

      const haloPlaneGeo = trackGeo(new THREE.PlaneGeometry(0.22, 0.22));
      haloMesh = new THREE.Mesh(haloPlaneGeo, haloMat);
      haloMesh.position.set(-0.11, 0, 0.006);

      eyeTrackGroup.add(hollowL, hollowR, coreMesh, sEyeR, haloMesh);
      headGroup.add(paleMask, tearL, tearR, jawGroup, eyeTrackGroup);
      torsoGroup.add(stalkerTorso, stalkerShroud, leftArm, rightArm, headGroup);

      const shadowDisc = new THREE.Mesh(shadowDiscGeo, mats.shadowDiscMat);
      shadowDisc.position.y = 0.03;
      shadowDisc.scale.setScalar(1.15);
      g.add(legsGroup, torsoGroup, shadowDisc);
    }

    const gy = groundHeightAt(0, -40);
    g.position.set(0, gy, -40);
    g.visible = false;

    monsters.push({
      sim: createMonsterSimState(`enc-${archetype}`, archetype, 0, -40),
      group: g,
      coreMesh,
      coreMat,
      haloMesh,
      haloMat,
      torsoGroup,
      headGroup,
      eyeTrackGroup,
      jawGroup,
      leftArm,
      rightArm,
      legsGroup,
      disguiseGroup,
      carriedParcelGroup,
      extraParts,
      wingMeshes,
      phase: idx * 0.9,
      eyeOffsetY,
    });
  });

  return monsters;
}

/**
 * Updates per-frame grotesque PS1 monster animations, eye-tracking toward the player,
 * and state-driven eerie spasms (zero per-frame heap allocations).
 */
export function animateNightMonsterVisual(
  m: NightMonsterVisual,
  floorY: number,
  playerEyeX: number,
  playerEyeY: number,
  playerEyeZ: number,
  elapsed: number
): void {
  const arch = m.sim.archetype;
  const state = m.sim.state;
  const p = m.phase;

  let hoverY = 0;

  if (arch === 'distant_silhouette') {
    if (state === 'sinking') {
      hoverY = -(1.1 - m.sim.timer) * 2.85;
    }
    if (m.torsoGroup) {
      m.torsoGroup.rotation.z = Math.sin(p * 1.1) * 0.05;
      m.torsoGroup.rotation.x = 0.08 + Math.sin(p * 1.7) * 0.04;
    }
    if (m.headGroup) {
      m.headGroup.rotation.z = -0.14 + Math.sin(p * 2.3) * 0.06;
    }
    if (m.leftArm && m.rightArm) {
      m.leftArm.rotation.x = Math.sin(p * 1.3) * 0.08;
      m.rightArm.rotation.x = -Math.sin(p * 1.1) * 0.08;
    }
    m.coreMat.emissiveIntensity = 0.65 + Math.sin(elapsed * 7.5) * 0.28;
  } else if (arch === 'peeking_gnome') {
    if (state === 'hiding') {
      hoverY = -0.38;
    }
    // Nervous twitchy peek leans & jaw chatter
    const peekSnap = Math.sin(p * 4.5) > 0.78 ? 0.16 : 0;
    if (m.torsoGroup) {
      m.torsoGroup.rotation.z = -0.06 + Math.sin(p * 2.4) * 0.06 + peekSnap;
    }
    if (m.headGroup) {
      m.headGroup.rotation.y = Math.sin(p * 3.1) * 0.2 + (Math.sin(p * 9.0) > 0.9 ? 0.22 : 0);
      m.headGroup.rotation.z = Math.sin(p * 4.2) * 0.09;
    }
    if (m.jawGroup) {
      m.jawGroup.rotation.x = 0.06 + Math.max(0, Math.sin(p * 11.5)) * 0.24;
    }
  } else if (arch === 'tall_big_eyes') {
    if (state === 'sinking') {
      hoverY = -(1.1 - m.sim.timer) * 3.2;
    }
    if (m.torsoGroup) {
      m.torsoGroup.rotation.z = Math.sin(p * 1.4) * 0.06;
      m.torsoGroup.rotation.x = 0.04 + Math.sin(p * 2.1) * 0.03;
    }
    if (m.leftArm && m.rightArm) {
      m.leftArm.rotation.x = Math.sin(p * 1.8) * 0.11;
      m.rightArm.rotation.x = -Math.sin(p * 1.5) * 0.11;
    }
    if (m.headGroup) {
      const snap = Math.sin(p * 6.4) > 0.93 ? 0.26 : 0;
      m.headGroup.rotation.z = Math.sin(p * 2.0) * 0.12 + snap;
    }
    if (m.jawGroup) {
      m.jawGroup.position.y = -0.1 - Math.abs(Math.sin(p * 2.9)) * 0.08;
    }
    m.coreMat.emissiveIntensity = 1.65 + Math.sin(elapsed * 4.2) * 0.25;
  } else if (arch === 'smooth_watcher') {
    if (m.headGroup) {
      m.headGroup.rotation.z = m.sim.headTilt ?? 0;
    }
    if (m.torsoGroup) {
      // Unnatural breathing heave without facial features
      const heave = Math.sin(p * 1.6) * 0.045;
      m.torsoGroup.scale.set(1 + heave * 0.4, 1, 1 + heave * 0.6);
      m.torsoGroup.rotation.z = Math.sin(p * 0.85) * 0.03;
    }
    if (m.leftArm && m.rightArm) {
      m.leftArm.rotation.x = Math.sin(p * 1.2) * 0.05;
      rightArmTilt(m.rightArm, -Math.sin(p * 1.2 + 0.5) * 0.06);
    }
  } else if (arch === 'shadow_puller') {
    // VULTO PRETO DE OLHOS VERMELHOS:
    // Frozen body stays eerie & motionless EXCEPT red eyes subtly pulse & track player!
    // Stalking/Pulling unleashes violent claw slashes, jaw snap & red eye flare!
    const isFrozen = state === 'frozen';
    const isPulling = state === 'pulling';
    const isStalking = state === 'stalking';

    if (m.torsoGroup) {
      if (isFrozen) {
        m.torsoGroup.rotation.set(0.08, 0, Math.sin(p * 14) > 0.96 ? 0.03 : 0);
      } else if (isStalking || isPulling) {
        m.torsoGroup.rotation.x = 0.26 + Math.sin(p * 13) * 0.09;
        m.torsoGroup.rotation.z = Math.sin(p * 9.5) * 0.1;
      } else {
        m.torsoGroup.rotation.x = 0.12 + Math.sin(p * 1.8) * 0.05;
        m.torsoGroup.rotation.z = Math.sin(p * 1.3) * 0.04;
      }
    }

    if (m.headGroup) {
      m.headGroup.rotation.z = isFrozen
        ? -0.08
        : isPulling
        ? Math.sin(p * 18) * 0.16
        : Math.sin(p * 2.5) * 0.12;
    }

    if (m.jawGroup) {
      m.jawGroup.rotation.x = isPulling ? 0.42 + Math.sin(p * 22) * 0.18 : isStalking ? 0.25 : 0.04;
    }

    if (m.leftArm && m.rightArm) {
      if (isFrozen) {
        m.leftArm.rotation.set(0.05, 0, 0.04);
        m.rightArm.rotation.set(0.05, 0, -0.04);
      } else if (isPulling || isStalking) {
        m.leftArm.rotation.x = -0.35 + Math.sin(p * 14) * 0.55;
        m.rightArm.rotation.x = -0.35 + Math.cos(p * 14) * 0.55;
        m.leftArm.rotation.z = 0.12;
        m.rightArm.rotation.z = -0.12;
      } else {
        m.leftArm.rotation.x = Math.sin(p * 2.1) * 0.12;
        m.rightArm.rotation.x = -Math.sin(p * 2.1) * 0.12;
      }
    }

    // Subtle pixelated crimson pulse in the dark even when frozen
    const redPulse = 0.88 + 0.14 * Math.sin(elapsed * (isPulling ? 18 : 4.2));
    m.coreMat.emissiveIntensity =
      (isPulling ? 3.5 : isStalking ? 2.85 : isFrozen ? 1.85 : 2.35) * redPulse;
    if (m.haloMat && m.haloMesh) {
      m.haloMat.opacity = isPulling ? 0.96 : isFrozen ? 0.62 : 0.8 * redPulse;
      const hScale = isPulling ? 1.32 + Math.sin(elapsed * 20) * 0.12 : 0.96 + 0.1 * Math.sin(elapsed * 3.6);
      m.haloMesh.scale.setScalar(hScale);
      if (m.extraParts && m.extraParts[0]) {
        m.extraParts[0].scale.setScalar(hScale);
      }
    }
  } else if (arch === 'moss_statue') {
    const isFrozen = state === 'frozen';
    const isActive = state === 'stalking' || state === 'pulling';
    if (isFrozen) {
      m.coreMat.emissiveIntensity = 0.45;
      if (m.torsoGroup) m.torsoGroup.rotation.set(0, 0, 0);
      if (m.headGroup) m.headGroup.rotation.set(0, 0, 0);
      if (m.leftArm) m.leftArm.rotation.set(0, 0, 0);
      if (m.rightArm) m.rightArm.rotation.set(0, 0, 0);
    } else if (isActive) {
      // Jerky PS1 stop-motion stone-grinding cadence (quantized time!)
      const stepT = Math.floor(p * 9) / 9;
      if (m.torsoGroup) {
        m.torsoGroup.rotation.z = Math.sin(stepT * 26) * 0.12;
        m.torsoGroup.rotation.x = 0.18;
      }
      if (m.headGroup) {
        m.headGroup.rotation.z = Math.cos(stepT * 31) * 0.22;
      }
      if (m.leftArm && m.rightArm) {
        m.leftArm.rotation.x = -0.3 + Math.sin(stepT * 22) * 0.35;
        m.rightArm.rotation.x = -0.3 - Math.sin(stepT * 22) * 0.35;
      }
      if (m.jawGroup) {
        m.jawGroup.rotation.x = 0.25 + Math.abs(Math.sin(stepT * 18)) * 0.2;
      }
      m.coreMat.emissiveIntensity = state === 'pulling' ? 3.2 : 2.1;
    } else {
      m.coreMat.emissiveIntensity = 1.2;
    }
  } else if (arch === 'dew_tracker') {
    const isStalking = state === 'stalking' || state === 'pulling';
    // Pulsing flank gill sacs
    m.extraParts?.forEach((part, i) => {
      if (i < 2) {
        const s = 1 + Math.sin(p * (isStalking ? 12 : 4.5) + i * 1.4) * 0.22;
        part.scale.set(s, 1 / Math.sqrt(s), s);
      } else {
        // Twitching feelers
        part.rotation.x += Math.sin(p * 9 + i * 2) * 0.008;
      }
    });
    if (m.torsoGroup) {
      m.torsoGroup.rotation.x = isStalking ? 0.36 : 0.16;
      m.torsoGroup.rotation.z = Math.sin(p * (isStalking ? 9 : 2.4)) * 0.09;
    }
    if (m.leftArm && m.rightArm) {
      m.leftArm.rotation.x = Math.sin(p * (isStalking ? 10 : 3)) * 0.28;
      m.rightArm.rotation.x = -Math.sin(p * (isStalking ? 10 : 3)) * 0.28;
    }
    m.coreMat.emissiveIntensity = state === 'passing' ? 0.45 : isStalking ? 2.4 : 1.5;
  } else if (arch === 'thorn_runner') {
    const isTelegraph = state === 'telegraph';
    const isCharging = state === 'charging' || state === 'pulling';
    if (isTelegraph) {
      hoverY = Math.abs(Math.sin(p * 32)) * 0.08;
      if (m.torsoGroup) {
        m.torsoGroup.rotation.z = Math.sin(p * 38) * 0.14;
        m.torsoGroup.rotation.x = -0.18;
      }
      if (m.jawGroup) m.jawGroup.rotation.x = 0.52;
      m.coreMat.emissiveIntensity = 4.4 + Math.sin(elapsed * 28) * 1.4;
    } else if (isCharging) {
      hoverY = Math.abs(Math.sin(p * 18)) * 0.26;
      if (m.torsoGroup) {
        m.torsoGroup.rotation.x = 0.24 + Math.sin(p * 18) * 0.12;
        m.torsoGroup.rotation.z = 0;
      }
      if (m.jawGroup) m.jawGroup.rotation.x = 0.42 + Math.sin(p * 24) * 0.15;
      m.extraParts?.forEach((leg, i) => {
        if (i < 4) {
          leg.rotation.x = Math.sin(p * 20 + (i < 2 ? 0 : Math.PI)) * 0.65;
        }
      });
      m.coreMat.emissiveIntensity = 3.2;
    } else {
      if (m.torsoGroup) {
        m.torsoGroup.rotation.x = Math.sin(p * 2.2) * 0.05;
        m.torsoGroup.rotation.z = 0;
      }
      if (m.jawGroup) m.jawGroup.rotation.x = 0.1 + Math.max(0, Math.sin(p * 3.1)) * 0.14;
      m.extraParts?.forEach((leg, i) => {
        if (i < 4) leg.rotation.x = (i % 2 === 0 ? 0.2 : -0.2);
      });
      m.coreMat.emissiveIntensity = 1.45;
    }
  } else if (arch === 'magpie_fairy') {
    hoverY = 1.65 + Math.sin(p * 6.4) * 0.26 + Math.cos(p * 11.2) * 0.06;
    m.wingMeshes.forEach((w, wi) => {
      const sign = wi % 2 === 0 ? -1 : 1;
      const phaseShift = wi >= 2 ? 0.7 : 0;
      w.rotation.z = Math.sin(p * 24 + phaseShift) * 0.52 * sign;
    });
    if (m.headGroup) {
      // Creepy bird-like head cocks
      m.headGroup.rotation.z = Math.sin(p * 7.5) > 0.7 ? 0.38 : -0.15;
      m.headGroup.rotation.y = Math.sin(p * 4.8) * 0.25;
    }
    if (m.leftArm && m.rightArm) {
      const snatch = state === 'stalking' ? Math.sin(p * 14) * 0.35 : 0;
      m.leftArm.rotation.x = -0.35 + snatch;
      m.rightArm.rotation.x = -0.35 - snatch;
    }
  } else if (arch === 'spore_crawler') {
    const revealed = state === 'telegraph' || state === 'leaping' || state === 'recover';
    if (m.disguiseGroup) {
      m.disguiseGroup.visible = revealed;
      if (revealed) {
        m.disguiseGroup.children.forEach((leg, li) => {
          leg.rotation.z = Math.sin(p * 22 + li * 1.1) * 0.28;
        });
      }
    }
    if (m.headGroup) {
      // Tilt mushroom cap back slightly when awakened so fungal eye cluster glares at player!
      m.headGroup.rotation.x = revealed ? -0.36 + Math.sin(p * 16) * 0.08 : Math.sin(p * 1.4) * 0.03;
    }
    if (state === 'leaping') {
      hoverY = Math.abs(Math.sin(p * 13)) * 0.52 + 0.25;
    }
    m.coreMat.emissiveIntensity = revealed ? 2.4 : 0.65;
  } else if (arch === 'drowned_reflection') {
    const isActive = state === 'stalking' || state === 'pulling';
    if (m.torsoGroup) {
      m.torsoGroup.position.y = 0.12 + Math.sin(p * (isActive ? 7.5 : 2.1)) * 0.08;
      m.torsoGroup.rotation.x = isActive ? 0.22 : 0.06;
      m.torsoGroup.rotation.z = Math.sin(p * 2.5) * 0.07;
    }
    if (m.headGroup) {
      m.headGroup.rotation.z = -0.22 + Math.sin(p * 2.8) * 0.14;
    }
    if (m.jawGroup) {
      m.jawGroup.rotation.x = 0.25 + Math.sin(p * 4.0) * 0.12;
    }
    if (m.leftArm && m.rightArm) {
      m.leftArm.rotation.x = isActive ? -0.35 + Math.sin(p * 12) * 0.45 : Math.sin(p * 2.1) * 0.15;
      m.rightArm.rotation.x = isActive ? -0.35 - Math.sin(p * 12) * 0.45 : -Math.sin(p * 2.1) * 0.15;
    }
    m.coreMat.emissiveIntensity = state === 'pulling' ? 3.2 : 1.55;
  } else if (arch === 'vine_hanged') {
    hoverY = m.sim.hangHeight ?? 0.5;
    m.group.rotation.z = Math.sin(elapsed * 2.1) * 0.075;
    if (m.leftArm && m.rightArm) {
      m.leftArm.rotation.z = 0.08 + Math.sin(elapsed * 2.1 - 0.5) * 0.12;
      m.rightArm.rotation.z = -0.08 + Math.sin(elapsed * 2.1 - 0.5) * 0.12;
    }
    if (m.headGroup) {
      // Snaps head sharply when descending close to player's lantern
      m.headGroup.rotation.z = state === 'descending' ? 0.28 + Math.sin(p * 6.5) * 0.15 : 0.44;
    }
    m.coreMat.emissiveIntensity = state === 'pulling' ? 2.9 : 1.45;
  } else if (arch === 'parcel_thief') {
    const isFleeing = state === 'fleeing' || state === 'scared';
    const isStalking = state === 'stalking';
    if (m.carriedParcelGroup) {
      m.carriedParcelGroup.visible = state === 'fleeing';
    }
    if (isFleeing || isStalking) {
      const rate = isFleeing ? 16 : 13;
      hoverY = Math.abs(Math.sin(p * rate)) * 0.14;
      m.extraParts?.forEach((leg, i) => {
        if (i < 2) leg.rotation.x = Math.sin(p * rate + (i === 0 ? 0 : Math.PI)) * 0.72;
      });
      if (m.torsoGroup) {
        m.torsoGroup.rotation.x = state === 'fleeing' ? 0.28 : 0.18;
        m.torsoGroup.rotation.z = Math.sin(p * rate) * 0.1;
      }
      if (m.leftArm && m.rightArm) {
        if (state === 'fleeing') {
          m.leftArm.rotation.set(-0.35, 0, -0.22);
          m.rightArm.rotation.set(-0.35, 0, 0.22);
        } else {
          m.leftArm.rotation.x = -0.3 + Math.sin(p * 14) * 0.4;
          m.rightArm.rotation.x = -0.3 - Math.sin(p * 14) * 0.4;
        }
      }
    } else {
      if (m.torsoGroup) {
        m.torsoGroup.rotation.x = 0.08 + Math.sin(p * 2.4) * 0.04;
        m.torsoGroup.rotation.z = Math.sin(p * 1.9) * 0.04;
      }
      if (m.leftArm && m.rightArm) {
        m.leftArm.rotation.set(0, 0, 0);
        m.rightArm.rotation.set(0, 0, 0);
      }
    }
    if (m.headGroup) {
      m.headGroup.rotation.y = state === 'fleeing' ? Math.sin(p * 8.5) * 0.35 : Math.sin(p * 3.1) * 0.15;
    }
    m.coreMat.emissiveIntensity = state === 'fleeing' ? 2.4 : 1.65;
  } else if (arch === 'jumpscare_stalker') {
    const isStalking = state === 'stalking';
    const rate = isStalking ? 12.5 : 3.2;
    hoverY = isStalking ? Math.abs(Math.sin(p * rate)) * 0.09 : 0;
    m.extraParts?.forEach((leg, i) => {
      if (i < 2) leg.rotation.x = isStalking ? Math.sin(p * rate + (i === 0 ? 0 : Math.PI)) * 0.55 : 0;
    });
    if (m.torsoGroup) {
      m.torsoGroup.rotation.x = isStalking ? 0.22 + Math.sin(p * 9) * 0.06 : 0.06;
      m.torsoGroup.rotation.z = Math.sin(p * 4.5) * 0.08;
    }
    if (m.headGroup) {
      const twitch = Math.sin(p * 17) > 0.88 ? 0.28 : 0;
      m.headGroup.rotation.z = Math.sin(p * 5.2) * 0.18 + twitch;
    }
    if (m.jawGroup) {
      m.jawGroup.rotation.x = 0.25 + Math.abs(Math.sin(p * 15)) * 0.35;
    }
    if (m.leftArm && m.rightArm) {
      m.leftArm.rotation.x = isStalking ? -0.25 + Math.sin(p * 10) * 0.25 : 0;
      m.rightArm.rotation.x = isStalking ? -0.25 - Math.sin(p * 10) * 0.25 : 0;
    }
    const flare = 0.9 + Math.sin(elapsed * 20) * 0.25;
    m.coreMat.emissiveIntensity = (isStalking ? 3.4 : 2.1) * flare;
    if (m.haloMat) {
      m.haloMat.opacity = isStalking ? 0.88 : 0.45;
    }
  }

  if (state === 'dissolving') {
    const ratio = Math.max(0.05, (m.sim.dissolveTimer ?? 0) / 1.6);
    m.group.scale.setScalar(ratio);
    hoverY -= (1 - ratio) * 1.6;
  } else {
    m.group.scale.setScalar(1);
  }

  if (arch !== 'vine_hanged') {
    m.group.rotation.z = 0;
  }
  m.group.position.set(m.sim.x, floorY + hoverY, m.sim.z);
  m.group.rotation.y = m.sim.yaw;

  // Player-locking eye tracking for unsettling gaze lock (especially Vulto Preto de Olhos Vermelhos)
  if (m.eyeTrackGroup) {
    const dx = playerEyeX - m.group.position.x;
    const dz = playerEyeZ - m.group.position.z;
    const horizDist = Math.max(0.35, Math.hypot(dx, dz));
    const dy = playerEyeY - (m.group.position.y + m.eyeOffsetY);

    const worldTargetYaw = Math.atan2(dx, dz);
    const parentYaw = m.group.rotation.y + (m.headGroup?.rotation.y ?? 0) + (m.torsoGroup?.rotation.y ?? 0);
    const relYaw = THREE.MathUtils.clamp(normalizeAngle(worldTargetYaw - parentYaw), -0.95, 0.95);
    const relPitch = THREE.MathUtils.clamp(-Math.atan2(dy, horizDist), -0.62, 0.62);

    m.eyeTrackGroup.rotation.y = relYaw;
    m.eyeTrackGroup.rotation.x = relPitch;
  }
}

function rightArmTilt(arm: THREE.Group, rx: number): void {
  arm.rotation.x = rx;
}
