import { isNightPeriod } from './timeCycle';
import type {
  DeliveryOrder,
  HudSnapshot,
  IngredientId,
  IngredientInventory,
  OrderTag,
  PackedBoxInventory,
  PlantIngredientId,
  PlantSeedInventory,
  PotionId,
  PotionInventory,
  TownId,
} from './types';

export interface IngredientMeta {
  id: IngredientId;
  name: string;
  shortHint: string;
  accentHex: string;
}

export const PLANT_IDS: PlantIngredientId[] = [
  'flor_orvalho',
  'cogumelo_vidro',
  'folha_cinza',
];

export const INGREDIENT_LIST: IngredientMeta[] = [
  {
    id: 'flor_orvalho',
    name: 'Flor-de-Orvalho',
    shortHint: 'Canteiro azulado / Floresta',
    accentHex: '#68d8ff',
  },
  {
    id: 'cogumelo_vidro',
    name: 'Cogumelo Vidro',
    shortHint: 'Canteiro violeta / Floresta',
    accentHex: '#b97cff',
  },
  {
    id: 'folha_cinza',
    name: 'Folha de Cinza',
    shortHint: 'Canteiro prateado / Floresta',
    accentHex: '#a4d4b4',
  },
  {
    id: 'oleo_luminoso',
    name: 'Óleo Luminoso',
    shortHint: 'Besouro-Lanterna',
    accentHex: '#ffb347',
  },
  {
    id: 'resina',
    name: 'Resina de Musgo',
    shortHint: 'Sapo-de-Musgo',
    accentHex: '#7ad975',
  },
  {
    id: 'esporo_dourado',
    name: 'Esporo Dourado',
    shortHint: 'Raro · Clarabóia dos Cogumelos',
    accentHex: '#ffd966',
  },
  {
    id: 'lagrima_espelho',
    name: 'Lágrima do Espelho',
    shortHint: "Raro · Ponte do Espelho d'Água",
    accentHex: '#94d9ff',
  },
  {
    id: 'seiva_salgueiro',
    name: 'Seiva de Salgueiro',
    shortHint: 'Raro · Raiz Oca do Salgueiro',
    accentHex: '#e68c5c',
  },
];

export const INGREDIENT_NAMES: Record<IngredientId, string> = {
  flor_orvalho: 'Flor-de-Orvalho',
  cogumelo_vidro: 'Cogumelo Vidro',
  folha_cinza: 'Folha de Cinza',
  oleo_luminoso: 'Óleo Luminoso',
  resina: 'Resina de Musgo',
  esporo_dourado: 'Esporo Dourado',
  lagrima_espelho: 'Lágrima do Espelho',
  seiva_salgueiro: 'Seiva de Salgueiro',
};

export const POTION_NAMES: Record<PotionId, string> = {
  elixir_orvalho: 'Elixir de Orvalho',
  tonico_nevoa: 'Tônico de Névoa',
  essencia_cinzas: 'Essência de Cinzas',
};

export const POTION_RECIPES: Record<PotionId, [PlantIngredientId, PlantIngredientId]> = {
  elixir_orvalho: ['flor_orvalho', 'cogumelo_vidro'],
  tonico_nevoa: ['cogumelo_vidro', 'folha_cinza'],
  essencia_cinzas: ['flor_orvalho', 'folha_cinza'],
};

export interface DeliveryHudStatus {
  state: 0 | 1 | 2 | 3 | 4;
  contractLine: string;
  stepLine: string;
}

