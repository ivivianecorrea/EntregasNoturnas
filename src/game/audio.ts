import { CABIN_CENTER, PIER_CENTER } from './physics';
import { bridgeDeckHeightAt, distanceToAnyRoad } from './routes';
import { TOWN_METADATA } from './townCatalog';
import {
  isPointInsideShopInterior,
  isPointOnMirrorCityBridge,
  TOWN_HALF_EXTENT,
} from './townLayout';
import type { AudioVolumeSettings } from './types';

export type FootstepSurface = 'wood' | 'grass' | 'stone';
export type AudioCategory = 'sfx' | 'ambience' | 'voices';

export type ItemCollectSoundVariant = 'herb' | 'critter' | 'tool' | 'parcel';
export type PotionConsumeSoundVariant = 'heal' | 'sprint' | 'oil' | 'sound' | 'sweet' | 'tea';

export interface RetroChipNote {
  offset: number;
  duration: number;
  freq: number;
  endFreq?: number;
  wave: OscillatorType;
  volume: number;
}

export function getRetroItemCollectSequence(
  variant: ItemCollectSoundVariant = 'herb'
): RetroChipNote[] {
  switch (variant) {
    case 'critter':
      return [
        { offset: 0, duration: 0.06, freq: 587.33, wave: 'square', volume: 0.06 },
        { offset: 0.055, duration: 0.06, freq: 739.99, wave: 'square', volume: 0.06 },
        { offset: 0.11, duration: 0.06, freq: 880.0, wave: 'square', volume: 0.065 },
        { offset: 0.165, duration: 0.12, freq: 1174.66, wave: 'square', volume: 0.065 },
      ];
    case 'tool':
      return [
        { offset: 0, duration: 0.055, freq: 440.0, wave: 'square', volume: 0.055 },
        { offset: 0.055, duration: 0.095, freq: 659.25, wave: 'square', volume: 0.06 },
      ];
    case 'parcel':
      return [
        { offset: 0, duration: 0.065, freq: 293.66, wave: 'triangle', volume: 0.075 },
        { offset: 0.055, duration: 0.065, freq: 392.0, wave: 'square', volume: 0.055 },
        { offset: 0.115, duration: 0.11, freq: 523.25, wave: 'square', volume: 0.06 },
      ];
    case 'herb':
    default:
      return [
        { offset: 0, duration: 0.05, freq: 523.25, wave: 'square', volume: 0.055 },
        { offset: 0.05, duration: 0.055, freq: 659.25, wave: 'square', volume: 0.06 },
        { offset: 0.1, duration: 0.1, freq: 783.99, wave: 'square', volume: 0.06 },
      ];
  }
}

export function getRetroPotionConsumeSequence(
  variant: PotionConsumeSoundVariant = 'heal'
): RetroChipNote[] {
  switch (variant) {
    case 'sprint':
      return [
        { offset: 0, duration: 0.055, freq: 392.0, wave: 'square', volume: 0.06 },
        { offset: 0.05, duration: 0.055, freq: 523.25, wave: 'square', volume: 0.06 },
        { offset: 0.1, duration: 0.055, freq: 659.25, wave: 'square', volume: 0.065 },
        { offset: 0.15, duration: 0.065, freq: 783.99, wave: 'square', volume: 0.065 },
        { offset: 0.21, duration: 0.14, freq: 1046.5, wave: 'square', volume: 0.07 },
      ];
    case 'oil':
      return [
        { offset: 0, duration: 0.07, freq: 246.94, endFreq: 185.0, wave: 'triangle', volume: 0.075 },
        { offset: 0.08, duration: 0.07, freq: 293.66, endFreq: 220.0, wave: 'triangle', volume: 0.075 },
        { offset: 0.16, duration: 0.09, freq: 440.0, endFreq: 587.33, wave: 'square', volume: 0.055 },
      ];
    case 'sound':
      return [
        { offset: 0, duration: 0.08, freq: 659.25, endFreq: 987.77, wave: 'square', volume: 0.065 },
        { offset: 0.09, duration: 0.11, freq: 987.77, endFreq: 783.99, wave: 'square', volume: 0.05 },
        { offset: 0.21, duration: 0.14, freq: 783.99, endFreq: 523.25, wave: 'square', volume: 0.036 },
      ];
    case 'sweet':
      return [
        { offset: 0, duration: 0.055, freq: 880.0, wave: 'square', volume: 0.05 },
        { offset: 0.055, duration: 0.055, freq: 1174.66, wave: 'square', volume: 0.055 },
        { offset: 0.11, duration: 0.11, freq: 1318.51, wave: 'square', volume: 0.055 },
      ];
    case 'tea':
      return [
        { offset: 0, duration: 0.08, freq: 349.23, endFreq: 440.0, wave: 'triangle', volume: 0.07 },
        { offset: 0.085, duration: 0.08, freq: 440.0, endFreq: 523.25, wave: 'triangle', volume: 0.075 },
        { offset: 0.17, duration: 0.085, freq: 587.33, wave: 'sine', volume: 0.07 },
        { offset: 0.255, duration: 0.15, freq: 698.46, wave: 'triangle', volume: 0.075 },
      ];
    case 'heal':
    default:
      return [
        // 8-bit cork pop + stepped liquid gulps + sparkling heal arpeggio
        { offset: 0.0, duration: 0.055, freq: 330.0, endFreq: 660.0, wave: 'square', volume: 0.055 },
        { offset: 0.18, duration: 0.09, freq: 240.0, endFreq: 340.0, wave: 'triangle', volume: 0.08 },
        { offset: 0.36, duration: 0.09, freq: 270.0, endFreq: 380.0, wave: 'triangle', volume: 0.08 },
        { offset: 0.54, duration: 0.09, freq: 310.0, endFreq: 440.0, wave: 'triangle', volume: 0.08 },
        { offset: 0.72, duration: 0.065, freq: 523.25, wave: 'square', volume: 0.055 },
        { offset: 0.785, duration: 0.065, freq: 659.25, wave: 'square', volume: 0.06 },
        { offset: 0.85, duration: 0.14, freq: 783.99, wave: 'square', volume: 0.065 },
      ];
  }
}

export function getRetroSneezeSequence(): RetroChipNote[] {
  return [
    // Quick 8-bit pre-sneeze inhale + crisp descending "Atchim!" chirp
    { offset: 0.0, duration: 0.055, freq: 290, endFreq: 470, wave: 'triangle', volume: 0.045 },
    { offset: 0.105, duration: 0.045, freq: 880, endFreq: 420, wave: 'square', volume: 0.065 },
    { offset: 0.145, duration: 0.095, freq: 410, endFreq: 160, wave: 'square', volume: 0.06 },
  ];
}

export function getRetroDragonflyBurstSequence(
  kind: 'takeoff' | 'land'
): RetroChipNote[] {
  if (kind === 'takeoff') {
    return [
      { offset: 0, duration: 0.055, freq: 196.0, endFreq: 261.63, wave: 'square', volume: 0.055 },
      { offset: 0.055, duration: 0.055, freq: 261.63, endFreq: 349.23, wave: 'square', volume: 0.06 },
      { offset: 0.11, duration: 0.07, freq: 392.0, endFreq: 523.25, wave: 'square', volume: 0.06 },
      { offset: 0.18, duration: 0.11, freq: 523.25, endFreq: 659.25, wave: 'triangle', volume: 0.07 },
    ];
  }
  return [
    { offset: 0, duration: 0.06, freq: 440.0, endFreq: 330.0, wave: 'square', volume: 0.055 },
    { offset: 0.06, duration: 0.07, freq: 311.13, endFreq: 220.0, wave: 'square', volume: 0.05 },
    { offset: 0.13, duration: 0.09, freq: 164.81, endFreq: 110.0, wave: 'triangle', volume: 0.075 },
  ];
}

export interface NightAmbienceProfile {
  droneGain: number;
  windGain: number;
  cricketBedGain: number;
  nightEventRate: number;
}

export interface DragonflyFlightAudioInput {
  active: boolean;
  mounted: boolean;
  speed3d: number;
  verticalSpeed: number;
  bankAngle: number;
  boostActive: boolean;
  altitude: number;
  dfX: number;
  dfY: number;
  dfZ: number;
  listenerX: number;
  listenerY: number;
  listenerZ: number;
}

