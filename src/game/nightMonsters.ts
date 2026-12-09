import { TOWN_A, TOWN_B, TOWN_C } from './alchemy';
import { normalizeHour } from './timeCycle';
import type { LanternMode, MonsterArchetype } from './types';

export const CROSSROADS_FOG_CENTER = { x: 0, z: 32 };
export const CROSSROADS_FOG_RADIUS = 13.5;

export interface DenseCanopyZone {
  id: string;
  x: number;
  z: number;
  radius: number;
  reason: string;
}

export const FLIGHT_HAZARD_ZONES: DenseCanopyZone[] = [
  {
    id: 'canopy-west-1',
    x: -16,
    z: 36,
    radius: 6.2,
    reason: 'Galhos baixos e cerrados — a libélula pousou para seguir a pé com o lampião.',
  },
  {
    id: 'canopy-east-1',
    x: 18,
    z: 38,
    radius: 6.2,
    reason: 'Copa densa de pinheiros — pousou para seguir a pé com o lampião.',
  },
  {
    id: 'canopy-north-1',
    x: -10,
    z: 58,
    radius: 6.5,
    reason: 'Troncos entrelaçados à frente — pousou para seguir a pé com o lampião.',
  },
  {
    id: 'fog-crossroads',
    x: CROSSROADS_FOG_CENTER.x,
    z: CROSSROADS_FOG_CENTER.z,
    radius: 9.2,
    reason: 'Névoa espessa da encruzilhada — pousou para guiar a travessia com o lampião.',
  },
  {
    id: 'town-moss-gate',
    x: TOWN_A.x,
    z: TOWN_A.z,
    radius: 15.0,
    reason: 'Entrada de Clarabóia dos Cogumelos — pousou para explorar os quarteirões a pé.',
  },
  {
    id: 'town-violet-gate',
    x: TOWN_B.x,
    z: TOWN_B.z,
    radius: 15.0,
    reason: "Entrada de Ponte do Espelho d'Água — pousou para cruzar as ruas a pé.",
  },
  {
    id: 'town-ash-gate',
    x: TOWN_C.x,
    z: TOWN_C.z,
    radius: 15.0,
    reason: 'Entrada de Raiz Oca do Salgueiro — pousou para entrar sob as raízes a pé.',
  },
];

export function checkForcedLandingZone(x: number, z: number): DenseCanopyZone | null {
  for (const zone of FLIGHT_HAZARD_ZONES) {
    if (Math.hypot(x - zone.x, z - zone.z) < zone.radius) {
      return zone;
    }
  }
  return null;
}

export function isInCrossroadsFog(x: number, z: number): boolean {
  return (
    Math.hypot(x - CROSSROADS_FOG_CENTER.x, z - CROSSROADS_FOG_CENTER.z) < CROSSROADS_FOG_RADIUS
  );
}

const SCRAMBLE_GLYPHS = ['#', '?', '*', '%', '0', '3', '!', '&'];