export function getDeliveryHudStatus(
  hud: Pick<
    HudSnapshot,
    'activeContractOrderId' | 'deliveries' | 'ingredients' | 'craftedPotions' | 'packedBoxes'
  > & { hourFloat?: number }
): DeliveryHudStatus {
  const isNight = hud.hourFloat === undefined ? true : isNightPeriod(hud.hourFloat);
  const activeContract = hud.activeContractOrderId
    ? hud.deliveries.find((d) => d.id === hud.activeContractOrderId && !d.delivered) ?? null
    : null;

  if (activeContract) {
    const contractLine = `Contrato #${activeContract.orderNumber}: ${activeContract.potionName}`;

    if ((hud.packedBoxes[activeContract.townId] ?? 0) > 0) {
      return {
        state: 3,
        contractLine,
        stepLine: isNight
          ? `Chegue em segurança até ${activeContract.townName} e entregue o pacote.`
          : `Aguarda o anoitecer para entregar em ${activeContract.townName}.`,
      };
    }

    if ((hud.craftedPotions[activeContract.potionId] ?? 0) > 0) {
      return {
        state: 2,
        contractLine,
        stepLine: isNight
          ? 'Coloque a poção na caixa da bancada [E] e lacre para entrega.'
          : 'Aguarda o anoitecer · Coloque a poção na caixa da bancada.',
      };
    }

    const [ingA, ingB] = POTION_RECIPES[activeContract.potionId];
    const countA = Math.min(1, hud.ingredients[ingA] ?? 0);
    const countB = Math.min(1, hud.ingredients[ingB] ?? 0);
    return {
      state: 1,
      contractLine,
      stepLine: isNight
        ? `Caldeirão: ${activeContract.potionName} (${countA}/1x ${INGREDIENT_NAMES[ingA]}, ${countB}/1x ${INGREDIENT_NAMES[ingB]})`
        : `Aguarda o anoitecer · Caldeirão: ${activeContract.potionName} (${countA}/1x ${INGREDIENT_NAMES[ingA]}, ${countB}/1x ${INGREDIENT_NAMES[ingB]})`,
    };
  }

  const completedOrders = hud.deliveries.filter((d) => d.delivered);
  if (completedOrders.length > 0) {
    const lastCompleted = completedOrders[completedOrders.length - 1];
    return {
      state: 4,
      contractLine: `Contrato #${lastCompleted.orderNumber}: ${lastCompleted.potionName} (Entregue)`,
      stepLine: 'Volte para a cabana e descanse até amanhã.',
    };
  }

  return {
    state: 0,
    contractLine: 'Contrato: Nenhum ativo',
    stepLine: isNight
      ? 'Selecione um pedido no mural.'
      : 'Dia: colete e prepare suprimentos (pedidos ao anoitecer).',
  };
}

export interface CraftResult {
  kind: 'order_potion' | 'lantern_oil' | 'field_tonic';
  title: string;
  description: string;
  potionId?: PotionId;
  oilGain?: number;
  oilFlaskGain?: number;
  healthPotionGain?: number;
}

export function createEmptyIngredients(): IngredientInventory {
  return {
    flor_orvalho: 0,
    cogumelo_vidro: 0,
    folha_cinza: 0,
    oleo_luminoso: 0,
    resina: 0,
    esporo_dourado: 0,
    lagrima_espelho: 0,
    seiva_salgueiro: 0,
  };
}

export function createEmptySeeds(): PlantSeedInventory {
  return {
    flor_orvalho: 0,
    cogumelo_vidro: 0,
    folha_cinza: 0,
  };
}

export function createEmptyPotions(): PotionInventory {
  return {
    elixir_orvalho: 0,
    tonico_nevoa: 0,
    essencia_cinzas: 0,
  };
}

export function storePotionInShelf(
  potionId: PotionId,
  craftedPotions: PotionInventory,
  shelfPotions: PotionInventory
): {
  ok: boolean;
  craftedPotions: PotionInventory;
  shelfPotions: PotionInventory;
  message: string;
} {
  if ((craftedPotions[potionId] ?? 0) <= 0) {
    return {
      ok: false,
      craftedPotions,
      shelfPotions,
      message: `Você não tem ${POTION_NAMES[potionId]} na mochila para guardar.`,
    };
  }
  return {
    ok: true,
    craftedPotions: {
      ...craftedPotions,
      [potionId]: craftedPotions[potionId] - 1,
    },
    shelfPotions: {
      ...shelfPotions,
      [potionId]: shelfPotions[potionId] + 1,
    },
    message: `${POTION_NAMES[potionId]} guardada na Estante da Cabana.`,
  };
}

export function takePotionFromShelfInventory(
  potionId: PotionId,
  craftedPotions: PotionInventory,
  shelfPotions: PotionInventory
): {
  ok: boolean;
  craftedPotions: PotionInventory;
  shelfPotions: PotionInventory;
  message: string;
} {
  if ((shelfPotions[potionId] ?? 0) <= 0) {
    return {
      ok: false,
      craftedPotions,
      shelfPotions,
      message: `Não há ${POTION_NAMES[potionId]} guardada na Estante.`,
    };
  }
  return {
    ok: true,
    craftedPotions: {
      ...craftedPotions,
      [potionId]: craftedPotions[potionId] + 1,
    },
    shelfPotions: {
      ...shelfPotions,
      [potionId]: shelfPotions[potionId] - 1,
    },
    message: `${POTION_NAMES[potionId]} retirada para sua mochila.`,
  };
}

