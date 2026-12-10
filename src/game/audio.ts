import { CABIN_CENTER, PIER_CENTER, TOWN_B } from './physics';
import { bridgeDeckHeightAt, distanceToAnyRoad } from './routes';
import { TOWN_METADATA } from './townCatalog';

export type FootstepSurface = 'wood' | 'grass' | 'stone';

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
  // Canal wooden plank bridges inside Ponte do Espelho d'Água
  if (Math.abs(x - TOWN_B.x) <= 2.35) {
    for (const bz of [-10.2, 0, 10.2]) {
      if (Math.abs(z - (TOWN_B.z + bz)) <= 3.25) {
        return 'wood';
      }
    }
  }
  // Paved town plazas/streets or cobblestone roads
  for (const t of TOWN_METADATA) {
    if (Math.abs(x - t.center.x) <= 13.0 && Math.abs(z - t.center.z) <= 13.0) {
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
    (isNear ? 0.34 - distNorm * 0.06 : 0.16 - distNorm * 0.05) * shelterMult;
  const lowpassStartHz = isNear
    ? (input.outdoors ? 1480 - distNorm * 420 : 420)
    : (input.outdoors ? 340 - distNorm * 110 : 160);
  const lowpassEndHz = isNear ? 68 : 50;

  const crackGain = isNear
    ? (0.21 - distNorm * 0.06) * shelterMult
    : 0.022 * (1 - distNorm * 0.45) * shelterMult;
  const subGain = isNear ? 0.22 * shelterMult : 0.048 * shelterMult;

  const echoDelaySec = isNear
    ? 0.46 + distNorm * 0.14
    : 0.68 + distNorm * 0.24;
  const echoGain =
    (isNear ? 0.115 : 0.068) * shelterMult;
  const strikeSparkGain = isNear
    ? 0.15 * shelterMult
    : 0.028 * shelterMult;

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

export class GameAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private droneGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private windGain: GainNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private windLfo: OscillatorNode | null = null;
  private creakTimer = 4.5;
  private nightAmbientTimer = 2.2;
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

  // Cozy cabin hearth fire bed + subtle ember crackle timer
  private hearthSource: AudioBufferSourceNode | null = null;
  private hearthFilter: BiquadFilterNode | null = null;
  private hearthGain: GainNode | null = null;
  private hearthCrackleTimer = 0.8;

  private lastListenerPos = { x: 0, y: 0, z: 0 };
  private lastListenerFwd = { x: 0, y: 0, z: -1 };
  private nextWingBeatTime = 0;
  private wingBeatParity = 0;

  public setMuted(muted: boolean) {
    this.muted = muted;
    const now = this.ctx?.currentTime ?? 0;
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(muted ? 0 : 0.02, now, 0.08);
    }
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(muted ? 0 : 0.015, now, 0.12);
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
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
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
        panner.connect(ctx.destination);
        this.wingPanner = panner;
      } else {
        const distGain = ctx.createGain();
        distGain.gain.value = 1;
        wingGain.connect(distGain);
        if (typeof ctx.createStereoPanner === 'function') {
          const stereoPanner = ctx.createStereoPanner();
          distGain.connect(stereoPanner);
          stereoPanner.connect(ctx.destination);
          this.wingFallbackStereoPanner = stereoPanner;
        } else {
          distGain.connect(ctx.destination);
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
        panner.connect(ctx.destination);
        this.flightWindPanner = panner;
      } else {
        gain.connect(ctx.destination);
      }

      src.start();
      this.flightWindSource = src;
      this.flightWindFilter = bandpass;
      this.flightWindSmoothFilter = smoothLp;
      this.flightWindGain = gain;
    }

    if (!this.rainLightGain) {
      const lightSrc = ctx.createBufferSource();
      lightSrc.buffer = this.createPinkNoiseBuffer(ctx, 3.0);
      lightSrc.loop = true;

      const lightFilter = ctx.createBiquadFilter();
      lightFilter.type = 'bandpass';
      lightFilter.frequency.value = 1850;
      lightFilter.Q.value = 0.65;

      const lightGain = ctx.createGain();
      lightGain.gain.value = 0;

      lightSrc.connect(lightFilter);
      lightFilter.connect(lightGain);
      lightGain.connect(ctx.destination);
      lightSrc.start();

      this.rainLightSource = lightSrc;
      this.rainLightFilter = lightFilter;
      this.rainLightGain = lightGain;
    }

    if (!this.rainHeavyGain) {
      const heavySrc = ctx.createBufferSource();
      heavySrc.buffer = this.createPinkNoiseBuffer(ctx, 3.4);
      heavySrc.loop = true;

      const heavyFilter = ctx.createBiquadFilter();
      heavyFilter.type = 'lowpass';
      heavyFilter.frequency.value = 720;
      heavyFilter.Q.value = 0.55;

      const heavyGain = ctx.createGain();
      heavyGain.gain.value = 0;

      heavySrc.connect(heavyFilter);
      heavyFilter.connect(heavyGain);
      heavyGain.connect(ctx.destination);
      heavySrc.start();

      this.rainHeavySource = heavySrc;
      this.rainHeavyFilter = heavyFilter;
      this.rainHeavyGain = heavyGain;
    }

    if (!this.hearthGain) {
      const hearthSrc = ctx.createBufferSource();
      hearthSrc.buffer = this.createPinkNoiseBuffer(ctx, 2.8);
      hearthSrc.loop = true;

      const hearthFilter = ctx.createBiquadFilter();
      hearthFilter.type = 'lowpass';
      hearthFilter.frequency.value = 340;
      hearthFilter.Q.value = 0.8;

      const hearthGain = ctx.createGain();
      hearthGain.gain.value = 0;

      hearthSrc.connect(hearthFilter);
      hearthFilter.connect(hearthGain);
      hearthGain.connect(ctx.destination);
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
      gain.connect(ctx.destination);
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
      windGain.connect(ctx.destination);

      src.start();
      lfo.start();
      this.windSource = src;
      this.windGain = windGain;
      this.windLfo = lfo;
    }

    this.ensureFlightAndWingNodes(ctx);
  }

  public updateAmbience(dt: number, nightFactor: number, outdoors: boolean, inCabin = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const nf = Math.max(0, Math.min(1, nightFactor));
    const profile = computeNightAmbienceProfile(nf, outdoors);

    if (this.droneGain) {
      const targetDrone = this.muted ? 0 : inCabin ? profile.droneGain * 0.55 : profile.droneGain;
      this.droneGain.gain.setTargetAtTime(targetDrone, now, 0.25);
    }
    if (this.windGain) {
      const targetWind = this.muted ? 0 : profile.windGain;
      this.windGain.gain.setTargetAtTime(targetWind, now, 0.35);
    }
    if (this.hearthGain) {
      const targetHearth = !this.muted && inCabin ? 0.018 + nf * 0.008 : 0;
      this.hearthGain.gain.setTargetAtTime(targetHearth, now, 0.28);
    }

    if (!this.muted && inCabin) {
      this.hearthCrackleTimer -= dt;
      if (this.hearthCrackleTimer <= 0) {
        this.hearthCrackleTimer = 0.45 + Math.random() * 1.45;
        this.playHearthCrackle();
      }
    }

    if (!this.muted && nf > 0.2) {
      if (outdoors) {
        this.creakTimer -= dt;
        if (this.creakTimer <= 0) {
          this.creakTimer = 5.5 + Math.random() * 8.5;
          this.playBranchCreak();
        }
      }

      this.nightAmbientTimer -= dt * Math.max(0.25, profile.nightEventRate);
      if (this.nightAmbientTimer <= 0) {
        this.nightAmbientTimer = outdoors ? 2.4 + Math.random() * 3.8 : 4.2 + Math.random() * 5.0;
        const roll = Math.random();
        if (outdoors) {
          if (roll < 0.45 && nf > 0.32) {
            this.playNightOwlHoot();
          } else {
            this.playNightLeafRustle();
          }
        } else {
          this.playCabinWoodCreak();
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
    gain.connect(ctx.destination);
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
    const r = clamp(rainIntensity, 0, 1);
    const shelterMult = outdoors ? 1.0 : 0.34;

    const lightTarget = (0.018 + Math.min(1, r * 1.4) * 0.048) * shelterMult;
    const heavyNorm = clamp((r - 0.32) / 0.68, 0, 1);
    const heavyTarget = heavyNorm * heavyNorm * 0.085 * shelterMult;

    if (this.rainLightFilter) {
      this.rainLightFilter.frequency.setTargetAtTime(
        outdoors ? 1650 + r * 750 : 520 + r * 140,
        now,
        0.2
      );
    }
    if (this.rainLightGain) {
      this.rainLightGain.gain.setTargetAtTime(lightTarget, now, 0.18);
    }
    if (this.rainHeavyFilter) {
      this.rainHeavyFilter.frequency.setTargetAtTime(
        outdoors ? 540 + heavyNorm * 580 : 250 + heavyNorm * 90,
        now,
        0.22
      );
    }
    if (this.rainHeavyGain) {
      this.rainHeavyGain.gain.setTargetAtTime(heavyTarget, now, 0.2);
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
    fallbackGainScale = 1
  ): AudioNode {
    const now = ctx.currentTime;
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
      panner.connect(ctx.destination);
      return panner;
    }

    const attenGain = ctx.createGain();
    attenGain.gain.setValueAtTime(fallbackGainScale, now);
    if (typeof ctx.createStereoPanner === 'function') {
      const stereo = ctx.createStereoPanner();
      stereo.pan.setValueAtTime(clamp(fallbackPan, -1, 1), now);
      attenGain.connect(stereo);
      stereo.connect(ctx.destination);
    } else {
      attenGain.connect(ctx.destination);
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
    sparkSrc.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.08);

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
    noiseSrc.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.25);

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
    echoSrc.buffer = this.createPinkNoiseBuffer(ctx, echoDur + 0.2);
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

  private connectWithRandomPan(ctx: AudioContext, source: AudioNode, panSpan = 1.6) {
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime((Math.random() - 0.5) * panSpan, ctx.currentTime);
      source.connect(panner);
      panner.connect(ctx.destination);
      return panner;
    }
    source.connect(ctx.destination);
    return null;
  }

  public playNightCricketChirp(_volumeScale = 1.0) {
    // High-pitched nocturnal cricket chirp disabled to avoid constant beeping noise.
  }

  public playNightOwlHoot() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const out = this.createStereoPannerOrPass(ctx, (Math.random() - 0.5) * 1.7);
    const basePitch = 415 + Math.random() * 65;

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
    const dur = 0.24 + Math.random() * 0.16;
    const out = this.createStereoPannerOrPass(ctx, (Math.random() - 0.5) * 1.7);

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.08);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1180 + Math.random() * 420, now);
    bp.frequency.exponentialRampToValueAtTime(580, now + dur);
    bp.Q.value = 1.45;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.022 + Math.random() * 0.012, now + dur * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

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
    const out = this.createStereoPannerOrPass(ctx, (Math.random() - 0.5) * 1.2);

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

  private createStereoPannerOrPass(ctx: AudioContext, pan: number): AudioNode {
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(clamp(pan, -1, 1), ctx.currentTime);
      panner.connect(ctx.destination);
      return panner;
    }
    const g = ctx.createGain();
    g.gain.value = 1;
    g.connect(ctx.destination);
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

    const panned = this.connectWithRandomPan(ctx, gain, 1.7);
    osc.connect(filter);
    filter.connect(gain);

    osc.start(now);
    osc.stop(now + dur + 0.02);
    if (panned) {
      this.scheduleDisconnect(panned, Math.round((dur + 0.15) * 1000));
    }
  }

  public playTone(freq: number, duration: number, type: OscillatorType = 'triangle', volume = 0.08) {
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
    gain.connect(ctx.destination);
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
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playInteract() {
    this.playTone(440, 0.11, 'triangle', 0.08);
    setTimeout(() => this.playTone(587, 0.14, 'triangle', 0.07), 65);
  }

  public playDelivery() {
    this.playTone(523.25, 0.14, 'triangle', 0.09);
    setTimeout(() => this.playTone(659.25, 0.16, 'triangle', 0.09), 90);
    setTimeout(() => this.playTone(783.99, 0.24, 'sine', 0.1), 180);
  }

  public playHurt() {
    this.playTone(130, 0.2, 'sawtooth', 0.1);
  }

  public playLanternSwitch(isBright: boolean) {
    this.playTone(isBright ? 520 : 280, 0.08, 'triangle', 0.06);
  }

  private playChipSequence(notes: RetroChipNote[], stereoPan = 0) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || notes.length === 0) return;

    const now = ctx.currentTime;
    const out = this.createStereoPannerOrPass(ctx, stereoPan);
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
    gain.connect(ctx.destination);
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
    gain.connect(ctx.destination);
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
    foldGain.connect(ctx.destination);
    foldOsc.start(foldStart);
    foldOsc.stop(foldStart + 0.09);
  }

  public playFairyScreech() {
    this.playTone(840, 0.16, 'sine', 0.07);
    setTimeout(() => this.playTone(1080, 0.14, 'triangle', 0.05), 60);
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

    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(ctx.destination);
    } else {
      osc.connect(gain);
      gain.connect(ctx.destination);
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
    gain.connect(ctx.destination);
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
    gain.connect(ctx.destination);

    src.start(now);
    src.stop(now + duration + 0.02);

    const dropNotes = [610, 760, 640, 840, 560];
    dropNotes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.065, 'sine', 0.022), 110 + i * 130);
    });
  }

  public playBackpackOpen() {
    this.playTone(210, 0.09, 'triangle', 0.055);
    setTimeout(() => this.playTone(340, 0.08, 'sine', 0.045), 65);
    setTimeout(() => this.playTone(480, 0.06, 'triangle', 0.04), 140);
  }

  public playBackpackClose() {
    this.playTone(410, 0.06, 'triangle', 0.045);
    setTimeout(() => this.playTone(250, 0.09, 'triangle', 0.05), 75);
  }

  public playBackpackHover() {
    this.playTone(580, 0.035, 'sine', 0.018);
  }

  public playBadgeUnlock() {
    const fanfare: Array<{ freq: number; dur: number; delay: number }> = [
      { freq: 523.25, dur: 0.09, delay: 0 },
      { freq: 659.25, dur: 0.09, delay: 80 },
      { freq: 783.99, dur: 0.1, delay: 160 },
      { freq: 1046.5, dur: 0.24, delay: 250 },
    ];
    fanfare.forEach((n) => {
      setTimeout(() => this.playTone(n.freq, n.dur, 'square', 0.055), n.delay);
    });
  }

  public playWakeUpChime() {
    const notes: Array<{ freq: number; dur: number; delay: number }> = [
      { freq: 392.0, dur: 0.14, delay: 0 },
      { freq: 493.88, dur: 0.16, delay: 110 },
      { freq: 587.33, dur: 0.24, delay: 230 },
    ];
    notes.forEach((n) => {
      setTimeout(() => this.playTone(n.freq, n.dur, 'triangle', 0.036), n.delay);
    });
  }

  private playHearthCrackle() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const dur = 0.03 + Math.random() * 0.035;
    const out = this.createStereoPannerOrPass(ctx, -0.35 + (Math.random() - 0.5) * 0.3);

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 0.12);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400 + Math.random() * 1900, now);
    bp.Q.value = 3.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.012 + Math.random() * 0.012, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + dur + 0.02);
    this.scheduleDisconnect(out, 140);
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
    cordGain.connect(ctx.destination);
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
    clickGain.connect(ctx.destination);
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
    chimeGain.connect(ctx.destination);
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
    gain.connect(ctx.destination);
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
      g.connect(ctx.destination);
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
    latchGain.connect(ctx.destination);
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
    woodGain.connect(ctx.destination);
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
      thudGain.connect(ctx.destination);
      thudOsc.start(thudT);
      thudOsc.stop(thudT + 0.105);
    }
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

    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
