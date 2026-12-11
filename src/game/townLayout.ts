import type { ResidentBestiaryEntryId } from './bestiary';
import type { AabbCollider, ShopId, TownId } from './types';

export const TOWN_A = { x: -340, z: 360 } as const;
export const TOWN_B = { x: 355, z: 375 } as const;
export const TOWN_C = { x: 12, z: 485 } as const;

export const TOWN_NAMES: Record<TownId, string> = {
  mushroom_skylight: 'Clarabóia dos Cogumelos',
  mirror_bridge: "Ponte do Espelho d'Água",
  willow_root: 'Raiz Oca do Salgueiro',
};

export const TOWN_HALF_EXTENT = 31;
export const TOWN_MAIN_AVENUE_HALF_WIDTH = 4.0;
export const TOWN_SIDE_STREET_INNER = 15.5;
export const TOWN_SIDE_STREET_OUTER = 19.5;
export const TOWN_OUTER_BLOCK_EDGE = 28.5;

export interface TownBlockSlot {
  col: 0 | 1 | 2 | 3;
  row: 0 | 1 | 2 | 3;
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  centerX: number;
  centerZ: number;
  width: number;
  depth: number;
  kind: 'shop_west' | 'shop_east' | 'delivery_house' | 'neighborhood';
}

export interface ShopInteriorLayout {
  shopId: ShopId;
  townId: TownId;
  centerX: number;
  centerZ: number;
  width: number;
  depth: number;
  wallHeight: number;
  wallThickness: number;
  doorX: number;
  doorZ: number;
  doorWidth: number;
  doorHeight: number;
  interiorMinX: number;
  interiorMaxX: number;
  interiorMinZ: number;
  interiorMaxZ: number;
  counterX: number;
  counterZ: number;
  counterWidth: number;
  counterDepth: number;
  keeperX: number;
  keeperZ: number;
  keeperRotY: number;
}

export interface TownDeliverySpot {
  spotId: string;
  townId: TownId;
  houseLabel: string;
  recipientName: string;
  bestiaryResidentId?: ResidentBestiaryEntryId;
  hatHex: number;
  blockId: string;
  // Porch & villager local offsets relative to town center
  porchX: number;
  porchZ: number;
  standX: number;
  standZ: number;
  rotY: number;
}

const GRID_BANDS: ReadonlyArray<readonly [number, number]> = [
  [-28.5, -19.5],
  [-15.5, -4.0],
  [4.0, 15.5],
  [19.5, 28.5],
];

export const TOWN_BLOCK_SLOTS: ReadonlyArray<TownBlockSlot> = (() => {
  const out: TownBlockSlot[] = [];
  for (let row = 0 as 0 | 1 | 2 | 3; row < 4; row = (row + 1) as 0 | 1 | 2 | 3) {
    for (let col = 0 as 0 | 1 | 2 | 3; col < 4; col = (col + 1) as 0 | 1 | 2 | 3) {
      const [minX, maxX] = GRID_BANDS[col];
      const [minZ, maxZ] = GRID_BANDS[row];
      let kind: TownBlockSlot['kind'] = 'neighborhood';
      if (col === 1 && row === 2) kind = 'shop_west';
      else if (col === 2 && row === 2) kind = 'shop_east';
      else if (
        (col === 1 && row === 1) ||
        (col === 2 && row === 1) ||
        (col === 0 && row === 2) ||
        (col === 3 && row === 1) ||
        (col === 1 && row === 3) ||
        (col === 2 && row === 3)
      ) {
        kind = 'delivery_house';
      }
      out.push({
        col,
        row,
        id: `b_${col}_${row}`,
        minX,
        maxX,
        minZ,
        maxZ,
        centerX: (minX + maxX) * 0.5,
        centerZ: (minZ + maxZ) * 0.5,
        width: maxX - minX,
        depth: maxZ - minZ,
        kind,
      });
    }
  }
  return out;
})();