export const SHELF_SLOT_COUNT = 15;

export function createEmptyShelfSlots(): (PotionId | null)[] {
  return Array.from({ length: SHELF_SLOT_COUNT }, () => null);
}

export function countShelfPotions(slots: (PotionId | null)[]): PotionInventory {
  const counts = createEmptyPotions();
  for (const item of slots) {
    if (item) {
      counts[item] += 1;
    }
  }
  return counts;
}

export function findFirstEmptyShelfSlot(slots: (PotionId | null)[]): number {
  return slots.findIndex((s) => s === null);
}

export function placePotionInShelfSlot(
  slotIndex: number,
  potionId: PotionId,
  craftedPotions: PotionInventory,
  shelfSlots: (PotionId | null)[]
): {
  ok: boolean;
  craftedPotions: PotionInventory;
  shelfSlots: (PotionId | null)[];
  message: string;
} {
  if (slotIndex < 0 || slotIndex >= shelfSlots.length) {
    return {
      ok: false,
      craftedPotions,
      shelfSlots,
      message: 'Espaço inválido na estante.',
    };
  }
  if (shelfSlots[slotIndex] !== null) {
    return {
      ok: false,
      craftedPotions,
      shelfSlots,
      message: 'Este espaço na estante já está ocupado.',
    };
  }
  if ((craftedPotions[potionId] ?? 0) <= 0) {
    return {
      ok: false,
      craftedPotions,
      shelfSlots,
      message: `Você não tem ${POTION_NAMES[potionId]} na mochila para guardar.`,
    };
  }
  const nextSlots = [...shelfSlots];
  nextSlots[slotIndex] = potionId;
  return {
    ok: true,
    craftedPotions: {
      ...craftedPotions,
      [potionId]: craftedPotions[potionId] - 1,
    },
    shelfSlots: nextSlots,
    message: `${POTION_NAMES[potionId]} guardada na estante.`,
  };
}

export function takePotionFromShelfSlot(
  slotIndex: number,
  craftedPotions: PotionInventory,
  shelfSlots: (PotionId | null)[]
): {
  ok: boolean;
  potionId: PotionId | null;
  craftedPotions: PotionInventory;
  shelfSlots: (PotionId | null)[];
  message: string;
} {
  if (slotIndex < 0 || slotIndex >= shelfSlots.length) {
    return {
      ok: false,
      potionId: null,
      craftedPotions,
      shelfSlots,
      message: 'Espaço inválido na estante.',
    };
  }
  const potionId = shelfSlots[slotIndex];
  if (!potionId) {
    return {
      ok: false,
      potionId: null,
      craftedPotions,
      shelfSlots,
      message: 'Espaço vazio na estante.',
    };
  }
  const nextSlots = [...shelfSlots];
  nextSlots[slotIndex] = null;
  return {
    ok: true,
    potionId,
    craftedPotions: {
      ...craftedPotions,
      [potionId]: craftedPotions[potionId] + 1,
    },
    shelfSlots: nextSlots,
    message: `${POTION_NAMES[potionId]} pega da estante.`,
  };
}

export function createEmptyPackedBoxes(): PackedBoxInventory {
  return {
    mushroom_skylight: 0,
    mirror_bridge: 0,
    willow_root: 0,
  };
}

export function getPackedBoxLabel(townName: string): string {
  return `Caixa Embalada [${townName}]`;
}

export function selectOrderContract(
  orderId: string,
  activeContractOrderId: string | null,
  deliveries: DeliveryOrder[],
  packedBoxes: PackedBoxInventory,
  droppedBoxTownId: TownId | null = null,
  isNight = true
): {
  ok: boolean;
  activeContractOrderId: string | null;
  message: string;
} {
  if (!isNight) {
    return {
      ok: false,
      activeContractOrderId,
      message: 'Nenhum pedido disponível durante o dia. Volte ao anoitecer.',
    };
  }

  const target = deliveries.find((d) => d.id === orderId);
  if (!target) {
    return {
      ok: false,
      activeContractOrderId,
      message: 'Pedido não encontrado no Mural.',
    };
  }
  if (target.delivered) {
    return {
      ok: false,
      activeContractOrderId,
      message: 'Esta entrega já foi concluída hoje!',
    };
  }

  const currentActive = activeContractOrderId
    ? deliveries.find((d) => d.id === activeContractOrderId && !d.delivered) ?? null
    : null;
  const hasPackedOrDroppedBox =
    droppedBoxTownId !== null || (Object.values(packedBoxes) as number[]).some((n) => n > 0);

  if (currentActive && currentActive.id !== target.id) {
    return {
      ok: false,
      activeContractOrderId: currentActive.id,
      message: 'Conclua ou embale sua entrega atual primeiro.',
    };
  }
  if (!currentActive && hasPackedOrDroppedBox) {
    return {
      ok: false,
      activeContractOrderId: null,
      message: 'Conclua ou embale sua entrega atual primeiro.',
    };
  }

  if (currentActive && currentActive.id === target.id) {
    return {
      ok: true,
      activeContractOrderId: target.id,
      message: `Contrato ativo: Entrega #${target.orderNumber} (${target.townName}).`,
    };
  }

  return {
    ok: true,
    activeContractOrderId: target.id,
    message: `Contrato aceito: ${target.potionName} para ${target.townName}!`,
  };
}

