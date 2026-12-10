export type WakeCutscenePhase = 'inactive' | 'sleeping' | 'blinking' | 'standing';

export interface WakeCutsceneState {
  active: boolean;
  elapsed: number;
  phase: WakeCutscenePhase;
  blinkCueCount: number;
  standFootstepPlayed: boolean;
}

export interface WakeCutsceneHudState {
  active: boolean;
  phase: WakeCutscenePhase;
  eyelidOpen: number;
  wakeLightBoost: number;
  fadeInAlpha: number;
  breathingOffset: number;
}

export interface WakeCutscenePose {
  phase: WakeCutscenePhase;
  progress: number;
  eyelidOpen: number;
  blinkCountCompleted: number;
  wakeLightBoost: number;
  fadeInAlpha: number;
  breathingOffset: number;
  standProgress: number;
  cameraPos: { x: number; y: number; z: number };
  cameraEuler: { pitch: number; yaw: number; roll: number };
}

export const WAKE_SLEEP_DURATION = 1.25;
export const WAKE_BLINK_END = 2.95;
export const WAKE_CUTSCENE_TOTAL_DURATION = 4.2;

export const WAKE_BED_PILLOW_POS = {
  x: -2.35,
  y: 0.9,
  z: 2.12,
  pitch: -0.1,
  yaw: -1.34,
  roll: -1.26,
} as const;

export const WAKE_STAND_POS = {
  x: -1.15,
  z: 1.35,
  yaw: -0.82,
  pitch: -0.05,
} as const;