function makeShopLayout(shopId: ShopId, townId: TownId, side: 'west' | 'east'): ShopInteriorLayout {
  const centerX = side === 'west' ? -9.3 : 9.3;
  const centerZ = 8.3;
  const width = 8.4;
  const depth = 7.6;
  const wallThickness = 0.5;
  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  return {
    shopId,
    townId,
    centerX,
    centerZ,
    width,
    depth,
    wallHeight: 6.0,
    wallThickness,
    doorX: centerX,
    doorZ: centerZ - halfD, // z = 4.5 facing North (-Z) onto Central E-W Plaza
    doorWidth: 2.2,
    doorHeight: 2.7,
    interiorMinX: centerX - halfW + wallThickness,
    interiorMaxX: centerX + halfW - wallThickness,
    interiorMinZ: centerZ - halfD + wallThickness,
    interiorMaxZ: centerZ + halfD - wallThickness,
    counterX: centerX,
    counterZ: centerZ + 1.45, // z = 9.75
    counterWidth: 3.3,
    counterDepth: 0.9,
    keeperX: centerX,
    keeperZ: centerZ + 2.55, // z = 10.85 behind counter
    keeperRotY: Math.PI,
  };
}

export const SHOP_INTERIOR_LAYOUTS: Record<ShopId, ShopInteriorLayout> = {
  lantern_atelier: makeShopLayout('lantern_atelier', 'mushroom_skylight', 'west'),
  pocket_warehouse: makeShopLayout('pocket_warehouse', 'mushroom_skylight', 'east'),
  flask_cork_shop: makeShopLayout('flask_cork_shop', 'mirror_bridge', 'west'),
  map_stall: makeShopLayout('map_stall', 'mirror_bridge', 'east'),
  travel_apothecary: makeShopLayout('travel_apothecary', 'willow_root', 'west'),
  dragonfly_workshop: makeShopLayout('dragonfly_workshop', 'willow_root', 'east'),
};

export const SHOPS_BY_TOWN: Record<TownId, [ShopInteriorLayout, ShopInteriorLayout]> = {
  mushroom_skylight: [
    SHOP_INTERIOR_LAYOUTS.lantern_atelier,
    SHOP_INTERIOR_LAYOUTS.pocket_warehouse,
  ],
  mirror_bridge: [
    SHOP_INTERIOR_LAYOUTS.flask_cork_shop,
    SHOP_INTERIOR_LAYOUTS.map_stall,
  ],
  willow_root: [
    SHOP_INTERIOR_LAYOUTS.travel_apothecary,
    SHOP_INTERIOR_LAYOUTS.dragonfly_workshop,
  ],
};

export const TOWN_CENTER_BY_ID: Record<TownId, { x: number; z: number }> = {
  mushroom_skylight: TOWN_A,
  mirror_bridge: TOWN_B,
  willow_root: TOWN_C,
};

