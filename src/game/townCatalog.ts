import { TOWN_A, TOWN_B, TOWN_C, TOWN_NAMES } from './alchemy';
import type {
  DeliveryOrder,
  PlayerUpgrades,
  ShopId,
  SpecialConsumables,
  TownId,
} from './types';

export interface ShopItemOffer {
  id: string;
  name: string;
  cost: number;
  effectText: string;
  isAvailable: (u: PlayerUpgrades, c: SpecialConsumables) => boolean;
  statusLabel: (u: PlayerUpgrades, c: SpecialConsumables) => string;
}

export interface ShopDefinition {
  id: ShopId;
  townId: TownId;
  townName: string;
  name: string;
  keeperName: string;
  greeting: string;
  signLines: string[];
  accentHex: number;
  // Local offset inside the town's 4-block grid
  localX: number;
  localZ: number;
  rotY: number;
  offers: ShopItemOffer[];
}

export interface TownBlockMeta {
  id: TownId;
  name: string;
  center: { x: number; z: number };
  accentHex: number;
  signMainLines: string[];
}

export const TOWN_METADATA: TownBlockMeta[] = [
  {
    id: 'mushroom_skylight',
    name: TOWN_NAMES.mushroom_skylight,
    center: TOWN_A,
    accentHex: 0x62f5c0,
    signMainLines: ['CLARABOIA DOS', 'COGUMELOS', '< ATELIE | ARMAZEM >'],
  },
  {
    id: 'mirror_bridge',
    name: TOWN_NAMES.mirror_bridge,
    center: TOWN_B,
    accentHex: 0x99b8ff,
    signMainLines: ["ESPELHO D'AGUA", 'CANAIS & PONTES', '< FRASCOS | MAPAS >'],
  },
  {
    id: 'willow_root',
    name: TOWN_NAMES.willow_root,
    center: TOWN_C,
    accentHex: 0xffb869,
    signMainLines: ['RAIZ OCA DO', 'SALGUEIRO', '< BOTICA | LIBELULA >'],
  },
];