const STAND_EYE_HEIGHT = 1.68;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smooth01(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function createInitialWakeCutsceneState(): WakeCutsceneState {
  return {
    active: false,
    elapsed: 0,
    phase: 'inactive',
    blinkCueCount: 0,
    standFootstepPlayed: false,
  };
}

export function createInactiveWakeCutsceneHud(): WakeCutsceneHudState {
  return {
    active: false,
    phase: 'inactive',
    eyelidOpen: 1,
    wakeLightBoost: 0,
    fadeInAlpha: 0,
    breathingOffset: 0.5,
  };
}

export function getWakeCutscenePhase(elapsed: number): WakeCutscenePhase {
  if (elapsed < WAKE_SLEEP_DURATION) return 'sleeping';
  if (elapsed < WAKE_BLINK_END) return 'blinking';
  if (elapsed < WAKE_CUTSCENE_TOTAL_DURATION) return 'standing';
  return 'inactive';
}

export function stepWakeCutscene(
  state: WakeCutsceneState,
  dt: number
): { finished: boolean; phaseChanged: boolean; prevPhase: WakeCutscenePhase } {
  if (!state.active) {
    return { finished: false, phaseChanged: false, prevPhase: state.phase };
  }

  const prevPhase = state.phase;
  const safeDt = Math.max(0, dt);
  state.elapsed = Math.min(WAKE_CUTSCENE_TOTAL_DURATION, state.elapsed + safeDt);

  if (state.elapsed >= WAKE_CUTSCENE_TOTAL_DURATION) {
    state.active = false;
    state.phase = 'inactive';
    return {
      finished: true,
      phaseChanged: prevPhase !== 'inactive',
      prevPhase,
    };
  }

  state.phase = getWakeCutscenePhase(state.elapsed);
  return {
    finished: false,
    phaseChanged: state.phase !== prevPhase,
    prevPhase,
  };
}

/**
 * Evaluates the first-person wake-up cutscene inside the cabin:
 * 1. Lying on side on the pillow with eyes closed & gentle breathing sway.
 * 2. Blinks twice in first-person as light enters, then opens eyes completely while still sideways.
 * 3. Smoothly gets up from the bed (unrolling roll -> 0) to stand beside the bed.
 */
export function evaluateWakeCutscenePose(elapsedRaw: number): WakeCutscenePose {
  const t = Math.max(0, Math.min(WAKE_CUTSCENE_TOTAL_DURATION, elapsedRaw));
  const phase = getWakeCutscenePhase(t);
  const progress = clamp01(t / WAKE_CUTSCENE_TOTAL_DURATION);
  const fadeInAlpha = t < 0.3 ? 1 - smooth01(t / 0.3) : 0;
  const breathingOffset = Math.sin(t * 2.5) * 0.5 + 0.5;

  // Eyelid timeline across sleeping -> 2 blinks -> full eye-open
  let eyelidOpen = 0;
  let blinkCountCompleted = 0;

  if (t < WAKE_SLEEP_DURATION) {
    eyelidOpen = 0;
  } else if (t < 1.62) {
    // 1st groggy half-open
    eyelidOpen = smooth01((t - WAKE_SLEEP_DURATION) / (1.62 - WAKE_SLEEP_DURATION)) * 0.62;
  } else if (t < 1.8) {
    // 1st blink close
    eyelidOpen = lerp(0.62, 0, smooth01((t - 1.62) / (1.8 - 1.62)));
  } else if (t < 2.12) {
    // 2nd open
    blinkCountCompleted = 1;
    eyelidOpen = smooth01((t - 1.8) / (2.12 - 1.8)) * 0.84;
  } else if (t < 2.28) {
    // 2nd blink close
    blinkCountCompleted = 1;
    eyelidOpen = lerp(0.84, 0, smooth01((t - 2.12) / (2.28 - 2.12)));
  } else if (t < 2.75) {
    // Final eyes wide open while still lying on side
    blinkCountCompleted = 2;
    eyelidOpen = smooth01((t - 2.28) / (2.75 - 2.28));
  } else {
    blinkCountCompleted = 2;
    eyelidOpen = 1;
  }

  // Soft waking light entering as the player blinks & opens their eyes
  let wakeLightBoost = 0;
  if (t >= WAKE_SLEEP_DURATION && t < 2.75) {
    wakeLightBoost = smooth01((t - WAKE_SLEEP_DURATION) / (2.75 - WAKE_SLEEP_DURATION)) * 0.85;
  } else if (t >= 2.75 && t < WAKE_BLINK_END) {
    wakeLightBoost = lerp(0.85, 0.32, smooth01((t - 2.75) / (WAKE_BLINK_END - 2.75)));
  } else if (t >= WAKE_BLINK_END) {
    wakeLightBoost = lerp(
      0.32,
      0,
      smooth01((t - WAKE_BLINK_END) / (WAKE_CUTSCENE_TOTAL_DURATION - WAKE_BLINK_END))
    );
  }

  // First-person camera positions & side-lying -> upright Euler angles
  const pillowStartPos = {
    x: WAKE_BED_PILLOW_POS.x,
    y: WAKE_BED_PILLOW_POS.y,
    z: WAKE_BED_PILLOW_POS.z,
  };
  const pillowAwakePos = { x: -2.28, y: 0.91, z: 2.08 };
  const sitEdgePos = { x: -1.62, y: 1.38, z: 1.66 };
  const standEndPos = { x: WAKE_STAND_POS.x, y: STAND_EYE_HEIGHT, z: WAKE_STAND_POS.z };

  let cameraPos: { x: number; y: number; z: number } = { ...pillowStartPos };
  let cameraEuler: { pitch: number; yaw: number; roll: number } = {
    pitch: WAKE_BED_PILLOW_POS.pitch,
    yaw: WAKE_BED_PILLOW_POS.yaw,
    roll: WAKE_BED_PILLOW_POS.roll,
  };
  let standProgress = 0;

  if (t < WAKE_SLEEP_DURATION) {
    const breathSway = breathingOffset - 0.5;
    cameraPos = {
      x: pillowStartPos.x,
      y: pillowStartPos.y + breathSway * 0.018,
      z: pillowStartPos.z,
    };
    cameraEuler = {
      pitch: WAKE_BED_PILLOW_POS.pitch + breathSway * 0.012,
      yaw: WAKE_BED_PILLOW_POS.yaw,
      roll: WAKE_BED_PILLOW_POS.roll + breathSway * 0.028,
    };
  } else if (t < WAKE_BLINK_END) {
    const u = smooth01((t - WAKE_SLEEP_DURATION) / (WAKE_BLINK_END - WAKE_SLEEP_DURATION));
    const breathSway = breathingOffset - 0.5;
    cameraPos = {
      x: lerp(pillowStartPos.x, pillowAwakePos.x, u),
      y: lerp(pillowStartPos.y, pillowAwakePos.y, u) + breathSway * 0.014,
      z: lerp(pillowStartPos.z, pillowAwakePos.z, u),
    };
    cameraEuler = {
      pitch: lerp(WAKE_BED_PILLOW_POS.pitch, -0.09, u) + breathSway * 0.008,
      yaw: lerp(WAKE_BED_PILLOW_POS.yaw, -1.28, u),
      roll: lerp(WAKE_BED_PILLOW_POS.roll, -1.24, u) + breathSway * 0.018,
    };
  } else {
    const standDuration = WAKE_CUTSCENE_TOTAL_DURATION - WAKE_BLINK_END;
    const u = clamp01((t - WAKE_BLINK_END) / standDuration);
    standProgress = smooth01(u);
    const uprightU = smooth01(clamp01(u / 0.88));
    const turnU = smooth01(clamp01((u - 0.08) / 0.92));

    // Quadratic bezier arc lifting off pillow, pivoting over bed edge, and standing on cabin floor
    const inv = 1 - standProgress;
    cameraPos = {
      x:
        inv * inv * pillowAwakePos.x +
        2 * inv * standProgress * sitEdgePos.x +
        standProgress * standProgress * standEndPos.x,
      y:
        inv * inv * pillowAwakePos.y +
        2 * inv * standProgress * sitEdgePos.y +
        standProgress * standProgress * standEndPos.y,
      z:
        inv * inv * pillowAwakePos.z +
        2 * inv * standProgress * sitEdgePos.z +
        standProgress * standProgress * standEndPos.z,
    };

    const headDip = Math.sin(u * Math.PI) * -0.04;
    cameraEuler = {
      pitch: lerp(-0.09, WAKE_STAND_POS.pitch, turnU) + headDip,
      yaw: lerp(-1.28, WAKE_STAND_POS.yaw, turnU),
      roll: lerp(-1.24, 0, uprightU),
    };
  }

  return {
    phase,
    progress,
    eyelidOpen,
    blinkCountCompleted,
    wakeLightBoost,
    fadeInAlpha,
    breathingOffset,
    standProgress,
    cameraPos,
    cameraEuler,
  };
}
