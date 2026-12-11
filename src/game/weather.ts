import type { WeatherKind } from './types';

export interface WeatherState {
  kind: WeatherKind;
  targetKind: WeatherKind;
  rainIntensity: number; // 0..1 smooth current intensity
  phaseTimer: number; // seconds remaining in current weather phase
  lightningCooldown: number; // seconds until next lightning check/strike
  nearLightningCooldown: number; // enforces spacing between close strikes
  wasMountedAtNight: boolean;
}

export interface WeatherStepInput {
  isNight: boolean;
  isMounted: boolean;
}

export interface LightningStrikeEvent {
  kind: 'distant' | 'near';
  azimuthRad: number; // world angle around player
  distance: number; // meters from player
  thunderDelay: number; // seconds until thunderclap arrives
  peakIntensity: number; // 0..1 flash brightness
}

export interface WeatherStepResult {
  lightningEvents: LightningStrikeEvent[];
  transitionedTo: WeatherKind | null;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function createInitialWeatherState(): WeatherState {
  return {
    kind: 'clear',
    targetKind: 'clear',
    rainIntensity: 0,
    phaseTimer: 8,
    lightningCooldown: 6,
    nearLightningCooldown: 10,
    wasMountedAtNight: false,
  };
}

export function getTargetRainIntensity(kind: WeatherKind): number {
  if (kind === 'heavy_rain') return 1.0;
  if (kind === 'light_rain') return 0.42;
  return 0.0;
}

export interface RainExposureModifiers {
  isRainingOutdoors: boolean;
  isExposed: boolean;
  walkSpeedMult: number;
  lanternDrainMult: number;
  soakedIntensity: number;
}

/**
 * Computes rain penalties on foot/lantern when unprotected vs. wearing the yellow raincoat.
 */
export function computeRainExposureModifiers(
  rainIntensity: number,
  isInsideCabin: boolean,
  wearingRaincoat: boolean
): RainExposureModifiers {
  const intensity = clamp(rainIntensity, 0, 1);
  const isRainingOutdoors = !isInsideCabin && intensity >= 0.15;
  const isExposed = isRainingOutdoors && !wearingRaincoat;

  if (!isExposed) {
    return {
      isRainingOutdoors,
      isExposed: false,
      walkSpeedMult: 1,
      lanternDrainMult: 1,
      soakedIntensity: 0,
    };
  }

  return {
    isRainingOutdoors: true,
    isExposed: true,
    walkSpeedMult: Number((1 - (0.14 + 0.1 * intensity)).toFixed(3)),
    lanternDrainMult: Number((1 + (0.25 + 0.25 * intensity)).toFixed(3)),
    soakedIntensity: Number(Math.min(1, 0.35 + intensity * 0.65).toFixed(3)),
  };
}

export const COLD_EXPOSURE_THRESHOLD = 100;
export const COLD_WALK_SPEED_MULT = 0.9;
export const COLD_STAMINA_REGEN_MULT = 0.85;
export const SNEEZE_MIN_INTERVAL_SEC = 25;
export const SNEEZE_MAX_INTERVAL_SEC = 45;
export const COLD_WAKEUP_TOAST =
  'Você pegou um resfriado por ficar tempo demais na chuva! Talvez seja bom tomar um chá quente...';

export interface ColdExposureState {
  exposure: number; // 0..100 accumulated dampness & chill
  pendingCold: boolean; // threshold crossed; cold activates next day / dawn
  hasCold: boolean; // active cold on the following day
}

export interface ColdExposureStepInput {
  rainIntensity: number;
  isInsideCabin: boolean;
  wearingRaincoat: boolean;
  coldImmune?: boolean;
}

export interface ColdExposureStepResult {
  justCrossedThreshold: boolean;
  ratePerSec: number;
}

export function createInitialColdExposureState(): ColdExposureState {
  return {
    exposure: 0,
    pendingCold: false,
    hasCold: false,
  };
}

export function rollNextSneezeDelay(rng: () => number = Math.random): number {
  const t = clamp(rng(), 0, 1);
  return SNEEZE_MIN_INTERVAL_SEC + t * (SNEEZE_MAX_INTERVAL_SEC - SNEEZE_MIN_INTERVAL_SEC);
}

/**
 * Updates cold & dampness exposure from rain:
 * - Unprotected outdoors in rain: accumulates quickly (~37–48s to reach threshold).
 * - With yellow raincoat outdoors in rain: slows buildup ~10x to protect normal outings,
 *   yet prolonged/all-night exposure still reaches the threshold.
 * - Inside cabin or after rain stops: gradually decays if threshold has not been crossed yet.
 */
export function stepRainColdExposure(
  state: ColdExposureState,
  input: ColdExposureStepInput,
  dt: number
): ColdExposureStepResult {
  const safeDt = Math.max(0, Math.min(dt, 0.25));
  const intensity = clamp(input.rainIntensity, 0, 1);
  const rainingOutdoors = !input.isInsideCabin && intensity >= 0.15;

  if (input.coldImmune) {
    if (state.pendingCold) {
      state.exposure = COLD_EXPOSURE_THRESHOLD;
      return {
        justCrossedThreshold: false,
        ratePerSec: 0,
      };
    }
    const prevExp = state.exposure;
    const warmDecay = 3.5;
    state.exposure = clamp(state.exposure - warmDecay * safeDt, 0, COLD_EXPOSURE_THRESHOLD);
    return {
      justCrossedThreshold: false,
      ratePerSec: state.exposure < prevExp ? -warmDecay : 0,
    };
  }

  if (rainingOutdoors) {
    const rate = input.wearingRaincoat
      ? 0.16 + 0.12 * intensity
      : 1.6 + 1.1 * intensity;
    const prevPending = state.pendingCold;
    state.exposure = clamp(state.exposure + rate * safeDt, 0, COLD_EXPOSURE_THRESHOLD);
    if (state.exposure >= COLD_EXPOSURE_THRESHOLD) {
      state.pendingCold = true;
    }
    return {
      justCrossedThreshold: !prevPending && state.pendingCold,
      ratePerSec: rate,
    };
  }

  // Once the cold threshold is locked in for tomorrow, it no longer decays by simply drying off.
  if (state.pendingCold) {
    state.exposure = COLD_EXPOSURE_THRESHOLD;
    return {
      justCrossedThreshold: false,
      ratePerSec: 0,
    };
  }

  const decayRate = input.isInsideCabin
    ? intensity >= 0.15
      ? 3.2
      : 4.2
    : 1.6;
  state.exposure = clamp(state.exposure - decayRate * safeDt, 0, COLD_EXPOSURE_THRESHOLD);
  return {
    justCrossedThreshold: false,
    ratePerSec: -decayRate,
  };
}

export function resolveDayTransitionCold(state: ColdExposureState): {
  hasCold: boolean;
  becameCold: boolean;
  recovered: boolean;
} {
  if (state.pendingCold) {
    state.hasCold = true;
    state.pendingCold = false;
    state.exposure = 0;
    return { hasCold: true, becameCold: true, recovered: false };
  }
  const hadCold = state.hasCold;
  state.hasCold = false;
  state.exposure = 0;
  return {
    hasCold: false,
    becameCold: false,
    recovered: hadCold,
  };
}

export const COLD_STATE_KEY = 'vespera_cold_state_v1';

export interface PersistedColdState {
  exposure: number;
  pendingCold: boolean;
  hasCold: boolean;
  sneezeCooldown: number;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

export function savePersistedColdState(
  state: ColdExposureState,
  sneezeCooldown: number,
  storage?: StorageLike | null
): void {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return;
  try {
    const payload: PersistedColdState = {
      exposure: Number(clamp(state.exposure, 0, COLD_EXPOSURE_THRESHOLD).toFixed(2)),
      pendingCold: Boolean(state.pendingCold),
      hasCold: Boolean(state.hasCold),
      sneezeCooldown: Number(Math.max(0, sneezeCooldown).toFixed(2)),
    };
    target.setItem(COLD_STATE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota/privacy errors
  }
}

export function loadPersistedColdState(storage?: StorageLike | null): PersistedColdState | null {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return null;
  try {
    const raw = target.getItem(COLD_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedColdState>;
    if (typeof parsed !== 'object' || parsed === null) return null;
    return {
      exposure:
        typeof parsed.exposure === 'number' && Number.isFinite(parsed.exposure)
          ? clamp(parsed.exposure, 0, COLD_EXPOSURE_THRESHOLD)
          : 0,
      pendingCold: Boolean(parsed.pendingCold),
      hasCold: Boolean(parsed.hasCold),
      sneezeCooldown:
        typeof parsed.sneezeCooldown === 'number' && Number.isFinite(parsed.sneezeCooldown)
          ? Math.max(0, parsed.sneezeCooldown)
          : 0,
    };
  } catch {
    return null;
  }
}

export const RAINCOAT_STATE_KEY = 'vespera_raincoat_state_v1';

export interface PersistedRaincoatState {
  hasRaincoat: boolean;
  wearingRaincoat: boolean;
}

export function interactRaincoatRack(
  hasRaincoat: boolean,
  wearingRaincoat: boolean
): {
  hasRaincoat: boolean;
  wearingRaincoat: boolean;
  rackHasRaincoat: boolean;
  action: 'picked_up' | 'hung_up';
  wasWearing: boolean;
  message: string;
} {
  if (!hasRaincoat) {
    return {
      hasRaincoat: true,
      wearingRaincoat: false,
      rackHasRaincoat: false,
      action: 'picked_up',
      wasWearing: false,
      message: 'Você pegou a Capa de Chuva Amarela!',
    };
  }
  const wasWearing = Boolean(wearingRaincoat);
  return {
    hasRaincoat: false,
    wearingRaincoat: false,
    rackHasRaincoat: true,
    action: 'hung_up',
    wasWearing,
    message: wasWearing
      ? 'Você tirou e pendurou a Capa de Chuva Amarela no cabideiro.'
      : 'Você pendurou a Capa de Chuva Amarela de volta no cabideiro.',
  };
}

export function savePersistedRaincoatState(
  hasRaincoat: boolean,
  wearingRaincoat: boolean,
  storage?: StorageLike | null
): void {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return;
  try {
    const cleanHas = Boolean(hasRaincoat);
    const payload: PersistedRaincoatState = {
      hasRaincoat: cleanHas,
      wearingRaincoat: cleanHas && Boolean(wearingRaincoat),
    };
    target.setItem(RAINCOAT_STATE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota/privacy errors
  }
}

export function loadPersistedRaincoatState(
  storage?: StorageLike | null
): PersistedRaincoatState | null {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return null;
  try {
    const raw = target.getItem(RAINCOAT_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedRaincoatState>;
    if (typeof parsed !== 'object' || parsed === null) return null;
    const hasRaincoat = Boolean(parsed.hasRaincoat);
    return {
      hasRaincoat,
      wearingRaincoat: hasRaincoat && Boolean(parsed.wearingRaincoat),
    };
  } catch {
    return null;
  }
}

function rollNextNightFlightWeather(
  current: WeatherKind,
  rng: () => number
): { nextKind: WeatherKind; duration: number } {
  const r = rng();
  if (current === 'clear') {
    if (r < 0.55) {
      return { nextKind: 'light_rain', duration: 15 + rng() * 11 };
    }
    return { nextKind: 'heavy_rain', duration: 16 + rng() * 12 };
  }
  if (current === 'light_rain') {
    if (r < 0.52) {
      return { nextKind: 'heavy_rain', duration: 16 + rng() * 12 };
    }
    return { nextKind: 'clear', duration: 9 + rng() * 9 };
  }
  // heavy_rain
  if (r < 0.65) {
    return { nextKind: 'light_rain', duration: 14 + rng() * 10 };
  }
  return { nextKind: 'clear', duration: 10 + rng() * 10 };
}

/**
 * Steps the dynamic rain & lightning director.
 * Light rain and heavy storms with distant/near lightning trigger dynamically
 * during night dragonfly flights, while gracefully clearing during day or after landing.
 */
export function stepWeatherDirector(
  state: WeatherState,
  input: WeatherStepInput,
  dt: number,
  rng: () => number = Math.random
): WeatherStepResult {
  const lightningEvents: LightningStrikeEvent[] = [];
  let transitionedTo: WeatherKind | null = null;
  const safeDt = Math.max(0, Math.min(dt, 0.25));

  state.nearLightningCooldown = Math.max(0, state.nearLightningCooldown - safeDt);

  const flyingAtNight = input.isNight && input.isMounted;

  if (!input.isNight) {
    // Daytime clears any lingering storm smoothly
    if (state.targetKind !== 'clear') {
      state.targetKind = 'clear';
      state.kind = 'clear';
      transitionedTo = 'clear';
    }
    state.wasMountedAtNight = false;
  } else {
    if (flyingAtNight && !state.wasMountedAtNight) {
      state.wasMountedAtNight = true;
      // Taking off at night: if clear, ensure weather rolls in soon during the flight
      if (state.targetKind === 'clear') {
        state.phaseTimer = Math.min(state.phaseTimer, 4.5 + rng() * 5.5);
      }
      state.lightningCooldown = Math.min(state.lightningCooldown, 2.5 + rng() * 3.0);
    } else if (!flyingAtNight) {
      state.wasMountedAtNight = false;
    }

    state.phaseTimer -= safeDt;
    if (state.phaseTimer <= 0) {
      const rolled = rollNextNightFlightWeather(state.targetKind, rng);
      if (rolled.nextKind !== state.targetKind) {
        transitionedTo = rolled.nextKind;
      }
      state.targetKind = rolled.nextKind;
      state.kind = rolled.nextKind;
      // Slightly longer calm gaps when exploring on foot, crisp transitions in flight
      state.phaseTimer =
        !flyingAtNight && rolled.nextKind === 'clear'
          ? rolled.duration * 1.35
          : rolled.duration;

      if (rolled.nextKind === 'heavy_rain') {
        state.lightningCooldown = 0.9 + rng() * 2.3;
      } else if (rolled.nextKind === 'light_rain') {
        state.lightningCooldown = 4.5 + rng() * 5.0;
      }
    }
  }

  // Smooth rain intensity ramp (builds faster into storms, tapers gently)
  const targetIntensity = getTargetRainIntensity(state.targetKind);
  const rampRate = targetIntensity > state.rainIntensity ? 0.22 : 0.16;
  const diff = targetIntensity - state.rainIntensity;
  const maxStep = rampRate * safeDt;
  if (Math.abs(diff) <= maxStep) {
    state.rainIntensity = targetIntensity;
  } else {
    state.rainIntensity += Math.sign(diff) * maxStep;
  }
  state.rainIntensity = clamp(state.rainIntensity, 0, 1);

  if (state.rainIntensity < 0.05 && state.targetKind === 'clear') {
    state.kind = 'clear';
  } else if (state.rainIntensity >= 0.62) {
    state.kind = 'heavy_rain';
  } else if (state.rainIntensity >= 0.15) {
    state.kind = 'light_rain';
  }

  // Dynamic lightning & 3D thunder whenever weather is rainy or stormy (flying, on foot, or indoors)
  if (state.rainIntensity >= 0.2) {
    state.lightningCooldown -= safeDt;
    if (state.lightningCooldown <= 0) {
      if (state.targetKind === 'heavy_rain' && state.rainIntensity >= 0.55) {
        const allowNear = state.nearLightningCooldown <= 0;
        const isNear = allowNear && rng() < 0.34;
        if (isNear) {
          state.nearLightningCooldown = 9.5 + rng() * 6.5;
          const distance = 19 + rng() * 15; // 19..34m (close strike!)
          lightningEvents.push({
            kind: 'near',
            azimuthRad: rng() * Math.PI * 2,
            distance,
            thunderDelay: 0.08 + rng() * 0.18,
            peakIntensity: 0.88 + rng() * 0.12,
          });
        } else {
          const distance = 68 + rng() * 42; // 68..110m (distant horizon flash)
          lightningEvents.push({
            kind: 'distant',
            azimuthRad: rng() * Math.PI * 2,
            distance,
            thunderDelay: 0.95 + rng() * 1.25,
            peakIntensity: 0.44 + rng() * 0.24,
          });
        }
        state.lightningCooldown = 2.8 + rng() * 4.2;
      } else {
        // Light rain: distant horizon lightning & low rolling thunder
        const distance = 76 + rng() * 38;
        lightningEvents.push({
          kind: 'distant',
          azimuthRad: rng() * Math.PI * 2,
          distance,
          thunderDelay: 1.15 + rng() * 1.35,
          peakIntensity: 0.34 + rng() * 0.18,
        });
        state.lightningCooldown = 8.0 + rng() * 7.5;
      }
    }
  }

  return {
    lightningEvents,
    transitionedTo,
  };
}

/**
 * Multi-flicker realistic lightning brightness curve (0..1) over flash duration.
 */
export function computeLightningFlashEnvelope(
  ageSeconds: number,
  durationSeconds: number,
  peakIntensity: number
): number {
  if (ageSeconds < 0 || ageSeconds >= durationSeconds || durationSeconds <= 0) {
    return 0;
  }
  const t = ageSeconds / durationSeconds;
  // Crisp primary spike + secondary re-strike flicker + exponential decay tail
  const pulse1 = Math.exp(-Math.pow((t - 0.08) / 0.06, 2));
  const pulse2 = 0.85 * Math.exp(-Math.pow((t - 0.28) / 0.07, 2));
  const pulse3 = 0.38 * Math.exp(-Math.pow((t - 0.52) / 0.12, 2));
  const tail = Math.max(0, 1 - t) * 0.18;
  return clamp((pulse1 + pulse2 + pulse3 + tail) * peakIntensity, 0, 1);
}

/**
 * Populates a jagged 3D lightning bolt + forked branches into a pre-allocated LineSegments buffer.
 * Returns the number of vertices written (always even, <= maxSegments * 2).
 */
export function writeLightningBoltSegments(
  outPositions: Float32Array,
  maxSegments: number,
  originX: number,
  originZ: number,
  bottomY: number,
  topY: number,
  kind: 'distant' | 'near',
  rng: () => number = Math.random
): number {
  let segIdx = 0;
  const pushSeg = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number
  ) => {
    if (segIdx >= maxSegments) return;
    const base = segIdx * 6;
    outPositions[base] = ax;
    outPositions[base + 1] = ay;
    outPositions[base + 2] = az;
    outPositions[base + 3] = bx;
    outPositions[base + 4] = by;
    outPositions[base + 5] = bz;
    segIdx += 1;
  };

  const trunkSteps = kind === 'near' ? 12 : 9;
  const jitterAmp = kind === 'near' ? 2.4 : 4.2;
  let curX = originX + (rng() - 0.5) * jitterAmp * 1.4;
  let curY = topY;
  let curZ = originZ + (rng() - 0.5) * jitterAmp * 1.4;

  const forks: Array<{ x: number; y: number; z: number; stepLeft: number }> = [];

  for (let i = 1; i <= trunkSteps; i++) {
    const t = i / trunkSteps;
    const nextY = topY + (bottomY - topY) * t;
    const nextX = curX + (rng() - 0.5) * jitterAmp;
    const nextZ = curZ + (rng() - 0.5) * jitterAmp;
    pushSeg(curX, curY, curZ, nextX, nextY, nextZ);

    if (i >= 2 && i <= trunkSteps - 2 && rng() < 0.45 && forks.length < 3) {
      forks.push({ x: nextX, y: nextY, z: nextZ, stepLeft: 3 + Math.floor(rng() * 3) });
    }

    curX = nextX;
    curY = nextY;
    curZ = nextZ;
  }

  for (const fork of forks) {
    let fx = fork.x;
    let fy = fork.y;
    let fz = fork.z;
    const driftX = (rng() > 0.5 ? 1 : -1) * (kind === 'near' ? 2.2 : 3.6);
    const driftZ = (rng() > 0.5 ? 1 : -1) * (kind === 'near' ? 2.2 : 3.6);
    for (let s = 0; s < fork.stepLeft; s++) {
      const nx = fx + driftX + (rng() - 0.5) * jitterAmp * 0.7;
      const ny = fy - (topY - bottomY) * (0.07 + rng() * 0.04);
      const nz = fz + driftZ + (rng() - 0.5) * jitterAmp * 0.7;
      pushSeg(fx, fy, fz, nx, ny, nz);
      fx = nx;
      fy = ny;
      fz = nz;
    }
  }

  return segIdx * 2;
}