export const SHOP_CATALOG: Record<ShopId, ShopDefinition> = {
  lantern_atelier: {
    id: 'lantern_atelier',
    townId: 'mushroom_skylight',
    townName: TOWN_NAMES.mushroom_skylight,
    name: 'Ateliê de Lanternas',
    keeperName: 'Mestre Bolota',
    greeting:
      'Se a escuridão piscar para você, pisque com mais querosene. Meus esporos juram que funciona.',
    signLines: ['ATELIE DE', 'LANTERNAS', 'OLEO & PAVIO'],
    accentHex: 0xffb34d,
    localX: -4.2,
    localZ: 4.5,
    rotY: Math.PI * 0.2,
    offers: [
      {
        id: 'lantern_capacity',
        name: 'Tanque de Vidro Duplo',
        cost: 30,
        effectText: 'Aumenta capacidade máxima do lampião (+40%) e reduz gasto de óleo',
        isAvailable: (u) => u.lanternLevel < 2,
        statusLabel: (u) => (u.lanternLevel >= 2 ? 'Máximo (Nv. 2)' : `Nível ${u.lanternLevel}/2`),
      },
      {
        id: 'atelier_oil_refill',
        name: 'Frasco de Óleo de Esporos',
        cost: 15,
        effectText: '+1 Frasco de Óleo [R] e enche o lampião na hora',
        isAvailable: () => true,
        statusLabel: () => 'Estoque fresco',
      },
    ],
  },
  pocket_warehouse: {
    id: 'pocket_warehouse',
    townId: 'mushroom_skylight',
    townName: TOWN_NAMES.mushroom_skylight,
    name: 'Armazém de Bolsos',
    keeperName: 'Alfaiate Trapo',
    greeting:
      'Costurei bolsos extras no forro para você carregar muito mais ingredientes, frascos de óleo reserva e poções sem apertar.',
    signLines: ['ARMAZEM DE', 'BOLSOS', 'INGRED. & OLEO'],
    accentHex: 0x62f5c0,
    localX: 4.2,
    localZ: 4.5,
    rotY: -Math.PI * 0.2,
    offers: [
      {
        id: 'bag_expansion',
        name: 'Bolsos Amplos de Forro',
        cost: 35,
        effectText: '+12 espaços de ingredientes, +2 Frascos de Óleo extra e +2 poções na bolsa',
        isAvailable: (u) => u.bagLevel < 2,
        statusLabel: (u) => (u.bagLevel >= 2 ? 'Máximo (Nv. 2)' : `Nível ${u.bagLevel}/2`),
      },
      {
        id: 'extra_oil_pouch',
        name: 'Cinturão de Óleo Extra',
        cost: 18,
        effectText: 'Ganha +2 Frascos de Óleo [R] imediatamente até o limite da bolsa',
        isAvailable: () => true,
        statusLabel: (u) => `Limite: ${getMaxOilFlasksForUpgrade(u)} frascos`,
      },
    ],
  },
  flask_cork_shop: {
    id: 'flask_cork_shop',
    townId: 'mirror_bridge',
    townName: TOWN_NAMES.mirror_bridge,
    name: 'Loja de Frascos e Rolhas',
    keeperName: 'Velha Rolha',
    greeting:
      'Vidro soprado na névoa e caixas reforçadas com breu que não quebram nem se você cair ou for puxado para o mato.',
    signLines: ['FRASCOS E', 'ROLHAS', 'CAIXA REFORCADA'],
    accentHex: 0x99b8ff,
    localX: -4.4,
    localZ: 4.4,
    rotY: Math.PI * 0.22,
    offers: [
      {
        id: 'sound_flask',
        name: 'Frasco de Suspiro/Som [G]',
        cost: 22,
        effectText: 'Onda sonora que afasta monstros próximos ao destampar [G]',
        isAvailable: (_u, c) => c.soundFlasks < 5,
        statusLabel: (_u, c) => `Na bolsa: ${c.soundFlasks}/5`,
      },
      {
        id: 'sturdy_seal',
        name: 'Caixa Reforçada de Breu',
        cost: 20,
        effectText: 'Impede que Caixas Embaladas quebrem em quedas ou puxões (+25 moedas se frágil)',
        isAvailable: (u) => u.fragileSeals < 3,
        statusLabel: (u) => `Reforços: ${u.fragileSeals}/3`,
      },
    ],
  },
  map_stall: {
    id: 'map_stall',
    townId: 'mirror_bridge',
    townName: TOWN_NAMES.mirror_bridge,
    name: 'Banca de Mapas',
    keeperName: 'Cartógrafo Tinta',
    greeting:
      'Se a Névoa da Encruzilhada embaralhar suas placas de novo, confie no pergaminho. Estes atalhos mantêm os monstros longe.',
    signLines: ['BANCA DE', 'MAPAS', 'ATALHOS SEGUROS'],
    accentHex: 0xc29eff,
    localX: 4.4,
    localZ: 4.4,
    rotY: -Math.PI * 0.22,
    offers: [
      {
        id: 'shortcut_chart',
        name: 'Carta dos Atalhos Seguros',
        cost: 30,
        effectText: 'Marca atalhos seguros no [3] Mapa e protege esses desvios contra emboscadas',
        isAvailable: (u) => !u.mapShortcutsUnlocked,
        statusLabel: (u) => (u.mapShortcutsUnlocked ? 'Atalhos seguros ativos' : 'Desbloqueia atalhos'),
      },
    ],
  },
  travel_apothecary: {
    id: 'travel_apothecary',
    townId: 'willow_root',
    townName: TOWN_NAMES.willow_root,
    name: 'Botica de Viagem',
    keeperName: 'Vovó Sálvia',
    greeting:
      'Fadas-Gralha adoram açúcar quase tanto quanto roubar suas coisas. E o tônico faz seus pés correrem direto de volta à libélula.',
    signLines: ['BOTICA DE', 'VIAGEM', 'DOCES & TONICOS'],
    accentHex: 0xff82a9,
    localX: -4.2,
    localZ: 4.4,
    rotY: Math.PI * 0.22,
    offers: [
      {
        id: 'fairy_sweets',
        name: 'Doces Brilhantes [T]',
        cost: 15,
        effectText: 'Distrai Fadas-Gralha automaticamente ou ao jogar [T]',
        isAvailable: (_u, c) => c.fairySweets < 6,
        statusLabel: (_u, c) => `Na bolsa: ${c.fairySweets}/6`,
      },
      {
        id: 'sprint_tonic',
        name: 'Tônico de Corrida [V]',
        cost: 22,
        effectText: '+40% velocidade e vigor firme por 20s para fugir até a libélula',
        isAvailable: (_u, c) => c.sprintTonics < 4,
        statusLabel: (_u, c) => `Na bolsa: ${c.sprintTonics}/4`,
      },
    ],
  },
  dragonfly_workshop: {
    id: 'dragonfly_workshop',
    townId: 'willow_root',
    townName: TOWN_NAMES.willow_root,
    name: 'Oficina da Libélula',
    keeperName: 'Mecânica Asa-Verde',
    greeting:
      'Polindo as quatro asas com cera de salgueiro! Decolagem relâmpago e alcance de voo bem maior pela floresta.',
    signLines: ['OFICINA DA', 'LIBELULA', 'DECOLAGEM & ALCANCE'],
    accentHex: 0x5df2a2,
    localX: 4.2,
    localZ: 4.4,
    rotY: -Math.PI * 0.22,
    offers: [
      {
        id: 'wing_tuning',
        name: 'Cera de Asa & Sela Leve',
        cost: 35,
        effectText: 'Decolagem mais rápida, maior alcance/altitude de voo e menor gasto de óleo no ar',
        isAvailable: (u) => u.dragonflySpeedLevel < 2,
        statusLabel: (u) =>
          u.dragonflySpeedLevel >= 2 ? 'Máximo (Nv. 2)' : `Nível ${u.dragonflySpeedLevel}/2`,
      },
    ],
  },
};