export function scrambleSignText(realText: string, tick: number): string {
  let out = '';
  for (let i = 0; i < realText.length; i++) {
    const ch = realText[i];
    if (ch === ' ' || ch === '\n' || ch === '<' || ch === '>' || ch === '-') {
      out += ch;
      continue;
    }
    const hash = (i * 17 + tick * 7 + ch.charCodeAt(0)) % 11;
    if (hash < 6) {
      out += SCRAMBLE_GLYPHS[(i + tick + ch.charCodeAt(0)) % SCRAMBLE_GLYPHS.length];
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Computes night progression factor [0..1] from 17:30 (Anoitecer) through 05:00 (Madrugada).
 */
export function computeNightEscalation(hourFloat: number, day = 1): number {
  const h = normalizeHour(hourFloat);
  let hoursSinceDusk = 0;
  if (h >= 17.5) {
    hoursSinceDusk = h - 17.5;
  } else if (h < 6.0) {
    hoursSinceDusk = 6.5 + h;
  } else {
    return 0;
  }
  // 17:30 -> 0.12, 20:00 -> 0.42, 00:00 -> 0.80, 03:30+ -> 1.0
  const base = Math.min(1, 0.12 + (hoursSinceDusk / 10.5) * 0.88);
  const dayBump = Math.min(0.25, Math.max(0, day - 1) * 0.08);
  return Math.min(1.25, base + dayBump);
}

export function getActiveMonsterCount(escalation: number, totalMonsters: number): number {
  if (escalation <= 0.02) return 0;
  const ratio = Math.min(1, 0.35 + escalation * 0.65);
  return Math.max(3, Math.round(totalMonsters * ratio));
}

export function getMonsterSpeedMultiplier(escalation: number): number {
  return 0.9 + Math.min(1.25, escalation) * 0.62;
}

export function nextLanternMode(current: LanternMode): LanternMode {
  if (current === 'strong') return 'low';
  if (current === 'low') return 'off';
  return 'strong';
}

export interface LanternLightProfile {
  effectiveState: 'strong' | 'low' | 'off' | 'ember';
  label: string;
  radius: number;
  intensity: number;
  oilDrainPerSec: number;
}

export function getLanternLightProfile(
  mode: LanternMode,
  oil: number,
  atmosphereWarmth: number,
  isInCabin = false,
  drainMultiplier = 1
): LanternLightProfile {
  if (oil <= 0.01) {
    return {
      effectiveState: 'ember',
      label: 'Brasa no Pavio',
      radius: 5.5,
      intensity: 0.58 * Math.max(0.8, atmosphereWarmth),
      oilDrainPerSec: 0,
    };
  }
  if (mode === 'off') {
    return {
      effectiveState: 'off',
      label: 'Apagado',
      radius: 2.2,
      intensity: 0.12,
      oilDrainPerSec: 0,
    };
  }
  if (mode === 'low') {
    return {
      effectiveState: 'low',
      label: 'Luz Baixa',
      radius: 13.5,
      intensity: 2.05 * atmosphereWarmth,
      oilDrainPerSec: (isInCabin ? 0.08 : 0.45) * drainMultiplier,
    };
  }
  return {
    effectiveState: 'strong',
    label: 'Luz Forte',
    radius: 31,
    intensity: 5.45 * atmosphereWarmth,
    oilDrainPerSec: (isInCabin ? 0.2 : 1.65) * drainMultiplier,
  };
}

export function isPointInViewCone(
  camX: number,
  camZ: number,
  forwardX: number,
  forwardZ: number,
  targetX: number,
  targetZ: number,
  minCos: number
): { inCone: boolean; cos: number; dist: number; pan: number } {
  const dx = targetX - camX;
  const dz = targetZ - camZ;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.001) return { inCone: true, cos: 1, dist: 0, pan: 0 };

  const fLen = Math.hypot(forwardX, forwardZ) || 1;
  const fx = forwardX / fLen;
  const fz = forwardZ / fLen;
  const nx = dx / dist;
  const nz = dz / dist;

  const cos = fx * nx + fz * nz;
  // Right vector in XZ is (-fz, fx)
  const rightX = -fz;
  const rightZ = fx;
  const pan = Math.max(-1, Math.min(1, nx * rightX + nz * rightZ));

  return {
    inCone: cos >= minCos,
    cos,
    dist,
    pan,
  };
}

export interface MonsterSimState {
  id: string;
  archetype: MonsterArchetype;
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  yaw: number;
  state: 'idle' | 'stalking' | 'frozen' | 'passing' | 'telegraph' | 'charging' | 'recover' | 'scared';
  timer: number;
  cooldown: number;
  stillTimer: number;
  stealProgress: number;
  chargeVx: number;
  chargeVz: number;
}

export interface PlayerObserveContext {
  x: number;
  z: number;
  forwardX: number;
  forwardZ: number;
  speed: number;
  lookDelta: number;
  lanternState: 'strong' | 'low' | 'off' | 'ember';
  isMounted: boolean;
  inCabin: boolean;
  speedMult: number;
}

export interface MonsterStepEvents {
  hitPlayer: boolean;
  stoleItem: boolean;
  telegraphPan: number | null;
  fairyScared: boolean;
  dewPassedHarmlessly: boolean;
}

export function stepMonsterAI(
  m: MonsterSimState,
  player: PlayerObserveContext,
  dt: number
): MonsterStepEvents {
  const events: MonsterStepEvents = {
    hitPlayer: false,
    stoleItem: false,
    telegraphPan: null,
    fairyScared: false,
    dewPassedHarmlessly: false,
  };

  m.cooldown = Math.max(0, m.cooldown - dt);

  // Cabin interior is safe sanctuary
  if (player.inCabin) {
    m.x += (m.homeX - m.x) * Math.min(1, dt * 1.2);
    m.z += (m.homeZ - m.z) * Math.min(1, dt * 1.2);
    m.state = 'idle';
    m.stillTimer = 0;
    m.stealProgress = 0;
    return events;
  }

  const view = isPointInViewCone(
    player.x,
    player.z,
    player.forwardX,
    player.forwardZ,
    m.x,
    m.z,
    0.58 // ~54 deg half cone matches 70deg FOV perspective cleanly
  );

  // 1. ESTÁTUA DE MUSGO (Freeze while player looks at it)
  if (m.archetype === 'moss_statue') {
    if (view.dist < 28 && view.inCone) {
      m.state = 'frozen';
      return events;
    }

    if (view.dist < 26 && m.cooldown <= 0) {
      m.state = 'stalking';
      const moveSpeed = 4.6 * player.speedMult;
      const dx = player.x - m.x;
      const dz = player.z - m.z;
      const len = Math.hypot(dx, dz) || 1;
      m.x += (dx / len) * moveSpeed * dt;
      m.z += (dz / len) * moveSpeed * dt;
      m.yaw = Math.atan2(dx, dz);

      if (len < 1.65) {
        m.cooldown = 2.4;
        events.hitPlayer = true;
      }
    } else {
      m.state = 'idle';
      m.x += (m.homeX - m.x) * Math.min(1, dt * 0.45);
      m.z += (m.homeZ - m.z) * Math.min(1, dt * 0.45);
    }
    return events;
  }

  // 2. RASTREADOR DE ORVALHO (Stay completely still + low/off light for 1.5s)
  if (m.archetype === 'dew_tracker') {
    if (m.state === 'passing') {
      m.timer -= dt;
      // Glides gently past and away from home
      const awayX = m.homeX - player.x;
      const awayZ = m.homeZ - player.z;
      const len = Math.hypot(awayX, awayZ) || 1;
      m.x += (awayX / len) * 3.8 * dt;
      m.z += (awayZ / len) * 3.8 * dt;
      if (m.timer <= 0) {
        m.state = 'idle';
        m.cooldown = 8.0;
        m.stillTimer = 0;
      }
      return events;
    }

    const dist = view.dist;
    const isPlayerStill = player.speed < 0.35 && player.lookDelta < 0.035;
    const isLightDim = player.lanternState !== 'strong';

    if (dist < 21 && m.cooldown <= 0) {
      if (isPlayerStill && isLightDim) {
        m.stillTimer += dt;
        m.state = 'idle';
        if (m.stillTimer >= 1.5) {
          m.state = 'passing';
          m.timer = 4.5;
          m.stillTimer = 0;
          events.dewPassedHarmlessly = true;
          return events;
        }
      } else {
        m.stillTimer = Math.max(0, m.stillTimer - dt * 2.0);
        m.state = 'stalking';
        const aggroMult = player.lanternState === 'strong' ? 1.25 : 1.0;
        const dx = player.x - m.x;
        const dz = player.z - m.z;
        const len = Math.hypot(dx, dz) || 1;
        m.x += (dx / len) * 4.3 * player.speedMult * aggroMult * dt;
        m.z += (dz / len) * 4.3 * player.speedMult * aggroMult * dt;
        m.yaw = Math.atan2(dx, dz);

        if (len < 1.75) {
          m.cooldown = 2.4;
          events.hitPlayer = true;
        }
      }
    } else {
      m.stillTimer = 0;
      m.state = 'idle';
      m.x += (m.homeX - m.x) * Math.min(1, dt * 0.6);
      m.z += (m.homeZ - m.z) * Math.min(1, dt * 0.6);
    }
    return events;
  }

  // 3. CORREDOR DE ESPINHOS (Directional audio + flash before straight-line dash)
  if (m.archetype === 'thorn_runner') {
    if (m.state === 'telegraph') {
      m.timer -= dt;
      const dx = player.x - m.x;
      const dz = player.z - m.z;
      m.yaw = Math.atan2(dx, dz);
      if (m.timer <= 0) {
        const len = Math.hypot(dx, dz) || 1;
        const dashSpeed = 14.5 * player.speedMult;
        m.chargeVx = (dx / len) * dashSpeed;
        m.chargeVz = (dz / len) * dashSpeed;
        m.state = 'charging';
        m.timer = 1.15;
      }
      return events;
    }

    if (m.state === 'charging') {
      m.timer -= dt;
      m.x += m.chargeVx * dt;
      m.z += m.chargeVz * dt;
      const distToPlayer = Math.hypot(player.x - m.x, player.z - m.z);
      if (distToPlayer < 1.6 && m.cooldown <= 0) {
        m.cooldown = 2.5;
        events.hitPlayer = true;
        m.state = 'recover';
        m.timer = 2.2;
        return events;
      }
      if (m.timer <= 0) {
        m.state = 'recover';
        m.timer = 2.2;
      }
      return events;
    }

    if (m.state === 'recover') {
      m.timer -= dt;
      if (m.timer <= 0) {
        m.state = 'idle';
      }
      return events;
    }

    if (view.dist < 21 && m.cooldown <= 0) {
      m.state = 'telegraph';
      m.timer = 1.25;
      events.telegraphPan = view.pan;
      return events;
    }

    m.state = 'idle';
    m.x += (m.homeX - m.x) * Math.min(1, dt * 0.7);
    m.z += (m.homeZ - m.z) * Math.min(1, dt * 0.7);
    return events;
  }

  // 4. FADAS-GRALHA (Appear on screen edges in darkness, steal items unless strong light points at them)
  if (m.archetype === 'magpie_fairy') {
    if (m.state === 'scared') {
      m.timer -= dt;
      const awayX = m.x - player.x;
      const awayZ = m.z - player.z;
      const len = Math.hypot(awayX, awayZ) || 1;
      m.x += (awayX / len) * 11 * dt;
      m.z += (awayZ / len) * 11 * dt;
      if (m.timer <= 0) {
        m.state = 'idle';
        m.stealProgress = 0;
        m.cooldown = 7.0;
      }
      return events;
    }

    // If player shines strong light at it -> flee immediately!
    if (player.lanternState === 'strong' && view.dist < 16 && view.cos > 0.68) {
      m.state = 'scared';
      m.timer = 3.0;
      m.stealProgress = 0;
      events.fairyScared = true;
      return events;
    }

    const inDarkness = player.lanternState === 'off' || player.lanternState === 'ember';
    if (!inDarkness || player.isMounted || m.cooldown > 0) {
      m.state = 'idle';
      m.stealProgress = Math.max(0, m.stealProgress - dt * 0.8);
      m.x += (m.homeX - m.x) * Math.min(1, dt * 0.5);
      m.z += (m.homeZ - m.z) * Math.min(1, dt * 0.5);
      return events;
    }

    // In darkness on foot: hover near peripheral edge of player's vision and close in to steal
    m.state = 'stalking';
    const fLen = Math.hypot(player.forwardX, player.forwardZ) || 1;
    const fx = player.forwardX / fLen;
    const fz = player.forwardZ / fLen;
    const sideSign = m.id.endsWith('1') ? 1 : -1;
    const edgeAngle = sideSign * 0.92; // ~52 deg edge of screen
    const cosA = Math.cos(edgeAngle);
    const sinA = Math.sin(edgeAngle);
    const edgeDirX = fx * cosA - fz * sinA;
    const edgeDirZ = fx * sinA + fz * cosA;
    const targetDist = Math.max(1.6, 5.2 - m.stealProgress * 3.6);
    const targetX = player.x + edgeDirX * targetDist;
    const targetZ = player.z + edgeDirZ * targetDist;

    m.x += (targetX - m.x) * Math.min(1, dt * 3.8 * player.speedMult);
    m.z += (targetZ - m.z) * Math.min(1, dt * 3.8 * player.speedMult);
    m.yaw = Math.atan2(player.x - m.x, player.z - m.z);

    m.stealProgress += dt * 0.28 * player.speedMult;
    if (m.stealProgress >= 1.0) {
      m.stealProgress = 0;
      m.cooldown = 10.0;
      m.state = 'scared';
      m.timer = 2.5;
      events.stoleItem = true;
    }
    return events;
  }

  return events;
}