export function abandonActiveOrder(
  activeContractOrderId: string | null,
  deliveries: DeliveryOrder[],
  craftedPotions: PotionInventory,
  packedBoxes: PackedBoxInventory,
  droppedBoxTownId: TownId | null = null
): {
  ok: boolean;
  activeContractOrderId: null;
  craftedPotions: PotionInventory;
  packedBoxes: PackedBoxInventory;
  droppedBoxTownId: TownId | null;
  refundedPotion: boolean;
  message: string;
} {
  const active = activeContractOrderId
    ? deliveries.find((d) => d.id === activeContractOrderId && !d.delivered) ?? null
    : null;

  if (!active) {
    return {
      ok: false,
      activeContractOrderId: null,
      craftedPotions,
      packedBoxes,
      droppedBoxTownId,
      refundedPotion: false,
      message: 'Nenhum contrato ativo para cancelar.',
    };
  }

  const boxCount = packedBoxes[active.townId] ?? 0;
  const nextBoxes: PackedBoxInventory =
    boxCount > 0 ? { ...packedBoxes, [active.townId]: 0 } : { ...packedBoxes };
  const nextPotions: PotionInventory =
    boxCount > 0
      ? {
          ...craftedPotions,
          [active.potionId]: craftedPotions[active.potionId] + boxCount,
        }
      : { ...craftedPotions };
  const nextDropped = droppedBoxTownId === active.townId ? null : droppedBoxTownId;

  return {
    ok: true,
    activeContractOrderId: null,
    craftedPotions: nextPotions,
    packedBoxes: nextBoxes,
    droppedBoxTownId: nextDropped,
    refundedPotion: boxCount > 0,
    message:
      boxCount > 0
        ? `Você desistiu do Pedido #${active.orderNumber}. A poção retornou solta para sua bolsa.`
        : `Você desistiu do Pedido #${active.orderNumber}.`,
  };
}

export function createOrdersPreservingActiveContract(
  day: number,
  completedDeliveriesCount: number,
  previousDeliveries: DeliveryOrder[],
  activeContractOrderId: string | null
): {
  deliveries: DeliveryOrder[];
  activeContractOrderId: string | null;
} {
  const preserved = activeContractOrderId
    ? previousDeliveries.find((d) => d.id === activeContractOrderId && !d.delivered) ?? null
    : null;
  const fresh = createOrdersForDay(day, completedDeliveriesCount + 1);

  if (!preserved) {
    return {
      deliveries: fresh,
      activeContractOrderId: null,
    };
  }

  let nextOrderNum = completedDeliveriesCount + 1;
  const deliveries = fresh.map((order) => {
    if (order.townId === preserved.townId) {
      return { ...preserved };
    }
    while (nextOrderNum === preserved.orderNumber) {
      nextOrderNum += 1;
    }
    const assigned = {
      ...order,
      orderNumber: nextOrderNum,
    };
    nextOrderNum += 1;
    return assigned;
  });

  return {
    deliveries,
    activeContractOrderId: preserved.id,
  };
}