export interface DragonflyFlightAudioParams {
  distance: number;
  wingGain: number;
  wingFreqHz: number;
  wingSubFreqHz: number;
  wingFlutterHz: number;
  wingFilterHz: number;
  wingNoiseGain: number;
  flightWindGain: number;
  flightWindFreqHz: number;
  flightWindPan: number;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function detectFootstepSurface(x: number, z: number): FootstepSurface {
  // Cabin interior floor (7.2m x 7.2m) & front porch deck (7.4m x 1.8m at z=4.4)
  if (Math.abs(x - CABIN_CENTER.x) <= 3.65 && z >= CABIN_CENTER.z - 3.65 && z <= CABIN_CENTER.z + 5.3) {
    return 'wood';
  }
  // Wooden pier deck (3.4m x 6.2m at PIER_CENTER)
  if (Math.abs(x - PIER_CENTER.x) <= 1.75 && Math.abs(z - PIER_CENTER.z) <= 3.15) {
    return 'wood';
  }
  // Narrow wooden bridges over forest ravines
  if (bridgeDeckHeightAt(x, z) > -Infinity) {
    return 'wood';
  }
  // Walkable wooden shop interiors inside the 3 towns
  if (isPointInsideShopInterior(x, z)) {
    return 'wood';
  }
  // Canal wooden plank bridges inside Ponte do Espelho d'Água
  if (isPointOnMirrorCityBridge(x, z)) {
    return 'wood';
  }
  // Paved town plazas/streets or cobblestone roads
  for (const t of TOWN_METADATA) {
    if (
      Math.abs(x - t.center.x) <= TOWN_HALF_EXTENT + 1 &&
      Math.abs(z - t.center.z) <= TOWN_HALF_EXTENT + 1
    ) {
      return 'stone';
    }
  }
  if (distanceToAnyRoad(x, z) <= 1.65) {
    return 'stone';
  }
  return 'grass';
}

export function computeNightAmbienceProfile(
  nightFactor: number,
  outdoors: boolean
): NightAmbienceProfile {
  const nf = clamp(nightFactor, 0, 1);
  const outdoorScale = outdoors ? 1.0 : 0.28;
  const cricketFade = clamp((nf - 0.14) / 0.5, 0, 1);
  return {
    droneGain: 0.012 + nf * 0.018,
    windGain: (0.012 + nf * 0.036) * (outdoors ? 1.0 : 0.3),
    cricketBedGain: cricketFade * 0.016 * outdoorScale,
    nightEventRate: nf > 0.18 ? (0.45 + nf * 0.85) * (outdoors ? 1.0 : 0.4) : 0,
  };
}

export function computeDragonflyFlightAudioParams(
  input: DragonflyFlightAudioInput
): DragonflyFlightAudioParams {
  const dx = input.dfX - input.listenerX;
  const dy = input.dfY - input.listenerY;
  const dz = input.dfZ - input.listenerZ;
  const distance = Math.hypot(dx, dy, dz);

  if (!input.active) {
    return {
      distance,
      wingGain: 0,
      wingFreqHz: 108,
      wingSubFreqHz: 216,
      wingFlutterHz: 14,
      wingFilterHz: 380,
      wingNoiseGain: 0,
      flightWindGain: 0,
      flightWindFreqHz: 280,
      flightWindPan: 0,
    };
  }

  if (!input.mounted) {
    // Parked / idling dragonfly near the cabin: gentle positional wing buzz audible within ~28m
    const farFade = distance >= 28 ? 0 : clamp(1 - Math.max(0, distance - 18) / 10, 0, 1);
    return {
      distance,
      wingGain: 0.036 * farFade,
      wingFreqHz: 98,
      wingSubFreqHz: 196,
      wingFlutterHz: 13.5,
      wingFilterHz: 390,
      wingNoiseGain: 0.024 * farFade,
      flightWindGain: 0,
      flightWindFreqHz: 280,
      flightWindPan: 0,
    };
  }

  const speedNorm = clamp(input.speed3d / 20, 0, 1.35);
  const climbEffort = clamp(Math.abs(input.verticalSpeed) / 10, 0, 1);
  const boostFactor = input.boostActive ? 1 : 0;
  const altFactor = clamp(input.altitude / 24, 0, 1);

  const effort = clamp(speedNorm * 0.65 + climbEffort * 0.25 + boostFactor * 0.35, 0, 1.3);

  const wingGain = 0.044 + effort * 0.026;
  const wingFreqHz = 112 + effort * 24;
  const wingSubFreqHz = wingFreqHz * 2;
  const wingFlutterHz = 21 + effort * 11;
  const wingFilterHz = 460 + effort * 340;
  const wingNoiseGain = 0.032 + effort * 0.022;

  // Rushing wind builds with airspeed, altitude, and dive/climb speed
  const flightWindGain = clamp(
    0.007 + speedNorm * 0.075 + altFactor * 0.018 + climbEffort * 0.02 + boostFactor * 0.028,
    0,
    0.135
  );
  const flightWindFreqHz = clamp(290 + speedNorm * 680 + climbEffort * 190 + boostFactor * 220, 260, 1380);
  const flightWindPan = clamp(-input.bankAngle * 2.2, -0.35, 0.35);

  return {
    distance,
    wingGain,
    wingFreqHz,
    wingSubFreqHz,
    wingFlutterHz,
    wingFilterHz,
    wingNoiseGain,
    flightWindGain,
    flightWindFreqHz,
    flightWindPan,
  };
}

export interface DragonflyWingBeatParams {
  intervalSec: number;
  freqHz: number;
  endFreqHz: number;
  durationSec: number;
  volume: number;
  filterHz: number;
}

export function computeDragonflyWingBeatParams(
  speed3d: number,
  verticalSpeed: number,
  boostActive: boolean,
  beatParity = 0
): DragonflyWingBeatParams {
  const speedNorm = clamp(speed3d / 20, 0, 1.35);
  const climbEffort = clamp(Math.abs(verticalSpeed) / 10, 0, 1);
  const effort = clamp(
    speedNorm * 0.65 + climbEffort * 0.25 + (boostActive ? 0.35 : 0),
    0,
    1.25
  );

  const intervalSec = clamp(0.138 - effort * 0.036, 0.092, 0.145);
  const freqHz = 128 + effort * 34 + (beatParity % 2 === 0 ? 0 : 14);
  const endFreqHz = freqHz * 0.68;
  const durationSec = clamp(0.036 - effort * 0.005, 0.028, 0.038);
  const volume = clamp(0.011 + effort * 0.007, 0.01, 0.019);
  const filterHz = clamp(340 + effort * 150, 320, 520);

  return {
    intervalSec,
    freqHz,
    endFreqHz,
    durationSec,
    volume,
    filterHz,
  };
}

export interface Thunder3DAudioInput {
  kind: 'distant' | 'near';
  strikeX: number;
  strikeY: number;
  strikeZ: number;
  listenerX: number;
  listenerY: number;
  listenerZ: number;
  listenerFwdX?: number;
  listenerFwdZ?: number;
  outdoors: boolean;
}

export interface Thunder3DAudioParams {
  distance: number;
  stereoPan: number;
  elevationRatio: number;
  rumblePeakGain: number;
  lowpassStartHz: number;
  lowpassEndHz: number;
  crackGain: number;
  subGain: number;
  echoDelaySec: number;
  echoGain: number;
  strikeSparkGain: number;
}

export function computeThunder3DAudioParams(
  input: Thunder3DAudioInput
): Thunder3DAudioParams {
  const dx = input.strikeX - input.listenerX;
  const dy = input.strikeY - input.listenerY;
  const dz = input.strikeZ - input.listenerZ;
  const distance = Math.max(1, Math.hypot(dx, dy, dz));
  const shelterMult = input.outdoors ? 1.0 : 0.38;

  const fwdX = input.listenerFwdX ?? 0;
  const fwdZ = input.listenerFwdZ ?? -1;
  const fwdLen = Math.hypot(fwdX, fwdZ) || 1;
  const nfX = fwdX / fwdLen;
  const nfZ = fwdZ / fwdLen;
  // Right vector in XZ plane: (-nfZ, nfX) -> matches THREE right-handed world
  const rightX = -nfZ;
  const rightZ = nfX;
  const horizLen = Math.hypot(dx, dz) || 1;
  const stereoPan = clamp((dx * rightX + dz * rightZ) / horizLen, -1, 1);

  const elevationRatio = clamp(dy / distance, -1, 1);

  // Air absorption reduces high frequencies as distance increases (18m..125m)
  const distNorm = clamp((distance - 18) / 105, 0, 1);
  const isNear = input.kind === 'near';

  const rumblePeakGain =
    (isNear ? 0.52 - distNorm * 0.1 : 0.30 - distNorm * 0.08) * shelterMult;
  const lowpassStartHz = isNear
    ? (input.outdoors ? 1480 - distNorm * 420 : 420)
    : (input.outdoors ? 360 - distNorm * 110 : 170);
  const lowpassEndHz = isNear ? 68 : 50;

  const crackGain = isNear
    ? (0.34 - distNorm * 0.09) * shelterMult
    : 0.058 * (1 - distNorm * 0.45) * shelterMult;
  const subGain = isNear ? 0.32 * shelterMult : 0.11 * shelterMult;

  const echoDelaySec = isNear
    ? 0.46 + distNorm * 0.14
    : 0.68 + distNorm * 0.24;
  const echoGain =
    (isNear ? 0.20 : 0.13) * shelterMult;
  const strikeSparkGain = isNear
    ? 0.25 * shelterMult
    : 0.072 * shelterMult;

  return {
    distance,
    stereoPan,
    elevationRatio,
    rumblePeakGain,
    lowpassStartHz,
    lowpassEndHz,
    crackGain,
    subGain,
    echoDelaySec,
    echoGain,
    strikeSparkGain,
  };
}

export interface RainAudioProfile {
  lightFilterHz: number;
  lightGain: number;
  heavyFilterHz: number;
  heavyGain: number;
}

export function computeRainAudioProfile(
  rainIntensity: number,
  outdoors: boolean
): RainAudioProfile {
  const r = clamp(rainIntensity, 0, 1);
  if (r <= 0.01) {
    return {
      lightFilterHz: outdoors ? 360 : 220,
      lightGain: 0,
      heavyFilterHz: outdoors ? 195 : 130,
      heavyGain: 0,
    };
  }
  const shelterMult = outdoors ? 1.0 : 0.42;
  const heavyNorm = clamp((r - 0.32) / 0.68, 0, 1);
  const lightFilterHz = outdoors ? 360 + r * 170 : 220 + r * 80;
  const lightGain = (0.015 + Math.min(1, r * 1.3) * 0.031) * shelterMult;
  const heavyFilterHz = outdoors ? 195 + heavyNorm * 115 : 130 + heavyNorm * 65;
  const heavyGain = heavyNorm * heavyNorm * 0.048 * shelterMult;
  return {
    lightFilterHz,
    lightGain,
    heavyFilterHz,
    heavyGain,
  };
}

export const CABIN_HEARTH_POS = {
  x: CABIN_CENTER.x - 2.62,
  y: 0.48,
  z: CABIN_CENTER.z - 1.82,
};

export interface CabinHearthAudioInput {
  listenerX: number;
  listenerY: number;
  listenerZ: number;
  listenerFwdX?: number;
  listenerFwdZ?: number;
  inCabin: boolean;
  cauldronActive?: boolean;
  nightFactor?: number;
}

export interface CabinHearthAudioProfile {
  distance: number;
  proximity: number;
  stereoPan: number;
  spatialAttenuation: number;
  bedGain: number;
  bedFilterHz: number;
  crackleGainScale: number;
}

export function computeCabinHearthAudioProfile(
  input: CabinHearthAudioInput
): CabinHearthAudioProfile {
  const dx = CABIN_HEARTH_POS.x - input.listenerX;
  const dy = CABIN_HEARTH_POS.y - input.listenerY;
  const dz = CABIN_HEARTH_POS.z - input.listenerZ;
  const distance = Math.max(0.65, Math.hypot(dx, dy, dz));

  const fwdX = input.listenerFwdX ?? 0;
  const fwdZ = input.listenerFwdZ ?? -1;
  const fwdLen = Math.hypot(fwdX, fwdZ) || 1;
  const nfX = fwdX / fwdLen;
  const nfZ = fwdZ / fwdLen;
  const rightX = -nfZ;
  const rightZ = nfX;
  const horizLen = Math.hypot(dx, dz) || 1;
  const stereoPan = clamp((dx * rightX + dz * rightZ) / horizLen, -1, 1);

  if (!input.inCabin) {
    return {
      distance,
      proximity: 0,
      stereoPan,
      spatialAttenuation: 0,
      bedGain: 0,
      bedFilterHz: 220,
      crackleGainScale: 0,
    };
  }

  const proximity = clamp(1 - (distance - 1.15) / 4.2, 0.14, 1);
  const spatialAttenuation = clamp(
    1.15 / (1.15 + 1.45 * Math.max(0, distance - 1.15)),
    0.12,
    1
  );
  const nf = clamp(input.nightFactor ?? 0, 0, 1);
  const brewBoost = input.cauldronActive ? 1.16 : 1.0;

  return {
    distance,
    proximity,
    stereoPan,
    spatialAttenuation,
    bedGain: (0.042 + nf * 0.008) * brewBoost,
    bedFilterHz: 250 + proximity * 215 + (input.cauldronActive ? 45 : 0),
    crackleGainScale: (0.45 + 0.75 * proximity) * brewBoost,
  };
}

export const MASTER_HEADROOM_BOOST = 1.85;

export interface AudioBusGainsInput extends AudioVolumeSettings {
  muted: boolean;
}

export interface AudioBusGains {
  masterGain: number;
  sfxGain: number;
  ambienceGain: number;
  voicesGain: number;
}

export function computeAudioBusGains(input: AudioBusGainsInput): AudioBusGains {
  const masterNorm = clamp(Number.isFinite(input.masterVolume) ? input.masterVolume : 1, 0, 1);
  return {
    masterGain: input.muted ? 0 : masterNorm * MASTER_HEADROOM_BOOST,
    sfxGain: clamp(Number.isFinite(input.sfxVolume) ? input.sfxVolume : 1, 0, 1),
    ambienceGain: clamp(Number.isFinite(input.ambienceVolume) ? input.ambienceVolume : 1, 0, 1),
    voicesGain: clamp(Number.isFinite(input.voicesVolume) ? input.voicesVolume : 1, 0, 1),
  };
}

export type NightForestSoundVariant =
  | 'whisper_distant'
  | 'ghostly_sigh'
  | 'owl_hoot'
  | 'leaf_rustle'
  | 'twig_snap';

export const NIGHT_FOREST_SOUND_VARIANTS: readonly NightForestSoundVariant[] = [
  'whisper_distant',
  'ghostly_sigh',
  'owl_hoot',
  'leaf_rustle',
  'twig_snap',
];

export type DayNatureSoundVariant =
  | 'day_bird_soft'
  | 'day_bird_coo'
  | 'day_cricket'
  | 'day_cicada'
  | 'day_breeze';

export const DAY_NATURE_SOUND_VARIANTS: readonly DayNatureSoundVariant[] = [
  'day_bird_soft',
  'day_bird_coo',
  'day_cricket',
  'day_cicada',
  'day_breeze',
];

export function selectNextAmbientVariant<T extends string>(
  variants: readonly T[],
  lastVariant: T | null,
  randomValue = Math.random()
): T {
  if (variants.length === 0) {
    throw new Error('variants must not be empty');
  }
  if (variants.length === 1) return variants[0];
  const pool = lastVariant ? variants.filter((v) => v !== lastVariant) : variants;
  const r = clamp(Number.isFinite(randomValue) ? randomValue : 0, 0, 0.999999);
  const idx = Math.floor(r * pool.length);
  return pool[idx] ?? pool[0];
}

export interface ScatteredNaturePosition {
  x: number;
  y: number;
  z: number;
  distance: number;
  stereoPan: number;
}

export function computeScatteredNaturePosition(
  listenerX: number,
  listenerY: number,
  listenerZ: number,
  minRadius: number,
  maxRadius: number,
  angleRad: number,
  yOffset: number,
  uRadius = 0.5,
  listenerFwdX = 0,
  listenerFwdZ = -1
): ScatteredNaturePosition {
  const r = minRadius + clamp(uRadius, 0, 1) * Math.max(0, maxRadius - minRadius);
  const dx = Math.cos(angleRad) * r;
  const dz = Math.sin(angleRad) * r;
  const fwdLen = Math.hypot(listenerFwdX, listenerFwdZ) || 1;
  const nfX = listenerFwdX / fwdLen;
  const nfZ = listenerFwdZ / fwdLen;
  const rightX = -nfZ;
  const rightZ = nfX;
  const horizLen = Math.hypot(dx, dz) || 1;
  const stereoPan = clamp((dx * rightX + dz * rightZ) / horizLen, -1, 1);
  return {
    x: listenerX + dx,
    y: listenerY + yOffset,
    z: listenerZ + dz,
    distance: r,
    stereoPan,
  };
}

export function computeDayNatureAudioProfile(
  nightFactor: number,
  outdoors: boolean
): { active: boolean; intervalMinSec: number; intervalMaxSec: number; maxFilterHz: number } {
  const nf = clamp(nightFactor, 0, 1);
  return {
    active: outdoors && nf < 0.45,
    intervalMinSec: 3.0,
    intervalMaxSec: 6.4,
    maxFilterHz: 2500,
  };
}

export class GameAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volumeSettings: AudioVolumeSettings = {
    masterVolume: 1,
    sfxVolume: 1,
    ambienceVolume: 1,
    voicesVolume: 1,
  };
  private masterCompressor: DynamicsCompressorNode | null = null;
  private masterBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private voicesBus: GainNode | null = null;

  private droneGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private windGain: GainNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private windLfo: OscillatorNode | null = null;
  private creakTimer = 4.5;
  private nightAmbientTimer = 2.2;
  private lastNightEventKind: NightForestSoundVariant | null = null;
  private dayNatureTimer = 1.6;
  private lastDayEventKind: DayNatureSoundVariant | null = null;
  private stepParity = 0;

  // Positional dragonfly airy wing-flutter audio nodes (noise-only, no tonal buzzers)
  private wingNoiseSource: AudioBufferSourceNode | null = null;
  private wingNoiseFilter: BiquadFilterNode | null = null;
  private wingNoiseGain: GainNode | null = null;
  private wingFilter: BiquadFilterNode | null = null;
  private wingGain: GainNode | null = null;
  private wingPanner: PannerNode | null = null;
  private wingFallbackStereoPanner: StereoPannerNode | null = null;
  private wingFallbackDistGain: GainNode | null = null;

  // Dynamic flight wind rush audio nodes
  private flightWindSource: AudioBufferSourceNode | null = null;
  private flightWindFilter: BiquadFilterNode | null = null;
  private flightWindSmoothFilter: BiquadFilterNode | null = null;
  private flightWindPanner: StereoPannerNode | null = null;
  private flightWindGain: GainNode | null = null;

  // Dynamic rain ambience nodes (light drizzle patter + heavy downpour roar)
  private rainLightSource: AudioBufferSourceNode | null = null;
  private rainLightFilter: BiquadFilterNode | null = null;
  private rainLightGain: GainNode | null = null;
  private rainHeavySource: AudioBufferSourceNode | null = null;
  private rainHeavyFilter: BiquadFilterNode | null = null;
  private rainHeavyGain: GainNode | null = null;

  // Cozy cabin hearth fire bed + subtle ember crackle timer (positional under cauldron)
  private hearthSource: AudioBufferSourceNode | null = null;
  private hearthFilter: BiquadFilterNode | null = null;
  private hearthGain: GainNode | null = null;
  private hearthPanner: PannerNode | null = null;
  private hearthFallbackDistGain: GainNode | null = null;
  private hearthFallbackStereoPanner: StereoPannerNode | null = null;
  private hearthCrackleTimer = 0.8;
  private forestCampfireCrackleTimer = 0.5;

  // Jumpscare continuous scream + cry audio nodes (stopped strictly when jumpscare hides)
  private jumpscareNodes: Array<{ stop?: () => void; disconnect: () => void }> = [];
  private jumpscareActive = false;

  private lastListenerPos = { x: 0, y: 0, z: 0 };
  private lastListenerFwd = { x: 0, y: 0, z: -1 };
  private nextWingBeatTime = 0;
  private wingBeatParity = 0;

  private ensureBuses(ctx: AudioContext) {
    if (!this.masterBus) {
      const masterBus = ctx.createGain();
      const sfxBus = ctx.createGain();
      const ambienceBus = ctx.createGain();
      const voicesBus = ctx.createGain();

      sfxBus.connect(masterBus);
      ambienceBus.connect(masterBus);
      voicesBus.connect(masterBus);

      if (typeof ctx.createDynamicsCompressor === 'function') {
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -10;
        comp.knee.value = 12;
        comp.ratio.value = 4;
        comp.attack.value = 0.004;
        comp.release.value = 0.14;
        masterBus.connect(comp);
        comp.connect(ctx.destination);
        this.masterCompressor = comp;
      } else {
        masterBus.connect(ctx.destination);
      }

      this.masterBus = masterBus;
      this.sfxBus = sfxBus;
      this.ambienceBus = ambienceBus;
      this.voicesBus = voicesBus;
      this.applyBusGains(ctx);
    }
  }

  private getBus(ctx: AudioContext, category: AudioCategory = 'sfx'): AudioNode {
    this.ensureBuses(ctx);
    if (category === 'ambience' && this.ambienceBus) return this.ambienceBus;
    if (category === 'voices' && this.voicesBus) return this.voicesBus;
    if (this.sfxBus) return this.sfxBus;
    return this.masterBus ?? ctx.destination;
  }

  private applyBusGains(ctx: AudioContext) {
    const gains = computeAudioBusGains({
      muted: this.muted,
      ...this.volumeSettings,
    });
    const now = ctx.currentTime;
    if (this.masterBus) {
      this.masterBus.gain.setTargetAtTime(gains.masterGain, now, 0.04);
    }
    if (this.sfxBus) {
      this.sfxBus.gain.setTargetAtTime(gains.sfxGain, now, 0.04);
    }
    if (this.ambienceBus) {
      this.ambienceBus.gain.setTargetAtTime(gains.ambienceGain, now, 0.05);
    }
    if (this.voicesBus) {
      this.voicesBus.gain.setTargetAtTime(gains.voicesGain, now, 0.04);
    }
  }

  public setVolumeSettings(volumes: AudioVolumeSettings) {
    this.volumeSettings = {
      masterVolume: clamp(volumes.masterVolume, 0, 1),
      sfxVolume: clamp(volumes.sfxVolume, 0, 1),
      ambienceVolume: clamp(volumes.ambienceVolume, 0, 1),
      voicesVolume: clamp(volumes.voicesVolume, 0, 1),
    };
    if (this.ctx) {
      this.applyBusGains(this.ctx);
    }
  }