export function createInitialUpgrades(): PlayerUpgrades {
  return {
    lanternLevel: 0,
    bagLevel: 0,
    fragileSeals: 0,
    mapShortcutsUnlocked: false,
    dragonflySpeedLevel: 0,
    dragonflyAgilityLevel: 0,
  };
}

export function createInitialConsumables(): SpecialConsumables {
  return {
    soundFlasks: 0,
    fairySweets: 0,
    sprintTonics: 0,
  };
}

export function getMaxLanternOilForUpgrade(upgrades: PlayerUpgrades): number {
  return 100 + upgrades.lanternLevel * 40;
}

export function getLanternDrainMultiplier(upgrades: PlayerUpgrades): number {
  return Math.max(0.55, 1 - upgrades.lanternLevel * 0.2);
}

export function getMaxPotionsForUpgrade(upgrades: PlayerUpgrades): number {
  return 4 + upgrades.bagLevel * 2;
}

export function getMaxIngredientStockForUpgrade(upgrades: PlayerUpgrades): number {
  return 18 + upgrades.bagLevel * 12;
}

export function getMaxOilFlasksForUpgrade(upgrades: PlayerUpgrades): number {
  return 3 + upgrades.bagLevel * 2;
}

export function hasFragileProtection(upgrades: PlayerUpgrades): boolean {
  return upgrades.fragileSeals > 0;
}

export function getDragonflyFlightModifiers(upgrades: PlayerUpgrades): {
  speedMult: number;
  agilityMult: number;
  takeoffBoost: number;
  maxAltitude: number;
  flightOilEfficiencyMult: number;
} {
  return {
    speedMult: 1 + upgrades.dragonflySpeedLevel * 0.25,
    agilityMult: 1 + upgrades.dragonflyAgilityLevel * 0.35,
    takeoffBoost: 1 + upgrades.dragonflyAgilityLevel * 0.45,
    maxAltitude: 26 + upgrades.dragonflySpeedLevel * 8,
    flightOilEfficiencyMult: Math.max(0.55, 1 - upgrades.dragonflySpeedLevel * 0.2),
  };
}

export interface PurchaseResult {
  ok: boolean;
  message: string;
  barkCoins: number;
  upgrades: PlayerUpgrades;
  consumables: SpecialConsumables;
  oilFlasksGain: number;
  immediateOilFill: number;
}

