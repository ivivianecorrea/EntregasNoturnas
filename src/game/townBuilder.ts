import * as THREE from 'three';
import {
  BESTIARY_ENTRY_BY_ID,
  SHOPKEEPER_BESTIARY_ID_BY_SHOP,
  TOWN_BESTIARY_ID_BY_TOWN,
  type ResidentBestiaryEntryId,
  type TownBestiaryEntryId,
} from './bestiary';
import { groundHeightAt } from './physics';
import type { Ps1MaterialSet } from './ps1Materials';
import { SHORTCUT_TRAIL_POINTS } from './routes';
import { SHOP_CATALOG, TOWN_METADATA } from './townCatalog';
import {
  MIRROR_BRIDGE_Z_CENTERS,
  SHOP_INTERIOR_LAYOUTS,
  SHOPS_BY_TOWN,
  TOWN_BLOCK_SLOTS,
  TOWN_DELIVERY_SPOTS,
  TOWN_HALF_EXTENT,
  type ShopInteriorLayout,
  type TownBlockSlot,
  type TownDeliverySpot,
} from './townLayout';
import type { InteractableInfo, ShopId, TownId } from './types';

export interface TownResidentVisual {
  id: ResidentBestiaryEntryId;
  townId: TownId;
  name: string;
  role: 'shopkeeper' | 'recipient';
  recipientIndex?: number;
  group: THREE.Group;
  baseY: number;
  phase: number;
  homeX: number;
  homeZ: number;
  homeRotY: number;
}

export interface TownPhotoLandmark {
  id: TownBestiaryEntryId;
  townId: TownId;
  label: string;
  x: number;
  y: number;
  z: number;
  radius: number;
}

export interface TownAnimatedRefs {
  deliveryVisuals: Map<string, { beacon: THREE.Mesh; parcel: THREE.Object3D }>;
  npcGroups: Array<{ group: THREE.Group; baseY: number; phase: number }>;
  townResidents: TownResidentVisual[];
  townPhotoLandmarks: TownPhotoLandmark[];
  shortcutMarkersGroup: THREE.Group;
}

export function syncTownRecipientsForDay(
  townResidents: ReadonlyArray<TownResidentVisual>,
  _day: number
) {
  // Recipients remain stationed at their distributed house porches across the city blocks.
  for (const res of townResidents) {
    if (res.role !== 'recipient') continue;
    res.group.position.x = res.homeX;
    res.group.position.z = res.homeZ;
    res.group.rotation.y = res.homeRotY;
  }
}