export const TOWN_DELIVERY_SPOTS: Record<TownId, ReadonlyArray<TownDeliverySpot>> = {
  mushroom_skylight: [
    {
      spotId: 'moss_h1',
      townId: 'mushroom_skylight',
      houseLabel: 'Casa dos Esporos Baixos (Av. Sul)',
      recipientName: 'Boticária Elara',
      bestiaryResidentId: 'res_elara',
      hatHex: 0x62f5c0,
      blockId: 'b_1_1',
      porchX: -4.45,
      porchZ: -9.8,
      standX: -4.65,
      standZ: -8.3,
      rotY: Math.PI * 0.5,
    },
    {
      spotId: 'moss_h2',
      townId: 'mushroom_skylight',
      houseLabel: 'Torre do Píleo Roxo (Av. Sul)',
      recipientName: 'Esporólogo Milo',
      bestiaryResidentId: 'res_milo',
      hatHex: 0x68d8ff,
      blockId: 'b_2_1',
      porchX: 4.45,
      porchZ: -9.8,
      standX: 4.65,
      standZ: -8.3,
      rotY: -Math.PI * 0.5,
    },
    {
      spotId: 'moss_h3',
      townId: 'mushroom_skylight',
      houseLabel: 'Cabana do Líquen Oeste (Rua Oeste)',
      recipientName: 'Guardião Ivo',
      bestiaryResidentId: 'res_ivo',
      hatHex: 0x9fe88d,
      blockId: 'b_0_2',
      porchX: -19.8,
      porchZ: 9.8,
      standX: -19.9,
      standZ: 8.3,
      rotY: Math.PI * 0.5,
    },
    {
      spotId: 'moss_h4',
      townId: 'mushroom_skylight',
      houseLabel: 'Estufa das Micélias (Rua Leste)',
      recipientName: 'Tecelã Clara',
      hatHex: 0xf4a8ff,
      blockId: 'b_3_1',
      porchX: 19.8,
      porchZ: -9.8,
      standX: 19.9,
      standZ: -8.3,
      rotY: -Math.PI * 0.5,
    },
    {
      spotId: 'moss_h5',
      townId: 'mushroom_skylight',
      houseLabel: 'Mirante da Clarabóia (Rua Norte)',
      recipientName: 'Ferreiro Breno',
      hatHex: 0xffc978,
      blockId: 'b_1_3',
      porchX: -9.8,
      porchZ: 19.8,
      standX: -8.3,
      standZ: 19.9,
      rotY: Math.PI,
    },
    {
      spotId: 'moss_h6',
      townId: 'mushroom_skylight',
      houseLabel: 'Casa das Lanternas Verdes (Rua Norte)',
      recipientName: 'Botânica Fia',
      hatHex: 0x7ef7d4,
      blockId: 'b_2_3',
      porchX: 9.8,
      porchZ: 19.8,
      standX: 8.3,
      standZ: 19.9,
      rotY: Math.PI,
    },
  ],
  mirror_bridge: [
    {
      spotId: 'mirror_h1',
      townId: 'mirror_bridge',
      houseLabel: 'Sobrado do Cais Oeste (Av. Sul)',
      recipientName: 'Faroleiro Orin',
      bestiaryResidentId: 'res_orin',
      hatHex: 0x99b8ff,
      blockId: 'b_1_1',
      porchX: -4.45,
      porchZ: -9.8,
      standX: -4.65,
      standZ: -8.3,
      rotY: Math.PI * 0.5,
    },
    {
      spotId: 'mirror_h2',
      townId: 'mirror_bridge',
      houseLabel: 'Casa da Maré Mansa (Av. Sul)',
      recipientName: 'Barqueira Selene',
      bestiaryResidentId: 'res_selene',
      hatHex: 0x7de2d1,
      blockId: 'b_2_1',
      porchX: 4.45,
      porchZ: -9.8,
      standX: 4.65,
      standZ: -8.3,
      rotY: -Math.PI * 0.5,
    },
    {
      spotId: 'mirror_h3',
      townId: 'mirror_bridge',
      houseLabel: 'Vidraçaria do Beco (Rua Oeste)',
      recipientName: 'Vidraceiro Bram',
      bestiaryResidentId: 'res_bram',
      hatHex: 0xd4dcff,
      blockId: 'b_0_2',
      porchX: -19.8,
      porchZ: 9.8,
      standX: -19.9,
      standZ: 8.3,
      rotY: Math.PI * 0.5,
    },
    {
      spotId: 'mirror_h4',
      townId: 'mirror_bridge',
      houseLabel: 'Torre dos Relógios (Rua Leste)',
      recipientName: 'Relojoeiro Caio',
      hatHex: 0xffd07a,
      blockId: 'b_3_1',
      porchX: 19.8,
      porchZ: -9.8,
      standX: 19.9,
      standZ: -8.3,
      rotY: -Math.PI * 0.5,
    },
    {
      spotId: 'mirror_h5',
      townId: 'mirror_bridge',
      houseLabel: 'Pensão das Pontes (Rua Norte)',
      recipientName: 'Cartomante Lia',
      hatHex: 0xd79eff,
      blockId: 'b_1_3',
      porchX: -9.8,
      porchZ: 19.8,
      standX: -8.3,
      standZ: 19.9,
      rotY: Math.PI,
    },
    {
      spotId: 'mirror_h6',
      townId: 'mirror_bridge',
      houseLabel: 'Ateliê do Reflexo (Rua Norte)',
      recipientName: 'Pintora Nara',
      hatHex: 0x8cc9ff,
      blockId: 'b_2_3',
      porchX: 9.8,
      porchZ: 19.8,
      standX: 8.3,
      standZ: 19.9,
      rotY: Math.PI,
    },
  ],
  willow_root: [
    {
      spotId: 'willow_h1',
      townId: 'willow_root',
      houseLabel: 'Casa da Raiz Alta (Av. Sul)',
      recipientName: 'Tecelã Nori',
      bestiaryResidentId: 'res_nori',
      hatHex: 0xffb869,
      blockId: 'b_1_1',
      porchX: -4.45,
      porchZ: -9.8,
      standX: -4.65,
      standZ: -8.3,
      rotY: Math.PI * 0.5,
    },
    {
      spotId: 'willow_h2',
      townId: 'willow_root',
      houseLabel: 'Oficina de Casca Esculpida (Av. Sul)',
      recipientName: 'Escultor Tarek',
      bestiaryResidentId: 'res_tarek',
      hatHex: 0xe68c5c,
      blockId: 'b_2_1',
      porchX: 4.45,
      porchZ: -9.8,
      standX: 4.65,
      standZ: -8.3,
      rotY: -Math.PI * 0.5,
    },
    {
      spotId: 'willow_h3',
      townId: 'willow_root',
      houseLabel: 'Posto da Vigia (Rua Oeste)',
      recipientName: 'Vigia Lira',
      bestiaryResidentId: 'res_lira',
      hatHex: 0xedd377,
      blockId: 'b_0_2',
      porchX: -19.8,
      porchZ: 9.8,
      standX: -19.9,
      standZ: 8.3,
      rotY: Math.PI * 0.5,
    },
    {
      spotId: 'willow_h4',
      townId: 'willow_root',
      houseLabel: 'Serraria das Raízes (Rua Leste)',
      recipientName: 'Lenheiro Otto',
      hatHex: 0xc28a58,
      blockId: 'b_3_1',
      porchX: 19.8,
      porchZ: -9.8,
      standX: 19.9,
      standZ: -8.3,
      rotY: -Math.PI * 0.5,
    },
    {
      spotId: 'willow_h5',
      townId: 'willow_root',
      houseLabel: 'Casa dos Vimes (Rua Norte)',
      recipientName: 'Cesteira Gaia',
      hatHex: 0x8fd67c,
      blockId: 'b_1_3',
      porchX: -9.8,
      porchZ: 19.8,
      standX: -8.3,
      standZ: 19.9,
      rotY: Math.PI,
    },
    {
      spotId: 'willow_h6',
      townId: 'willow_root',
      houseLabel: 'Apiário do Salgueiro (Rua Norte)',
      recipientName: 'Apicultor Theo',
      hatHex: 0xffd359,
      blockId: 'b_2_3',
      porchX: 9.8,
      porchZ: 19.8,
      standX: 8.3,
      standZ: 19.9,
      rotY: Math.PI,
    },
  ],
};