export function purchaseShopOffer(
  shopId: ShopId,
  offerId: string,
  barkCoins: number,
  upgrades: PlayerUpgrades,
  consumables: SpecialConsumables
): PurchaseResult {
  const shop = SHOP_CATALOG[shopId];
  const offer = shop?.offers.find((o) => o.id === offerId);
  if (!shop || !offer) {
    return {
      ok: false,
      message: 'Item indisponível no balcão.',
      barkCoins,
      upgrades,
      consumables,
      oilFlasksGain: 0,
      immediateOilFill: 0,
    };
  }
  if (!offer.isAvailable(upgrades, consumables)) {
    return {
      ok: false,
      message: 'Você já possui o limite ou melhoria máxima deste item.',
      barkCoins,
      upgrades,
      consumables,
      oilFlasksGain: 0,
      immediateOilFill: 0,
    };
  }
  if (barkCoins < offer.cost) {
    return {
      ok: false,
      message: `Faltam ${offer.cost - barkCoins} moedas de casca para ${offer.name}.`,
      barkCoins,
      upgrades,
      consumables,
      oilFlasksGain: 0,
      immediateOilFill: 0,
    };
  }

  const nextUpgrades: PlayerUpgrades = { ...upgrades };
  const nextConsumables: SpecialConsumables = { ...consumables };
  let oilFlasksGain = 0;
  let immediateOilFill = 0;

  switch (offerId) {
    case 'lantern_capacity':
      nextUpgrades.lanternLevel += 1;
      immediateOilFill = 40;
      break;
    case 'atelier_oil_refill':
      oilFlasksGain = 1;
      immediateOilFill = 35;
      break;
    case 'bag_expansion':
      nextUpgrades.bagLevel += 1;
      break;
    case 'extra_oil_pouch':
      oilFlasksGain = 2;
      break;
    case 'sound_flask':
      nextConsumables.soundFlasks += 1;
      break;
    case 'sturdy_seal':
      nextUpgrades.fragileSeals += 1;
      break;
    case 'shortcut_chart':
      nextUpgrades.mapShortcutsUnlocked = true;
      break;
    case 'fairy_sweets':
      nextConsumables.fairySweets += 1;
      break;
    case 'sprint_tonic':
      nextConsumables.sprintTonics += 1;
      break;
    case 'wing_tuning':
      nextUpgrades.dragonflySpeedLevel += 1;
      nextUpgrades.dragonflyAgilityLevel += 1;
      break;
  }

  return {
    ok: true,
    message: `${offer.name} adquirido!`,
    barkCoins: barkCoins - offer.cost,
    upgrades: nextUpgrades,
    consumables: nextConsumables,
    oilFlasksGain,
    immediateOilFill,
  };
}

export function getRecipientDialogue(order: DeliveryOrder): {
  greeting: string;
  deliveredLine: string;
} {
  if (order.townId === 'mushroom_skylight') {
    return {
      greeting: `Olha só, ${order.recipient} esperando sob os esporos! Trouxe meu ${order.potionName} (${order.tag})?`,
      deliveredLine: `Perfeito! Meus cogumelos de estimação já estavam suspirando de melancolia. Tome suas moedas de casca!`,
    };
  }
  if (order.townId === 'mirror_bridge') {
    return {
      greeting: `O canal refletiu a luz do seu lampião antes mesmo de você chegar. Trouxe o ${order.potionName}?`,
      deliveredLine: `Que brilho macabro e adorável neste frasco! A ponte dorme tranquila hoje. Aqui estão suas moedas de casca.`,
    };
  }
  return {
    greeting: `As raízes do salgueiro sussurraram seu nome. A entrega de ${order.potionName} veio inteira?`,
    deliveredLine: `Cheirinho de cinza fresca e sobrevivência! O salgueiro agradece com um punhado de moedas de casca.`,
  };
}

export function computeDeliveryReward(
  order: DeliveryOrder,
  upgrades: PlayerUpgrades
): {
  coins: number;
  score: number;
  consumedSeal: boolean;
  bonusNote: string;
} {
  let coins = 55;
  let score = 300;
  let consumedSeal = false;
  let bonusNote = '';

  if (order.tag === 'entrega urgente') {
    coins += 20;
    score += 75;
    bonusNote = '+20 moedas (urgência)';
  } else if (order.tag === 'frasco frágil') {
    if (upgrades.fragileSeals > 0) {
      coins += 25;
      score += 100;
      consumedSeal = true;
      bonusNote = '+25 moedas (Lacre Resistente)';
    } else if (upgrades.bagLevel > 0) {
      coins += 18;
      score += 60;
      bonusNote = '+18 moedas (Mochila Acolchoada)';
    } else {
      coins += 8;
      bonusNote = '+8 moedas (frasco frágil)';
    }
  } else {
    coins += 12;
  }

  return { coins, score, consumedSeal, bonusNote };
}