export function buildThreeTowns(
  root: THREE.Group,
  mats: Ps1MaterialSet,
  interactables: InteractableInfo[],
  interactableTargets: THREE.Object3D[],
  ambientLights: THREE.PointLight[],
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  _trackMat: <T extends THREE.Material>(m: T) => T,
  hitProxyMat: THREE.Material,
  tagInteractable: (obj: THREE.Object3D, id: string) => void,
  textures: THREE.Texture[],
  groundSurfaceTargets?: THREE.Object3D[]
): TownAnimatedRefs {
  const deliveryVisuals = new Map<string, { beacon: THREE.Mesh; parcel: THREE.Object3D }>();
  const npcGroups: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  const townResidents: TownResidentVisual[] = [];
  const townPhotoLandmarks: TownPhotoLandmark[] = [];

  const sporeGlowMat = mats.makeMat({
    color: 0x7ef7d4,
    emissive: 0x36c9a7,
    emissiveIntensity: 1.45,
  });
  const npcCloakMatA = mats.makeMat({ color: 0x3f6e5c, map: mats.townWallMat.map });
  const npcCloakMatB = mats.makeMat({ color: 0x3f4e7a, map: mats.townWallMat.map });
  const npcCloakMatC = mats.makeMat({ color: 0x6e4438, map: mats.townWallMat.map });
  const skinMat = mats.makeMat({ color: 0xe6c3a5 });
  const shopInteriorWoodMat = mats.makeMat({ color: 0x5c3c24, map: mats.cabinWallMat.map });
  const shopDoorMat = mats.makeMat({ color: 0x3a2313, map: mats.barkMat.map });
  const shopWallTrimMat = mats.makeMat({ color: 0x2c1b10, map: mats.barkMat.map });

  const createReadableSign = (
    lines: string[],
    bgHex = '#4b3421',
    borderHex = '#2a1b10',
    textHex = '#f5e6c8'
  ) => {
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 160, 96);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 5;
    ctx.strokeRect(2, 2, 156, 92);
    ctx.fillStyle = textHex;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    lines.slice(0, 3).forEach((line, idx) => {
      ctx.fillText(line.slice(0, 20), 80, 28 + idx * 24);
    });
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    textures.push(tex);
    return mats.makeMat(
      {
        map: tex,
        emissive: 0x45392a,
        emissiveMap: tex,
        emissiveIntensity: 0.55,
      },
      { affineScale: 0.35 }
    );
  };

  const makeNpcFigure = (cloakMat: THREE.Material, hatColorHex: number, phaseOffset: number) => {
    const g = new THREE.Group();
    const cloak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.36, 1.05, 6)), cloakMat);
    cloak.position.y = 0.54;
    const head = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.22, 0)), skinMat);
    head.position.y = 1.24;
    const hatMat = mats.makeMat({ color: hatColorHex });
    const hatBrim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 7)), hatMat);
    hatBrim.position.y = 1.42;
    const hatTop = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.38, 6)), hatMat);
    hatTop.position.y = 1.62;
    g.add(cloak, head, hatBrim, hatTop);
    npcGroups.push({ group: g, baseY: 0, phase: phaseOffset });
    return g;
  };

  const addBlockHouseDoorDecor = (
    parent: THREE.Group,
    spot: TownDeliverySpot,
    block: TownBlockSlot,
    townAccentMat: THREE.Material
  ) => {
    const doorFrame = new THREE.Group();
    let dx = spot.porchX;
    let dz = spot.porchZ;
    let rotY = spot.rotY;

    // Place framed doorway flush on the recessed house wall behind the porch
    if (spot.porchX > block.maxX - 1.0 && spot.porchX < block.maxX + 1.0) {
      dx = block.maxX - 1.32;
      rotY = Math.PI * 0.5;
    } else if (spot.porchX < block.minX + 1.0 && spot.porchX > block.minX - 1.0) {
      dx = block.minX + 1.32;
      rotY = -Math.PI * 0.5;
    } else if (spot.porchZ > block.maxZ - 1.0 && spot.porchZ < block.maxZ + 1.0) {
      dz = block.maxZ - 1.32;
      rotY = 0;
    } else {
      dz = block.minZ + 1.32;
      rotY = Math.PI;
    }

    doorFrame.position.set(dx, 0, dz);
    doorFrame.rotation.y = rotY;

    const leaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 2.15, 0.14)), shopDoorMat);
    leaf.position.set(0, 1.08, 0);
    const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.22, 0.35)), shopWallTrimMat);
    lintel.position.set(0, 2.24, 0.1);
    const awning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.12, 0.9)), mats.roofMat);
    awning.position.set(0, 2.48, 0.42);
    awning.rotation.x = 0.2;
    const lamp = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), townAccentMat);
    lamp.position.set(0.75, 2.05, 0.22);

    doorFrame.add(leaf, lintel, awning, lamp);
    parent.add(doorFrame);
  };

  // Multi-story block architecture tailored per city and block footprint
  const addMushroomNeighborhoodBlock = (
    parent: THREE.Group,
    block: TownBlockSlot,
    spot: TownDeliverySpot | undefined,
    variant: number
  ) => {
    const g = new THREE.Group();
    const minX =
      spot && spot.porchX < block.minX + 1.0 && spot.porchX > block.minX - 1.0
        ? block.minX + 1.4
        : block.minX + 0.5;
    const maxX =
      spot && spot.porchX > block.maxX - 1.0 && spot.porchX < block.maxX + 1.0
        ? block.maxX - 1.4
        : block.maxX - 0.5;
    const minZ =
      spot && spot.porchZ < block.minZ + 1.0 && spot.porchZ > block.minZ - 1.0
        ? block.minZ + 1.4
        : block.minZ + 0.5;
    const maxZ =
      spot && spot.porchZ > block.maxZ - 1.0 && spot.porchZ < block.maxZ + 1.0
        ? block.maxZ - 1.4
        : block.maxZ - 0.5;

    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const bw = maxX - minX;
    const bd = maxZ - minZ;

    const usePurple = variant % 2 === 1;
    const capMat = usePurple ? mats.mushroomCapPurpleMat : mats.mushroomCapRedMat;
    const altCapMat = usePurple ? mats.mushroomCapRedMat : mats.mushroomCapPurpleMat;
    const tallH = 4.2 + (variant % 3) * 1.45;

    // Main tall cottage base + towering mushroom dome roof
    const base = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw * 0.84, tallH * 0.58, bd * 0.84, 2, 2, 2)),
      mats.mushroomStemMat
    );
    base.position.set(cx, tallH * 0.29, cz);
    const stem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(bw * 0.27, bw * 0.34, tallH * 0.52, 8)),
      mats.mushroomStemMat
    );
    stem.position.set(cx, tallH * 0.72, cz);
    const cap = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(Math.max(bw, bd) * 0.52, 2.9, 9)),
      capMat
    );
    cap.position.set(cx, tallH + 1.35, cz);
    g.add(base, stem, cap);

    // Glowing spore clusters on mushroom cap
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2 + variant * 0.6;
      const r = Math.min(bw, bd) * 0.28;
      const spotMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.26, 0.42)), sporeGlowMat);
      spotMesh.position.set(cx + Math.cos(a) * r, tallH + 0.85, cz + Math.sin(a) * r);
      g.add(spotMesh);
    }

    // Secondary corner mushroom tower for multi-level skyline silhouette
    const sx = cx + (variant % 2 === 0 ? -bw * 0.26 : bw * 0.26);
    const sz = cz + (variant % 3 === 0 ? bd * 0.22 : -bd * 0.22);
    const sideStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.45, 3.2, 7)), mats.mushroomStemMat);
    sideStem.position.set(sx, 1.6, sz);
    const sideCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.15, 1.75, 7)), altCapMat);
    sideCap.position.set(sx, 3.85, sz);
    g.add(sideStem, sideCap);

    // Warm windows on multiple faces
    const winF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.9, 0.14)), mats.warmWindowMat);
    winF.position.set(cx, 2.0, cz + bd * 0.42 + 0.04);
    const winB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.9, 0.14)), mats.warmWindowMat);
    winB.position.set(cx, 2.0, cz - bd * 0.42 - 0.04);
    const winL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.9, 0.85)), mats.warmWindowMat);
    winL.position.set(cx - bw * 0.42 - 0.04, 2.0, cz);
    const winR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.9, 0.85)), mats.warmWindowMat);
    winR.position.set(cx + bw * 0.42 + 0.04, 2.0, cz);
    g.add(winF, winB, winL, winR);

    parent.add(g);
    if (spot) {
      addBlockHouseDoorDecor(parent, spot, block, sporeGlowMat);
    }
  };

  const addSobradoNeighborhoodBlock = (
    parent: THREE.Group,
    block: TownBlockSlot,
    spot: TownDeliverySpot | undefined,
    variant: number
  ) => {
    const g = new THREE.Group();
    const minX =
      spot && spot.porchX < block.minX + 1.0 && spot.porchX > block.minX - 1.0
        ? block.minX + 1.4
        : block.minX + 0.5;
    const maxX =
      spot && spot.porchX > block.maxX - 1.0 && spot.porchX < block.maxX + 1.0
        ? block.maxX - 1.4
        : block.maxX - 0.5;
    const minZ =
      spot && spot.porchZ < block.minZ + 1.0 && spot.porchZ > block.minZ - 1.0
        ? block.minZ + 1.4
        : block.minZ + 0.5;
    const maxZ =
      spot && spot.porchZ > block.maxZ - 1.0 && spot.porchZ < block.maxZ + 1.0
        ? block.maxZ - 1.4
        : block.maxZ - 0.5;

    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const bw = maxX - minX;
    const bd = maxZ - minZ;

    // Ground stone floor + overhanging 2nd story + tall 3rd-story gable/clock tower
    const groundH = 2.8;
    const upperH = 3.2 + (variant % 2) * 0.9;
    const lower = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw * 0.92, groundH, bd * 0.92, 2, 2, 2)),
      mats.stoneMat
    );
    lower.position.set(cx, groundH * 0.5, cz);
    const upper = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw * 0.98, upperH, bd * 0.98, 2, 2, 2)),
      mats.townWallMat
    );
    upper.position.set(cx, groundH + upperH * 0.5, cz);
    const roof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(Math.max(bw, bd) * 0.68, 2.8, 4)),
      mats.roofMat
    );
    roof.position.set(cx, groundH + upperH + 1.35, cz);
    roof.rotation.y = Math.PI / 4;
    g.add(lower, upper, roof);

    // Tall corner belfry / clock turret on every second block for distinct Mirror Bridge skyline
    if (variant % 2 === 0) {
      const tx = cx + bw * 0.24;
      const tz = cz - bd * 0.24;
      const spireBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 4.2, 2.3)), mats.stoneMat);
      spireBase.position.set(tx, groundH + upperH + 1.4, tz);
      const spireRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.9, 2.6, 4)), mats.roofMat);
      spireRoof.position.set(tx, groundH + upperH + 4.7, tz);
      spireRoof.rotation.y = Math.PI / 4;
      g.add(spireBase, spireRoof);
    }

    // Upper & lower glowing windows
    for (const wy of [1.55, groundH + 1.55]) {
      const wf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 1.0, 0.14)), mats.warmWindowMat);
      wf.position.set(cx, wy, cz + bd * 0.49);
      const wb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 1.0, 0.14)), mats.warmWindowMat);
      wb.position.set(cx, wy, cz - bd * 0.49);
      const wl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.0, 0.95)), mats.warmWindowMat);
      wl.position.set(cx - bw * 0.49, wy, cz);
      const wr = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.0, 0.95)), mats.warmWindowMat);
      wr.position.set(cx + bw * 0.49, wy, cz);
      g.add(wf, wb, wl, wr);
    }

    parent.add(g);
    if (spot) {
      addBlockHouseDoorDecor(parent, spot, block, mats.warmWindowMat);
    }
  };

  const addWillowNeighborhoodBlock = (
    parent: THREE.Group,
    block: TownBlockSlot,
    spot: TownDeliverySpot | undefined,
    variant: number
  ) => {
    const g = new THREE.Group();
    const minX =
      spot && spot.porchX < block.minX + 1.0 && spot.porchX > block.minX - 1.0
        ? block.minX + 1.4
        : block.minX + 0.5;
    const maxX =
      spot && spot.porchX > block.maxX - 1.0 && spot.porchX < block.maxX + 1.0
        ? block.maxX - 1.4
        : block.maxX - 0.5;
    const minZ =
      spot && spot.porchZ < block.minZ + 1.0 && spot.porchZ > block.minZ - 1.0
        ? block.minZ + 1.4
        : block.minZ + 0.5;
    const maxZ =
      spot && spot.porchZ > block.maxZ - 1.0 && spot.porchZ < block.maxZ + 1.0
        ? block.maxZ - 1.4
        : block.maxZ - 0.5;

    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const bw = maxX - minX;
    const bd = maxZ - minZ;
    const bodyH = 4.6 + (variant % 3) * 1.1;

    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw * 0.88, bodyH, bd * 0.88, 2, 2, 2)),
      mats.cabinWallMat
    );
    body.position.set(cx, bodyH * 0.5, cz);
    const roof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(Math.max(bw, bd) * 0.62, 2.6, 6)),
      mats.roofMat
    );
    roof.position.set(cx, bodyH + 1.25, cz);
    g.add(body, roof);

    // Massive arching octagonal willow root buttresses towering above roof (7-12m)
    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2 + variant * 0.45;
      const rootPillar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.55, 1.15, bodyH + 4.2, 8)),
        mats.willowRootMat
      );
      rootPillar.position.set(
        cx + Math.cos(a) * (bw * 0.36),
        (bodyH + 3.2) * 0.5,
        cz + Math.sin(a) * (bd * 0.36)
      );
      rootPillar.rotation.z = Math.cos(a) * 0.28;
      rootPillar.rotation.x = -Math.sin(a) * 0.28;
      g.add(rootPillar);
    }

    // Elevated hanging willow vines around eaves (kept above 3.4m so ground movement stays clean)
    for (let v = 0; v < 2; v++) {
      const vx = cx + (v === 0 ? -bw * 0.32 : bw * 0.32);
      const vz = cz + (variant % 2 === 0 ? bd * 0.46 : -bd * 0.46);
      const vineA = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.75, 2.6)), mats.willowVineMat);
      vineA.position.set(vx, bodyH + 0.1, vz);
      const vineB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.75, 2.6)), mats.willowVineMat);
      vineB.position.set(vx, bodyH + 0.1, vz);
      vineB.rotation.y = Math.PI / 2;
      g.add(vineA, vineB);
    }

    const wf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.9, 0.14)), mats.warmWindowMat);
    wf.position.set(cx, 2.1, cz + bd * 0.44 + 0.04);
    const wb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.9, 0.14)), mats.warmWindowMat);
    wb.position.set(cx, 2.1, cz - bd * 0.44 - 0.04);
    const wl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.9, 0.85)), mats.warmWindowMat);
    wl.position.set(cx - bw * 0.44 - 0.04, 2.1, cz);
    const wr = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.9, 0.85)), mats.warmWindowMat);
    wr.position.set(cx + bw * 0.44 + 0.04, 2.1, cz);
    g.add(wf, wb, wl, wr);

    parent.add(g);
    if (spot) {
      addBlockHouseDoorDecor(parent, spot, block, mats.warmWindowMat);
    }
  };

  // Build an enclosed, walkable 3D shop interior matching townLayout colliders 1:1
  const buildWalkableTownShop = (
    townGroup: THREE.Group,
    townCenter: { x: number; z: number },
    ty: number,
    layout: ShopInteriorLayout,
    cloakMat: THREE.Material
  ) => {
    const shop = SHOP_CATALOG[layout.shopId];
    const sg = new THREE.Group();
    const {
      centerX,
      centerZ,
      width,
      depth,
      wallHeight,
      wallThickness,
      doorX,
      doorZ,
      doorWidth,
      doorHeight,
      counterX,
      counterZ,
      counterWidth,
      counterDepth,
      keeperX,
      keeperZ,
      keeperRotY,
    } = layout;

    const wallMat =
      layout.townId === 'mushroom_skylight'
        ? mats.mushroomStemMat
        : layout.townId === 'mirror_bridge'
        ? mats.townWallMat
        : mats.cabinWallMat;
    const roofMat =
      layout.townId === 'mushroom_skylight'
        ? mats.mushroomCapPurpleMat
        : mats.roofMat;

    // 1. Walkable Interior Wooden Floor
    const floor = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(width - wallThickness, depth - wallThickness, 4, 4)),
      shopInteriorWoodMat
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(centerX, 0.045, centerZ);
    sg.add(floor);
    groundSurfaceTargets?.push(floor);

    // 2. Exterior & Interior Walls (split around 2.2m-wide open doorway at z = doorZ)
    const sideWallW = (width - doorWidth) * 0.5;
    const frontLeft = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sideWallW, wallHeight, wallThickness, 2, 2, 1)),
      wallMat
    );
    frontLeft.position.set(centerX - doorWidth * 0.5 - sideWallW * 0.5, wallHeight * 0.5, doorZ + wallThickness * 0.5);

    const frontRight = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sideWallW, wallHeight, wallThickness, 2, 2, 1)),
      wallMat
    );
    frontRight.position.set(centerX + doorWidth * 0.5 + sideWallW * 0.5, wallHeight * 0.5, doorZ + wallThickness * 0.5);

    const lintelH = wallHeight - doorHeight;
    const lintel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(doorWidth + 0.2, lintelH, wallThickness)),
      wallMat
    );
    lintel.position.set(doorX, doorHeight + lintelH * 0.5, doorZ + wallThickness * 0.5);

    const leftWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(wallThickness, wallHeight, depth, 1, 2, 3)),
      wallMat
    );
    leftWall.position.set(centerX - width * 0.5 + wallThickness * 0.5, wallHeight * 0.5, centerZ);

    const rightWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(wallThickness, wallHeight, depth, 1, 2, 3)),
      wallMat
    );
    rightWall.position.set(centerX + width * 0.5 - wallThickness * 0.5, wallHeight * 0.5, centerZ);

    const backWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width, wallHeight, wallThickness, 3, 2, 1)),
      wallMat
    );
    backWall.position.set(centerX, wallHeight * 0.5, centerZ + depth * 0.5 - wallThickness * 0.5);

    sg.add(frontLeft, frontRight, lintel, leftWall, rightWall, backWall);

    // Doorframe timber posts, warm front windows & roof
    for (const dx of [doorX - doorWidth * 0.5, doorX + doorWidth * 0.5]) {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, doorHeight + 0.15, wallThickness + 0.12)), shopWallTrimMat);
      post.position.set(dx, (doorHeight + 0.15) * 0.5, doorZ + wallThickness * 0.5);
      sg.add(post);
    }
    const headerBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(doorWidth + 0.4, 0.22, wallThickness + 0.18)), shopWallTrimMat);
    headerBeam.position.set(doorX, doorHeight + 0.08, doorZ + wallThickness * 0.5);

    for (const wx of [centerX - width * 0.34, centerX + width * 0.34]) {
      const fWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 1.05, wallThickness + 0.1)), mats.warmWindowMat);
      fWin.position.set(wx, 1.85, doorZ + wallThickness * 0.5);
      sg.add(fWin);
    }

    // Pitched overhang roof + interior ceiling rafters + exterior awning over entrance
    const roof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(Math.max(width, depth) * 0.74, 2.8, 4)),
      roofMat
    );
    roof.position.set(centerX, wallHeight + 1.32, centerZ);
    roof.rotation.y = Math.PI / 4;
    const ceilingSlab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width - 0.1, 0.18, depth - 0.1)),
      shopInteriorWoodMat
    );
    ceilingSlab.position.set(centerX, wallHeight - 0.1, centerZ);
    const canopyMat = mats.makeMat({ color: shop.accentHex, map: mats.roofMat.map });
    const frontAwning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width - 0.4, 0.16, 1.45)), canopyMat);
    frontAwning.position.set(centerX, doorHeight + 0.35, doorZ - 0.58);
    frontAwning.rotation.x = -0.2;
    sg.add(headerBeam, roof, ceilingSlab, frontAwning);

    // Readable exterior shop sign hanging above the open front doorway
    const signMat = createReadableSign(shop.signLines, '#3a2719', '#1e120a', '#ffe8be');
    const signMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.35, 0.92, 0.12)), signMat);
    signMesh.position.set(doorX, doorHeight + 1.25, doorZ - 0.22);
    signMesh.rotation.y = Math.PI; // readable when looking south (+Z) from plaza into shop door
    sg.add(signMesh);

    // Rear annex tower inside the shop's block behind back wall (matches rear collider)
    const annexH = 8.4;
    const annex = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width - 0.8, annexH, 2.5, 2, 2, 1)),
      wallMat
    );
    annex.position.set(centerX, annexH * 0.5, centerZ + depth * 0.5 + 1.75);
    const annexRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(width * 0.48, 2.2, 4)), roofMat);
    annexRoof.position.set(centerX, annexH + 1.05, centerZ + depth * 0.5 + 1.75);
    annexRoof.rotation.y = Math.PI / 4;
    sg.add(annex, annexRoof);

    // 3. Interior Counter, Shelves, Props & Warm Lamp
    const counterGroup = new THREE.Group();
    const counterMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(counterWidth, 1.04, counterDepth)),
      mats.cabinWallMat
    );
    counterMesh.position.set(counterX, 0.52, counterZ);
    const counterTop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(counterWidth + 0.16, 0.1, counterDepth + 0.14)),
      shopWallTrimMat
    );
    counterTop.position.set(counterX, 1.05, counterZ);

    const propMat = mats.makeMat({
      color: shop.accentHex,
      emissive: shop.accentHex,
      emissiveIntensity: 1.15,
    });
    const prop1 = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.22, 0)), propMat);
    prop1.position.set(counterX - 0.85, 1.28, counterZ);
    const prop2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.18, 0.36, 6)), mats.brassMat);
    prop2.position.set(counterX + 0.85, 1.28, counterZ);

    // Left & right interior display shelves stocked with colored jars/props
    for (const sx of [layout.interiorMinX + 0.32, layout.interiorMaxX - 0.32]) {
      const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 1.35, 2.5)), shopWallTrimMat);
      shelf.position.set(sx, 0.68, centerZ - 0.8);
      sg.add(shelf);
      for (const pz of [-1.45, -0.8, -0.15]) {
        const jar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.32, 6)), propMat);
        jar.position.set(sx, 1.52, centerZ + pz);
        sg.add(jar);
      }
    }

    // Back wall shelving behind shopkeeper
    const backShelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 2.1, 0.45)), shopWallTrimMat);
    backShelf.position.set(centerX, 1.05, layout.interiorMaxZ - 0.25);
    sg.add(backShelf);

    // Hanging interior shop chandelier
    const lampCord = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.4, 0.08)), mats.barkMat);
    lampCord.position.set(centerX, wallHeight - 0.8, centerZ);
    const lampShade = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.28, 0)), propMat);
    lampShade.position.set(centerX, wallHeight - 1.55, centerZ);
    sg.add(lampCord, lampShade);

    const interiorLight = new THREE.PointLight(0xffb869, 3.2, 14, 1.3);
    interiorLight.position.set(centerX, wallHeight - 1.9, centerZ - 0.4);
    sg.add(interiorLight);
    ambientLights.push(interiorLight);

    // Shopkeeper NPC standing inside behind the counter
    const keeper = makeNpcFigure(cloakMat, shop.accentHex, centerX * 0.31);
    keeper.position.set(keeperX, 0, keeperZ);
    keeper.rotation.y = keeperRotY;
    sg.add(keeper);

    const keeperId = SHOPKEEPER_BESTIARY_ID_BY_SHOP[shop.id];
    townResidents.push({
      id: keeperId,
      townId: shop.townId,
      name: shop.keeperName,
      role: 'shopkeeper',
      group: keeper,
      baseY: 0,
      phase: centerX * 0.31,
      homeX: keeperX,
      homeZ: keeperZ,
      homeRotY: keeperRotY,
    });

    // Interactive counter proxy inside the shop
    const proxy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(counterWidth + 0.5, 2.4, counterDepth + 1.2)),
      hitProxyMat
    );
    proxy.position.set(counterX, 1.2, counterZ);
    counterGroup.add(counterMesh, counterTop, prop1, prop2, proxy);

    const interactId = `shop-${shop.id}`;
    tagInteractable(counterGroup, interactId);
    sg.add(counterGroup);
    townGroup.add(sg);
    interactableTargets.push(counterGroup);

    interactables.push({
      id: interactId,
      kind: 'shop_counter',
      shopId: shop.id,
      townId: shop.townId,
      label: `${shop.name} · ${shop.keeperName}`,
      hint: `[E] Falar e Comprar (${shop.townName})`,
      x: townCenter.x + counterX,
      y: ty + 1.25,
      z: townCenter.z + counterZ,
      radius: 4.1,
    });
  };

  const townSpecs: Array<{
    meta: (typeof TOWN_METADATA)[number];
    cloakMat: THREE.Material;
  }> = [
    { meta: TOWN_METADATA[0], cloakMat: npcCloakMatA },
    { meta: TOWN_METADATA[1], cloakMat: npcCloakMatB },
    { meta: TOWN_METADATA[2], cloakMat: npcCloakMatC },
  ];

  for (const spec of townSpecs) {
    const { meta, cloakMat } = spec;
    const cx = meta.center.x;
    const cz = meta.center.z;
    const townGroup = new THREE.Group();
    const ty = groundHeightAt(cx, cz);
    townGroup.position.set(cx, ty, cz);

    const townFloorMat = meta.id === 'mirror_bridge' ? mats.wetStoneMat : mats.roadMat;

    // 1. Multi-block Paved Street Grid (62m x 62m):
    // Central Grand N-S and E-W Avenues (8m wide), secondary streets (4m wide at +/-17.5), outer ring (at +/-30)
    const gridLen = TOWN_HALF_EXTENT * 2 + 2; // 64m
    const nsMain = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.2, gridLen, 4, 24)), townFloorMat);
    nsMain.rotation.x = -Math.PI / 2;
    nsMain.position.set(0, 0.03, 0);

    const ewMain = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(gridLen, 8.2, 24, 4)), townFloorMat);
    ewMain.rotation.x = -Math.PI / 2;
    ewMain.position.set(0, 0.033, 0);

    const plazaDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(6.2, 16)), townFloorMat);
    plazaDisc.rotation.x = -Math.PI / 2;
    plazaDisc.position.set(0, 0.038, 0);

    townGroup.add(nsMain, ewMain, plazaDisc);
    groundSurfaceTargets?.push(nsMain, ewMain, plazaDisc);

    for (const sOffset of [-17.5, 17.5]) {
      const sideNS = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.4, gridLen, 2, 24)), townFloorMat);
      sideNS.rotation.x = -Math.PI / 2;
      sideNS.position.set(sOffset, 0.028, 0);
      const sideEW = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(gridLen, 4.4, 24, 2)), townFloorMat);
      sideEW.rotation.x = -Math.PI / 2;
      sideEW.position.set(0, 0.031, sOffset);
      townGroup.add(sideNS, sideEW);
      groundSurfaceTargets?.push(sideNS, sideEW);
    }

    for (const ring of [-30, 30]) {
      const ringNS = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.4, gridLen, 2, 24)), townFloorMat);
      ringNS.rotation.x = -Math.PI / 2;
      ringNS.position.set(ring, 0.025, 0);
      const ringEW = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(gridLen, 3.4, 24, 2)), townFloorMat);
      ringEW.rotation.x = -Math.PI / 2;
      ringEW.position.set(0, 0.027, ring);
      townGroup.add(ringNS, ringEW);
      groundSurfaceTargets?.push(ringNS, ringEW);
    }

    // Plaza benches
    for (const bxBench of [-3.4, 3.4]) {
      const benchSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.12, 1.6)), mats.cabinWallMat);
      benchSeat.position.set(bxBench, 0.42, -1.6);
      const legA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.4, 0.14)), mats.barkMat);
      legA.position.set(bxBench, 0.2, -2.18);
      const legB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.4, 0.14)), mats.barkMat);
      legB.position.set(bxBench, 0.2, -1.02);
      townGroup.add(benchSeat, legA, legB);
    }

    // 2. Build all 14 residential/neighborhood blocks (2 inner south blocks house the walkable shops)
    const spots = TOWN_DELIVERY_SPOTS[meta.id];
    const spotByBlock = new Map<string, TownDeliverySpot>();
    for (const s of spots) spotByBlock.set(s.blockId, s);

    TOWN_BLOCK_SLOTS.forEach((block, idx) => {
      if (block.kind === 'shop_west' || block.kind === 'shop_east') return;
      const spot = spotByBlock.get(block.id);
      if (meta.id === 'mushroom_skylight') {
        addMushroomNeighborhoodBlock(townGroup, block, spot, idx);
      } else if (meta.id === 'mirror_bridge') {
        addSobradoNeighborhoodBlock(townGroup, block, spot, idx);
      } else {
        addWillowNeighborhoodBlock(townGroup, block, spot, idx);
      }
    });

    // 3. City-specific Water / Streetlamps / Atmospheric Props
    const streetLampSpots: Array<[number, number]> = [
      [-3.5, -3.5],
      [3.5, -3.5],
      [-3.5, 3.5],
      [3.5, 3.5],
      [-3.5, -14.5],
      [3.5, -14.5],
      [-3.5, 14.5],
      [3.5, 14.5],
      [-3.5, -26.5],
      [3.5, -26.5],
      [-15.8, -4.2],
      [15.8, -4.2],
      [-15.8, 15.2],
      [15.8, 15.2],
      [-15.8, -15.2],
      [15.8, -15.2],
    ];

    if (meta.id === 'mushroom_skylight') {
      for (const [lx, lz] of streetLampSpots) {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 2.25, 6)), mats.barkMat);
        post.position.set(lx, 1.12, lz);
        const spore = new THREE.Mesh(
          trackGeo(new THREE.OctahedronGeometry(0.28, 0)),
          Math.abs(lx) < 5 && Math.abs(lz) < 5 ? sporeGlowMat : mats.warmWindowMat
        );
        spore.position.set(lx, 2.35, lz);
        townGroup.add(post, spore);
      }
    } else if (meta.id === 'mirror_bridge') {
      // Grand reflective canal down x = 0 spanning the full 62m town + 5 wide wooden plank bridges
      const canal = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(2.35, gridLen - 2, 2, 24)),
        mats.darkMirrorWaterMat
      );
      canal.rotation.x = -Math.PI / 2;
      canal.position.set(0, 0.055, 0);
      townGroup.add(canal);
      groundSurfaceTargets?.push(canal);

      for (const bz of MIRROR_BRIDGE_Z_CENTERS) {
        const bridgeDeck = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(5.1, 0.22, 5.8, 2, 1, 3)),
          mats.cabinWallMat
        );
        bridgeDeck.position.set(0, 0.12, bz);
        townGroup.add(bridgeDeck);
        groundSurfaceTargets?.push(bridgeDeck);
      }

      for (const [lx, lz] of streetLampSpots) {
        const px = Math.abs(lx) < 4 ? Math.sign(lx) * 2.55 : lx;
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 2.25, 0.16)), mats.stoneMat);
        post.position.set(px, 1.12, lz);
        const lantern = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.36, 0.3)), mats.warmWindowMat);
        lantern.position.set(px, 2.38, lz);
        townGroup.add(post, lantern);
      }
    } else {
      for (const [lx, lz] of streetLampSpots) {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 2.25, 6)), mats.willowRootMat);
        post.position.set(lx, 1.12, lz);
        const bulb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.26, 0)), mats.warmWindowMat);
        bulb.position.set(lx, 2.35, lz);
        townGroup.add(post, bulb);
      }
    }

    // 4. Readable Entrance Sign at South Avenue Gate (-3.1, -30.5) & Central Plaza Sign (3.1, -3.5)
    const townSignGroup = new THREE.Group();
    townSignGroup.position.set(-3.1, 0, -30.5);
    townSignGroup.rotation.y = Math.PI;
    const sPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.4, 0.18)), mats.barkMat);
    sPost.position.y = 1.2;
    const sBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.25, 1.2, 0.12)),
      createReadableSign(meta.signMainLines, '#4a321f', '#26170c', '#f5e4c3')
    );
    sBoard.position.y = 2.05;
    const sProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 2.5, 1.0)), hitProxyMat);
    sProxy.position.y = 1.4;
    townSignGroup.add(sPost, sBoard, sProxy);
    const townSignId = `sign-town-${meta.id}`;
    tagInteractable(townSignGroup, townSignId);
    townGroup.add(townSignGroup);
    interactableTargets.push(townSignGroup);
    interactables.push({
      id: townSignId,
      kind: 'signpost',
      label: `Placa · ${meta.name}`,
      hint: meta.signMainLines.join(' · '),
      x: cx - 3.1,
      y: ty + 1.8,
      z: cz - 30.5,
      radius: 4.6,
    });

    const alleyLines =
      meta.id === 'mushroom_skylight'
        ? ['PRACA DOS ESPOROS', '< ATELIE LANTERNAS', 'ARMAZEM BOLSOS >']
        : meta.id === 'mirror_bridge'
        ? ['PRACA DO CANAL', '< FRASCOS & ROLHAS', 'BANCA DE MAPAS >']
        : ['PRACA DO SALGUEIRO', '< BOTICA DE VIAGEM', 'OFICINA LIBELULA >'];
    const alleySignGroup = new THREE.Group();
    alleySignGroup.position.set(3.1, 0, -3.5);
    alleySignGroup.rotation.y = Math.PI * 0.88;
    const aPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 2.0, 0.15)), mats.barkMat);
    aPost.position.y = 1.0;
    const aBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.75, 0.92, 0.1)),
      createReadableSign(alleyLines, '#46301d', '#24160b', '#f8e6c6')
    );
    aBoard.position.y = 1.72;
    const aProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 2.2, 0.9)), hitProxyMat);
    aProxy.position.y = 1.1;
    alleySignGroup.add(aPost, aBoard, aProxy);
    const alleySignId = `sign-alley-${meta.id}`;
    tagInteractable(alleySignGroup, alleySignId);
    townGroup.add(alleySignGroup);
    interactableTargets.push(alleySignGroup);
    interactables.push({
      id: alleySignId,
      kind: 'signpost',
      label: `Placa da Praça · ${meta.name}`,
      hint: alleyLines.join(' · '),
      x: cx + 3.1,
      y: ty + 1.6,
      z: cz - 3.5,
      radius: 4.4,
    });

    // 5. Distributed House Delivery Spots (6 houses across the city blocks per town)
    const beaconMat = mats.makeMat({
      color: meta.accentHex,
      emissive: meta.accentHex,
      emissiveIntensity: 1.65,
    });
    const parcelMat = mats.makeMat({ color: 0xd9a86c, map: mats.cabinWallMat.map });
    const waxSealMat = mats.makeMat({ color: 0xc22b3e, emissive: 0x6b111d, emissiveIntensity: 0.45 });

    spots.forEach((spot, spotIdx) => {
      const phase = cx * 0.09 + spotIdx * 1.15;
      const villager = makeNpcFigure(cloakMat, spot.hatHex, phase);
      villager.position.set(spot.porchX, 0, spot.porchZ);
      villager.rotation.y = spot.rotY;
      townGroup.add(villager);

      if (spot.bestiaryResidentId) {
        townResidents.push({
          id: spot.bestiaryResidentId,
          townId: meta.id,
          name: BESTIARY_ENTRY_BY_ID[spot.bestiaryResidentId].name,
          role: 'recipient',
          recipientIndex: spotIdx,
          group: villager,
          baseY: 0,
          phase,
          homeX: spot.porchX,
          homeZ: spot.porchZ,
          homeRotY: spot.rotY,
        });
      }

      const postGroup = new THREE.Group();
      postGroup.position.set(spot.standX, 0, spot.standZ);
      const stand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 1.08, 0.95)), mats.cabinWallMat);
      stand.position.y = 0.54;
      postGroup.add(stand);

      const beacon = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 0)), beaconMat);
      beacon.position.y = 2.45;
      beacon.visible = false;
      postGroup.add(beacon);

      const parcelGroup = new THREE.Group();
      parcelGroup.position.y = 1.3;
      const parcelBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.38, 0.52)), parcelMat);
      const parcelTwineA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.41, 0.08)), mats.barkMat);
      const parcelTwineB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.41, 0.55)), mats.barkMat);
      const waxSeal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.1, 0.04, 6)), waxSealMat);
      waxSeal.position.y = 0.21;
      parcelGroup.add(parcelBody, parcelTwineA, parcelTwineB, waxSeal);
      parcelGroup.visible = false;
      postGroup.add(parcelGroup);

      const postProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 2.5, 2.3)), hitProxyMat);
      postProxy.position.y = 1.2;
      postGroup.add(postProxy);

      const interactId = `delivery-${spot.spotId}`;
      tagInteractable(postGroup, interactId);
      townGroup.add(postGroup);
      interactableTargets.push(postGroup);
      deliveryVisuals.set(spot.spotId, { beacon, parcel: parcelGroup });

      interactables.push({
        id: interactId,
        kind: 'delivery_box',
        townId: meta.id,
        label: `${spot.recipientName} · ${spot.houseLabel}`,
        hint: '[E] Falar e Entregar Encomenda',
        x: cx + spot.standX,
        y: ty + 1.3,
        z: cz + spot.standZ,
        radius: 4.5,
      });
    });

    // 6. Build the 2 Walkable Enclosed Shops in the Inner South Blocks
    const [westShop, eastShop] = SHOPS_BY_TOWN[meta.id];
    buildWalkableTownShop(townGroup, meta.center, ty, westShop, cloakMat);
    buildWalkableTownShop(townGroup, meta.center, ty, eastShop, cloakMat);

    // 7. Distributed Street & Avenue Lights across the expanded 62x62m blocks
    const plazaLight = new THREE.PointLight(0xffb463, 4.2, 34, 1.3);
    plazaLight.position.set(0, 3.6, -1.0);
    const southGateLight = new THREE.PointLight(0xffaa55, 3.4, 30, 1.35);
    southGateLight.position.set(0, 3.3, -24.0);
    const northAvLight = new THREE.PointLight(meta.accentHex, 3.2, 30, 1.35);
    northAvLight.position.set(0, 3.4, 18.0);
    const westStreetLight = new THREE.PointLight(0xffb463, 2.8, 26, 1.4);
    westStreetLight.position.set(-17.5, 3.2, 2.0);
    const eastStreetLight = new THREE.PointLight(0xffb463, 2.8, 26, 1.4);
    eastStreetLight.position.set(17.5, 3.2, 2.0);
    townGroup.add(plazaLight, southGateLight, northAvLight, westStreetLight, eastStreetLight);
    ambientLights.push(plazaLight, southGateLight, northAvLight, westStreetLight, eastStreetLight);

    // 8. Polaroid Bestiary Landmarks covering avenues, signposts, and neighborhood blocks
    const townBestiaryId = TOWN_BESTIARY_ID_BY_TOWN[meta.id];
    townPhotoLandmarks.push(
      {
        id: townBestiaryId,
        townId: meta.id,
        label: `Placa · ${meta.name}`,
        x: cx - 3.1,
        y: ty + 1.8,
        z: cz - 30.5,
        radius: 3.2,
      },
      {
        id: townBestiaryId,
        townId: meta.id,
        label: `Praça · ${meta.name}`,
        x: cx,
        y: ty + 2.4,
        z: cz,
        radius: 6.0,
      }
    );
    for (const b of TOWN_BLOCK_SLOTS) {
      townPhotoLandmarks.push({
        id: townBestiaryId,
        townId: meta.id,
        label: meta.name,
        x: cx + b.centerX,
        y: ty + 3.2,
        z: cz + b.centerZ,
        radius: 5.5,
      });
    }

    root.add(townGroup);
  }

  // Shortcut Trail Markers (revealed when Banca de Mapas shortcut chart is bought)
  const shortcutMarkersGroup = new THREE.Group();
  shortcutMarkersGroup.visible = false;
  const shortcutMat = mats.makeMat({
    color: 0x73ffce,
    emissive: 0x26c793,
    emissiveIntensity: 1.5,
  });
  for (const [sx, sz] of SHORTCUT_TRAIL_POINTS) {
    const sy = groundHeightAt(sx, sz);
    const cairn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.3, 0.8, 6)), mats.stoneMat);
    cairn.position.set(sx, sy + 0.4, sz);
    const crystal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.24, 0)), shortcutMat);
    crystal.position.set(sx, sy + 1.15, sz);
    shortcutMarkersGroup.add(cairn, crystal);
  }
  root.add(shortcutMarkersGroup);

  return {
    deliveryVisuals,
    npcGroups,
    townResidents,
    townPhotoLandmarks,
    shortcutMarkersGroup,
  };
}

// Re-export SHOP_INTERIOR_LAYOUTS so engine/tests can inspect exact interior coordinates cleanly
export { SHOP_INTERIOR_LAYOUTS };