export const MIRROR_BRIDGE_Z_CENTERS = [-24, -12, 0, 12, 24] as const;

export function isPointOnMirrorCityBridge(x: number, z: number): boolean {
  if (Math.abs(x - TOWN_B.x) > 2.65) return false;
  for (const bz of MIRROR_BRIDGE_Z_CENTERS) {
    if (Math.abs(z - (TOWN_B.z + bz)) <= 2.95) {
      return true;
    }
  }
  return false;
}

export function isPointInsideShopInterior(x: number, z: number): ShopInteriorLayout | null {
  for (const townId of ['mushroom_skylight', 'mirror_bridge', 'willow_root'] as const) {
    const center = TOWN_CENTER_BY_ID[townId];
    const lx = x - center.x;
    const lz = z - center.z;
    for (const shop of SHOPS_BY_TOWN[townId]) {
      if (
        lx >= shop.interiorMinX - 0.15 &&
        lx <= shop.interiorMaxX + 0.15 &&
        lz >= shop.doorZ - 0.15 &&
        lz <= shop.interiorMaxZ + 0.15
      ) {
        return shop;
      }
    }
  }
  return null;
}

export function getTownNameById(townId: TownId): string {
  return TOWN_NAMES[townId];
}

export function getDeliverySpotById(townId: TownId, spotId?: string | null): TownDeliverySpot {
  const spots = TOWN_DELIVERY_SPOTS[townId];
  if (spotId) {
    const found = spots.find((s) => s.spotId === spotId);
    if (found) return found;
  }
  return spots[0];
}