  public playVolumePreview(target: AudioCategory | 'master') {
    if (this.muted) return;
    if (target === 'voices') {
      this.playTone(587.33, 0.12, 'triangle', 0.075, 'voices');
    } else if (target === 'ambience') {
      this.playTone(329.63, 0.14, 'sine', 0.065, 'ambience');
    } else {
      this.playTone(466.16, 0.1, 'triangle', 0.07, 'sfx');
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ctx) {
      this.applyBusGains(this.ctx);
    }
    const now = this.ctx?.currentTime ?? 0;
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(muted ? 0 : 0.02, now, 0.08);
    }
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(muted ? 0 : 0.015, now, 0.12);
    }
    if (muted) {
      this.stopJumpscareScreamCry();
    }
    if (muted && this.ctx) {
      this.nextWingBeatTime = 0;
      if (this.wingGain) {
        this.wingGain.gain.setTargetAtTime(0, now, 0.05);
      }
      if (this.flightWindGain) {
        this.flightWindGain.gain.setTargetAtTime(0, now, 0.05);
      }
      if (this.rainLightGain) {
        this.rainLightGain.gain.setTargetAtTime(0, now, 0.06);
      }
      if (this.rainHeavyGain) {
        this.rainHeavyGain.gain.setTargetAtTime(0, now, 0.06);
      }
      if (this.hearthGain) {
        this.hearthGain.gain.setTargetAtTime(0, now, 0.06);
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx) {
      this.ensureBuses(this.ctx);
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
    }
    return this.ctx;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 3): AudioBuffer {
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.55;
    }
    const fade = Math.min(2000, Math.floor(len * 0.05));
    for (let i = 0; i < fade; i++) {
      const w = i / fade;
      data[i] *= w;
      data[len - 1 - i] *= w;
    }
    return buffer;
  }

  private createStormNoiseBuffer(ctx: AudioContext, seconds = 3.5): AudioBuffer {
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let peak = 0.001;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.055;
      b1 = 0.985 * b1 + white * 0.065;
      b2 = 0.94 * b2 + white * 0.085;
      const sample = b0 + b1 + b2 + white * 0.06;
      data[i] = sample;
      const abs = Math.abs(sample);
      if (abs > peak) peak = abs;
    }
    const normScale = Math.min(3.5, 0.85 / peak);
    const fade = Math.min(1800, Math.floor(len * 0.05));
    for (let i = 0; i < len; i++) {
      let env = normScale;
      if (i < fade) env *= i / fade;
      else if (i >= len - fade) env *= (len - 1 - i) / fade;
      data[i] *= env;
    }
    return buffer;
  }

  /**
   * Seamless overlap-crossfaded brown-pink noise buffer with zero dip at loop boundaries.
   */
  private createSeamlessRainNoiseBuffer(ctx: AudioContext, seconds = 9.5): AudioBuffer {
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const overlap = Math.min(Math.floor(ctx.sampleRate * 0.45), Math.floor(len * 0.25));
    const total = len + overlap;
    const raw = new Float32Array(total);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    for (let i = 0; i < total; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.9985 * b0 + white * 0.022;
      b1 = 0.991 * b1 + white * 0.024;
      b2 = 0.972 * b2 + white * 0.026;
      b3 = 0.92 * b3 + white * 0.018;
      raw[i] = (b0 + b1 + b2 + b3) * 0.36;
    }
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = raw[i];
    }
    for (let i = 0; i < overlap; i++) {
      const t = i / overlap;
      const headFade = Math.sin(t * Math.PI * 0.5);
      const tailFade = Math.cos(t * Math.PI * 0.5);
      data[i] = raw[i] * headFade + raw[len + i] * tailFade;
    }
    return buffer;
  }

  private ensureFlightAndWingNodes(ctx: AudioContext) {
    if (!this.wingGain) {
      const wingNoiseSource = ctx.createBufferSource();
      wingNoiseSource.buffer = this.createPinkNoiseBuffer(ctx, 2.5);
      wingNoiseSource.loop = true;

      const wingNoiseFilter = ctx.createBiquadFilter();
      wingNoiseFilter.type = 'bandpass';
      wingNoiseFilter.frequency.value = 420;
      wingNoiseFilter.Q.value = 1.4;

      const wingNoiseGain = ctx.createGain();
      wingNoiseGain.gain.value = 0.24;

      const wingFilter = ctx.createBiquadFilter();
      wingFilter.type = 'lowpass';
      wingFilter.frequency.value = 540;
      wingFilter.Q.value = 0.9;

      const wingGain = ctx.createGain();
      wingGain.gain.value = 0;

      wingNoiseSource.connect(wingNoiseFilter);
      wingNoiseFilter.connect(wingNoiseGain);
      wingNoiseGain.connect(wingFilter);
      wingFilter.connect(wingGain);

      if (typeof ctx.createPanner === 'function') {
        const panner = ctx.createPanner();
        try {
          panner.panningModel = 'HRTF';
        } catch {
          panner.panningModel = 'equalpower';
        }
        panner.distanceModel = 'inverse';
        panner.refDistance = 2.2;
        panner.maxDistance = 34;
        panner.rolloffFactor = 1.35;
        panner.coneInnerAngle = 360;
        panner.coneOuterAngle = 360;
        panner.coneOuterGain = 1;
        wingGain.connect(panner);
        panner.connect(this.getBus(ctx, 'sfx'));
        this.wingPanner = panner;
      } else {
        const distGain = ctx.createGain();
        distGain.gain.value = 1;
        wingGain.connect(distGain);
        if (typeof ctx.createStereoPanner === 'function') {
          const stereoPanner = ctx.createStereoPanner();
          distGain.connect(stereoPanner);
          stereoPanner.connect(this.getBus(ctx, 'sfx'));
          this.wingFallbackStereoPanner = stereoPanner;
        } else {
          distGain.connect(this.getBus(ctx, 'sfx'));
        }
        this.wingFallbackDistGain = distGain;
      }

      wingNoiseSource.start();

      this.wingNoiseSource = wingNoiseSource;
      this.wingNoiseFilter = wingNoiseFilter;
      this.wingNoiseGain = wingNoiseGain;
      this.wingFilter = wingFilter;
      this.wingGain = wingGain;
    }

    if (!this.flightWindGain) {
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, 3.2);
      src.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 320;
      bandpass.Q.value = 0.85;

      const smoothLp = ctx.createBiquadFilter();
      smoothLp.type = 'lowpass';
      smoothLp.frequency.value = 1850;
      smoothLp.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      src.connect(bandpass);
      bandpass.connect(smoothLp);
      smoothLp.connect(gain);

      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.value = 0;
        gain.connect(panner);
        panner.connect(this.getBus(ctx, 'sfx'));
        this.flightWindPanner = panner;
      } else {
        gain.connect(this.getBus(ctx, 'sfx'));
      }

      src.start();
      this.flightWindSource = src;
      this.flightWindFilter = bandpass;
      this.flightWindSmoothFilter = smoothLp;
      this.flightWindGain = gain;
    }

    if (!this.rainLightGain) {
      const lightSrc = ctx.createBufferSource();
      lightSrc.buffer = this.createSeamlessRainNoiseBuffer(ctx, 9.5);
      lightSrc.loop = true;

      const lightFilter = ctx.createBiquadFilter();
      lightFilter.type = 'lowpass';
      lightFilter.frequency.value = 440;
      lightFilter.Q.value = 0.45;

      const lightGain = ctx.createGain();
      lightGain.gain.value = 0;

      lightSrc.connect(lightFilter);
      lightFilter.connect(lightGain);
      lightGain.connect(this.getBus(ctx, 'ambience'));
      lightSrc.start();

      this.rainLightSource = lightSrc;
      this.rainLightFilter = lightFilter;
      this.rainLightGain = lightGain;
    }

    if (!this.rainHeavyGain) {
      const heavySrc = ctx.createBufferSource();
      heavySrc.buffer = this.createSeamlessRainNoiseBuffer(ctx, 11.2);
      heavySrc.loop = true;

      const heavyFilter = ctx.createBiquadFilter();
      heavyFilter.type = 'lowpass';
      heavyFilter.frequency.value = 240;
      heavyFilter.Q.value = 0.4;

      const heavyGain = ctx.createGain();
      heavyGain.gain.value = 0;

      heavySrc.connect(heavyFilter);
      heavyFilter.connect(heavyGain);
      heavyGain.connect(this.getBus(ctx, 'ambience'));
      heavySrc.start();

      this.rainHeavySource = heavySrc;
      this.rainHeavyFilter = heavyFilter;
      this.rainHeavyGain = heavyGain;
    }

    if (!this.hearthGain) {
      const hearthSrc = ctx.createBufferSource();
      hearthSrc.buffer = this.createSeamlessRainNoiseBuffer(ctx, 7.6);
      hearthSrc.loop = true;

      const hearthFilter = ctx.createBiquadFilter();
      hearthFilter.type = 'lowpass';
      hearthFilter.frequency.value = 340;
      hearthFilter.Q.value = 0.75;

      const hearthGain = ctx.createGain();
      hearthGain.gain.value = 0;

      hearthSrc.connect(hearthFilter);
      hearthFilter.connect(hearthGain);

      if (typeof ctx.createPanner === 'function') {
        const panner = ctx.createPanner();
        try {
          panner.panningModel = 'HRTF';
        } catch {
          panner.panningModel = 'equalpower';
        }
        panner.distanceModel = 'inverse';
        panner.refDistance = 1.15;
        panner.maxDistance = 8.5;
        panner.rolloffFactor = 1.45;
        panner.coneInnerAngle = 360;
        panner.coneOuterAngle = 360;
        panner.coneOuterGain = 1;
        const now = ctx.currentTime;
        if (panner.positionX) {
          panner.positionX.setValueAtTime(CABIN_HEARTH_POS.x, now);
          panner.positionY.setValueAtTime(CABIN_HEARTH_POS.y, now);
          panner.positionZ.setValueAtTime(CABIN_HEARTH_POS.z, now);
        } else {
          try {
            panner.setPosition?.(CABIN_HEARTH_POS.x, CABIN_HEARTH_POS.y, CABIN_HEARTH_POS.z);
          } catch {
            // ignore
          }
        }
        hearthGain.connect(panner);
        panner.connect(this.getBus(ctx, 'ambience'));
        this.hearthPanner = panner;
      } else {
        const distGain = ctx.createGain();
        distGain.gain.value = 1;
        hearthGain.connect(distGain);
        if (typeof ctx.createStereoPanner === 'function') {
          const stereoPanner = ctx.createStereoPanner();
          distGain.connect(stereoPanner);
          stereoPanner.connect(this.getBus(ctx, 'ambience'));
          this.hearthFallbackStereoPanner = stereoPanner;
        } else {
          distGain.connect(this.getBus(ctx, 'ambience'));
        }
        this.hearthFallbackDistGain = distGain;
      }

      hearthSrc.start();

      this.hearthSource = hearthSrc;
      this.hearthFilter = hearthFilter;
      this.hearthGain = hearthGain;
    }
  }

  public startAmbience() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.droneOsc) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 64;
      filter.type = 'lowpass';
      filter.frequency.value = 160;
      gain.gain.value = this.muted ? 0 : 0.016;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.getBus(ctx, 'ambience'));
      osc.start();
      this.droneOsc = osc;
      this.droneGain = gain;
    }

    if (!this.windSource) {
      const buffer = this.createPinkNoiseBuffer(ctx, 3);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 250;
      windFilter.Q.value = 1.6;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 95;
      lfo.connect(lfoGain);
      lfoGain.connect(windFilter.frequency);

      const windGain = ctx.createGain();
      windGain.gain.value = this.muted ? 0 : 0.014;

      src.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(this.getBus(ctx, 'ambience'));

      src.start();
      lfo.start();
      this.windSource = src;
      this.windGain = windGain;
      this.windLfo = lfo;
    }

    this.ensureFlightAndWingNodes(ctx);
  }

  public updateAmbience(
    dt: number,
    nightFactor: number,
    outdoors: boolean,
    inCabin = false,
    cauldronActive = false
  ) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const nf = Math.max(0, Math.min(1, nightFactor));
    const profile = computeNightAmbienceProfile(nf, outdoors);
    const hearthProfile = computeCabinHearthAudioProfile({
      listenerX: this.lastListenerPos.x,
      listenerY: this.lastListenerPos.y,
      listenerZ: this.lastListenerPos.z,
      listenerFwdX: this.lastListenerFwd.x,
      listenerFwdZ: this.lastListenerFwd.z,
      inCabin,
      cauldronActive,
      nightFactor: nf,
    });

    if (this.droneGain) {
      const targetDrone = this.muted ? 0 : inCabin ? profile.droneGain * 0.55 : profile.droneGain;
      this.droneGain.gain.setTargetAtTime(targetDrone, now, 0.25);
    }
    if (this.windGain) {
      const targetWind = this.muted ? 0 : profile.windGain;
      this.windGain.gain.setTargetAtTime(targetWind, now, 0.35);
    }
    if (this.hearthFilter) {
      this.hearthFilter.frequency.setTargetAtTime(hearthProfile.bedFilterHz, now, 0.18);
    }
    if (this.hearthFallbackDistGain) {
      this.hearthFallbackDistGain.gain.setTargetAtTime(hearthProfile.spatialAttenuation, now, 0.12);
    }
    if (this.hearthFallbackStereoPanner) {
      this.hearthFallbackStereoPanner.pan.setTargetAtTime(hearthProfile.stereoPan, now, 0.08);
    }
    if (this.hearthGain) {
      const targetHearth = this.muted ? 0 : hearthProfile.bedGain;
      this.hearthGain.gain.setTargetAtTime(targetHearth, now, 0.22);
    }

    if (!this.muted && inCabin) {
      this.hearthCrackleTimer -= dt;
      if (this.hearthCrackleTimer <= 0) {
        this.hearthCrackleTimer = 0.38 + Math.random() * 1.15;
        this.playHearthCrackle(hearthProfile);
      }
    }

    if (!this.muted && nf > 0.2) {
      if (outdoors) {
        this.creakTimer -= dt;
        if (this.creakTimer <= 0) {
          this.creakTimer = 6.2 + Math.random() * 9.5;
          this.playBranchCreak();
        }
      }

      this.nightAmbientTimer -= dt * Math.max(0.32, profile.nightEventRate);
      if (this.nightAmbientTimer <= 0) {
        this.nightAmbientTimer = outdoors ? 2.8 + Math.random() * 3.8 : 4.5 + Math.random() * 5.0;
        if (outdoors) {
          const candidates =
            nf > 0.34
              ? NIGHT_FOREST_SOUND_VARIANTS
              : NIGHT_FOREST_SOUND_VARIANTS.filter((k) => k !== 'owl_hoot');
          const chosen = selectNextAmbientVariant(candidates, this.lastNightEventKind);
          this.lastNightEventKind = chosen;
          switch (chosen) {
            case 'whisper_distant':
              this.playNightDistantWhisper();
              break;
            case 'ghostly_sigh':
              this.playNightGhostlySigh();
              break;
            case 'owl_hoot':
              this.playNightOwlHoot();
              break;
            case 'twig_snap':
              this.playNightTwigSnap();
              break;
            case 'leaf_rustle':
            default:
              this.playNightLeafRustle();
              break;
          }
        } else {
          this.playCabinWoodCreak();
        }
      }
    }

    const dayProfile = computeDayNatureAudioProfile(nf, outdoors);
    if (!this.muted && dayProfile.active) {
      this.dayNatureTimer -= dt;
      if (this.dayNatureTimer <= 0) {
        this.dayNatureTimer =
          dayProfile.intervalMinSec +
          Math.random() * (dayProfile.intervalMaxSec - dayProfile.intervalMinSec);
        const chosenDay = selectNextAmbientVariant(
          DAY_NATURE_SOUND_VARIANTS,
          this.lastDayEventKind
        );
        this.lastDayEventKind = chosenDay;
        switch (chosenDay) {
          case 'day_bird_soft':
            this.playDaySoftBirdsong();
            break;
          case 'day_bird_coo':
            this.playDayWoodDoveCoo();
            break;
          case 'day_cricket':
            this.playDayGentleCricket();
            break;
          case 'day_cicada':
            this.playDayDistantCicada();
            break;
          case 'day_breeze':
          default:
            this.playDaySoftBreezeLeaves();
            break;
        }
      }
    }
  }

  public updateListenerPose(
    posX: number,
    posY: number,
    posZ: number,
    fwdX: number,
    fwdY: number,
    fwdZ: number,
    upX: number,
    upY: number,
    upZ: number
  ) {
    this.lastListenerPos = { x: posX, y: posY, z: posZ };
    this.lastListenerFwd = { x: fwdX, y: fwdY, z: fwdZ };
    const ctx = this.ctx;
    if (!ctx) return;

    const listener = ctx.listener;
    if (!listener) return;
    const now = ctx.currentTime;

    if (
      listener.positionX &&
      listener.forwardX &&
      listener.upX
    ) {
      listener.positionX.setTargetAtTime(posX, now, 0.02);
      listener.positionY.setTargetAtTime(posY, now, 0.02);
      listener.positionZ.setTargetAtTime(posZ, now, 0.02);
      listener.forwardX.setTargetAtTime(fwdX, now, 0.02);
      listener.forwardY.setTargetAtTime(fwdY, now, 0.02);
      listener.forwardZ.setTargetAtTime(fwdZ, now, 0.02);
      listener.upX.setTargetAtTime(upX, now, 0.02);
      listener.upY.setTargetAtTime(upY, now, 0.02);
      listener.upZ.setTargetAtTime(upZ, now, 0.02);
    } else {
      try {
        listener.setPosition?.(posX, posY, posZ);
        listener.setOrientation?.(fwdX, fwdY, fwdZ, upX, upY, upZ);
      } catch {
        // ignore unsupported legacy AudioListener signatures
      }
    }
  }

  public updateDragonflyFlightAudio(input: Omit<DragonflyFlightAudioInput, 'listenerX' | 'listenerY' | 'listenerZ'> & {
    listenerX?: number;
    listenerY?: number;
    listenerZ?: number;
  }) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (this.muted) {
      this.silenceDragonflyFlightAudio();
      return;
    }
    this.ensureFlightAndWingNodes(ctx);

    const listenerX = input.listenerX ?? this.lastListenerPos.x;
    const listenerY = input.listenerY ?? this.lastListenerPos.y;
    const listenerZ = input.listenerZ ?? this.lastListenerPos.z;

    const params = computeDragonflyFlightAudioParams({
      ...input,
      listenerX,
      listenerY,
      listenerZ,
    });

    const now = ctx.currentTime;

    if (this.wingPanner) {
      if (this.wingPanner.positionX) {
        this.wingPanner.positionX.setTargetAtTime(input.dfX, now, 0.025);
        this.wingPanner.positionY.setTargetAtTime(input.dfY, now, 0.025);
        this.wingPanner.positionZ.setTargetAtTime(input.dfZ, now, 0.025);
      } else {
        try {
          this.wingPanner.setPosition?.(input.dfX, input.dfY, input.dfZ);
        } catch {
          // ignore
        }
      }
    } else if (this.wingFallbackDistGain) {
      const dist = Math.max(2.2, params.distance);
      const distAtten = params.distance >= 34 ? 0 : 2.2 / (2.2 + 1.35 * (dist - 2.2));
      this.wingFallbackDistGain.gain.setTargetAtTime(distAtten, now, 0.05);
      if (this.wingFallbackStereoPanner) {
        const dx = input.dfX - listenerX;
        const dz = input.dfZ - listenerZ;
        const horizLen = Math.hypot(dx, dz) || 1;
        // Right vector in XZ plane from forward (fwdX, fwdZ): right = (-fwdZ, fwdX)
        const rightX = -this.lastListenerFwd.z;
        const rightZ = this.lastListenerFwd.x;
        const pan = clamp((dx * rightX + dz * rightZ) / horizLen, -1, 1);
        this.wingFallbackStereoPanner.pan.setTargetAtTime(pan, now, 0.04);
      }
    }

    if (this.wingFilter) {
      this.wingFilter.frequency.setTargetAtTime(params.wingFilterHz, now, 0.08);
    }
    if (this.wingNoiseGain) {
      this.wingNoiseGain.gain.setTargetAtTime(input.mounted ? 0.24 : 0, now, 0.08);
    }
    if (this.wingGain) {
      this.wingGain.gain.setTargetAtTime(input.active && input.mounted ? params.wingGain * 0.45 : 0, now, 0.07);
    }

    if (input.active && input.mounted) {
      if (this.nextWingBeatTime <= 0 || this.nextWingBeatTime < now - 0.16) {
        this.nextWingBeatTime = now + 0.015;
      }
      if (this.nextWingBeatTime <= now + 0.03) {
        const beatTime = Math.max(now, this.nextWingBeatTime);
        const beatParams = computeDragonflyWingBeatParams(
          input.speed3d,
          input.verticalSpeed,
          input.boostActive,
          this.wingBeatParity++
        );
        this.playDragonflyWingBeatAt(ctx, beatTime, beatParams);
        this.nextWingBeatTime = beatTime + beatParams.intervalSec;
      }
    } else {
      this.nextWingBeatTime = 0;
    }

    if (this.flightWindFilter) {
      this.flightWindFilter.frequency.setTargetAtTime(params.flightWindFreqHz, now, 0.1);
    }
    if (this.flightWindPanner) {
      this.flightWindPanner.pan.setTargetAtTime(params.flightWindPan, now, 0.08);
    }
    if (this.flightWindGain) {
      this.flightWindGain.gain.setTargetAtTime(params.flightWindGain, now, 0.09);
    }
  }

  private playDragonflyWingBeatAt(
    ctx: AudioContext,
    when: number,
    params: DragonflyWingBeatParams
  ) {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(params.freqHz, when);
    osc.frequency.exponentialRampToValueAtTime(params.endFreqHz, when + params.durationSec);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(params.filterHz, when);
    lp.Q.value = 0.75;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0004, when);
    gain.gain.linearRampToValueAtTime(params.volume, when + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0004, when + params.durationSec);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.getBus(ctx, 'sfx'));
    osc.onended = () => {
      try {
        osc.disconnect();
        lp.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };
    osc.start(when);
    osc.stop(when + params.durationSec + 0.008);
  }

  public silenceDragonflyFlightAudio() {
    this.nextWingBeatTime = 0;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.wingGain) {
      this.wingGain.gain.setTargetAtTime(0, now, 0.06);
    }
    if (this.flightWindGain) {
      this.flightWindGain.gain.setTargetAtTime(0, now, 0.07);
    }
    if (this.rainLightGain) {
      this.rainLightGain.gain.setTargetAtTime(0, now, 0.08);
    }
    if (this.rainHeavyGain) {
      this.rainHeavyGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  public updateRainAudio(rainIntensity: number, outdoors: boolean, active = true) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (this.muted || !active || rainIntensity <= 0.01) {
      const now = ctx.currentTime;
      if (this.rainLightGain) this.rainLightGain.gain.setTargetAtTime(0, now, 0.14);
      if (this.rainHeavyGain) this.rainHeavyGain.gain.setTargetAtTime(0, now, 0.14);
      return;
    }
    this.ensureFlightAndWingNodes(ctx);

    const now = ctx.currentTime;
    const profile = computeRainAudioProfile(rainIntensity, outdoors);

    if (this.rainLightFilter) {
      this.rainLightFilter.frequency.setTargetAtTime(profile.lightFilterHz, now, 0.22);
    }
    if (this.rainLightGain) {
      this.rainLightGain.gain.setTargetAtTime(profile.lightGain, now, 0.22);
    }
    if (this.rainHeavyFilter) {
      this.rainHeavyFilter.frequency.setTargetAtTime(profile.heavyFilterHz, now, 0.24);
    }
    if (this.rainHeavyGain) {
      this.rainHeavyGain.gain.setTargetAtTime(profile.heavyGain, now, 0.24);
    }
  }

  private createSpatialOutput3D(
    ctx: AudioContext,
    x: number,
    y: number,
    z: number,
    refDistance: number,
    maxDistance: number,
    rolloffFactor: number,
    fallbackPan: number,
    fallbackGainScale = 1,
    category: AudioCategory = 'sfx'
  ): AudioNode {
    const now = ctx.currentTime;
    const bus = this.getBus(ctx, category);
    if (typeof ctx.createPanner === 'function') {
      const panner = ctx.createPanner();
      try {
        panner.panningModel = 'HRTF';
      } catch {
        panner.panningModel = 'equalpower';
      }
      panner.distanceModel = 'inverse';
      panner.refDistance = refDistance;
      panner.maxDistance = maxDistance;
      panner.rolloffFactor = rolloffFactor;
      panner.coneInnerAngle = 360;
      panner.coneOuterAngle = 360;
      panner.coneOuterGain = 1;

      if (panner.positionX) {
        panner.positionX.setValueAtTime(x, now);
        panner.positionY.setValueAtTime(y, now);
        panner.positionZ.setValueAtTime(z, now);
      } else {
        try {
          panner.setPosition?.(x, y, z);
        } catch {
          // ignore
        }
      }
      panner.connect(bus);
      return panner;
    }

    const attenGain = ctx.createGain();
    attenGain.gain.setValueAtTime(fallbackGainScale, now);
    if (typeof ctx.createStereoPanner === 'function') {
      const stereo = ctx.createStereoPanner();
      stereo.pan.setValueAtTime(clamp(fallbackPan, -1, 1), now);
      attenGain.connect(stereo);
      stereo.connect(bus);
    } else {
      attenGain.connect(bus);
    }
    return attenGain;
  }

  private scheduleDisconnect(node: AudioNode, delayMs: number) {
    setTimeout(() => {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }, delayMs);
  }

  /**
   * Instantaneous 3D electric arc snap / sky ionization flash at the lightning bolt's 3D coordinates.
   */
  public playLightningStrike3D(
    kind: 'distant' | 'near',
    strikeX: number,
    strikeY: number,
    strikeZ: number,
    outdoors = true
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const params = computeThunder3DAudioParams({
      kind,
      strikeX,
      strikeY,
      strikeZ,
      listenerX: this.lastListenerPos.x,
      listenerY: this.lastListenerPos.y,
      listenerZ: this.lastListenerPos.z,
      listenerFwdX: this.lastListenerFwd.x,
      listenerFwdZ: this.lastListenerFwd.z,
      outdoors,
    });

    const now = ctx.currentTime;
    const isNear = kind === 'near';
    const dur = isNear ? 0.24 : 0.16;

    const spatialOut = this.createSpatialOutput3D(
      ctx,
      strikeX,
      strikeY,
      strikeZ,
      isNear ? 16 : 30,
      isNear ? 110 : 210,
      isNear ? 0.95 : 0.62,
      params.stereoPan
    );

    const sparkSrc = ctx.createBufferSource();
    sparkSrc.buffer = this.createStormNoiseBuffer(ctx, dur + 0.08);

    const sparkBp = ctx.createBiquadFilter();
    sparkBp.type = 'bandpass';
    sparkBp.frequency.setValueAtTime(isNear ? 2550 : 1120, now);
    sparkBp.frequency.exponentialRampToValueAtTime(isNear ? 840 : 420, now + dur);
    sparkBp.Q.value = isNear ? 1.35 : 0.9;

    const sparkGain = ctx.createGain();
    sparkGain.gain.setValueAtTime(0.0005, now);
    sparkGain.gain.linearRampToValueAtTime(params.strikeSparkGain, now + 0.012);
    sparkGain.gain.exponentialRampToValueAtTime(0.0006, now + dur);

    sparkSrc.connect(sparkBp);
    sparkBp.connect(sparkGain);
    sparkGain.connect(spatialOut);
    sparkSrc.start(now);
    sparkSrc.stop(now + dur + 0.03);

    if (isNear) {
      const arcOsc = ctx.createOscillator();
      arcOsc.type = 'sawtooth';
      arcOsc.frequency.setValueAtTime(640, now);
      arcOsc.frequency.exponentialRampToValueAtTime(145, now + 0.11);

      const arcGain = ctx.createGain();
      arcGain.gain.setValueAtTime(params.strikeSparkGain * 0.45, now);
      arcGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.12);

      arcOsc.connect(arcGain);
      arcGain.connect(spatialOut);
      arcOsc.start(now);
      arcOsc.stop(now + 0.13);
    }

    this.scheduleDisconnect(spatialOut, Math.round((dur + 0.2) * 1000));
  }

  /**
   * 3D spatialized thunderclap & rolling forest valley echo placed at the lightning bolt's world position.
   */
  public playThunder3D(
    kind: 'distant' | 'near',
    strikeX: number,
    strikeY: number,
    strikeZ: number,
    outdoors = true
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const params = computeThunder3DAudioParams({
      kind,
      strikeX,
      strikeY,
      strikeZ,
      listenerX: this.lastListenerPos.x,
      listenerY: this.lastListenerPos.y,
      listenerZ: this.lastListenerPos.z,
      listenerFwdX: this.lastListenerFwd.x,
      listenerFwdZ: this.lastListenerFwd.z,
      outdoors,
    });

    const now = ctx.currentTime;
    const isNear = kind === 'near';
    const dur = isNear ? 3.1 + Math.random() * 0.75 : 2.8 + Math.random() * 1.1;

    const spatialOut = this.createSpatialOutput3D(
      ctx,
      strikeX,
      strikeY,
      strikeZ,
      isNear ? 22 : 44,
      isNear ? 160 : 280,
      isNear ? 0.85 : 0.55,
      params.stereoPan
    );

    // Primary rolling thunder body
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.createStormNoiseBuffer(ctx, dur + 0.25);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.Q.value = isNear ? 1.2 : 0.78;
    lowpass.frequency.setValueAtTime(params.lowpassStartHz, now);
    lowpass.frequency.exponentialRampToValueAtTime(params.lowpassEndHz, now + dur * 0.88);

    const gain = ctx.createGain();
    const peakVol = params.rumblePeakGain;
    gain.gain.setValueAtTime(0.0008, now);
    if (isNear) {
      gain.gain.linearRampToValueAtTime(peakVol, now + 0.04);
      gain.gain.linearRampToValueAtTime(peakVol * 0.54, now + 0.36);
      gain.gain.linearRampToValueAtTime(peakVol * 0.76, now + 0.68);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    } else {
      gain.gain.linearRampToValueAtTime(peakVol * 0.78, now + 0.34);
      gain.gain.linearRampToValueAtTime(peakVol, now + 0.92);
      gain.gain.linearRampToValueAtTime(peakVol * 0.62, now + 1.55);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    }

    noiseSrc.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(spatialOut);
    noiseSrc.start(now);
    noiseSrc.stop(now + dur + 0.05);

    // Secondary 3D forest canopy / ravine echo reflected across the opposite quadrant
    const echoStart = now + params.echoDelaySec;
    const echoDur = dur * 0.82;
    const dx = strikeX - this.lastListenerPos.x;
    const dz = strikeZ - this.lastListenerPos.z;
    const echoX = this.lastListenerPos.x - dx * 0.65 + dz * 0.45;
    const echoY = Math.max(this.lastListenerPos.y + 4, strikeY * 0.6);
    const echoZ = this.lastListenerPos.z - dz * 0.65 - dx * 0.45;
    const echoSpatial = this.createSpatialOutput3D(
      ctx,
      echoX,
      echoY,
      echoZ,
      30,
      260,
      0.55,
      -params.stereoPan * 0.75
    );

    const echoSrc = ctx.createBufferSource();
    echoSrc.buffer = this.createStormNoiseBuffer(ctx, echoDur + 0.2);
    const echoLp = ctx.createBiquadFilter();
    echoLp.type = 'lowpass';
    echoLp.frequency.setValueAtTime(outdoors ? 210 : 120, echoStart);
    echoLp.frequency.exponentialRampToValueAtTime(46, echoStart + echoDur * 0.9);
    echoLp.Q.value = 0.7;

    const echoGain = ctx.createGain();
    echoGain.gain.setValueAtTime(0.0005, echoStart);
    echoGain.gain.linearRampToValueAtTime(params.echoGain, echoStart + 0.38);
    echoGain.gain.exponentialRampToValueAtTime(0.0006, echoStart + echoDur);

    echoSrc.connect(echoLp);
    echoLp.connect(echoGain);
    echoGain.connect(echoSpatial);
    echoSrc.start(echoStart);
    echoSrc.stop(echoStart + echoDur + 0.05);

    // Sub-bass pressure wave (strong on near strikes, subtle atmospheric boom on distant)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(isNear ? 116 : 74, now);
    subOsc.frequency.exponentialRampToValueAtTime(isNear ? 28 : 34, now + (isNear ? 0.62 : 0.85));
    subGain.gain.setValueAtTime(params.subGain, now);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + (isNear ? 0.66 : 0.92));
    subOsc.connect(subGain);
    subGain.connect(spatialOut);
    subOsc.start(now);
    subOsc.stop(now + 0.95);

    // Sharp close lightning crack for near strikes
    if (isNear) {
      const snapSrc = ctx.createBufferSource();
      snapSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.28);
      const snapBp = ctx.createBiquadFilter();
      snapBp.type = 'bandpass';
      snapBp.frequency.setValueAtTime(outdoors ? 1320 : 480, now);
      snapBp.Q.value = 1.25;
      const snapGain = ctx.createGain();
      snapGain.gain.setValueAtTime(params.crackGain, now);
      snapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);
      snapSrc.connect(snapBp);
      snapBp.connect(snapGain);
      snapGain.connect(spatialOut);
      snapSrc.start(now);
      snapSrc.stop(now + 0.22);
    }

    const cleanupMs = Math.round((params.echoDelaySec + echoDur + 0.4) * 1000);
    this.scheduleDisconnect(spatialOut, cleanupMs);
    this.scheduleDisconnect(echoSpatial, cleanupMs);
  }

  public playThunder(kind: 'distant' | 'near', pan = 0, outdoors = true) {
    const dist = kind === 'near' ? 24 : 85;
    const clampedPan = clamp(pan, -1, 1);
    const rightX = -this.lastListenerFwd.z;
    const rightZ = this.lastListenerFwd.x;
    const fwdWeight = Math.sqrt(Math.max(0, 1 - clampedPan * clampedPan));
    const dirX = this.lastListenerFwd.x * fwdWeight + rightX * clampedPan;
    const dirZ = this.lastListenerFwd.z * fwdWeight + rightZ * clampedPan;
    const strikeX = this.lastListenerPos.x + dirX * dist;
    const strikeY = this.lastListenerPos.y + (kind === 'near' ? 14 : 24);
    const strikeZ = this.lastListenerPos.z + dirZ * dist;
    this.playThunder3D(kind, strikeX, strikeY, strikeZ, outdoors);
  }

  private connectWithRandomPan(
    ctx: AudioContext,
    source: AudioNode,
    panSpan = 1.6,
    category: AudioCategory = 'ambience'
  ) {
    const bus = this.getBus(ctx, category);
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime((Math.random() - 0.5) * panSpan, ctx.currentTime);
      source.connect(panner);
      panner.connect(bus);
      return panner;
    }
    source.connect(bus);
    return null;
  }

  public playNightCricketChirp(_volumeScale = 1.0) {
    // High-pitched nocturnal cricket chirp disabled to avoid constant beeping noise.
  }

  public playNightOwlHoot() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      20,
      44,
      Math.random() * Math.PI * 2,
      4 + Math.random() * 6,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      14,
      70,
      0.85,
      pos.stereoPan,
      0.7,
      'ambience'
    );
    const basePitch = 405 + Math.random() * 65;

    // Two-part low-poly nocturnal hoot: "hoo... hoo-hooo"
    const notes: Array<{ offset: number; dur: number; freq: number; endFreq: number; peak: number }> = [
      { offset: 0, dur: 0.34, freq: basePitch, endFreq: basePitch * 0.91, peak: 0.022 },
      { offset: 0.56, dur: 0.18, freq: basePitch * 1.03, endFreq: basePitch * 0.97, peak: 0.019 },
      { offset: 0.8, dur: 0.48, freq: basePitch * 0.96, endFreq: basePitch * 0.82, peak: 0.024 },
    ];

    for (const n of notes) {
      const start = now + n.offset;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.freq, start);
      osc.frequency.exponentialRampToValueAtTime(n.endFreq, start + n.dur);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(720, start);
      lp.Q.value = 1.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0005, start);
      gain.gain.linearRampToValueAtTime(n.peak, start + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + n.dur);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + n.dur + 0.03);
    }

    this.scheduleDisconnect(out, 1550);
  }

  public playNightLeafRustle() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dur = 0.24 + Math.random() * 0.18;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      10,
      28,
      Math.random() * Math.PI * 2,
      0.5 + Math.random() * 2.5,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      8,
      46,
      0.95,
      pos.stereoPan,
      0.75,
      'ambience'
    );

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.08);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1080 + Math.random() * 380, now);
    bp.frequency.exponentialRampToValueAtTime(520, now + dur);
    bp.Q.value = 1.45;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.024 + Math.random() * 0.012, now + dur * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + dur + 0.03);

    this.scheduleDisconnect(out, Math.round((dur + 0.25) * 1000));
  }

  /**
   * Distant eerie whispered cadence drifting from random 3D directions in the dark woods.
   * Uses dual vocal-formant filters over warm pink noise with gentle hushed syllables (zero shrill hiss).
   */
  public playNightDistantWhisper() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      14,
      36,
      Math.random() * Math.PI * 2,
      0.8 + Math.random() * 2.4,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      10,
      54,
      0.95,
      pos.stereoPan,
      0.65,
      'ambience'
    );

    const syllableCount = 2 + Math.floor(Math.random() * 2);
    let cursor = now;
    let totalMs = 0;

    for (let i = 0; i < syllableCount; i++) {
      const sylDur = 0.28 + Math.random() * 0.24;
      const gap = 0.12 + Math.random() * 0.16;
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, sylDur + 0.08);

      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.setValueAtTime(520 + Math.random() * 210, cursor);
      f1.frequency.linearRampToValueAtTime(420 + Math.random() * 180, cursor + sylDur);
      f1.Q.value = 3.6;

      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.setValueAtTime(1320 + Math.random() * 440, cursor);
      f2.frequency.linearRampToValueAtTime(1080 + Math.random() * 320, cursor + sylDur);
      f2.Q.value = 4.2;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2150;

      const gain = ctx.createGain();
      const peak = 0.02 + Math.random() * 0.012;
      gain.gain.setValueAtTime(0.0004, cursor);
      gain.gain.linearRampToValueAtTime(peak, cursor + sylDur * 0.34);
      gain.gain.exponentialRampToValueAtTime(0.0004, cursor + sylDur);

      src.connect(f1);
      src.connect(f2);
      f1.connect(lp);
      f2.connect(lp);
      lp.connect(gain);
      gain.connect(out);

      src.start(cursor);
      src.stop(cursor + sylDur + 0.03);
      cursor += sylDur + gap;
      totalMs = Math.round((cursor - now + 0.2) * 1000);
    }

    this.scheduleDisconnect(out, Math.max(900, totalMs));
  }

  public playNightGhostlySigh() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dur = 1.25 + Math.random() * 0.65;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      18,
      42,
      Math.random() * Math.PI * 2,
      1.8 + Math.random() * 4.5,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      12,
      62,
      0.85,
      pos.stereoPan,
      0.65,
      'ambience'
    );

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.12);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(340 + Math.random() * 110, now);
    bp.frequency.exponentialRampToValueAtTime(175, now + dur);
    bp.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0004, now);
    gain.gain.linearRampToValueAtTime(0.022, now + dur * 0.38);
    gain.gain.exponentialRampToValueAtTime(0.0004, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + dur + 0.04);

    this.scheduleDisconnect(out, Math.round((dur + 0.25) * 1000));
  }

  public playNightTwigSnap() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      12,
      30,
      Math.random() * Math.PI * 2,
      -0.4,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      9,
      46,
      1.05,
      pos.stereoPan,
      0.7,
      'ambience'
    );

    const snapSrc = ctx.createBufferSource();
    snapSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.12);
    const snapBp = ctx.createBiquadFilter();
    snapBp.type = 'bandpass';
    snapBp.frequency.setValueAtTime(1250 + Math.random() * 400, now);
    snapBp.Q.value = 2.4;
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.0005, now);
    snapGain.gain.linearRampToValueAtTime(0.026, now + 0.005);
    snapGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.065);
    snapSrc.connect(snapBp);
    snapBp.connect(snapGain);
    snapGain.connect(out);
    snapSrc.start(now);
    snapSrc.stop(now + 0.08);

    // Occasional double-snap step
    if (Math.random() < 0.55) {
      const t2 = now + 0.14 + Math.random() * 0.12;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, t2);
      osc.frequency.exponentialRampToValueAtTime(140, t2 + 0.045);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0005, t2);
      g2.gain.linearRampToValueAtTime(0.018, t2 + 0.004);
      g2.gain.exponentialRampToValueAtTime(0.0005, t2 + 0.05);
      osc.connect(g2);
      g2.connect(out);
      osc.start(t2);
      osc.stop(t2 + 0.06);
    }

    this.scheduleDisconnect(out, 450);
  }

  /**
   * Soft, warm daytime birdsong scattered across canopy points (strictly lowpassed to avoid shrill highs).
   */
  public playDaySoftBirdsong() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      14,
      40,
      Math.random() * Math.PI * 2,
      3.5 + Math.random() * 6.5,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      12,
      64,
      0.85,
      pos.stereoPan,
      0.65,
      'ambience'
    );

    const base = 1040 + Math.random() * 340;
    const phrase =
      Math.random() < 0.5
        ? [
            { off: 0, dur: 0.11, f0: base, f1: base * 1.18, peak: 0.016 },
            { off: 0.15, dur: 0.13, f0: base * 1.16, f1: base * 1.32, peak: 0.018 },
            { off: 0.34, dur: 0.17, f0: base * 1.24, f1: base * 0.96, peak: 0.015 },
          ]
        : [
            { off: 0, dur: 0.12, f0: base * 1.15, f1: base * 0.94, peak: 0.016 },
            { off: 0.22, dur: 0.15, f0: base * 1.05, f1: base * 1.28, peak: 0.017 },
          ];

    for (const n of phrase) {
      const start = now + n.off;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f0, start);
      osc.frequency.exponentialRampToValueAtTime(n.f1, start + n.dur);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1950, start);
      lp.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0004, start);
      gain.gain.linearRampToValueAtTime(n.peak, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0004, start + n.dur);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + n.dur + 0.025);
    }

    this.scheduleDisconnect(out, 850);
  }

  public playDayWoodDoveCoo() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      18,
      44,
      Math.random() * Math.PI * 2,
      4.0 + Math.random() * 6.0,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      14,
      68,
      0.85,
      pos.stereoPan,
      0.65,
      'ambience'
    );

    const fBase = 440 + Math.random() * 55;
    const notes = [
      { off: 0, dur: 0.24, f0: fBase, f1: fBase * 1.12, peak: 0.016 },
      { off: 0.34, dur: 0.16, f0: fBase * 1.14, f1: fBase * 1.06, peak: 0.014 },
      { off: 0.56, dur: 0.34, f0: fBase * 1.04, f1: fBase * 0.9, peak: 0.017 },
    ];
    for (const n of notes) {
      const start = now + n.off;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f0, start);
      osc.frequency.exponentialRampToValueAtTime(n.f1, start + n.dur);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 920;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0004, start);
      gain.gain.linearRampToValueAtTime(n.peak, start + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0004, start + n.dur);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + n.dur + 0.03);
    }

    this.scheduleDisconnect(out, 1150);
  }

  public playDayGentleCricket() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      12,
      30,
      Math.random() * Math.PI * 2,
      -0.3,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      10,
      46,
      1.05,
      pos.stereoPan,
      0.55,
      'ambience'
    );

    const freq = 2150 + Math.random() * 260;
    const pulses = 3;
    for (let i = 0; i < pulses; i++) {
      const start = now + i * 0.095;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2450;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0003, start);
      gain.gain.linearRampToValueAtTime(0.009, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0003, start + 0.058);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.07);
    }

    this.scheduleDisconnect(out, 480);
  }

  public playDayDistantCicada() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dur = 1.2 + Math.random() * 0.55;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      16,
      40,
      Math.random() * Math.PI * 2,
      2.5 + Math.random() * 4.5,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      12,
      58,
      0.9,
      pos.stereoPan,
      0.55,
      'ambience'
    );

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.12);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1750 + Math.random() * 320, now);
    bp.Q.value = 3.2;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0004, now);
    gain.gain.linearRampToValueAtTime(0.012, now + dur * 0.42);
    gain.gain.linearRampToValueAtTime(0.01, now + dur * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.0004, now + dur);

    src.connect(bp);
    bp.connect(lp);
    lp.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + dur + 0.03);

    this.scheduleDisconnect(out, Math.round((dur + 0.25) * 1000));
  }

  public playDaySoftBreezeLeaves() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dur = 0.75 + Math.random() * 0.45;
    const pos = computeScatteredNaturePosition(
      this.lastListenerPos.x,
      this.lastListenerPos.y,
      this.lastListenerPos.z,
      10,
      26,
      Math.random() * Math.PI * 2,
      1.8 + Math.random() * 3.0,
      Math.random(),
      this.lastListenerFwd.x,
      this.lastListenerFwd.z
    );
    const out = this.createSpatialOutput3D(
      ctx,
      pos.x,
      pos.y,
      pos.z,
      8,
      42,
      0.9,
      pos.stereoPan,
      0.65,
      'ambience'
    );

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.1);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(720 + Math.random() * 240, now);
    bp.Q.value = 1.1;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0004, now);
    gain.gain.linearRampToValueAtTime(0.015, now + dur * 0.38);
    gain.gain.exponentialRampToValueAtTime(0.0004, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + dur + 0.03);

    this.scheduleDisconnect(out, Math.round((dur + 0.2) * 1000));
  }

  public playCabinWoodCreak() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dur = 0.26 + Math.random() * 0.18;
    const out = this.createStereoPannerOrPass(ctx, (Math.random() - 0.5) * 1.2, 'ambience');

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const startFreq = 115 + Math.random() * 45;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.linearRampToValueAtTime(startFreq * 0.78, now + dur);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(280, now);
    bp.Q.value = 3.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.018, now + dur * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + dur + 0.03);

    this.scheduleDisconnect(out, Math.round((dur + 0.2) * 1000));
  }

  private createStereoPannerOrPass(
    ctx: AudioContext,
    pan: number,
    category: AudioCategory = 'sfx'
  ): AudioNode {
    const bus = this.getBus(ctx, category);
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(clamp(pan, -1, 1), ctx.currentTime);
      panner.connect(bus);
      return panner;
    }
    const g = ctx.createGain();
    g.gain.value = 1;
    g.connect(bus);
    return g;
  }

  private playBranchCreak() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dur = 0.42 + Math.random() * 0.38;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    const startFreq = 88 + Math.random() * 55;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.linearRampToValueAtTime(startFreq * 0.74, now + dur * 0.65);
    osc.frequency.linearRampToValueAtTime(startFreq * 0.85, now + dur);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(340 + Math.random() * 220, now);
    filter.Q.value = 5.5;

    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.022 + Math.random() * 0.014, now + dur * 0.22);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    const panned = this.connectWithRandomPan(ctx, gain, 1.7, 'ambience');
    osc.connect(filter);
    filter.connect(gain);

    osc.start(now);
    osc.stop(now + dur + 0.02);
    if (panned) {
      this.scheduleDisconnect(panned, Math.round((dur + 0.15) * 1000));
    }
  }

  public playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.08,
    category: AudioCategory = 'sfx'
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    const pitchJitter = 1 + (Math.random() - 0.5) * 0.08;
    osc.frequency.setValueAtTime(freq * pitchJitter, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.getBus(ctx, category));
    osc.start(now);
    osc.stop(now + duration);
  }

  public playFootstep(surface: FootstepSurface = 'grass', intensity = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const scale = clamp(intensity, 0.55, 1.5);
    const parity = this.stepParity;
    this.stepParity = (this.stepParity + 1) & 1;
    const pitchVar = (parity === 0 ? 1.04 : 0.96) * (0.95 + Math.random() * 0.1);
    const out = this.createStereoPannerOrPass(ctx, parity === 0 ? -0.1 : 0.1);

    if (surface === 'wood') {
      // Hollow cabin/bridge wooden plank knock + warm board resonance
      const bodyOsc = ctx.createOscillator();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(142 * pitchVar, now);
      bodyOsc.frequency.exponentialRampToValueAtTime(66 * pitchVar, now + 0.075);

      const plankBp = ctx.createBiquadFilter();
      plankBp.type = 'bandpass';
      plankBp.frequency.setValueAtTime(320 * pitchVar, now);
      plankBp.Q.value = 2.1;

      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(0.068 * scale, now);
      bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);

      bodyOsc.connect(plankBp);
      plankBp.connect(bodyGain);
      bodyGain.connect(out);
      bodyOsc.start(now);
      bodyOsc.stop(now + 0.095);

      // Dry wooden heel tap transient
      const tapSrc = ctx.createBufferSource();
      tapSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.08);
      const tapBp = ctx.createBiquadFilter();
      tapBp.type = 'bandpass';
      tapBp.frequency.setValueAtTime(880 * pitchVar, now);
      tapBp.Q.value = 2.6;
      const tapGain = ctx.createGain();
      tapGain.gain.setValueAtTime(0.044 * scale, now);
      tapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.036);

      tapSrc.connect(tapBp);
      tapBp.connect(tapGain);
      tapGain.connect(out);
      tapSrc.start(now);
      tapSrc.stop(now + 0.045);

      this.scheduleDisconnect(out, 180);
      return;
    }

    if (surface === 'stone') {
      // Crisp cobblestone tap + tight low click
      const clickOsc = ctx.createOscillator();
      clickOsc.type = 'triangle';
      clickOsc.frequency.setValueAtTime(165 * pitchVar, now);
      clickOsc.frequency.exponentialRampToValueAtTime(78, now + 0.045);

      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(0.045 * scale, now);
      clickGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.05);

      clickOsc.connect(clickGain);
      clickGain.connect(out);
      clickOsc.start(now);
      clickOsc.stop(now + 0.055);

      const gritSrc = ctx.createBufferSource();
      gritSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.06);
      const gritBp = ctx.createBiquadFilter();
      gritBp.type = 'bandpass';
      gritBp.frequency.setValueAtTime(1450 * pitchVar, now);
      gritBp.Q.value = 2.4;
      const gritGain = ctx.createGain();
      gritGain.gain.setValueAtTime(0.036 * scale, now);
      gritGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);

      gritSrc.connect(gritBp);
      gritBp.connect(gritGain);
      gritGain.connect(out);
      gritSrc.start(now);
      gritSrc.stop(now + 0.04);

      this.scheduleDisconnect(out, 160);
      return;
    }

    // Forest grass / moss: soft brushing foliage rustle + muted soil thud
    const brushSrc = ctx.createBufferSource();
    brushSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.12);
    const brushBp = ctx.createBiquadFilter();
    brushBp.type = 'bandpass';
    brushBp.frequency.setValueAtTime(1680 * pitchVar, now);
    brushBp.frequency.exponentialRampToValueAtTime(820 * pitchVar, now + 0.08);
    brushBp.Q.value = 1.05;

    const brushGain = ctx.createGain();
    brushGain.gain.setValueAtTime(0.0008, now);
    brushGain.gain.linearRampToValueAtTime(0.046 * scale, now + 0.012);
    brushGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);

    brushSrc.connect(brushBp);
    brushBp.connect(brushGain);
    brushGain.connect(out);
    brushSrc.start(now);
    brushSrc.stop(now + 0.095);

    const earthOsc = ctx.createOscillator();
    earthOsc.type = 'sine';
    earthOsc.frequency.setValueAtTime(84 * pitchVar, now);
    earthOsc.frequency.exponentialRampToValueAtTime(44, now + 0.055);
    const earthGain = ctx.createGain();
    earthGain.gain.setValueAtTime(0.032 * scale, now);
    earthGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);

    earthOsc.connect(earthGain);
    earthGain.connect(out);
    earthOsc.start(now);
    earthOsc.stop(now + 0.068);

    this.scheduleDisconnect(out, 180);
  }

  public playJump() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.14);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.getBus(ctx, 'sfx'));
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playInteract() {
    this.playTone(440, 0.11, 'triangle', 0.08, 'sfx');
    setTimeout(() => this.playTone(587, 0.14, 'triangle', 0.07, 'sfx'), 65);
  }

  public playDelivery() {
    this.playTone(523.25, 0.14, 'triangle', 0.09, 'voices');
    setTimeout(() => this.playTone(659.25, 0.16, 'triangle', 0.09, 'voices'), 90);
    setTimeout(() => this.playTone(783.99, 0.24, 'sine', 0.1, 'voices'), 180);
  }

  public playHurt() {
    this.playTone(130, 0.2, 'sawtooth', 0.1, 'sfx');
  }

  public playLanternSwitch(isBright: boolean) {
    this.playTone(isBright ? 520 : 280, 0.08, 'triangle', 0.06, 'sfx');
  }

  private playChipSequence(
    notes: RetroChipNote[],
    stereoPan = 0,
    category: AudioCategory = 'voices'
  ) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || notes.length === 0) return;

    const now = ctx.currentTime;
    const out = this.createStereoPannerOrPass(ctx, stereoPan, category);
    let maxEnd = 0;

    for (const note of notes) {
      const start = now + Math.max(0, note.offset);
      const dur = Math.max(0.025, note.duration);
      const end = start + dur;
      if (note.offset + dur > maxEnd) {
        maxEnd = note.offset + dur;
      }

      const osc = ctx.createOscillator();
      osc.type = note.wave;
      osc.frequency.setValueAtTime(Math.max(40, note.freq), start);
      if (note.endFreq && note.endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, note.endFreq), end);
      }

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0008, start);
      gain.gain.linearRampToValueAtTime(note.volume, start + Math.min(0.008, dur * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0008, end);

      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(end + 0.015);
    }

    this.scheduleDisconnect(out, Math.round((maxEnd + 0.12) * 1000));
  }

  public playItemCollect(variant: ItemCollectSoundVariant = 'herb') {
    this.playChipSequence(getRetroItemCollectSequence(variant));
  }

  public playPotionConsume(variant: PotionConsumeSoundVariant = 'heal') {
    this.playChipSequence(getRetroPotionConsumeSequence(variant));
  }

  public playDragonflyTakeoff() {
    this.playChipSequence(getRetroDragonflyBurstSequence('takeoff'));
  }

  public playDragonflyLand() {
    this.playChipSequence(getRetroDragonflyBurstSequence('land'));
  }

  public playHealPotionDrink() {
    this.playPotionConsume('heal');
  }

  public playHotTeaDrink() {
    this.playPotionConsume('tea');
  }

  public playSneeze() {
    this.playChipSequence(getRetroSneezeSequence());
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const now = ctx.currentTime;
    const burstStart = now + 0.1;
    const burstDur = 0.16;

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 0.25);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2600, burstStart);
    bp.frequency.exponentialRampToValueAtTime(920, burstStart + burstDur);
    bp.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, burstStart);
    gain.gain.linearRampToValueAtTime(0.11, burstStart + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, burstStart + burstDur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.getBus(ctx, 'voices'));
    src.start(burstStart);
    src.stop(burstStart + burstDur + 0.02);
    this.scheduleDisconnect(gain, 350);
  }

  public playRaincoatToggle(puttingOn: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const now = ctx.currentTime;
    const duration = 0.19;

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 0.25);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(puttingOn ? 780 : 1480, now);
    bp.frequency.exponentialRampToValueAtTime(puttingOn ? 1580 : 620, now + duration);
    bp.Q.value = 1.15;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = puttingOn ? 2400 : 2100;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(puttingOn ? 0.068 : 0.062, now + 0.032);
    gain.gain.linearRampToValueAtTime(0.038, now + 0.095);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    src.connect(bp);
    bp.connect(lp);
    lp.connect(gain);
    gain.connect(this.getBus(ctx, 'sfx'));
    src.start(now);
    src.stop(now + duration + 0.02);
    this.scheduleDisconnect(gain, 300);

    // Subtle soft fabric settle fold right after the rustle
    const foldOsc = ctx.createOscillator();
    const foldGain = ctx.createGain();
    const foldStart = now + 0.055;
    foldOsc.type = 'triangle';
    foldOsc.frequency.setValueAtTime(puttingOn ? 260 : 310, foldStart);
    foldOsc.frequency.exponentialRampToValueAtTime(puttingOn ? 350 : 210, foldStart + 0.075);
    foldGain.gain.setValueAtTime(0.0008, foldStart);
    foldGain.gain.linearRampToValueAtTime(0.02, foldStart + 0.015);
    foldGain.gain.exponentialRampToValueAtTime(0.0008, foldStart + 0.08);
    foldOsc.connect(foldGain);
    foldGain.connect(this.getBus(ctx, 'sfx'));
    foldOsc.start(foldStart);
    foldOsc.stop(foldStart + 0.09);
  }

  public playFairyScreech() {
    this.playTone(840, 0.16, 'sine', 0.07, 'voices');
    setTimeout(() => this.playTone(1080, 0.14, 'triangle', 0.05, 'voices'), 60);
  }

  public playDirectionalAlert(pan: number) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.32);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    const bus = this.getBus(ctx, 'voices');
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(bus);
    } else {
      osc.connect(gain);
      gain.connect(bus);
    }

    osc.start(now);
    osc.stop(now + 0.36);
  }

  public playPullGrab() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.38);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(gain);
    gain.connect(this.getBus(ctx, 'sfx'));
    osc.start(now);
    osc.stop(now + 0.43);
  }

  public playUncannyRustle() {
    this.playTone(170, 0.08, 'triangle', 0.035);
    setTimeout(() => this.playTone(135, 0.09, 'sine', 0.03), 55);
  }

  public playSporeLeap() {
    this.playTone(280, 0.14, 'sawtooth', 0.075);
    setTimeout(() => this.playTone(190, 0.12, 'triangle', 0.06), 60);
  }

  public playCauldronBubble(ready: boolean, spoiled: boolean) {
    if (spoiled) {
      this.playTone(170, 0.16, 'sawtooth', 0.075);
      setTimeout(() => this.playTone(125, 0.22, 'sawtooth', 0.07), 80);
      return;
    }
    this.playTone(320, 0.09, 'sine', 0.06);
    setTimeout(() => this.playTone(430, 0.09, 'sine', 0.055), 70);
    setTimeout(() => this.playTone(ready ? 640 : 510, ready ? 0.16 : 0.08, 'triangle', 0.065), 145);
    if (ready) {
      setTimeout(() => this.playTone(860, 0.2, 'sine', 0.06), 240);
    }
  }

  public playCauldronEmpty() {
    this.playTone(240, 0.1, 'triangle', 0.055);
    setTimeout(() => this.playTone(175, 0.14, 'sine', 0.055), 65);
    setTimeout(() => this.playTone(125, 0.18, 'sine', 0.045), 140);
  }

  public playBottlingPotion() {
    this.playTone(540, 0.08, 'sine', 0.06);
    setTimeout(() => this.playTone(680, 0.11, 'triangle', 0.065), 75);
    setTimeout(() => this.playTone(910, 0.16, 'sine', 0.07), 160);
  }

  public playBoxPack() {
    this.playTone(260, 0.07, 'square', 0.045);
    setTimeout(() => this.playTone(390, 0.09, 'triangle', 0.05), 65);
  }

  public playBoxSeal() {
    this.playTone(310, 0.08, 'triangle', 0.06);
    setTimeout(() => this.playTone(440, 0.09, 'triangle', 0.06), 75);
    setTimeout(() => this.playTone(620, 0.14, 'sine', 0.07), 160);
  }

  public playOilBarrelRefill() {
    const notes = [210, 260, 320, 410];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.12, 'sine', 0.065), idx * 85);
    });
  }

  public playWateringPour() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = 0.88;

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 1.0);

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1450, now);
    bandpass.frequency.exponentialRampToValueAtTime(840, now + duration);
    bandpass.Q.value = 1.65;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 2200;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.14);
    gain.gain.setValueAtTime(0.068, now + 0.56);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(bandpass);
    bandpass.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(this.getBus(ctx, 'sfx'));

    src.start(now);
    src.stop(now + duration + 0.02);

    const dropNotes = [610, 760, 640, 840, 560];
    dropNotes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.065, 'sine', 0.022, 'sfx'), 110 + i * 130);
    });
  }

  public playBackpackOpen() {
    this.playTone(210, 0.09, 'triangle', 0.055, 'sfx');
    setTimeout(() => this.playTone(340, 0.08, 'sine', 0.045, 'sfx'), 65);
    setTimeout(() => this.playTone(480, 0.06, 'triangle', 0.04, 'sfx'), 140);
  }

  public playBackpackClose() {
    this.playTone(410, 0.06, 'triangle', 0.045, 'sfx');
    setTimeout(() => this.playTone(250, 0.09, 'triangle', 0.05, 'sfx'), 75);
  }

  public playBackpackHover() {
    this.playTone(580, 0.035, 'sine', 0.018, 'sfx');
  }

  public playBadgeUnlock() {
    const fanfare: Array<{ freq: number; dur: number; delay: number }> = [
      { freq: 523.25, dur: 0.09, delay: 0 },
      { freq: 659.25, dur: 0.09, delay: 80 },
      { freq: 783.99, dur: 0.1, delay: 160 },
      { freq: 1046.5, dur: 0.24, delay: 250 },
    ];
    fanfare.forEach((n) => {
      setTimeout(() => this.playTone(n.freq, n.dur, 'square', 0.055, 'voices'), n.delay);
    });
  }

  public playWakeUpChime() {
    const notes: Array<{ freq: number; dur: number; delay: number }> = [
      { freq: 392.0, dur: 0.14, delay: 0 },
      { freq: 493.88, dur: 0.16, delay: 110 },
      { freq: 587.33, dur: 0.24, delay: 230 },
    ];
    notes.forEach((n) => {
      setTimeout(() => this.playTone(n.freq, n.dur, 'triangle', 0.036, 'voices'), n.delay);
    });
  }

  private playHearthCrackle(hearthProfile?: CabinHearthAudioProfile) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const scale = hearthProfile?.crackleGainScale ?? 1.0;
    const dur = 0.032 + Math.random() * 0.038;
    const jitterX = (Math.random() - 0.5) * 0.16;
    const jitterZ = (Math.random() - 0.5) * 0.16;
    const out = this.createSpatialOutput3D(
      ctx,
      CABIN_HEARTH_POS.x + jitterX,
      CABIN_HEARTH_POS.y,
      CABIN_HEARTH_POS.z + jitterZ,
      1.15,
      8.5,
      1.45,
      hearthProfile?.stereoPan ?? -0.35,
      hearthProfile?.spatialAttenuation ?? 0.65,
      'ambience'
    );

    // Warm woody ember crackle
    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 0.12);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(920 + Math.random() * 980, now);
    bp.Q.value = 2.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime((0.011 + Math.random() * 0.01) * scale, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + dur + 0.02);

    // Occasional soft low ember puff for cozy warmth
    if (Math.random() < 0.42) {
      const puffSrc = ctx.createBufferSource();
      puffSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.16);
      const puffLp = ctx.createBiquadFilter();
      puffLp.type = 'lowpass';
      puffLp.frequency.setValueAtTime(320 + Math.random() * 140, now);
      const puffGain = ctx.createGain();
      puffGain.gain.setValueAtTime(0.0005, now);
      puffGain.gain.linearRampToValueAtTime(0.014 * scale, now + 0.022);
      puffGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.14);
      puffSrc.connect(puffLp);
      puffLp.connect(puffGain);
      puffGain.connect(out);
      puffSrc.start(now);
      puffSrc.stop(now + 0.16);
    }

    this.scheduleDisconnect(out, 220);
  }

  public updateCampfireAudio(
    dt: number,
    nearestPos: { x: number; y: number; z: number } | null,
    dist: number,
    inCabin: boolean
  ) {
    const ctx = this.ctx;
    if (!ctx || this.muted || inCabin || !nearestPos || !Number.isFinite(dist) || dist > 18) {
      return;
    }
    this.forestCampfireCrackleTimer -= dt;
    if (this.forestCampfireCrackleTimer > 0) return;
    this.forestCampfireCrackleTimer = 0.24 + Math.random() * 0.56;

    const now = ctx.currentTime;
    const atten = Math.max(0.08, Math.min(1, 1 - dist / 18));
    const dx = nearestPos.x - this.lastListenerPos.x;
    const dz = nearestPos.z - this.lastListenerPos.z;
    const rightX = -this.lastListenerFwd.z;
    const rightZ = this.lastListenerFwd.x;
    const horiz = Math.hypot(dx, dz) || 1;
    const pan = Math.max(-0.92, Math.min(0.92, (dx * rightX + dz * rightZ) / horiz));

    const out = this.createSpatialOutput3D(
      ctx,
      nearestPos.x + (Math.random() - 0.5) * 0.22,
      nearestPos.y + 0.35,
      nearestPos.z + (Math.random() - 0.5) * 0.22,
      1.35,
      18.0,
      1.35,
      pan,
      atten,
      'ambience'
    );

    const dur = 0.036 + Math.random() * 0.044;
    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 0.14);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(880 + Math.random() * 1050, now);
    bp.Q.value = 2.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime((0.015 + Math.random() * 0.012) * atten, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + dur + 0.02);

    if (Math.random() < 0.48) {
      const puffSrc = ctx.createBufferSource();
      puffSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.18);
      const puffLp = ctx.createBiquadFilter();
      puffLp.type = 'lowpass';
      puffLp.frequency.setValueAtTime(290 + Math.random() * 140, now);
      const puffGain = ctx.createGain();
      puffGain.gain.setValueAtTime(0.0005, now);
      puffGain.gain.linearRampToValueAtTime(0.016 * atten, now + 0.024);
      puffGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
      puffSrc.connect(puffLp);
      puffLp.connect(puffGain);
      puffGain.connect(out);
      puffSrc.start(now);
      puffSrc.stop(now + 0.18);
    }

    this.scheduleDisconnect(out, 240);
  }

  public playCampfireWarmthBoost() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 0.34);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, now);
    lp.frequency.exponentialRampToValueAtTime(260, now + 0.3);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.getBus(ctx, 'sfx'));
    src.start(now);
    src.stop(now + 0.34);
    this.scheduleDisconnect(g, 380);

    this.playTone(329.63, 0.13, 'sine', 0.036, 'sfx');
    setTimeout(() => this.playTone(440.0, 0.14, 'sine', 0.038, 'sfx'), 85);
    setTimeout(() => this.playTone(554.37, 0.2, 'triangle', 0.034, 'sfx'), 175);
  }

  public playLampCordPull(turnedOn: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // 1. Subtle linen cord slide/rustle
    const cordSrc = ctx.createBufferSource();
    cordSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.14);
    const cordBp = ctx.createBiquadFilter();
    cordBp.type = 'bandpass';
    cordBp.frequency.setValueAtTime(1350, now);
    cordBp.frequency.exponentialRampToValueAtTime(860, now + 0.075);
    cordBp.Q.value = 1.8;

    const cordGain = ctx.createGain();
    cordGain.gain.setValueAtTime(0.0006, now);
    cordGain.gain.linearRampToValueAtTime(0.032, now + 0.014);
    cordGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.085);

    cordSrc.connect(cordBp);
    cordBp.connect(cordGain);
    cordGain.connect(this.getBus(ctx, 'sfx'));
    cordSrc.start(now);
    cordSrc.stop(now + 0.095);
    this.scheduleDisconnect(cordGain, 150);

    // 2. Crisp wood & brass chain click
    const clickTime = now + 0.048;
    const clickOsc = ctx.createOscillator();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(turnedOn ? 690 : 540, clickTime);
    clickOsc.frequency.exponentialRampToValueAtTime(turnedOn ? 270 : 195, clickTime + 0.042);

    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.0008, clickTime);
    clickGain.gain.linearRampToValueAtTime(0.068, clickTime + 0.003);
    clickGain.gain.exponentialRampToValueAtTime(0.0006, clickTime + 0.052);

    clickOsc.connect(clickGain);
    clickGain.connect(this.getBus(ctx, 'sfx'));
    clickOsc.start(clickTime);
    clickOsc.stop(clickTime + 0.06);

    // 3. Soft warm brass/wood overtone confirming state
    const chimeTime = now + 0.065;
    const chimeOsc = ctx.createOscillator();
    chimeOsc.type = 'sine';
    chimeOsc.frequency.setValueAtTime(turnedOn ? 587.33 : 392.0, chimeTime);
    chimeOsc.frequency.exponentialRampToValueAtTime(turnedOn ? 783.99 : 311.13, chimeTime + 0.09);

    const chimeGain = ctx.createGain();
    chimeGain.gain.setValueAtTime(0.0006, chimeTime);
    chimeGain.gain.linearRampToValueAtTime(0.026, chimeTime + 0.012);
    chimeGain.gain.exponentialRampToValueAtTime(0.0006, chimeTime + 0.11);

    chimeOsc.connect(chimeGain);
    chimeGain.connect(this.getBus(ctx, 'sfx'));
    chimeOsc.start(chimeTime);
    chimeOsc.stop(chimeTime + 0.12);
  }

  public playCurtainSlide(opened: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dur = 0.22;

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 0.28);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(opened ? 740 : 1220, now);
    bp.frequency.exponentialRampToValueAtTime(opened ? 1320 : 620, now + dur);
    bp.Q.value = 1.25;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0006, now);
    gain.gain.linearRampToValueAtTime(0.048, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.getBus(ctx, 'sfx'));
    src.start(now);
    src.stop(now + dur + 0.02);
    this.scheduleDisconnect(gain, 280);

    // Subtle wooden curtain-ring clacks
    [0.02, 0.085].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + offset;
      osc.frequency.setValueAtTime(420 + i * 70, t);
      osc.frequency.exponentialRampToValueAtTime(230, t + 0.032);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0006, t);
      g.gain.linearRampToValueAtTime(0.022, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0006, t + 0.036);
      osc.connect(g);
      g.connect(this.getBus(ctx, 'sfx'));
      osc.start(t);
      osc.stop(t + 0.042);
    });
  }

  public playCabinDoorToggle(opening: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // 1. Brass latch click
    const latchOsc = ctx.createOscillator();
    latchOsc.type = 'triangle';
    const latchT = opening ? now : now + 0.16;
    latchOsc.frequency.setValueAtTime(opening ? 520 : 410, latchT);
    latchOsc.frequency.exponentialRampToValueAtTime(opening ? 310 : 590, latchT + 0.042);
    const latchGain = ctx.createGain();
    latchGain.gain.setValueAtTime(0.0006, latchT);
    latchGain.gain.linearRampToValueAtTime(0.052, latchT + 0.004);
    latchGain.gain.exponentialRampToValueAtTime(0.0006, latchT + 0.048);
    latchOsc.connect(latchGain);
    latchGain.connect(this.getBus(ctx, 'sfx'));
    latchOsc.start(latchT);
    latchOsc.stop(latchT + 0.055);

    // 2. Soft rustic oak timber creak & air sweep
    const woodDur = opening ? 0.24 : 0.19;
    const woodSrc = ctx.createBufferSource();
    woodSrc.buffer = this.createPinkNoiseBuffer(ctx, woodDur + 0.06);
    const woodBp = ctx.createBiquadFilter();
    woodBp.type = 'bandpass';
    woodBp.frequency.setValueAtTime(opening ? 210 : 280, now);
    woodBp.frequency.exponentialRampToValueAtTime(opening ? 340 : 140, now + woodDur);
    woodBp.Q.value = 1.9;

    const woodGain = ctx.createGain();
    woodGain.gain.setValueAtTime(0.0006, now);
    woodGain.gain.linearRampToValueAtTime(0.045, now + 0.04);
    woodGain.gain.exponentialRampToValueAtTime(0.0006, now + woodDur);

    woodSrc.connect(woodBp);
    woodBp.connect(woodGain);
    woodGain.connect(this.getBus(ctx, 'sfx'));
    woodSrc.start(now);
    woodSrc.stop(now + woodDur + 0.02);
    this.scheduleDisconnect(woodGain, 320);

    // 3. Snug wood thud when shutting
    if (!opening) {
      const thudT = now + 0.145;
      const thudOsc = ctx.createOscillator();
      thudOsc.type = 'sine';
      thudOsc.frequency.setValueAtTime(102, thudT);
      thudOsc.frequency.exponentialRampToValueAtTime(48, thudT + 0.085);
      const thudGain = ctx.createGain();
      thudGain.gain.setValueAtTime(0.0008, thudT);
      thudGain.gain.linearRampToValueAtTime(0.065, thudT + 0.008);
      thudGain.gain.exponentialRampToValueAtTime(0.0006, thudT + 0.095);
      thudOsc.connect(thudGain);
      thudGain.connect(this.getBus(ctx, 'sfx'));
      thudOsc.start(thudT);
      thudOsc.stop(thudT + 0.105);
    }
  }

  public playStudyPickupClothAndStrap() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // Stage 1 (0.0s..0.4s): Soft linen & backpack fabric rustle
    const clothSrc = ctx.createBufferSource();
    clothSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.55);
    const clothBp = ctx.createBiquadFilter();
    clothBp.type = 'bandpass';
    clothBp.frequency.setValueAtTime(680, now);
    clothBp.frequency.exponentialRampToValueAtTime(1180, now + 0.25);
    clothBp.frequency.exponentialRampToValueAtTime(520, now + 0.5);
    clothBp.Q.value = 1.15;
    const clothGain = ctx.createGain();
    clothGain.gain.setValueAtTime(0.0008, now);
    clothGain.gain.linearRampToValueAtTime(0.055, now + 0.08);
    clothGain.gain.linearRampToValueAtTime(0.032, now + 0.28);
    clothGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.52);
    clothSrc.connect(clothBp);
    clothBp.connect(clothGain);
    clothGain.connect(this.getBus(ctx, 'sfx'));
    clothSrc.start(now);
    clothSrc.stop(now + 0.54);
    this.scheduleDisconnect(clothGain, 620);

    // Stage 2 (0.4s..1.0s): Camera leather strap lifting over the head
    const strapT = now + 0.4;
    const strapSrc = ctx.createBufferSource();
    strapSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.52);
    const strapBp = ctx.createBiquadFilter();
    strapBp.type = 'bandpass';
    strapBp.frequency.setValueAtTime(480, strapT);
    strapBp.frequency.exponentialRampToValueAtTime(980, strapT + 0.28);
    strapBp.frequency.exponentialRampToValueAtTime(620, strapT + 0.48);
    strapBp.Q.value = 1.5;
    const strapGain = ctx.createGain();
    strapGain.gain.setValueAtTime(0.0008, strapT);
    strapGain.gain.linearRampToValueAtTime(0.052, strapT + 0.09);
    strapGain.gain.exponentialRampToValueAtTime(0.0006, strapT + 0.5);
    strapSrc.connect(strapBp);
    strapBp.connect(strapGain);
    strapGain.connect(this.getBus(ctx, 'sfx'));
    strapSrc.start(strapT);
    strapSrc.stop(strapT + 0.52);
    this.scheduleDisconnect(strapGain, 980);

    // Stage 3-4 (~1.25s): Soft cloth settle as camera rests onto chest
    const settleT = now + 1.22;
    const settleSrc = ctx.createBufferSource();
    settleSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.26);
    const settleBp = ctx.createBiquadFilter();
    settleBp.type = 'bandpass';
    settleBp.frequency.setValueAtTime(420, settleT);
    settleBp.frequency.exponentialRampToValueAtTime(260, settleT + 0.22);
    settleBp.Q.value = 1.4;
    const settleGain = ctx.createGain();
    settleGain.gain.setValueAtTime(0.0008, settleT);
    settleGain.gain.linearRampToValueAtTime(0.038, settleT + 0.05);
    settleGain.gain.exponentialRampToValueAtTime(0.0006, settleT + 0.24);
    settleSrc.connect(settleBp);
    settleBp.connect(settleGain);
    settleGain.connect(this.getBus(ctx, 'sfx'));
    settleSrc.start(settleT);
    settleSrc.stop(settleT + 0.25);
    this.scheduleDisconnect(settleGain, 1520);

    this.playTone(440, 0.09, 'triangle', 0.032, 'sfx');
    setTimeout(() => this.playTone(587.33, 0.14, 'sine', 0.035, 'sfx'), 420);
  }

  public playPolaroidShutter() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // 1. Crisp mechanical double-leaf shutter snap
    const snapSrc = ctx.createBufferSource();
    snapSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.11);
    const snapHp = ctx.createBiquadFilter();
    snapHp.type = 'highpass';
    snapHp.frequency.value = 1650;
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.001, now);
    snapGain.gain.linearRampToValueAtTime(0.11, now + 0.004);
    snapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
    snapSrc.connect(snapHp);
    snapHp.connect(snapGain);
    snapGain.connect(this.getBus(ctx, 'sfx'));
    snapSrc.start(now);
    snapSrc.stop(now + 0.085);
    this.scheduleDisconnect(snapGain, 150);

    // 2. Shutter spring click + subtle flash capacitor chirp
    const clickOsc = ctx.createOscillator();
    clickOsc.type = 'square';
    clickOsc.frequency.setValueAtTime(980, now);
    clickOsc.frequency.exponentialRampToValueAtTime(220, now + 0.032);
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.055, now);
    clickGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.036);
    clickOsc.connect(clickGain);
    clickGain.connect(this.getBus(ctx, 'sfx'));
    clickOsc.start(now);
    clickOsc.stop(now + 0.042);

    const flashOsc = ctx.createOscillator();
    flashOsc.type = 'sine';
    flashOsc.frequency.setValueAtTime(1620, now + 0.025);
    flashOsc.frequency.exponentialRampToValueAtTime(2480, now + 0.16);
    const flashGain = ctx.createGain();
    flashGain.gain.setValueAtTime(0.0006, now + 0.025);
    flashGain.gain.linearRampToValueAtTime(0.024, now + 0.045);
    flashGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
    flashOsc.connect(flashGain);
    flashGain.connect(this.getBus(ctx, 'sfx'));
    flashOsc.start(now + 0.025);
    flashOsc.stop(now + 0.19);
  }

  public playPolaroidDevelop() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // 1. Classic Polaroid film motor ejection whir (0.0 -> 0.42s)
    const whirOsc = ctx.createOscillator();
    whirOsc.type = 'sawtooth';
    whirOsc.frequency.setValueAtTime(142, now);
    whirOsc.frequency.linearRampToValueAtTime(178, now + 0.16);
    whirOsc.frequency.linearRampToValueAtTime(128, now + 0.4);
    const whirBp = ctx.createBiquadFilter();
    whirBp.type = 'bandpass';
    whirBp.frequency.value = 520;
    whirBp.Q.value = 1.9;
    const whirGain = ctx.createGain();
    whirGain.gain.setValueAtTime(0.0008, now);
    whirGain.gain.linearRampToValueAtTime(0.055, now + 0.04);
    whirGain.gain.setValueAtTime(0.048, now + 0.3);
    whirGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.43);
    whirOsc.connect(whirBp);
    whirBp.connect(whirGain);
    whirGain.connect(this.getBus(ctx, 'sfx'));
    whirOsc.start(now);
    whirOsc.stop(now + 0.45);

    // 2. Crisp paper-roller slide & gentle developing shimmer
    const slideSrc = ctx.createBufferSource();
    slideSrc.buffer = this.createPinkNoiseBuffer(ctx, 0.55);
    const slideBp = ctx.createBiquadFilter();
    slideBp.type = 'bandpass';
    slideBp.frequency.setValueAtTime(1450, now);
    slideBp.frequency.exponentialRampToValueAtTime(2200, now + 0.38);
    slideBp.Q.value = 1.4;
    const slideGain = ctx.createGain();
    slideGain.gain.setValueAtTime(0.0006, now);
    slideGain.gain.linearRampToValueAtTime(0.036, now + 0.06);
    slideGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.44);
    slideSrc.connect(slideBp);
    slideBp.connect(slideGain);
    slideGain.connect(this.getBus(ctx, 'sfx'));
    slideSrc.start(now);
    slideSrc.stop(now + 0.46);
    this.scheduleDisconnect(slideGain, 550);
  }

  public playBestiaryBookToggle(opening: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // Soft leather thump + brass clasp
    const thumpOsc = ctx.createOscillator();
    thumpOsc.type = 'triangle';
    thumpOsc.frequency.setValueAtTime(opening ? 135 : 175, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(opening ? 210 : 88, now + 0.08);
    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(0.001, now);
    thumpGain.gain.linearRampToValueAtTime(0.055, now + 0.008);
    thumpGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.095);
    thumpOsc.connect(thumpGain);
    thumpGain.connect(this.getBus(ctx, 'sfx'));
    thumpOsc.start(now);
    thumpOsc.stop(now + 0.1);

    this.playTone(opening ? 620 : 410, 0.05, 'sine', 0.025, 'sfx');
  }

  public playBestiaryPageFlip() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 0.2);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(980, now);
    bp.frequency.exponentialRampToValueAtTime(2150, now + 0.14);
    bp.Q.value = 1.3;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0006, now);
    gain.gain.linearRampToValueAtTime(0.046, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.16);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.getBus(ctx, 'sfx'));
    src.start(now);
    src.stop(now + 0.17);
    this.scheduleDisconnect(gain, 240);
  }

  public playParchmentScroll(opening: boolean, cascade = false) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    const triggerRustle = (
      offsetSec: number,
      durSec: number,
      freqStart: number,
      freqEnd: number,
      peakGain: number
    ) => {
      const start = now + offsetSec;
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, durSec + 0.08);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(freqStart, start);
      bp.frequency.exponentialRampToValueAtTime(freqEnd, start + durSec * 0.88);
      bp.Q.value = opening ? 1.15 : 1.28;

      const hs = ctx.createBiquadFilter();
      hs.type = 'lowpass';
      hs.frequency.setValueAtTime(opening ? 3400 : 2800, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0005, start);
      gain.gain.linearRampToValueAtTime(peakGain, start + Math.min(0.045, durSec * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0005, start + durSec);

      src.connect(bp);
      bp.connect(hs);
      hs.connect(gain);
      gain.connect(this.getBus(ctx, 'sfx'));
      src.start(start);
      src.stop(start + durSec + 0.03);
      this.scheduleDisconnect(gain, (offsetSec + durSec) * 1000 + 120);
    };

    if (opening) {
      if (cascade) {
        triggerRustle(0, 0.34, 680, 1780, 0.038);
        triggerRustle(0.06, 0.34, 780, 1940, 0.032);
        triggerRustle(0.12, 0.35, 860, 2100, 0.03);
      } else {
        triggerRustle(0, 0.39, 620, 1880, 0.046);
      }
      return;
    }

    // Closing: soft descending paper roll + subtle wooden cylinder settle
    triggerRustle(0, cascade ? 0.28 : 0.29, 1760, 560, cascade ? 0.044 : 0.04);
    if (cascade) {
      triggerRustle(0.045, 0.24, 1540, 520, 0.028);
    }

    const settleAt = now + 0.21;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, settleAt);
    osc.frequency.exponentialRampToValueAtTime(92, settleAt + 0.065);
    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.0005, settleAt);
    oscGain.gain.linearRampToValueAtTime(0.022, settleAt + 0.012);
    oscGain.gain.exponentialRampToValueAtTime(0.0005, settleAt + 0.075);
    osc.connect(oscGain);
    oscGain.connect(this.getBus(ctx, 'sfx'));
    osc.start(settleAt);
    osc.stop(settleAt + 0.085);
    this.scheduleDisconnect(oscGain, 380);
  }

  public isJumpscareAudioPlaying(): boolean {
    return this.jumpscareActive;
  }

  /**
   * Starts a continuous, looping scream + weeping cry sound that holds at full intensity
   * until `stopJumpscareScreamCry()` is called at the exact moment the jumpscare vanishes.
   */
  public startJumpscareScreamCry() {
    this.stopJumpscareScreamCry();
    if (this.muted) return;
    this.jumpscareActive = true;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(0.24, now + 0.025);
    masterGain.connect(this.getBus(ctx, 'voices'));

    // 1. Continuous looping shriek breath / rasp noise
    const breathSrc = ctx.createBufferSource();
    breathSrc.buffer = this.createSeamlessRainNoiseBuffer(ctx, 2.4);
    breathSrc.loop = true;
    const breathBp = ctx.createBiquadFilter();
    breathBp.type = 'bandpass';
    breathBp.frequency.value = 1280;
    breathBp.Q.value = 1.65;
    const breathLfo = ctx.createOscillator();
    breathLfo.type = 'sine';
    breathLfo.frequency.value = 6.2;
    const breathLfoGain = ctx.createGain();
    breathLfoGain.gain.value = 420;
    breathLfo.connect(breathLfoGain);
    breathLfoGain.connect(breathBp.frequency);
    const breathGain = ctx.createGain();
    breathGain.gain.value = 0.46;
    breathSrc.connect(breathBp);
    breathBp.connect(breathGain);
    breathGain.connect(masterGain);
    breathSrc.start(now);
    breathLfo.start(now);

    // 2. Piercing dissonant dual-oscillator scream (continuous wail + vibrato, zero decay)
    const shriekA = ctx.createOscillator();
    shriekA.type = 'sawtooth';
    shriekA.frequency.value = 605;
    const shriekB = ctx.createOscillator();
    shriekB.type = 'sawtooth';
    shriekB.frequency.value = 646;

    const vibratoLfo = ctx.createOscillator();
    vibratoLfo.type = 'sine';
    vibratoLfo.frequency.value = 5.9;
    const vibratoGain = ctx.createGain();
    vibratoGain.gain.value = 48;
    vibratoLfo.connect(vibratoGain);
    vibratoGain.connect(shriekA.frequency);
    vibratoGain.connect(shriekB.frequency);

    const wailLfo = ctx.createOscillator();
    wailLfo.type = 'triangle';
    wailLfo.frequency.value = 1.35;
    const wailGain = ctx.createGain();
    wailGain.gain.value = 115;
    wailLfo.connect(wailGain);
    wailGain.connect(shriekA.frequency);
    wailGain.connect(shriekB.frequency);

    const shriekFilter = ctx.createBiquadFilter();
    shriekFilter.type = 'bandpass';
    shriekFilter.frequency.value = 1480;
    shriekFilter.Q.value = 1.35;
    const shriekGain = ctx.createGain();
    shriekGain.gain.value = 0.26;
    shriekA.connect(shriekFilter);
    shriekB.connect(shriekFilter);
    shriekFilter.connect(shriekGain);
    shriekGain.connect(masterGain);
    shriekA.start(now);
    shriekB.start(now);
    vibratoLfo.start(now);
    wailLfo.start(now);

    // 3. Trembling weeping / sobbing voice ("choro" tremolo oscillating continuously)
    const cryOscA = ctx.createOscillator();
    cryOscA.type = 'triangle';
    cryOscA.frequency.value = 345;
    const cryOscB = ctx.createOscillator();
    cryOscB.type = 'sawtooth';
    cryOscB.frequency.value = 352;

    const sobPitchLfo = ctx.createOscillator();
    sobPitchLfo.type = 'sawtooth';
    sobPitchLfo.frequency.value = 1.15;
    const sobPitchGain = ctx.createGain();
    sobPitchGain.gain.value = -58;
    sobPitchLfo.connect(sobPitchGain);
    sobPitchGain.connect(cryOscA.frequency);
    sobPitchGain.connect(cryOscB.frequency);

    const cryFilter = ctx.createBiquadFilter();
    cryFilter.type = 'lowpass';
    cryFilter.frequency.value = 980;
    cryFilter.Q.value = 1.1;

    const cryGain = ctx.createGain();
    cryGain.gain.value = 0.24;
    const sobAmpLfo = ctx.createOscillator();
    sobAmpLfo.type = 'sine';
    sobAmpLfo.frequency.value = 3.85;
    const sobAmpGain = ctx.createGain();
    sobAmpGain.gain.value = 0.14;
    sobAmpLfo.connect(sobAmpGain);
    sobAmpGain.connect(cryGain.gain);

    cryOscA.connect(cryFilter);
    cryOscB.connect(cryFilter);
    cryFilter.connect(cryGain);
    cryGain.connect(masterGain);
    cryOscA.start(now);
    cryOscB.start(now);
    sobPitchLfo.start(now);
    sobAmpLfo.start(now);

    this.jumpscareNodes = [
      breathSrc,
      breathBp,
      breathLfo,
      breathLfoGain,
      breathGain,
      shriekA,
      shriekB,
      vibratoLfo,
      vibratoGain,
      wailLfo,
      wailGain,
      shriekFilter,
      shriekGain,
      cryOscA,
      cryOscB,
      sobPitchLfo,
      sobPitchGain,
      cryFilter,
      cryGain,
      sobAmpLfo,
      sobAmpGain,
      masterGain,
    ];
  }

  public stopJumpscareScreamCry() {
    this.jumpscareActive = false;
    if (this.jumpscareNodes.length === 0) return;
    for (const node of this.jumpscareNodes) {
      this.stopAndDisconnect(node);
    }
    this.jumpscareNodes = [];
  }

  private stopAndDisconnect(node: { stop?: () => void; disconnect: () => void } | null) {
    if (!node) return;
    if (node.stop) {
      try {
        node.stop();
      } catch {
        // ignore
      }
    }
    try {
      node.disconnect();
    } catch {
      // ignore
    }
  }

  public dispose() {
    this.stopJumpscareScreamCry();
    this.stopAndDisconnect(this.droneOsc);
    this.droneOsc = null;
    this.stopAndDisconnect(this.droneGain);
    this.droneGain = null;

    this.stopAndDisconnect(this.windSource);
    this.windSource = null;
    this.stopAndDisconnect(this.windLfo);
    this.windLfo = null;
    this.stopAndDisconnect(this.windGain);
    this.windGain = null;

    this.stopAndDisconnect(this.wingNoiseSource);
    this.wingNoiseSource = null;
    this.stopAndDisconnect(this.wingNoiseFilter);
    this.wingNoiseFilter = null;
    this.stopAndDisconnect(this.wingNoiseGain);
    this.wingNoiseGain = null;
    this.stopAndDisconnect(this.wingFilter);
    this.wingFilter = null;
    this.stopAndDisconnect(this.wingGain);
    this.wingGain = null;
    this.stopAndDisconnect(this.wingPanner);
    this.wingPanner = null;
    this.stopAndDisconnect(this.wingFallbackStereoPanner);
    this.wingFallbackStereoPanner = null;
    this.stopAndDisconnect(this.wingFallbackDistGain);
    this.wingFallbackDistGain = null;

    this.stopAndDisconnect(this.flightWindSource);
    this.flightWindSource = null;
    this.stopAndDisconnect(this.flightWindFilter);
    this.flightWindFilter = null;
    this.stopAndDisconnect(this.flightWindSmoothFilter);
    this.flightWindSmoothFilter = null;
    this.stopAndDisconnect(this.flightWindPanner);
    this.flightWindPanner = null;
    this.stopAndDisconnect(this.flightWindGain);
    this.flightWindGain = null;

    this.stopAndDisconnect(this.rainLightSource);
    this.rainLightSource = null;
    this.stopAndDisconnect(this.rainLightFilter);
    this.rainLightFilter = null;
    this.stopAndDisconnect(this.rainLightGain);
    this.rainLightGain = null;

    this.stopAndDisconnect(this.rainHeavySource);
    this.rainHeavySource = null;
    this.stopAndDisconnect(this.rainHeavyFilter);
    this.rainHeavyFilter = null;
    this.stopAndDisconnect(this.rainHeavyGain);
    this.rainHeavyGain = null;

    this.stopAndDisconnect(this.hearthSource);
    this.hearthSource = null;
    this.stopAndDisconnect(this.hearthFilter);
    this.hearthFilter = null;
    this.stopAndDisconnect(this.hearthGain);
    this.hearthGain = null;
    this.stopAndDisconnect(this.hearthPanner);
    this.hearthPanner = null;
    this.stopAndDisconnect(this.hearthFallbackDistGain);
    this.hearthFallbackDistGain = null;
    this.stopAndDisconnect(this.hearthFallbackStereoPanner);
    this.hearthFallbackStereoPanner = null;

    this.stopAndDisconnect(this.sfxBus);
    this.sfxBus = null;
    this.stopAndDisconnect(this.ambienceBus);
    this.ambienceBus = null;
    this.stopAndDisconnect(this.voicesBus);
    this.voicesBus = null;
    this.stopAndDisconnect(this.masterBus);
    this.masterBus = null;
    this.stopAndDisconnect(this.masterCompressor);
    this.masterCompressor = null;

    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
