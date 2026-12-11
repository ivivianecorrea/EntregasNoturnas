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

const RECIPIENT_PLAZA_SLOTS: ReadonlyArray<{ x: number; z: number; rotY: number }> = [
  { x: 0, z: -0.65, rotY: Math.PI },
  { x: -3.8, z: -5.2, rotY: Math.PI * 0.25 },
  { x: 3.9, z: 0.25, rotY: -Math.PI * 0.5 },
];

export function syncTownRecipientsForDay(
  townResidents: ReadonlyArray<TownResidentVisual>,
  day: number
) {
  const dayOffset = Math.max(0, Math.floor(day) - 1) % 3;
  for (const res of townResidents) {
    if (res.role !== 'recipient' || res.recipientIndex === undefined) continue;
    const slotIdx = (res.recipientIndex - dayOffset + 3) % 3;
    const slot = RECIPIENT_PLAZA_SLOTS[slotIdx];
    res.group.position.x = slot.x;
    res.group.position.z = slot.z;
    res.group.rotation.y = slot.rotY;
  }
}

export function buildThreeTowns(
  root: THREE.Group,
  mats: Ps1MaterialSet,
  interactables: InteractableInfo[],
  interactableTargets: THREE.Object3D[],
  ambientLights: THREE.PointLight[],
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  hitProxyMat: THREE.Material,
  tagInteractable: (obj: THREE.Object3D, id: string) => void,
  textures: THREE.Texture[],
  groundSurfaceTargets?: THREE.Object3D[]
): TownAnimatedRefs {
  const deliveryVisuals = new Map<string, { beacon: THREE.Mesh; parcel: THREE.Object3D }>();
  const npcGroups: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  const townResidents: TownResidentVisual[] = [];
  const townPhotoLandmarks: TownPhotoLandmark[] = [];

  // Shared PS1 Gouraud + affine-mapped materials for town architectural flavor
  const sporeGlowMat = mats.makeMat({
    color: 0x7ef7d4,
    emissive: 0x36c9a7,
    emissiveIntensity: 1.45,
  });
  const npcCloakMatA = mats.makeMat({ color: 0x3f6e5c, map: mats.townWallMat.map });
  const npcCloakMatB = mats.makeMat({ color: 0x3f4e7a, map: mats.townWallMat.map });
  const npcCloakMatC = mats.makeMat({ color: 0x6e4438, map: mats.townWallMat.map });
  const skinMat = mats.makeMat({ color: 0xe6c3a5 });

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

  // Helper to construct each of the 4 modular blocks inside a town
  const addMushroomBlock = (
    parent: THREE.Group,
    bx: number,
    bz: number,
    usePurpleCap: boolean,
    variant: number
  ) => {
    const block = new THREE.Group();
    block.position.set(bx, 0, bz);
    const capMat = usePurpleCap ? mats.mushroomCapPurpleMat : mats.mushroomCapRedMat;

    // Main tall mushroom cottage
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.55, 1.85, 2.35, 8)), mats.mushroomStemMat);
    stem.position.set(-0.7, 1.17, -0.6);
    const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.65, 1.95, 8)), capMat);
    cap.position.set(-0.7, 3.25, -0.6);
    const spotMat = sporeGlowMat;
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI * 2 + variant;
      const spot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.22, 0.32)), spotMat);
      spot.position.set(-0.7 + Math.cos(a) * 1.35, 2.85, -0.6 + Math.sin(a) * 1.35);
      block.add(spot);
    }
    const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.65, 0.14)), mats.warmWindowMat);
    win.position.set(-0.7, 1.3, 1.05);
    block.add(stem, cap, win);

    // Secondary smaller mushroom annex & low mushroom-wood storage building (forming narrow alley depth)
    const stem2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.05, 1.25, 1.8, 7)), mats.mushroomStemMat);
    stem2.position.set(1.55, 0.9, 1.35);
    const cap2 = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(1.8, 1.35, 7)),
      usePurpleCap ? mats.mushroomCapRedMat : mats.mushroomCapPurpleMat
    );
    cap2.position.set(1.55, 2.45, 1.35);
    const lowBuilding = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 2.1, 1.9)), mats.cabinWallMat);
    lowBuilding.position.set(1.6, 1.05, -1.65);
    const lowRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.65, 0.95, 4)), capMat);
    lowRoof.position.set(1.6, 2.55, -1.65);
    lowRoof.rotation.y = Math.PI / 4;
    const lowWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.45, 0.12)), mats.warmWindowMat);
    lowWin.position.set(1.6, 1.15, -0.68);
    block.add(stem2, cap2, lowBuilding, lowRoof, lowWin);

    parent.add(block);
  };

  const addSobradoBlock = (parent: THREE.Group, bx: number, bz: number, variant: number) => {
    const block = new THREE.Group();
    block.position.set(bx, 0, bz);

    // Two-story townhome (Sobrado)
    const lower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 2.1, 3.6, 2, 2, 2)), mats.stoneMat);
    lower.position.set(-0.7, 1.05, -0.6);
    const upper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 2.2, 4.0, 2, 2, 2)), mats.townWallMat);
    upper.position.set(-0.7, 3.2, -0.6);
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.4, 1.9, 4)), mats.roofMat);
    roof.position.set(-0.7, 5.2, -0.6);
    roof.rotation.y = Math.PI / 4;

    const win1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, 0.75, 0.15)), mats.warmWindowMat);
    win1.position.set(-0.7, 3.2, 1.42);
    const win2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.75, 0.7)), mats.warmWindowMat);
    win2.position.set(1.42, 3.2, -0.6);
    block.add(lower, upper, roof, win1, win2);

    // Adjacent narrow alley workshop shed + low stone warehouse wing
    const shed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 2.2, 2.4)), mats.cabinWallMat);
    shed.position.set(1.75, 1.1, 1.55 + (variant % 2) * 0.1);
    const shedRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.25, 2.6)), mats.roofMat);
    shedRoof.position.set(1.75, 2.3, 1.55);
    const lowWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 2.5, 2.1)), mats.stoneMat);
    lowWing.position.set(1.75, 1.25, -1.6);
    const lowWingWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.52, 0.12)), mats.warmWindowMat);
    lowWingWin.position.set(1.75, 1.4, -0.52);
    block.add(shed, shedRoof, lowWing, lowWingWin);

    parent.add(block);
  };

  const addWillowRootBlock = (parent: THREE.Group, bx: number, bz: number, variant: number) => {
    const block = new THREE.Group();
    block.position.set(bx, 0, bz);

    // Cottage carved under giant willow roots
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 2.3, 3.4, 2, 2, 2)), mats.cabinWallMat);
    body.position.set(-0.6, 1.15, -0.5);
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.9, 1.5, 5)), mats.roofMat);
    roof.position.set(-0.6, 3.0, -0.5);
    const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.65, 0.14)), mats.warmWindowMat);
    win.position.set(-0.6, 1.25, 1.22);
    block.add(body, roof, win);

    // Low timber annex nestled beside the narrow lane (viela)
    const lowAnnex = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 2.0, 2.0)), mats.townWallMat);
    lowAnnex.position.set(1.7, 1.0, -1.65);
    const annexRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.25, 0.24, 2.25)), mats.roofMat);
    annexRoof.position.set(1.7, 2.1, -1.65);
    const annexWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.48, 0.12)), mats.warmWindowMat);
    annexWin.position.set(1.7, 1.1, -0.62);
    block.add(lowAnnex, annexRoof, annexWin);

    // Massive arching root buttresses wrapping over the house (octagonal roots)
    for (let r = 0; r < 3; r++) {
      const angle = (r / 3) * Math.PI * 2 + variant * 0.7;
      const rootPillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.92, 4.6, 8)), mats.willowRootMat);
      rootPillar.position.set(-0.6 + Math.cos(angle) * 2.1, 2.0, -0.5 + Math.sin(angle) * 2.1);
      rootPillar.rotation.z = Math.cos(angle) * 0.42;
      rootPillar.rotation.x = -Math.sin(angle) * 0.42;
      block.add(rootPillar);
    }

    // Crossed alpha-test hanging willow vine curtains toward alley
    for (const vx of [1.35, 1.95]) {
      const vineA = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.5, 2.4)), mats.willowVineMat);
      vineA.position.set(vx, 2.4, 1.6);
      const vineB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.5, 2.4)), mats.willowVineMat);
      vineB.position.set(vx, 2.4, 1.6);
      vineB.rotation.y = Math.PI / 2;
      block.add(vineA, vineB);
    }

    parent.add(block);
  };

  const buildTownShopBooth = (
    townGroup: THREE.Group,
    townCenter: { x: number; z: number },
    ty: number,
    shopId: ShopId,
    cloakMat: THREE.Material
  ) => {
    const shop = SHOP_CATALOG[shopId];
    const sg = new THREE.Group();
    sg.position.set(shop.localX, 0, shop.localZ);
    sg.rotation.y = shop.rotY;

    // Counter desk
    const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 1.05, 0.95)), mats.cabinWallMat);
    counter.position.set(0, 0.52, 0);
    sg.add(counter);

    // Timber awning posts & striped canopy
    for (const px of [-1.05, 1.05]) {
      const p = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.4, 0.14)), mats.barkMat);
      p.position.set(px, 1.2, -0.35);
      sg.add(p);
    }
    const canopyMat = mats.makeMat({ color: shop.accentHex, map: mats.roofMat.map });
    const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.55, 0.16, 1.45)), canopyMat);
    canopy.position.set(0, 2.35, -0.05);
    canopy.rotation.x = 0.18;
    sg.add(canopy);

    // Wooden shop sign hung cleanly at eye/header level
    const signMat = createReadableSign(shop.signLines, '#3a2719', '#1e120a', '#ffe8be');
    const signMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.72, 0.1)), signMat);
    signMesh.position.set(0, 2.02, 0.55);
    sg.add(signMesh);

    // Countertop prop accent matching the shop specialty
    const propMat = mats.makeMat({
      color: shop.accentHex,
      emissive: shop.accentHex,
      emissiveIntensity: 1.1,
    });
    const prop1 = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.2, 0)), propMat);
    prop1.position.set(-0.65, 1.22, 0.12);
    const prop2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.34, 6)), mats.brassMat);
    prop2.position.set(0.65, 1.21, 0.12);
    sg.add(prop1, prop2);

    // Shopkeeper NPC behind counter
    const keeper = makeNpcFigure(cloakMat, shop.accentHex, shop.localX * 0.7);
    keeper.position.set(0, 0, -0.78);
    sg.add(keeper);
    const keeperId = SHOPKEEPER_BESTIARY_ID_BY_SHOP[shop.id];
    townResidents.push({
      id: keeperId,
      townId: shop.townId,
      name: shop.keeperName,
      role: 'shopkeeper',
      group: keeper,
      baseY: 0,
      phase: shop.localX * 0.7,
    });

    // Raycast hit proxy
    const proxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 2.5, 1.8)), hitProxyMat);
    proxy.position.set(0, 1.25, 0);
    sg.add(proxy);

    const interactId = `shop-${shop.id}`;
    tagInteractable(sg, interactId);
    townGroup.add(sg);
    interactableTargets.push(sg);

    interactables.push({
      id: interactId,
      kind: 'shop_counter',
      shopId: shop.id,
      townId: shop.townId,
      label: `${shop.name} · ${shop.keeperName}`,
      hint: `[E] Falar e Comprar (${shop.townName})`,
      x: townCenter.x + shop.localX,
      y: ty + 1.2,
      z: townCenter.z + shop.localZ,
      radius: 4.4,
    });
  };

  // Build each of the 3 modular 4-block towns
  const townSpecs: Array<{
    meta: (typeof TOWN_METADATA)[number];
    orderId: string;
    shops: [ShopId, ShopId];
    cloakMat: THREE.Material;
    recipients: Array<{
      id: ResidentBestiaryEntryId;
      hatHex: number;
    }>;
  }> = [
    {
      meta: TOWN_METADATA[0],
      orderId: 'order-moss',
      shops: ['lantern_atelier', 'pocket_warehouse'],
      cloakMat: npcCloakMatA,
      recipients: [
        { id: 'res_elara', hatHex: 0x62f5c0 },
        { id: 'res_milo', hatHex: 0x68d8ff },
        { id: 'res_ivo', hatHex: 0x9fe88d },
      ],
    },
    {
      meta: TOWN_METADATA[1],
      orderId: 'order-violet',
      shops: ['flask_cork_shop', 'map_stall'],
      cloakMat: npcCloakMatB,
      recipients: [
        { id: 'res_orin', hatHex: 0x99b8ff },
        { id: 'res_selene', hatHex: 0x7de2d1 },
        { id: 'res_bram', hatHex: 0xd4dcff },
      ],
    },
    {
      meta: TOWN_METADATA[2],
      orderId: 'order-ash',
      shops: ['travel_apothecary', 'dragonfly_workshop'],
      cloakMat: npcCloakMatC,
      recipients: [
        { id: 'res_nori', hatHex: 0xffb869 },
        { id: 'res_tarek', hatHex: 0xe68c5c },
        { id: 'res_lira', hatHex: 0xedd377 },
      ],
    },
  ];

  for (const spec of townSpecs) {
    const { meta, orderId, shops, cloakMat, recipients } = spec;
    const townGroup = new THREE.Group();
    const ty = groundHeightAt(meta.center.x, meta.center.z);
    townGroup.position.set(meta.center.x, ty, meta.center.z);

    const townFloorMat = meta.id === 'mirror_bridge' ? mats.wetStoneMat : mats.roadMat;

    // Subdivided cross streets, central plaza & perimeter narrow alleys (becos) for clean affine PS1 UVs
    const nsStreet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.2, 27.5, 4, 12)), townFloorMat);
    nsStreet.rotation.x = -Math.PI / 2;
    nsStreet.position.set(0, 0.03, 0);
    const ewStreet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(27.5, 7.2, 12, 4)), townFloorMat);
    ewStreet.rotation.x = -Math.PI / 2;
    ewStreet.position.set(0, 0.035, 0);
    const plazaDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(5.1, 12)), townFloorMat);
    plazaDisc.rotation.x = -Math.PI / 2;
    plazaDisc.position.set(0, 0.04, 0);
    townGroup.add(nsStreet, ewStreet, plazaDisc);
    groundSurfaceTargets?.push(nsStreet, ewStreet, plazaDisc);

    // Narrow outer perimeter alleys (becos/vielas) framing all 4 blocks + wooden plaza benches
    for (const side of [-11.8, 11.8]) {
      const alleyNS = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.4, 26.0, 2, 10)), townFloorMat);
      alleyNS.rotation.x = -Math.PI / 2;
      alleyNS.position.set(side, 0.025, 0);
      const alleyEW = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(26.0, 2.4, 10, 2)), townFloorMat);
      alleyEW.rotation.x = -Math.PI / 2;
      alleyEW.position.set(0, 0.028, side);
      townGroup.add(alleyNS, alleyEW);
      groundSurfaceTargets?.push(alleyNS, alleyEW);
    }
    for (const bxBench of [-3.3, 3.3]) {
      const benchSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.12, 1.55)), mats.cabinWallMat);
      benchSeat.position.set(bxBench, 0.42, 0);
      const legA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.4, 0.14)), mats.barkMat);
      legA.position.set(bxBench, 0.2, -0.58);
      const legB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.4, 0.14)), mats.barkMat);
      legB.position.set(bxBench, 0.2, 0.58);
      townGroup.add(benchSeat, legA, legB);
    }

    // 4 Modular City Blocks (NW, NE, SW, SE)
    const blockCoords: Array<[number, number, number]> = [
      [-7.5, -7.5, 0],
      [7.5, -7.5, 1],
      [-7.5, 7.5, 2],
      [7.5, 7.5, 3],
    ];

    if (meta.id === 'mushroom_skylight') {
      blockCoords.forEach(([bx, bz, v]) => addMushroomBlock(townGroup, bx, bz, v % 2 === 1, v));

      // Open-sky streets (overhead walkways removed so low dragonfly flight enters unobstructed)

      // Spore lanterns & low streetlamps around plaza and street curbs
      for (const [lx, lz] of [
        [-3.4, -3.4],
        [3.4, -3.4],
        [-3.4, 3.4],
        [3.4, 3.4],
        [-3.6, -8.8],
        [3.6, -8.8],
        [-3.6, 8.8],
        [3.6, 8.8],
      ]) {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 2.05, 6)), mats.barkMat);
        post.position.set(lx, 1.02, lz);
        const spore = new THREE.Mesh(
          trackGeo(new THREE.OctahedronGeometry(0.26, 0)),
          Math.abs(lz) > 5 ? mats.warmWindowMat : sporeGlowMat
        );
        spore.position.set(lx, 2.15, lz);
        townGroup.add(post, spore);
      }
    } else if (meta.id === 'mirror_bridge') {
      blockCoords.forEach(([bx, bz, v]) => addSobradoBlock(townGroup, bx, bz, v));

      // Dark reflective canal down x=0 + 3 wide, open-top wooden plank bridges (no curbs or arches)
      const canal = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.3, 26.5, 2, 12)), mats.darkMirrorWaterMat);
      canal.rotation.x = -Math.PI / 2;
      canal.position.set(0, 0.055, 0);
      townGroup.add(canal);
      groundSurfaceTargets?.push(canal);

      for (const bz of [-10.2, 0, 10.2]) {
        const bridgeDeck = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(4.6, 0.22, 6.4, 2, 1, 3)),
          mats.cabinWallMat
        );
        bridgeDeck.position.set(0, 0.12, bz);
        townGroup.add(bridgeDeck);
        groundSurfaceTargets?.push(bridgeDeck);
      }

      // Low canal & street lamps
      for (const [lx, lz] of [
        [-2.2, -3.2],
        [2.2, -3.2],
        [-2.2, 3.2],
        [2.2, 3.2],
        [-2.5, -8.6],
        [2.5, -8.6],
        [-2.5, 8.6],
        [2.5, 8.6],
      ]) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 2.05, 0.16)), mats.stoneMat);
        post.position.set(lx, 1.02, lz);
        const lantern = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.34, 0.28)), mats.warmWindowMat);
        lantern.position.set(lx, 2.18, lz);
        townGroup.add(post, lantern);
      }
    } else {
      // Raiz Oca do Salgueiro
      blockCoords.forEach(([bx, bz, v]) => addWillowRootBlock(townGroup, bx, bz, v));

      // Open-sky northern entrance (low root archway removed so dragonfly enters town cleanly)

      for (const [lx, lz] of [
        [-3.4, -3.2],
        [3.4, -3.2],
        [-3.4, 3.2],
        [3.4, 3.2],
        [-3.6, -8.6],
        [3.6, -8.6],
        [-3.6, 8.6],
        [3.6, 8.6],
      ]) {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 2.05, 6)), mats.willowRootMat);
        post.position.set(lx, 1.02, lz);
        const bulb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.24, 0)), mats.warmWindowMat);
        bulb.position.set(lx, 2.15, lz);
        townGroup.add(post, bulb);
      }
    }

    // Readable Wooden Town Sign at south/cabin-facing entrance (-2.9, -11.8)
    const townSignGroup = new THREE.Group();
    townSignGroup.position.set(-2.9, 0, -11.8);
    townSignGroup.rotation.y = Math.PI; // Faces approaching player from -Z
    const sPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.3, 0.18)), mats.barkMat);
    sPost.position.y = 1.15;
    const sBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.1, 1.15, 0.12)),
      createReadableSign(meta.signMainLines, '#4a321f', '#26170c', '#f5e4c3')
    );
    sBoard.position.y = 1.95;
    const sProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 2.4, 1.0)), hitProxyMat);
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
      x: meta.center.x - 2.9,
      y: ty + 1.8,
      z: meta.center.z - 11.8,
      radius: 4.5,
    });

    // Second Wooden Street & Alley Sign inside the central plaza (3.1, -3.5)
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
      x: meta.center.x + 3.1,
      y: ty + 1.6,
      z: meta.center.z - 3.5,
      radius: 4.2,
    });

    // Central Delivery Post + 3 Town Recipient NPCs in the Town Square
    const postGroup = new THREE.Group();
    postGroup.position.set(0, 0, -1.5);
    const postStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.55, 1.15, 1.15)), mats.cabinWallMat);
    postStand.position.y = 0.58;
    postGroup.add(postStand);

    recipients.forEach((rec, recIdx) => {
      const slot = RECIPIENT_PLAZA_SLOTS[recIdx];
      const phase = meta.center.x * 0.1 + recIdx * 1.4;
      const npc = makeNpcFigure(cloakMat, rec.hatHex, phase);
      npc.position.set(slot.x, 0, slot.z);
      npc.rotation.y = slot.rotY;
      townGroup.add(npc);
      townResidents.push({
        id: rec.id,
        townId: meta.id,
        name: BESTIARY_ENTRY_BY_ID[rec.id].name,
        role: 'recipient',
        recipientIndex: recIdx,
        group: npc,
        baseY: 0,
        phase,
      });
    });

    const beaconMat = mats.makeMat({
      color: meta.accentHex,
      emissive: meta.accentHex,
      emissiveIntensity: 1.65,
    });
    const beacon = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.35, 0)), beaconMat);
    beacon.position.y = 2.45;
    postGroup.add(beacon);

    // Delivered parcel crate (wooden crate + twine + crimson wax seal) shown upon delivery
    const parcelGroup = new THREE.Group();
    parcelGroup.position.y = 1.38;
    const parcelMat = mats.makeMat({ color: 0xd9a86c, map: mats.cabinWallMat.map });
    const parcelBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.4, 0.54)), parcelMat);
    const parcelTwineA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.57, 0.43, 0.08)), mats.barkMat);
    const parcelTwineB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.43, 0.57)), mats.barkMat);
    const waxSealMat = mats.makeMat({ color: 0xc22b3e, emissive: 0x6b111d, emissiveIntensity: 0.45 });
    const waxSeal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.1, 0.04, 6)), waxSealMat);
    waxSeal.position.y = 0.22;
    parcelGroup.add(parcelBody, parcelTwineA, parcelTwineB, waxSeal);
    parcelGroup.visible = false;
    postGroup.add(parcelGroup);

    const postProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 2.5, 2.3)), hitProxyMat);
    postProxy.position.y = 1.2;
    postGroup.add(postProxy);

    tagInteractable(postGroup, orderId);
    townGroup.add(postGroup);
    interactableTargets.push(postGroup);
    deliveryVisuals.set(orderId, { beacon, parcel: parcelGroup });

    interactables.push({
      id: orderId,
      kind: 'delivery_box',
      townId: meta.id,
      label: `Destinatário · ${meta.name}`,
      hint: '[E] Falar e Entregar Caixa Embalada por Moedas de Casca',
      x: meta.center.x,
      y: ty + 1.3,
      z: meta.center.z - 1.5,
      radius: 4.8,
    });

    // Build the 2 interactive shops in blocks SW and SE
    buildTownShopBooth(townGroup, meta.center, ty, shops[0], cloakMat);
    buildTownShopBooth(townGroup, meta.center, ty, shops[1], cloakMat);

    // Warm comforting town streetlamp lights (nearest lights are dynamically selected in engine)
    const plazaLight = new THREE.PointLight(0xffb463, 3.6, 28, 1.35);
    plazaLight.position.set(0, 3.2, -0.5);
    const southStreetLight = new THREE.PointLight(0xffaa55, 2.9, 24, 1.4);
    southStreetLight.position.set(0, 2.8, -8.5);
    const shopAlleyLight = new THREE.PointLight(meta.accentHex, 2.6, 24, 1.45);
    shopAlleyLight.position.set(0, 3.0, 6.2);
    townGroup.add(plazaLight, southStreetLight, shopAlleyLight);
    ambientLights.push(plazaLight, southStreetLight, shopAlleyLight);

    const townBestiaryId = TOWN_BESTIARY_ID_BY_TOWN[meta.id];
    townPhotoLandmarks.push(
      {
        id: townBestiaryId,
        townId: meta.id,
        label: `Placa · ${meta.name}`,
        x: meta.center.x - 2.9,
        y: ty + 1.8,
        z: meta.center.z - 11.8,
        radius: 2.8,
      },
      {
        id: townBestiaryId,
        townId: meta.id,
        label: `Praça · ${meta.name}`,
        x: meta.center.x,
        y: ty + 2.1,
        z: meta.center.z,
        radius: 4.5,
      },
      {
        id: townBestiaryId,
        townId: meta.id,
        label: meta.name,
        x: meta.center.x - 7.5,
        y: ty + 2.6,
        z: meta.center.z - 7.5,
        radius: 4.4,
      },
      {
        id: townBestiaryId,
        townId: meta.id,
        label: meta.name,
        x: meta.center.x + 7.5,
        y: ty + 2.6,
        z: meta.center.z - 7.5,
        radius: 4.4,
      },
      {
        id: townBestiaryId,
        townId: meta.id,
        label: meta.name,
        x: meta.center.x - 7.5,
        y: ty + 2.6,
        z: meta.center.z + 7.5,
        radius: 4.4,
      },
      {
        id: townBestiaryId,
        townId: meta.id,
        label: meta.name,
        x: meta.center.x + 7.5,
        y: ty + 2.6,
        z: meta.center.z + 7.5,
        radius: 4.4,
      }
    );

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
