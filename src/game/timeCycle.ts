import type { TimePhase } from './types';

export interface AtmosphereState {
  phase: TimePhase;
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  fogNear: number;
  fogFar: number;
  sunColorHex: number;
  sunIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  lanternWarmth: number;
  starAlpha: number;
  sunElevationRad: number;
  isDragonflyReady: boolean;
  canSleep: boolean;
}

export const START_HOUR = 13.5; // 13:30 - Inicio da Tarde
export const DUSK_HOUR = 17.5; // 17:30 - Anoitecer
export const REST_TO_DUSK_HOUR = 17.75; // 17:45 - Horário após descansar do dia para o anoitecer
export const NIGHT_HOUR = 19.5; // 19:30 - Noite
export const DAWN_HOUR = 3.0; // 03:00 - Madrugada
export const DAY_HOURS = 24;

// 1 game hour = 52 real seconds -> supports 1.5-2.5 min winding routes comfortably within nightfall
export const GAME_HOURS_PER_SECOND = 1 / 52;

export function normalizeHour(hour: number): number {
  const mod = hour % DAY_HOURS;
  return mod < 0 ? mod + DAY_HOURS : mod;
}

export function getTimePhase(hourFloat: number): TimePhase {
  const h = normalizeHour(hourFloat);
  if (h >= 5.5 && h < 12.0) return 'Manhã';
  if (h >= 12.0 && h < 17.5) return 'Tarde';
  if (h >= 17.5 && h < 19.5) return 'Anoitecer';
  if (h >= 19.5 || h < 3.0) return 'Noite';
  return 'Madrugada';
}

