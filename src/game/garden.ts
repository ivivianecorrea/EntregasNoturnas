import { INGREDIENT_NAMES } from './alchemy';
import type { GardenBedStatus, PlantIngredientId } from './types';

export const GARDEN_GROWTH_NIGHTS = 2;

export function createInitialGardenBeds(): GardenBedStatus[] {
  return [
    {
      id: 'bed-orvalho',
      stage: 'ready',
      ingredientId: 'flor_orvalho',
      watered: false,
      nightsRemaining: 0,
    },
    {
      id: 'bed-vidro',
      stage: 'ready',
      ingredientId: 'cogumelo_vidro',
      watered: false,
      nightsRemaining: 0,
    },
    {
      id: 'bed-cinza',
      stage: 'ready',
      ingredientId: 'folha_cinza',
      watered: false,
      nightsRemaining: 0,
    },
    {
      id: 'bed-livre',
      stage: 'empty',
      ingredientId: null,
      watered: false,
      nightsRemaining: 0,
    },
  ];
}

export function harvestGardenBed(bed: GardenBedStatus): {
  ok: boolean;
  ingredientId: PlantIngredientId | null;
  message: string;
} {
  if (bed.stage !== 'ready' || !bed.ingredientId) {
    return {
      ok: false,
      ingredientId: null,
      message: 'Este canteiro ainda não está maduro para colheita.',
    };
  }
  const harvestedId = bed.ingredientId;
  bed.stage = 'empty';
  bed.ingredientId = null;
  bed.watered = false;
  bed.nightsRemaining = 0;

  return {
    ok: true,
    ingredientId: harvestedId,
    message: `Colheu +2x ${INGREDIENT_NAMES[harvestedId]}! Busque mudas na floresta para replantar e regue com o Regador.`,
  };
}

export function plantSeedInBed(
  bed: GardenBedStatus,
  seedId: PlantIngredientId
): { ok: boolean; message: string } {
  if (bed.stage !== 'empty') {
    return {
      ok: false,
      message: 'O canteiro precisa estar vazio para plantar uma nova muda.',
    };
  }
  bed.stage = 'planted_dry';
  bed.ingredientId = seedId;
  bed.watered = false;
  bed.nightsRemaining = GARDEN_GROWTH_NIGHTS;
  return {
    ok: true,
    message: `Muda de ${INGREDIENT_NAMES[seedId]} plantada! Agora regue com o Regador da porta (2 noites para crescer).`,
  };
}

export function waterGardenBed(
  bed: GardenBedStatus,
  hasWateringCan: boolean
): { ok: boolean; message: string } {
  if (bed.stage !== 'planted_dry' || !bed.ingredientId) {
    return {
      ok: false,
      message:
        bed.stage === 'growing'
          ? 'Este canteiro já está regado e crescendo.'
          : 'Plante uma muda da floresta antes de regar.',
    };
  }
  if (!hasWateringCan) {
    return {
      ok: false,
      message: 'Pegue o Regador ao lado da porta de entrada da cabana antes de regar!',
    };
  }
  bed.watered = true;
  bed.stage = 'growing';
  bed.nightsRemaining = GARDEN_GROWTH_NIGHTS;
  return {
    ok: true,
    message: `Canteiro regado! ${INGREDIENT_NAMES[bed.ingredientId]} crescerá em ${GARDEN_GROWTH_NIGHTS} noites.`,
  };
}

export function advanceGardenBedNight(bed: GardenBedStatus): boolean {
  if (bed.stage !== 'growing' || !bed.watered) {
    return false;
  }
  bed.nightsRemaining = Math.max(0, bed.nightsRemaining - 1);
  if (bed.nightsRemaining <= 0) {
    bed.stage = 'ready';
    bed.watered = false;
    bed.nightsRemaining = 0;
    return true;
  }
  return false;
}

export function interactWateringCanSpot(hasWateringCan: boolean): {
  hasWateringCan: boolean;
  action: 'picked_up' | 'returned';
  message: string;
} {
  if (hasWateringCan) {
    return {
      hasWateringCan: false,
      action: 'returned',
      message: 'Regador devolvido ao suporte na varanda da cabana.',
    };
  }
  return {
    hasWateringCan: true,
    action: 'picked_up',
    message: 'Regador guardado na bolsa! Use-o nos canteiros plantados para regar (2 noites para crescer).',
  };
}

