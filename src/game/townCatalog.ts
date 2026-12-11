import { INGREDIENT_NAMES, TOWN_A, TOWN_B, TOWN_C, TOWN_NAMES } from './alchemy';
import { DRAGONFLY_MAX_FLY_HEIGHT } from './physics';
import type {
  DeliveryOrder,
  IngredientId,
  PlayerUpgrades,
  ShopId,
  SpecialConsumables,
  TownId,
} from './types';

export const MAX_OIL_FLASKS = 2;
export const MAX_CABIN_OIL_CHARGES = 10;
export const OIL_BARREL_CARGO_COST = 55;
export const MAX_UPGRADE_LEVEL = 3;

export interface ShopPurchaseContext {
  oilFlasks?: number;
  maxOilFlasks?: number;
  ingredientsCount?: number;
  maxIngredients?: number;
  carryingPurchasedOilBarrel?: boolean;
}

export interface ShopItemOffer {
  id: string;
  name: string;
  cost: number;
  effectText: string;
  isAvailable: (u: PlayerUpgrades, c: SpecialConsumables, ctx?: ShopPurchaseContext) => boolean;
  statusLabel: (u: PlayerUpgrades, c: SpecialConsumables, ctx?: ShopPurchaseContext) => string;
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

function isOilSlotAvailable(ctx?: ShopPurchaseContext): boolean {
  if (!ctx || ctx.oilFlasks === undefined) return true;
  const cap = ctx.maxOilFlasks ?? MAX_OIL_FLASKS;
  return ctx.oilFlasks < cap;
}

function oilSlotStatusLabel(ctx?: ShopPurchaseContext): string {
  const cap = ctx?.maxOilFlasks ?? MAX_OIL_FLASKS;
  const cur = ctx?.oilFlasks;
  if (cur !== undefined) {
    return cur >= cap ? `Mochila cheia (${cur}/${cap})` : `Na mochila: ${cur}/${cap}`;
  }
  return `Limite: ${cap} frascos`;
}

function isIngredientSlotAvailable(ctx?: ShopPurchaseContext): boolean {
  if (!ctx || ctx.ingredientsCount === undefined || ctx.maxIngredients === undefined) return true;
  return ctx.ingredientsCount < ctx.maxIngredients;
}

function rareIngredientStatusLabel(ctx?: ShopPurchaseContext): string {
  if (ctx?.ingredientsCount !== undefined && ctx?.maxIngredients !== undefined) {
    return ctx.ingredientsCount >= ctx.maxIngredients
      ? `Mochila cheia (${ctx.ingredientsCount}/${ctx.maxIngredients})`
      : 'Raro exclusivo';
  }
  return 'Raro exclusivo';
}

const OIL_BARREL_CARGO_OFFER: ShopItemOffer = {
  id: 'oil_barrel_cargo',
  name: 'Barril de Óleo',
  cost: OIL_BARREL_CARGO_COST,
  effectText:
    'Leve na libélula até a cabana para reabastecer o Barril Solar para 10/10 cargas',
  isAvailable: (_u, _c, ctx) => !ctx?.carryingPurchasedOilBarrel,
  statusLabel: (_u, _c, ctx) =>
    ctx?.carryingPurchasedOilBarrel ? 'Já carregando 1 barril' : 'Reabastece 10/10 na cabana',
};

const HOT_TEA_OFFER: ShopItemOffer = {
  id: 'hot_tea',
  name: 'Chá Quente [H]',
  cost: 18,
  effectText: 'Cura o resfriado na hora, aquece o corpo e restaura 30 de energia',
  isAvailable: (_u, c) => c.hotTeas < 4,
  statusLabel: (_u, c) => `Na bolsa: ${c.hotTeas}/4`,
};

export const SHOP_CATALOG: Record<ShopId, ShopDefinition> = {
  lantern_atelier: {
    id: 'lantern_atelier',
    townId: 'mushroom_skylight',
    townName: TOWN_NAMES.mushroom_skylight,
    name: 'Ateliê de Lanternas',
    keeperName: 'Mestre Bolota',
    greeting:
      'Se a escuridão piscar para você, pisque com mais luz e esporos dourados. Só não tente enfiar mais de 2 frascos de óleo na bolsa.',
    signLines: ['ATELIE DE', 'LANTERNAS', 'OLEO & PAVIO'],
    accentHex: 0xffb34d,
    localX: -9.3,
    localZ: 9.75,
    rotY: Math.PI,
    offers: [
      {
        id: 'lantern_capacity',
        name: 'Lampião Aprimorado',
        cost: 30,
        effectText: 'Aumenta o raio de iluminação noturna e faz o óleo durar mais tempo',
        isAvailable: (u) => u.lanternLevel < MAX_UPGRADE_LEVEL,
        statusLabel: (u) =>
          u.lanternLevel >= MAX_UPGRADE_LEVEL ? 'MÁXIMO' : `Nível ${u.lanternLevel}/3`,
      },
      {
        id: 'atelier_oil_refill',
        name: 'Óleo de Lampião',
        cost: 15,
        effectText: '+1 Frasco de Óleo [R] (máx. 2) e enche o lampião na hora',
        isAvailable: (_u, _c, ctx) => isOilSlotAvailable(ctx),
        statusLabel: (_u, _c, ctx) => oilSlotStatusLabel(ctx),
      },
      OIL_BARREL_CARGO_OFFER,
      {
        id: 'rare_esporo_dourado',
        name: INGREDIENT_NAMES.esporo_dourado,
        cost: 24,
        effectText: 'Ingrediente raro exclusivo da Clarabóia para catalisar poções no Caldeirão',
        isAvailable: (_u, _c, ctx) => isIngredientSlotAvailable(ctx),
        statusLabel: (_u, _c, ctx) => rareIngredientStatusLabel(ctx),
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
      'Alforjes reforçados para a libélula e capas costuradas com musgo espesso para aguentar a floresta noturna.',
    signLines: ['ARMAZEM DE', 'ALFORJES', 'BOLSOS & CAPAS'],
    accentHex: 0x62f5c0,
    localX: 9.3,
    localZ: 9.75,
    rotY: Math.PI,
    offers: [
      {
        id: 'bag_expansion',
        name: 'Alforjes da Libélula',
        cost: 35,
        effectText: 'Aumenta a capacidade máxima de ingredientes que você carrega na mochila (+10)',
        isAvailable: (u) => u.bagLevel < MAX_UPGRADE_LEVEL,
        statusLabel: (u) =>
          u.bagLevel >= MAX_UPGRADE_LEVEL ? 'MÁXIMO' : `Nível ${u.bagLevel}/3`,
      },
      {
        id: 'reinforced_cloak',
        name: 'Capa Reforçada',
        cost: 34,
        effectText: 'Aumenta a vitalidade máxima do jogador (+25 PV por nível)',
        isAvailable: (u) => u.cloakLevel < MAX_UPGRADE_LEVEL,
        statusLabel: (u) =>
          u.cloakLevel >= MAX_UPGRADE_LEVEL ? 'MÁXIMO' : `Nível ${u.cloakLevel}/3`,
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
      'Cobre martelado para o caldeirão render frascos extras na estante, além de lágrimas do espelho e óleo para sua viagem.',
    signLines: ['FRASCOS E', 'CALDEIRAO', 'COBRE & ROLHAS'],
    accentHex: 0x99b8ff,
    localX: -9.3,
    localZ: 9.75,
    rotY: Math.PI,
    offers: [
      {
        id: 'copper_cauldron',
        name: 'Caldeirão de Cobre',
        cost: 38,
        effectText: 'Reduz tempo de preparo das poções e dá chance de gerar +1 frasco na estante',
        isAvailable: (u) => u.cauldronLevel < MAX_UPGRADE_LEVEL,
        statusLabel: (u) =>
          u.cauldronLevel >= MAX_UPGRADE_LEVEL ? 'MÁXIMO' : `Nível ${u.cauldronLevel}/3`,
      },
      {
        id: 'mirror_oil_refill',
        name: 'Óleo de Lampião',
        cost: 15,
        effectText: '+1 Frasco de Óleo [R] (máx. 2) e enche o lampião na hora',
        isAvailable: (_u, _c, ctx) => isOilSlotAvailable(ctx),
        statusLabel: (_u, _c, ctx) => oilSlotStatusLabel(ctx),
      },
      OIL_BARREL_CARGO_OFFER,
      {
        id: 'rare_lagrima_espelho',
        name: INGREDIENT_NAMES.lagrima_espelho,
        cost: 24,
        effectText: "Ingrediente raro exclusivo de Ponte do Espelho d'Água para poções",
        isAvailable: (_u, _c, ctx) => isIngredientSlotAvailable(ctx),
        statusLabel: (_u, _c, ctx) => rareIngredientStatusLabel(ctx),
      },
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
      HOT_TEA_OFFER,
    ],
  },
  map_stall: {
    id: 'map_stall',
    townId: 'mirror_bridge',
    townName: TOWN_NAMES.mirror_bridge,
    name: 'Banca de Mapas',
    keeperName: 'Cartógrafo Tinta',
    greeting:
      'Se a Névoa da Encruzilhada embaralhar suas placas de novo, confie no pergaminho — e leve lentes de precisão para sua Polaroid enxergar mais perto ou mais aberto.',
    signLines: ['BANCA DE', 'MAPAS & LENTES', 'ATALHOS & ZOOM'],
    accentHex: 0xc29eff,
    localX: 9.3,
    localZ: 9.75,
    rotY: Math.PI,
    offers: [
      {
        id: 'shortcut_chart',
        name: 'Carta dos Atalhos Seguros',
        cost: 30,
        effectText: 'Marca atalhos seguros no [3] Mapa e protege esses desvios contra emboscadas',
        isAvailable: (u) => !u.mapShortcutsUnlocked,
        statusLabel: (u) => (u.mapShortcutsUnlocked ? 'MÁXIMO' : 'Desbloqueia atalhos'),
      },
      {
        id: 'camera_telephoto',
        name: 'Lente Teleobjetiva',
        cost: 32,
        effectText:
          'Expande o zoom máximo da Câmera Polaroid [X] (até 5.5x) para fotografar seres distantes',
        isAvailable: (u) => u.cameraLensLevel < MAX_UPGRADE_LEVEL,
        statusLabel: (u) =>
          u.cameraLensLevel >= MAX_UPGRADE_LEVEL ? 'MÁXIMO' : `Nível ${u.cameraLensLevel}/3`,
      },
      {
        id: 'camera_wide_angle',
        name: 'Lente Grande-Angular',
        cost: 28,
        effectText:
          'Expande o zoom mínimo da Câmera Polaroid [X] (até 0.7x) abrindo o campo de visão',
        isAvailable: (u) => u.cameraWideAngleLevel < MAX_UPGRADE_LEVEL,
        statusLabel: (u) =>
          u.cameraWideAngleLevel >= MAX_UPGRADE_LEVEL
            ? 'MÁXIMO'
            : `Nível ${u.cameraWideAngleLevel}/3`,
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
      'Seiva rara das raízes fundas, óleo fresco e doces para enganar Fadas-Gralha no escuro.',
    signLines: ['BOTICA DE', 'VIAGEM', 'SEIVA & OLEO'],
    accentHex: 0xff82a9,
    localX: -9.3,
    localZ: 9.75,
    rotY: Math.PI,
    offers: [
      {
        id: 'willow_oil_refill',
        name: 'Óleo de Lampião',
        cost: 15,
        effectText: '+1 Frasco de Óleo [R] (máx. 2) e enche o lampião na hora',
        isAvailable: (_u, _c, ctx) => isOilSlotAvailable(ctx),
        statusLabel: (_u, _c, ctx) => oilSlotStatusLabel(ctx),
      },
      OIL_BARREL_CARGO_OFFER,
      {
        id: 'rare_seiva_salgueiro',
        name: INGREDIENT_NAMES.seiva_salgueiro,
        cost: 24,
        effectText: 'Ingrediente raro exclusivo da Raiz Oca do Salgueiro para poções',
        isAvailable: (_u, _c, ctx) => isIngredientSlotAvailable(ctx),
        statusLabel: (_u, _c, ctx) => rareIngredientStatusLabel(ctx),
      },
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
        name: 'Tônico de Corrida [K]',
        cost: 22,
        effectText: '+40% velocidade e vigor firme por 20s para fugir até a libélula',
        isAvailable: (_u, c) => c.sprintTonics < 4,
        statusLabel: (_u, c) => `Na bolsa: ${c.sprintTonics}/4`,
      },
      HOT_TEA_OFFER,
    ],
  },
  dragonfly_workshop: {
    id: 'dragonfly_workshop',
    townId: 'willow_root',
    townName: TOWN_NAMES.willow_root,
    name: 'Oficina da Libélula',
    keeperName: 'Mecânica Asa-Verde',
    greeting:
      'Arnês aerodinâmico de cipó e couro! Sua libélula vai cortar a chuva noturna muito mais rápido.',
    signLines: ['OFICINA DA', 'LIBELULA', 'ARNES DE VOO'],
    accentHex: 0x5df2a2,
    localX: 9.3,
    localZ: 9.75,
    rotY: Math.PI,
    offers: [
      {
        id: 'wing_tuning',
        name: 'Arnês de Voo',
        cost: 35,
        effectText: 'Aumenta a velocidade de voo da libélula e melhora a decolagem',
        isAvailable: (u) => u.dragonflySpeedLevel < MAX_UPGRADE_LEVEL,
        statusLabel: (u) =>
          u.dragonflySpeedLevel >= MAX_UPGRADE_LEVEL
            ? 'MÁXIMO'
            : `Nível ${u.dragonflySpeedLevel}/3`,
      },
      {
        id: 'dragonfly_dual_cargo',
        name: 'Traseira de Madeira (2 Encomendas)',
        cost: 65,
        effectText:
          'Instala um bagageiro de madeira na traseira da libélula para levar até 2 encomendas ao mesmo tempo',
        isAvailable: (u) => !u.dragonflyDualCargo,
        statusLabel: (u) => (u.dragonflyDualCargo ? 'INSTALADO' : 'Capacidade: 1 -> 2 caixas'),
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
    cloakLevel: 0,
    cauldronLevel: 0,
    cameraLensLevel: 0,
    cameraWideAngleLevel: 0,
    dragonflyDualCargo: false,
  };
}

export function getMaxActiveParcels(upgrades: Pick<PlayerUpgrades, 'dragonflyDualCargo'>): number {
  return upgrades.dragonflyDualCargo ? 2 : 1;
}

export function createInitialConsumables(): SpecialConsumables {
  return {
    soundFlasks: 0,
    fairySweets: 0,
    sprintTonics: 0,
    hotTeas: 0,
    warmElixirs: 0,
  };
}

export function getMaxLanternOilForUpgrade(upgrades: PlayerUpgrades): number {
  return 100 + upgrades.lanternLevel * 35;
}

export function getLanternDrainMultiplier(upgrades: PlayerUpgrades): number {
  return Math.max(0.5, 1 - upgrades.lanternLevel * 0.16);
}

export function getMaxPotionsForUpgrade(upgrades: PlayerUpgrades): number {
  return 4 + upgrades.bagLevel * 2;
}

export function getMaxIngredientStockForUpgrade(upgrades: PlayerUpgrades): number {
  return 18 + upgrades.bagLevel * 10;
}

export function getMaxOilFlasksForUpgrade(_upgrades?: PlayerUpgrades): number {
  return MAX_OIL_FLASKS;
}

export function getMaxHealthForUpgrade(upgrades: PlayerUpgrades): number {
  return 100 + upgrades.cloakLevel * 25;
}

export function getCauldronBrewDurationMs(upgrades: PlayerUpgrades): number {
  return Math.max(600, 1800 - upgrades.cauldronLevel * 400);
}

export function getCauldronExtraBottleChance(upgrades: PlayerUpgrades): number {
  return Math.min(0.6, Math.max(0, upgrades.cauldronLevel * 0.2));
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
    agilityMult: 1 + upgrades.dragonflyAgilityLevel * 0.3,
    takeoffBoost: 1 + upgrades.dragonflyAgilityLevel * 0.35,
    maxAltitude: DRAGONFLY_MAX_FLY_HEIGHT,
    flightOilEfficiencyMult: Math.max(0.55, 1 - upgrades.dragonflySpeedLevel * 0.15),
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
  ingredientGain: { id: IngredientId; amount: number } | null;
  healthGain: number;
  purchasedOilBarrel: boolean;
}

export function purchaseShopOffer(
  shopId: ShopId,
  offerId: string,
  barkCoins: number,
  upgrades: PlayerUpgrades,
  consumables: SpecialConsumables,
  ctx?: ShopPurchaseContext
): PurchaseResult {
  const shop = SHOP_CATALOG[shopId];
  const offer = shop?.offers.find((o) => o.id === offerId);
  const emptyResult = {
    barkCoins,
    upgrades,
    consumables,
    oilFlasksGain: 0,
    immediateOilFill: 0,
    ingredientGain: null as { id: IngredientId; amount: number } | null,
    healthGain: 0,
    purchasedOilBarrel: false,
  };

  if (!shop || !offer) {
    return {
      ok: false,
      message: 'Item indisponível no balcão.',
      ...emptyResult,
    };
  }
  if (!offer.isAvailable(upgrades, consumables, ctx)) {
    const isOilOffer =
      offerId === 'atelier_oil_refill' ||
      offerId === 'mirror_oil_refill' ||
      offerId === 'willow_oil_refill';
    const isBarrelOffer = offerId === 'oil_barrel_cargo';
    const isRareOffer = offerId.startsWith('rare_');
    const isHotTeaOffer = offerId === 'hot_tea';
    return {
      ok: false,
      message: isBarrelOffer
        ? 'Você já está transportando um Barril de Óleo até a cabana.'
        : isOilOffer
        ? `Limite máximo de Óleo de Lampião atingido (${ctx?.oilFlasks ?? MAX_OIL_FLASKS}/${ctx?.maxOilFlasks ?? MAX_OIL_FLASKS}).`
        : isRareOffer
        ? `Mochila de ingredientes cheia (${ctx?.ingredientsCount ?? 0}/${ctx?.maxIngredients ?? 18}).`
        : isHotTeaOffer
        ? 'Bolsa cheia de Chá Quente (4/4).'
        : 'Você já possui o nível máximo desta melhoria.',
      ...emptyResult,
    };
  }
  if (barkCoins < offer.cost) {
    return {
      ok: false,
      message: `Faltam ${offer.cost - barkCoins} moedas de casca para ${offer.name}.`,
      ...emptyResult,
    };
  }

  const nextUpgrades: PlayerUpgrades = { ...upgrades };
  const nextConsumables: SpecialConsumables = { ...consumables };
  let oilFlasksGain = 0;
  let immediateOilFill = 0;
  let ingredientGain: { id: IngredientId; amount: number } | null = null;
  let healthGain = 0;
  let purchasedOilBarrel = false;

  switch (offerId) {
    case 'lantern_capacity':
      nextUpgrades.lanternLevel = Math.min(MAX_UPGRADE_LEVEL, nextUpgrades.lanternLevel + 1);
      immediateOilFill = 35;
      break;
    case 'atelier_oil_refill':
    case 'mirror_oil_refill':
    case 'willow_oil_refill':
      oilFlasksGain = 1;
      immediateOilFill = 35;
      break;
    case 'oil_barrel_cargo':
      purchasedOilBarrel = true;
      break;
    case 'bag_expansion':
      nextUpgrades.bagLevel = Math.min(MAX_UPGRADE_LEVEL, nextUpgrades.bagLevel + 1);
      break;
    case 'reinforced_cloak':
      nextUpgrades.cloakLevel = Math.min(MAX_UPGRADE_LEVEL, nextUpgrades.cloakLevel + 1);
      healthGain = 25;
      break;
    case 'copper_cauldron':
      nextUpgrades.cauldronLevel = Math.min(MAX_UPGRADE_LEVEL, nextUpgrades.cauldronLevel + 1);
      break;
    case 'rare_esporo_dourado':
      ingredientGain = { id: 'esporo_dourado', amount: 1 };
      break;
    case 'rare_lagrima_espelho':
      ingredientGain = { id: 'lagrima_espelho', amount: 1 };
      break;
    case 'rare_seiva_salgueiro':
      ingredientGain = { id: 'seiva_salgueiro', amount: 1 };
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
    case 'camera_telephoto':
      nextUpgrades.cameraLensLevel = Math.min(
        MAX_UPGRADE_LEVEL,
        nextUpgrades.cameraLensLevel + 1
      );
      break;
    case 'camera_wide_angle':
      nextUpgrades.cameraWideAngleLevel = Math.min(
        MAX_UPGRADE_LEVEL,
        nextUpgrades.cameraWideAngleLevel + 1
      );
      break;
    case 'fairy_sweets':
      nextConsumables.fairySweets += 1;
      break;
    case 'sprint_tonic':
      nextConsumables.sprintTonics += 1;
      break;
    case 'hot_tea':
      nextConsumables.hotTeas += 1;
      break;
    case 'wing_tuning':
      nextUpgrades.dragonflySpeedLevel = Math.min(
        MAX_UPGRADE_LEVEL,
        nextUpgrades.dragonflySpeedLevel + 1
      );
      nextUpgrades.dragonflyAgilityLevel = Math.min(
        MAX_UPGRADE_LEVEL,
        nextUpgrades.dragonflyAgilityLevel + 1
      );
      break;
    case 'dragonfly_dual_cargo':
      nextUpgrades.dragonflyDualCargo = true;
      break;
  }

  return {
    ok: true,
    message: purchasedOilBarrel
      ? 'Barril de Óleo carregado na libélula! Leve até o barril da cabana.'
      : `${offer.name} adquirido!`,
    barkCoins: barkCoins - offer.cost,
    upgrades: nextUpgrades,
    consumables: nextConsumables,
    oilFlasksGain,
    immediateOilFill,
    ingredientGain,
    healthGain,
    purchasedOilBarrel,
  };
}

export function getRecipientDialogue(order: DeliveryOrder): {
  greeting: string;
  deliveredLine: string;
} {
  const houseSuffix = order.houseLabel ? ` aqui em ${order.houseLabel}` : '';
  if (order.townId === 'mushroom_skylight') {
    return {
      greeting: `Olha só, ${order.recipient} esperando sob os esporos${houseSuffix}! Trouxe meu ${order.potionName} (${order.tag})?`,
      deliveredLine: `Perfeito! Meus cogumelos de estimação já estavam suspirando de melancolia. Tome suas moedas de casca!`,
    };
  }
  if (order.townId === 'mirror_bridge') {
    return {
      greeting: `O canal refletiu a luz do seu lampião antes mesmo de você chegar${houseSuffix}. Trouxe o ${order.potionName}?`,
      deliveredLine: `Que brilho macabro e adorável neste frasco! A ponte dorme tranquila hoje. Aqui estão suas moedas de casca.`,
    };
  }
  return {
    greeting: `As raízes do salgueiro sussurraram seu nome${houseSuffix}. A entrega de ${order.potionName} veio inteira?`,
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