export function addTownStaticColliders(out: AabbCollider[], townId: TownId): void {
  const center = TOWN_CENTER_BY_ID[townId];
  const cx = center.x;
  const cz = center.z;
  const shops = SHOPS_BY_TOWN[townId];
  const spots = TOWN_DELIVERY_SPOTS[townId];

  // 1. Walkable enclosed shops (SW inner block b_1_2 and SE inner block b_2_2)
  for (const shop of shops) {
    const minX = shop.centerX - shop.width * 0.5;
    const maxX = shop.centerX + shop.width * 0.5;
    const minZ = shop.centerZ - shop.depth * 0.5;
    const maxZ = shop.centerZ + shop.depth * 0.5;
    const wt = shop.wallThickness;
    const halfDoor = shop.doorWidth * 0.5;

    // Front wall split around doorway opening + upper lintel
    out.push(
      {
        minX: cx + minX,
        maxX: cx + (shop.doorX - halfDoor),
        minZ: cz + minZ,
        maxZ: cz + minZ + wt,
        maxY: shop.wallHeight,
        isWall: true,
      },
      {
        minX: cx + (shop.doorX + halfDoor),
        maxX: cx + maxX,
        minZ: cz + minZ,
        maxZ: cz + minZ + wt,
        maxY: shop.wallHeight,
        isWall: true,
      },
      {
        minX: cx + (shop.doorX - halfDoor - 0.1),
        maxX: cx + (shop.doorX + halfDoor + 0.1),
        minZ: cz + minZ,
        maxZ: cz + minZ + wt,
        minY: shop.doorHeight,
        maxY: shop.wallHeight,
        isWall: true,
      },
      // Left, right, back outer walls
      {
        minX: cx + minX,
        maxX: cx + minX + wt,
        minZ: cz + minZ,
        maxZ: cz + maxZ,
        maxY: shop.wallHeight,
        isWall: true,
      },
      {
        minX: cx + maxX - wt,
        maxX: cx + maxX,
        minZ: cz + minZ,
        maxZ: cz + maxZ,
        maxY: shop.wallHeight,
        isWall: true,
      },
      {
        minX: cx + minX,
        maxX: cx + maxX,
        minZ: cz + maxZ - wt,
        maxZ: cz + maxZ,
        maxY: shop.wallHeight,
        isWall: true,
      },
      // Interior shop counter
      {
        minX: cx + shop.counterX - shop.counterWidth * 0.5,
        maxX: cx + shop.counterX + shop.counterWidth * 0.5,
        minZ: cz + shop.counterZ - shop.counterDepth * 0.5,
        maxZ: cz + shop.counterZ + shop.counterDepth * 0.5,
        maxY: 1.08,
      },
      // Interior left & right display shelves
      {
        minX: cx + shop.interiorMinX,
        maxX: cx + shop.interiorMinX + 0.65,
        minZ: cz + shop.centerZ - 2.1,
        maxZ: cz + shop.centerZ + 0.5,
        maxY: 1.4,
      },
      {
        minX: cx + shop.interiorMaxX - 0.65,
        maxX: cx + shop.interiorMaxX,
        minZ: cz + shop.centerZ - 2.1,
        maxZ: cz + shop.centerZ + 0.5,
        maxY: 1.4,
      },
      // Rear annex / back-alley tower behind the shop inside the 11.5m block (z = 12.6..15.3)
      {
        minX: cx + minX + 0.4,
        maxX: cx + maxX - 0.4,
        minZ: cz + maxZ + 0.5,
        maxZ: cz + 15.2,
        maxY: 8.5,
        isWall: true,
      }
    );
  }

  // 2. Remaining 14 blocks (delivery houses recessed slightly on porch edge, neighborhood blocks recessed 0.45m inside block lines)
  const spotByBlock = new Map<string, TownDeliverySpot>();
  for (const spot of spots) {
    spotByBlock.set(spot.blockId, spot);
  }

  for (const block of TOWN_BLOCK_SLOTS) {
    if (block.kind === 'shop_west' || block.kind === 'shop_east') continue;

    let minX = block.minX + 0.45;
    let maxX = block.maxX - 0.45;
    let minZ = block.minZ + 0.45;
    let maxZ = block.maxZ - 0.45;

    // Trim porch side so delivery villager + crate stand sit cleanly outside wall without blocking street
    const spot = spotByBlock.get(block.id);
    if (spot) {
      if (spot.porchX > block.maxX - 1.0 && spot.porchX < block.maxX + 1.0) {
        maxX = block.maxX - 1.35;
      } else if (spot.porchX < block.minX + 1.0 && spot.porchX > block.minX - 1.0) {
        minX = block.minX + 1.35;
      } else if (spot.porchZ < block.minZ + 1.0 && spot.porchZ > block.minZ - 1.0) {
        minZ = block.minZ + 1.35;
      } else if (spot.porchZ > block.maxZ - 1.0 && spot.porchZ < block.maxZ + 1.0) {
        maxZ = block.maxZ - 1.35;
      }

      // Small delivery crate stand collider at the porch
      out.push({
        minX: cx + spot.standX - 0.65,
        maxX: cx + spot.standX + 0.65,
        minZ: cz + spot.standZ - 0.5,
        maxZ: cz + spot.standZ + 0.5,
        maxY: 1.15,
      });
    }

    const height = (block.col + block.row) % 2 === 0 ? 10.5 : 8.5;
    out.push({
      minX: cx + minX,
      maxX: cx + maxX,
      minZ: cz + minZ,
      maxZ: cz + maxZ,
      maxY: height,
      isWall: true,
    });
  }
}