export function packPotionIntoBox(
  order: DeliveryOrder,
  craftedPotions: PotionInventory,
  packedBoxes: PackedBoxInventory,
  activeContractOrderId?: string | null
): {
  ok: boolean;
  craftedPotions: PotionInventory;
  packedBoxes: PackedBoxInventory;
  message: string;
} {
  if (activeContractOrderId !== undefined) {
    if (!activeContractOrderId) {
      return {
        ok: false,
        craftedPotions,
        packedBoxes,
        message: 'Escolha primeiro 1 pedido ativo no Mural de Pedidos.',
      };
    }
    if (order.id !== activeContractOrderId) {
      return {
        ok: false,
        craftedPotions,
        packedBoxes,
        message: 'Apenas a poção do pedido selecionado no Mural pode ser embalada para esta viagem.',
      };
    }
    if ((Object.values(packedBoxes) as number[]).some((n) => n > 0)) {
      return {
        ok: false,
        craftedPotions,
        packedBoxes,
        message: 'Conclua ou embale sua entrega atual primeiro.',
      };
    }
  }
  if (craftedPotions[order.potionId] <= 0) {
    return {
      ok: false,
      craftedPotions,
      packedBoxes,
      message: `Falta preparar ${order.potionName} solta no Caldeirão antes de embalar.`,
    };
  }
  const nextPotions: PotionInventory = {
    ...craftedPotions,
    [order.potionId]: craftedPotions[order.potionId] - 1,
  };
  const nextBoxes: PackedBoxInventory = {
    ...packedBoxes,
    [order.townId]: packedBoxes[order.townId] + 1,
  };
  return {
    ok: true,
    craftedPotions: nextPotions,
    packedBoxes: nextBoxes,
    message: `${getPackedBoxLabel(order.townName)} lacrada com palha, barbante e cera!`,
  };
}

export function previewCraft(a: IngredientId, b: IngredientId): CraftResult {
  const pair = [a, b].sort().join('+');
  const has = (id: IngredientId) => a === id || b === id;
  const hasPlant = has('flor_orvalho') || has('cogumelo_vidro') || has('folha_cinza');

  if (pair === 'cogumelo_vidro+flor_orvalho') {
    return {
      kind: 'order_potion',
      potionId: 'elixir_orvalho',
      title: 'Elixir de Orvalho (Solto)',
      description: 'Encomenda da Clarabóia dos Cogumelos — embale antes de entregar',
    };
  }
  if (pair === 'cogumelo_vidro+folha_cinza') {
    return {
      kind: 'order_potion',
      potionId: 'tonico_nevoa',
      title: 'Tônico de Névoa (Solto)',
      description: "Encomenda de Ponte do Espelho d'Água — embale antes de entregar",
    };
  }
  if (pair === 'flor_orvalho+folha_cinza') {
    return {
      kind: 'order_potion',
      potionId: 'essencia_cinzas',
      title: 'Essência de Cinzas (Solta)',
      description: 'Encomenda da Raiz Oca do Salgueiro — embale antes de entregar',
    };
  }
  if (has('esporo_dourado') && hasPlant) {
    return {
      kind: 'order_potion',
      potionId: 'elixir_orvalho',
      title: 'Elixir de Orvalho (Raro)',
      description: 'Catalisado com Esporo Dourado — pronto para embalar ou guardar',
    };
  }
  if (has('lagrima_espelho') && hasPlant) {
    return {
      kind: 'order_potion',
      potionId: 'tonico_nevoa',
      title: 'Tônico de Névoa (Raro)',
      description: 'Catalisado com Lágrima do Espelho — pronto para embalar ou guardar',
    };
  }
  if (has('seiva_salgueiro') && hasPlant) {
    return {
      kind: 'order_potion',
      potionId: 'essencia_cinzas',
      title: 'Essência de Cinzas (Rara)',
      description: 'Catalisado com Seiva de Salgueiro — pronto para embalar ou guardar',
    };
  }
  if (pair === 'oleo_luminoso+resina') {
    return {
      kind: 'lantern_oil',
      oilGain: 30,
      oilFlaskGain: 2,
      title: 'Frascos de Óleo Solar',
      description: '+2 frascos de óleo [R] e +30% no lampião',
    };
  }
  if (has('esporo_dourado') || has('lagrima_espelho') || has('seiva_salgueiro')) {
    return {
      kind: 'field_tonic',
      oilGain: 45,
      healthPotionGain: 2,
      title: 'Elixir Concentrado da Cidade',
      description: '+2 frascos de cura [Q] e +45% de óleo no lampião',
    };
  }
  if (a === 'oleo_luminoso' || b === 'oleo_luminoso') {
    return {
      kind: 'lantern_oil',
      oilGain: 20,
      oilFlaskGain: 1,
      title: 'Frasco de Óleo Luminoso',
      description: '+1 frasco de óleo [R] e +20% no lampião',
    };
  }
  if (a === 'resina' || b === 'resina') {
    return {
      kind: 'field_tonic',
      healthPotionGain: 1,
      title: 'Poção de Viagem',
      description: '+1 frasco de cura [Q] na mochila',
    };
  }

  return {
    kind: 'field_tonic',
    oilGain: 20,
    healthPotionGain: 1,
    title: 'Extrato Puro de Ervas',
    description: '+1 frasco de cura [Q] e +20% óleo',
  };
}

