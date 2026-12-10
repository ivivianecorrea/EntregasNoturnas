import type { DifficultyId } from './types';

export interface DifficultyProfile {
  id: DifficultyId;
  label: string;
  cycleSpeedMult: number;
  monsterSpeedMult: number;
  monsterReactionMult: number;
  monsterDamageMult: number;
  monsterEncounterAggro: number;
  cycleSummary: string;
  monsterSummary: string;
}

export const DIFFICULTY_ORDER: DifficultyId[] = ['easy', 'normal', 'hard'];

export const DIFFICULTY_PROFILES: Record<DifficultyId, DifficultyProfile> = {
  easy: {
    id: 'easy',
    label: 'Tranquilo',
    cycleSpeedMult: 0.72,
    monsterSpeedMult: 0.78,
    monsterReactionMult: 1.32,
    monsterDamageMult: 0.7,
    monsterEncounterAggro: 0.65,
    cycleSummary: 'Ciclo dia/noite 0.72x (mais lento)',
    monsterSummary: 'Monstros menos agressivos',
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    cycleSpeedMult: 1.0,
    monsterSpeedMult: 1.0,
    monsterReactionMult: 1.0,
    monsterDamageMult: 1.0,
    monsterEncounterAggro: 1.0,
    cycleSummary: 'Ciclo dia/noite 1.0x (padrão)',
    monsterSummary: 'Agressividade padrão',
  },
  hard: {
    id: 'hard',
    label: 'Difícil',
    cycleSpeedMult: 1.4,
    monsterSpeedMult: 1.24,
    monsterReactionMult: 0.76,
    monsterDamageMult: 1.35,
    monsterEncounterAggro: 1.4,
    cycleSummary: 'Ciclo dia/noite 1.4x (mais rápido)',
    monsterSummary: 'Monstros muito agressivos',
  },
};

export function isValidDifficultyId(value: string | null | undefined): value is DifficultyId {
  return value === 'easy' || value === 'normal' || value === 'hard';
}