export function formatClock(hourFloat: number): string {
  const h = normalizeHour(hourFloat);
  const wholeHours = Math.floor(h);
  const minutes = Math.floor((h - wholeHours) * 60);
  return `${String(wholeHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function isNightPeriod(hourFloat: number): boolean {
  const phase = getTimePhase(hourFloat);
  return phase === 'Anoitecer' || phase === 'Noite' || phase === 'Madrugada';
}

export function isDragonflyFlightWindow(hourFloat: number): boolean {
  return isNightPeriod(hourFloat);
}

export function canPlayerSleep(hourFloat: number): boolean {
  const h = normalizeHour(hourFloat);
  // Late night or early morning (22:00 through 08:00)
  return h >= 22.0 || h < 8.0;
}

export function computeBedTransition(hourFloat: number): {
  kind: 'to_night' | 'to_next_day';
  nextHourFloat: number;
} {
  if (!isNightPeriod(hourFloat)) {
    return {
      kind: 'to_night',
      nextHourFloat: REST_TO_DUSK_HOUR,
    };
  }
  return {
    kind: 'to_next_day',
    nextHourFloat: START_HOUR,
  };
}

function lerpColorHex(hexA: number, hexB: number, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const rA = (hexA >> 16) & 0xff;
  const gA = (hexA >> 8) & 0xff;
  const bA = hexA & 0xff;
  const rB = (hexB >> 16) & 0xff;
  const gB = (hexB >> 8) & 0xff;
  const bB = hexB & 0xff;
  const r = Math.round(rA + (rB - rA) * clamped);
  const g = Math.round(gA + (gB - gA) * clamped);
  const b = Math.round(bA + (bB - bA) * clamped);
  return (r << 16) | (g << 8) | b;
}

function lerp(a: number, b: number, t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return a + (b - a) * c;
}

interface PhasePalette {
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  fogNear: number;
  fogFar: number;
  sunColorHex: number;
  sunIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  lanternWarmth: number;
  starAlpha: number;
}

// Golden late-afternoon warmth contrasting into deep blue, purple, and moss-green night
const TARDE_PALETTE: PhasePalette = {
  skyHex: 0x695443,
  fogHex: 0x735b46,
  fogDensity: 0.019,
  fogNear: 15,
  fogFar: 62,
  sunColorHex: 0xffc673,
  sunIntensity: 1.5,
  hemiSkyHex: 0xb8966e,
  hemiGroundHex: 0x2f3b26,
  hemiIntensity: 0.72,
  lanternWarmth: 0.65,
  starAlpha: 0.0,
};

const ANOITECER_PALETTE: PhasePalette = {
  skyHex: 0x0e0c1f,
  fogHex: 0x101126,
  fogDensity: 0.052,
  fogNear: 5.5,
  fogFar: 26,
  sunColorHex: 0x995343,
  sunIntensity: 0.24,
  hemiSkyHex: 0x2a2247,
  hemiGroundHex: 0x0d1411,
  hemiIntensity: 0.2,
  lanternWarmth: 1.25,
  starAlpha: 0.55,
};

const NOITE_PALETTE: PhasePalette = {
  skyHex: 0x02040a,
  fogHex: 0x050814,
  fogDensity: 0.088,
  fogNear: 2.2,
  fogFar: 17.5,
  sunColorHex: 0x1a2440,
  sunIntensity: 0.04,
  hemiSkyHex: 0x0a0f21,
  hemiGroundHex: 0x030607,
  hemiIntensity: 0.055,
  lanternWarmth: 1.55,
  starAlpha: 1.0,
};

const MADRUGADA_PALETTE: PhasePalette = {
  skyHex: 0x080d1c,
  fogHex: 0x0b1124,
  fogDensity: 0.07,
  fogNear: 3.5,
  fogFar: 22,
  sunColorHex: 0x3b4d78,
  sunIntensity: 0.14,
  hemiSkyHex: 0x182342,
  hemiGroundHex: 0x091210,
  hemiIntensity: 0.14,
  lanternWarmth: 1.35,
  starAlpha: 0.7,
};

function blendPalette(a: PhasePalette, b: PhasePalette, t: number): PhasePalette {
  return {
    skyHex: lerpColorHex(a.skyHex, b.skyHex, t),
    fogHex: lerpColorHex(a.fogHex, b.fogHex, t),
    fogDensity: lerp(a.fogDensity, b.fogDensity, t),
    fogNear: lerp(a.fogNear, b.fogNear, t),
    fogFar: lerp(a.fogFar, b.fogFar, t),
    sunColorHex: lerpColorHex(a.sunColorHex, b.sunColorHex, t),
    sunIntensity: lerp(a.sunIntensity, b.sunIntensity, t),
    hemiSkyHex: lerpColorHex(a.hemiSkyHex, b.hemiSkyHex, t),
    hemiGroundHex: lerpColorHex(a.hemiGroundHex, b.hemiGroundHex, t),
    hemiIntensity: lerp(a.hemiIntensity, b.hemiIntensity, t),
    lanternWarmth: lerp(a.lanternWarmth, b.lanternWarmth, t),
    starAlpha: lerp(a.starAlpha, b.starAlpha, t),
  };
}

export function computeAtmosphere(hourFloat: number): AtmosphereState {
  const h = normalizeHour(hourFloat);
  const phase = getTimePhase(h);

  let pal: PhasePalette;
  if (h >= 12.0 && h < 17.0) {
    pal = TARDE_PALETTE;
  } else if (h >= 17.0 && h < 18.5) {
    pal = blendPalette(TARDE_PALETTE, ANOITECER_PALETTE, (h - 17.0) / 1.5);
  } else if (h >= 18.5 && h < 20.5) {
    pal = blendPalette(ANOITECER_PALETTE, NOITE_PALETTE, (h - 18.5) / 2.0);
  } else if (h >= 20.5 || h < 2.5) {
    pal = NOITE_PALETTE;
  } else if (h >= 2.5 && h < 5.5) {
    pal = blendPalette(NOITE_PALETTE, MADRUGADA_PALETTE, (h - 2.5) / 3.0);
  } else {
    pal = blendPalette(MADRUGADA_PALETTE, TARDE_PALETTE, (h - 5.5) / 6.5);
  }

  // Sun/moon elevation angle across 24h cycle
  const sunElevationRad = ((h - 6) / 24) * Math.PI * 2;

  return {
    phase,
    ...pal,
    sunElevationRad,
    isDragonflyReady: isDragonflyFlightWindow(h),
    canSleep: canPlayerSleep(h),
  };
}

export function advanceGameHour(hourFloat: number, dtSeconds: number, rate = GAME_HOURS_PER_SECOND): {
  hourFloat: number;
  wrappedDay: boolean;
} {
  const prev = normalizeHour(hourFloat);
  const nextRaw = prev + dtSeconds * rate;
  const wrappedDay = nextRaw >= DAY_HOURS;
  return {
    hourFloat: normalizeHour(nextRaw),
    wrappedDay,
  };
}

export interface CelestialSkyPositions {
  sunPos: { x: number; y: number; z: number };
  moonPos: { x: number; y: number; z: number };
  sunVisible: boolean;
  moonVisible: boolean;
  sunlightFactor: number;
}

export function computeCelestialSkyPositions(
  hourFloat: number,
  orbitRadius = 122
): CelestialSkyPositions {
  const h = normalizeHour(hourFloat);
  const sunAngle = ((h - 6) / 24) * Math.PI * 2;
  const moonAngle = sunAngle + Math.PI;
  const orbitalTilt = 0.36;
  const cosTilt = Math.cos(orbitalTilt);
  const sinTilt = Math.sin(orbitalTilt);

  const sunPos = {
    x: Math.cos(sunAngle) * orbitRadius,
    y: Math.sin(sunAngle) * cosTilt * orbitRadius,
    z: -Math.sin(sunAngle) * sinTilt * orbitRadius,
  };
  const moonPos = {
    x: Math.cos(moonAngle) * orbitRadius,
    y: Math.sin(moonAngle) * cosTilt * orbitRadius,
    z: -Math.sin(moonAngle) * sinTilt * orbitRadius,
  };

  const sunlightFactor = Math.max(0, Math.min(1, (Math.sin(sunAngle) + 0.05) / 0.35));

  return {
    sunPos,
    moonPos,
    sunVisible: sunPos.y > -10,
    moonVisible: moonPos.y > -10,
    sunlightFactor,
  };
}

export interface CabinLightingProfile {
  cabinLampIntensity: number;
  sunIntensity: number;
  hemiIntensity: number;
  allowExteriorWorldLights: boolean;
}

export function computeCabinLightingProfile(
  isInsideCabin: boolean,
  atmoSunIntensity: number,
  atmoHemiIntensity: number,
  stormIntensity = 0,
  cabinLampOn = true
): CabinLightingProfile {
  if (!isInsideCabin) {
    return {
      cabinLampIntensity: cabinLampOn ? 2.45 : 0.35,
      sunIntensity: atmoSunIntensity,
      hemiIntensity: atmoHemiIntensity,
      allowExteriorWorldLights: true,
    };
  }

  const hasDaySunlight = atmoSunIntensity > 0.25 && stormIntensity < 0.85;
  return {
    cabinLampIntensity: cabinLampOn ? 2.55 : 0,
    sunIntensity: hasDaySunlight ? atmoSunIntensity * 0.42 : 0,
    hemiIntensity: hasDaySunlight ? atmoHemiIntensity * 0.35 : 0,
    allowExteriorWorldLights: false,
  };
}

export interface CabinWindowAppearance {
  glassColorHex: number;
  glassEmissiveHex: number;
  glassEmissiveIntensity: number;
  bounceColorHex: number;
  bounceIntensity: number;
}

export function computeCabinWindowAppearance(
  hourFloat: number,
  rainIntensity: number,
  curtainsOpen: boolean,
  lightningFlash = 0
): CabinWindowAppearance {
  const h = normalizeHour(hourFloat);
  const r = Math.max(0, Math.min(1, rainIntensity));
  const flash = Math.max(0, Math.min(1, lightningFlash));

  let glassColorHex = 0xffdca1;
  let glassEmissiveHex = 0xe8a45c;
  let glassEmissiveIntensity = 0.82;
  let bounceColorHex = 0xffc67d;
  let bounceIntensity = 0.62;

  if (h >= 12.0 && h < 16.5) {
    // Soft warm afternoon daylight
    glassColorHex = 0xffe4ad;
    glassEmissiveHex = 0xf2b56b;
    glassEmissiveIntensity = 0.88;
    bounceColorHex = 0xffcf88;
    bounceIntensity = 0.65;
  } else if (h >= 16.5 && h < 18.8) {
    // Golden sunset blending into twilight indigo
    const t = (h - 16.5) / 2.3;
    glassColorHex = lerpColorHex(0xffb56b, 0x624d85, t);
    glassEmissiveHex = lerpColorHex(0xff7f36, 0x3b2f66, t);
    glassEmissiveIntensity = lerp(0.95, 0.56, t);
    bounceColorHex = lerpColorHex(0xff9b52, 0x5c538f, t);
    bounceIntensity = lerp(0.72, 0.36, t);
  } else if (h >= 18.8 || h < 5.2) {
    // Deep moonlit / stormy night blue outside the windows
    glassColorHex = 0x263b6e;
    glassEmissiveHex = 0x16264d;
    glassEmissiveIntensity = 0.48;
    bounceColorHex = 0x4563a6;
    bounceIntensity = 0.28;
  } else {
    // Dawn / morning awakening (5.2..12.0)
    const t = (h - 5.2) / 6.8;
    glassColorHex = lerpColorHex(0x4f6496, 0xffdca1, t);
    glassEmissiveHex = lerpColorHex(0x2e416e, 0xe8a45c, t);
    glassEmissiveIntensity = lerp(0.5, 0.84, t);
    bounceColorHex = lerpColorHex(0x6e85ba, 0xffc67d, t);
    bounceIntensity = lerp(0.32, 0.6, t);
  }

  if (r > 0.05) {
    glassColorHex = lerpColorHex(glassColorHex, 0x283857, r * 0.62);
    glassEmissiveHex = lerpColorHex(glassEmissiveHex, 0x17243d, r * 0.68);
    glassEmissiveIntensity *= 1 - r * 0.35;
    bounceColorHex = lerpColorHex(bounceColorHex, 0x455c87, r * 0.6);
    bounceIntensity *= 1 - r * 0.35;
  }

  if (flash > 0.01) {
    glassColorHex = lerpColorHex(glassColorHex, 0xcfe5ff, Math.min(0.85, flash * 0.85));
    glassEmissiveHex = lerpColorHex(glassEmissiveHex, 0x9ec4ff, Math.min(0.9, flash * 0.9));
    glassEmissiveIntensity += flash * 1.1;
    bounceColorHex = lerpColorHex(bounceColorHex, 0xb8d4ff, Math.min(0.85, flash * 0.85));
    bounceIntensity += flash * 0.85;
  }

  if (!curtainsOpen) {
    // Closed curtains filter outside light softly into a warm dim curtain tint
    glassEmissiveIntensity *= 0.22;
    bounceIntensity *= 0.2;
  }

  return {
    glassColorHex,
    glassEmissiveHex,
    glassEmissiveIntensity,
    bounceColorHex,
    bounceIntensity,
  };
}


