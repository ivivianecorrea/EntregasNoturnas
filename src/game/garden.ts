import { INGREDIENT_NAMES } from './alchemy';
import type { GardenBedStatus, PlantIngredientId } from './types';

export const GARDEN_DRY_GROWTH_DAYS = 3;
export const GARDEN_WATERED_GROWTH_DAYS = 2;
export const GARDEN_GROWTH_NIGHTS = GARDEN_WATERED_GROWTH_DAYS;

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
    message: `Colheu +2x ${INGREDIENT_NAMES[harvestedId]}! Busque mudas na floresta para replantar e regue para crescer em 2 dias.`,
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
  bed.nightsRemaining = GARDEN_DRY_GROWTH_DAYS;
  return {
    ok: true,
    message: `Muda de ${INGREDIENT_NAMES[seedId]} plantada! Leva ${GARDEN_DRY_GROWTH_DAYS} dias sem regar — regue com o Regador para reduzir para ${GARDEN_WATERED_GROWTH_DAYS} dias.`,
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
          ? 'Este canteiro já está regado e crescendo mais rápido.'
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
  bed.nightsRemaining = Math.max(1, bed.nightsRemaining - 1);
  return {
    ok: true,
    message: `Canteiro regado! ${INGREDIENT_NAMES[bed.ingredientId]} crescerá em ${bed.nightsRemaining} ${bed.nightsRemaining === 1 ? 'dia' : 'dias'} (2 dias no total).`,
  };
}

export function advanceGardenBedNight(bed: GardenBedStatus): boolean {
  if ((bed.stage !== 'planted_dry' && bed.stage !== 'growing') || !bed.ingredientId) {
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
    message: 'Regador guardado na bolsa! Regar os canteiros reduz o crescimento de 3 para 2 dias.',
  };
}