export const MAX_CAULDRON_INGREDIENTS = 3;

export const INGREDIENT_BREW_HEX: Record<IngredientId, number> = {
  flor_orvalho: 0x42b8e8,
  cogumelo_vidro: 0x9c5ee8,
  folha_cinza: 0x6ab88a,
  oleo_luminoso: 0xf09d30,
  resina: 0x5eb848,
  esporo_dourado: 0xf5cc42,
  lagrima_espelho: 0x68c4ff,
  seiva_salgueiro: 0xd97336,
};

export interface CauldronMixEvaluation {
  state: 'empty' | 'brewing' | 'ready' | 'spoiled';
  ingredients: IngredientId[];
  craftResult: CraftResult | null;
  brewHex: number;
  emissiveHex: number;
  bonusExtraBottle: boolean;
  statusLabel: string;
}

function blendRgbHex(colors: number[]): number {
  if (colors.length === 0) return 0x3b2c22;
  let r = 0;
  let g = 0;
  let b = 0;
  for (const hex of colors) {
    r += (hex >> 16) & 0xff;
    g += (hex >> 8) & 0xff;
    b += hex & 0xff;
  }
  const n = colors.length;
  return (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(b / n);
}

function scaleHexColor(hex: number, factor: number): number {
  const r = Math.min(255, Math.max(0, Math.round(((hex >> 16) & 0xff) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((hex >> 8) & 0xff) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((hex & 0xff) * factor)));
  return (r << 16) | (g << 8) | b;
}

function getReadyBrewColors(res: CraftResult): { brewHex: number; emissiveHex: number } {
  if (res.kind === 'order_potion') {
    if (res.potionId === 'elixir_orvalho') {
      return { brewHex: 0x4ee0ff, emissiveHex: 0x1e8ec4 };
    }
    if (res.potionId === 'tonico_nevoa') {
      return { brewHex: 0xb97cff, emissiveHex: 0x6c35bd };
    }
    return { brewHex: 0x56d9a6, emissiveHex: 0x1e805c };
  }
  if (res.kind === 'lantern_oil') {
    return { brewHex: 0xffb347, emissiveHex: 0xc26510 };
  }
  return { brewHex: 0xff5263, emissiveHex: 0xa31a29 };
}

function resolveStrictTwoIngredientCraft(a: IngredientId, b: IngredientId): CraftResult | null {
  if (a === b) return null;
  const pair = [a, b].sort().join('+');
  const has = (id: IngredientId) => a === id || b === id;
  const hasPlant = has('flor_orvalho') || has('cogumelo_vidro') || has('folha_cinza');

  if (pair === 'cogumelo_vidro+flor_orvalho') {
    return previewCraft(a, b);
  }
  if (pair === 'cogumelo_vidro+folha_cinza') {
    return previewCraft(a, b);
  }
  if (pair === 'flor_orvalho+folha_cinza') {
    return previewCraft(a, b);
  }
  if (
    (has('esporo_dourado') && hasPlant) ||
    (has('lagrima_espelho') && hasPlant) ||
    (has('seiva_salgueiro') && hasPlant)
  ) {
    return previewCraft(a, b);
  }
  if (pair === 'oleo_luminoso+resina') {
    return previewCraft(a, b);
  }
  if (has('oleo_luminoso') && hasPlant) {
    return previewCraft(a, b);
  }
  if (has('resina') && hasPlant) {
    return previewCraft(a, b);
  }
  return null;
}

export function evaluateCauldronMix(items: IngredientId[]): CauldronMixEvaluation {
  const list = items.slice(0, MAX_CAULDRON_INGREDIENTS);
  if (list.length === 0) {
    return {
      state: 'empty',
      ingredients: [],
      craftResult: null,
      brewHex: 0x3b2c22,
      emissiveHex: 0x140d09,
      bonusExtraBottle: false,
      statusLabel: 'Caldeirão Vazio',
    };
  }

  if (list.length === 1) {
    const c = INGREDIENT_BREW_HEX[list[0]];
    return {
      state: 'brewing',
      ingredients: list,
      craftResult: null,
      brewHex: c,
      emissiveHex: scaleHexColor(c, 0.42),
      bonusExtraBottle: false,
      statusLabel: `Mistura (${list.length}/3) — adicione outro ingrediente`,
    };
  }

  if (list.length === 2) {
    const strict = resolveStrictTwoIngredientCraft(list[0], list[1]);
    if (strict) {
      const { brewHex, emissiveHex } = getReadyBrewColors(strict);
      return {
        state: 'ready',
        ingredients: list,
        craftResult: strict,
        brewHex,
        emissiveHex,
        bonusExtraBottle: false,
        statusLabel: `${strict.title} pronta!`,
      };
    }
    const blended = blendRgbHex(list.map((id) => INGREDIENT_BREW_HEX[id]));
    return {
      state: 'brewing',
      ingredients: list,
      craftResult: null,
      brewHex: blended,
      emissiveHex: scaleHexColor(blended, 0.35),
      bonusExtraBottle: false,
      statusLabel: 'Mistura incompleta (2/3) — adicione outro ou esvazie [F]',
    };
  }

  // 3 ingredients: check valid base pair + compatible catalyst/booster or oil amplification
  const [i0, i1, i2] = list;
  const triples: Array<[IngredientId, IngredientId, IngredientId]> = [
    [i0, i1, i2],
    [i0, i2, i1],
    [i1, i2, i0],
  ];

  for (const [a, b, extra] of triples) {
    const base = resolveStrictTwoIngredientCraft(a, b);
    if (!base) continue;

    if (base.kind === 'order_potion' && base.potionId) {
      const [reqA, reqB] = POTION_RECIPES[base.potionId];
      const matchingRare: Record<PotionId, IngredientId> = {
        elixir_orvalho: 'esporo_dourado',
        tonico_nevoa: 'lagrima_espelho',
        essencia_cinzas: 'seiva_salgueiro',
      };
      if (extra === matchingRare[base.potionId]) {
        const { brewHex, emissiveHex } = getReadyBrewColors(base);
        return {
          state: 'ready',
          ingredients: list,
          craftResult: {
            ...base,
            title: `${POTION_NAMES[base.potionId]} (Catalisada)`,
          },
          brewHex,
          emissiveHex,
          bonusExtraBottle: true,
          statusLabel: `${POTION_NAMES[base.potionId]} catalisada (+1 frasco bônus)!`,
        };
      }
      // Duplicate of one of the exact base plants (e.g. player accidentally dropped same plant twice then fixed on 3rd)
      if ((a === reqA && b === reqB && (extra === reqA || extra === reqB)) || (a === reqB && b === reqA && (extra === reqA || extra === reqB))) {
        const { brewHex, emissiveHex } = getReadyBrewColors(base);
        return {
          state: 'ready',
          ingredients: list,
          craftResult: base,
          brewHex,
          emissiveHex,
          bonusExtraBottle: false,
          statusLabel: `${base.title} pronta!`,
        };
      }
    }

    if (base.kind === 'lantern_oil' && (extra === 'oleo_luminoso' || extra === 'resina')) {
      const boosted: CraftResult = {
        ...base,
        oilGain: (base.oilGain ?? 20) + 15,
        oilFlaskGain: Math.min(2, (base.oilFlaskGain ?? 1) + 1),
        title: 'Óleo Solar Concentrado',
      };
      const { brewHex, emissiveHex } = getReadyBrewColors(boosted);
      return {
        state: 'ready',
        ingredients: list,
        craftResult: boosted,
        brewHex,
        emissiveHex,
        bonusExtraBottle: false,
        statusLabel: 'Óleo Solar Concentrado pronto!',
      };
    }

    if (base.kind === 'field_tonic' && extra === 'resina') {
      const boosted: CraftResult = {
        ...base,
        healthPotionGain: (base.healthPotionGain ?? 1) + 1,
        title: 'Poção de Cura Concentrada',
      };
      const { brewHex, emissiveHex } = getReadyBrewColors(boosted);
      return {
        state: 'ready',
        ingredients: list,
        craftResult: boosted,
        brewHex,
        emissiveHex,
        bonusExtraBottle: false,
        statusLabel: 'Poção de Cura Concentrada pronta!',
      };
    }
  }

  // Incompatible 3-ingredient mixture spoils into murky sludge requiring [F] empty
  return {
    state: 'spoiled',
    ingredients: list,
    craftResult: null,
    brewHex: 0x4d3c2d,
    emissiveHex: 0x17110b,
    bonusExtraBottle: false,
    statusLabel: 'Mistura estragada — [F] Esvaziar Caldeirão',
  };
}

export const TOWN_A = { x: -340, z: 360 };
export const TOWN_B = { x: 355, z: 375 };
export const TOWN_C = { x: 12, z: 485 };

export const TOWN_NAMES: Record<TownId, string> = {
  mushroom_skylight: 'Clarabóia dos Cogumelos',
  mirror_bridge: "Ponte do Espelho d'Água",
  willow_root: 'Raiz Oca do Salgueiro',
};

const RECIPIENTS_A = ['Boticária Elara', 'Esporólogo Milo', 'Guardião Ivo'];
const RECIPIENTS_B = ['Faroleiro Orin', 'Barqueira Selene', 'Vidraceiro Bram'];
const RECIPIENTS_C = ['Tecelã Nori', 'Escultor Tarek', 'Vigia Lira'];
const TAG_POOL: OrderTag[] = ['frasco frágil', 'entrega urgente', 'receita pura', 'selo noturno'];

export function createOrdersForDay(day: number, startingOrderNumber?: number): DeliveryOrder[] {
  const idx = Math.max(0, day - 1);
  const baseOrder = startingOrderNumber ?? idx * 3 + 1;
  return [
    {
      id: 'order-moss',
      orderNumber: baseOrder,
      townId: 'mushroom_skylight',
      townName: TOWN_NAMES.mushroom_skylight,
      recipient: RECIPIENTS_A[idx % RECIPIENTS_A.length],
      potionId: 'elixir_orvalho',
      potionName: POTION_NAMES.elixir_orvalho,
      recipeLabel: 'Flor-de-Orvalho + Cogumelo Vidro',
      tag: TAG_POOL[idx % TAG_POOL.length],
      x: TOWN_A.x,
      z: TOWN_A.z - 1.5,
      delivered: false,
    },
    {
      id: 'order-violet',
      orderNumber: baseOrder + 1,
      townId: 'mirror_bridge',
      townName: TOWN_NAMES.mirror_bridge,
      recipient: RECIPIENTS_B[idx % RECIPIENTS_B.length],
      potionId: 'tonico_nevoa',
      potionName: POTION_NAMES.tonico_nevoa,
      recipeLabel: 'Cogumelo Vidro + Folha de Cinza',
      tag: TAG_POOL[(idx + 1) % TAG_POOL.length],
      x: TOWN_B.x,
      z: TOWN_B.z - 1.5,
      delivered: false,
    },
    {
      id: 'order-ash',
      orderNumber: baseOrder + 2,
      townId: 'willow_root',
      townName: TOWN_NAMES.willow_root,
      recipient: RECIPIENTS_C[idx % RECIPIENTS_C.length],
      potionId: 'essencia_cinzas',
      potionName: POTION_NAMES.essencia_cinzas,
      recipeLabel: 'Flor-de-Orvalho + Folha de Cinza',
      tag: TAG_POOL[(idx + 2) % TAG_POOL.length],
      x: TOWN_C.x,
      z: TOWN_C.z - 1.5,
      delivered: false,
    },
  ];
}

export const HEAL_ANIM_DURATION = 0.88;
export const HEAL_POTION_AMOUNT = 40;

export function canStartHealPotion(
  potionsCarried: number,
  health: number,
  maxHealth: number,
  healAnimTimer: number
): { ok: boolean; reason: 'active' | 'empty' | 'full' | 'ok' } {
  if (healAnimTimer > 0) {
    return { ok: false, reason: 'active' };
  }
  if (potionsCarried <= 0) {
    return { ok: false, reason: 'empty' };
  }
  if (health >= maxHealth) {
    return { ok: false, reason: 'full' };
  }
  return { ok: true, reason: 'ok' };
}

export function stepHealingPotionAnim(
  healAnimTimer: number,
  dt: number,
  potionsCarried: number,
  health: number,
  maxHealth: number
): {
  nextTimer: number;
  completed: boolean;
  nextPotions: number;
  nextHealth: number;
} {
  if (healAnimTimer <= 0) {
    return {
      nextTimer: 0,
      completed: false,
      nextPotions: potionsCarried,
      nextHealth: health,
    };
  }
  const nextTimer = Math.max(0, healAnimTimer - Math.max(0, dt));
  if (nextTimer <= 0) {
    return {
      nextTimer: 0,
      completed: true,
      nextPotions: Math.max(0, potionsCarried - 1),
      nextHealth: Math.min(maxHealth, health + HEAL_POTION_AMOUNT),
    };
  }
  return {
    nextTimer,
    completed: false,
    nextPotions: potionsCarried,
    nextHealth: health,
  };
}

