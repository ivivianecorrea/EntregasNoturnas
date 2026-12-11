import { createOrdersForDay, TOWN_A, TOWN_B, TOWN_C } from './alchemy';
import {
  bridgeApproachFlatnessAt,
  bridgeDeckHeightAt,
  bridgeRavineOffsetAt,
} from './routes';
import type { AabbCollider, DeliveryOrder } from './types';

export { TOWN_A, TOWN_B, TOWN_C };
export const WORLD_RADIUS = 560;
export const PLAYER_RADIUS = 0.45;
export const PLAYER_EYE_HEIGHT = 1.68;
export const WALK_SPEED = 5.4;
export const EXHAUSTED_WALK_SPEED = 3.5;
export const SPRINT_SPEED = 8.6;
export const STAMINA_SPRINT_DRAIN_PER_SEC = 100 / 12;
export const STAMINA_REGEN_PER_SEC = 100 / 5;
export const STAMINA_RECOVERY_THRESHOLD = 22;
export const JUMP_VELOCITY = 6.8;
export const GRAVITY = 18.5;
export const COYOTE_TIME = 0.11;
export const JUMP_BUFFER_TIME = 0.12;
export const SAFE_DISMOUNT_ALTITUDE = 4.2;
export const DRAGONFLY_MAX_FLY_HEIGHT = 6.0;
export const CAMERA_NEAR_PLANE = 0.05;
export const PLAYER_MOUNT_EYE_HEIGHT = 1.42;
export const DRAGONFLY_MOUNT_FORWARD_OFFSET = 0.24;
export const DRAGONFLY_MOUNT_Y_OFFSET = 0.08;
export const DRAGONFLY_MOUNT_SCALE = 1.0;

export interface MountedDragonflyPose {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
}

export function canSafelyDismount(x: number, y: number, z: number): boolean {
  return y - floorHeightAt(x, z) <= SAFE_DISMOUNT_ALTITUDE;
}

export const CABIN_CENTER = { x: 0, z: 0 };
export const PIER_CENTER = { x: 0, z: 14 };

export interface PlayerBodyState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  walkDistance: number;
  isMounted: boolean;
  staminaExhausted?: boolean;
}

export interface MoveInput {
  forward: number; // -1..1
  strafe: number; // -1..1
  sprint: boolean;
  jumpJustPressed: boolean;
  jumpHeld: boolean;
  ascend: number; // -1..1 for dragonfly flight
  sprintBoostActive?: boolean;
  dragonflySpeedMult?: number;
  dragonflyAgilityMult?: number;
  dragonflyMaxAltitude?: number;
  walkSpeedMult?: number;
  staminaRegenMult?: number;
}

/**
 * Deterministic terrain heightfield.
 * Keeps the cabin clearing (r < 12), pier, and all 3 4-block towns flat so foundations sit flush.
 */
export function groundHeightAt(x: number, z: number): number {
  const dCabin = Math.hypot(x - CABIN_CENTER.x, z - CABIN_CENTER.z);
  const dPier = Math.hypot(x - PIER_CENTER.x, z - PIER_CENTER.z);
  const dTownA = Math.hypot(x - TOWN_A.x, z - TOWN_A.z);
  const dTownB = Math.hypot(x - TOWN_B.x, z - TOWN_B.z);
  const dTownC = Math.hypot(x - TOWN_C.x, z - TOWN_C.z);

  // Smooth clearing plateaus around key landmarks & narrow bridge approaches
  const cabinFlat = smoothstep(8.5, 17.0, dCabin);
  const pierFlat = smoothstep(5.0, 12.0, dPier);
  const townAFlat = smoothstep(16.0, 26.0, dTownA);
  const townBFlat = smoothstep(16.0, 26.0, dTownB);
  const townCFlat = smoothstep(16.0, 26.0, dTownC);
  const bridgeFlat = bridgeApproachFlatnessAt(x, z);
  const flatness = cabinFlat * pierFlat * townAFlat * townBFlat * townCFlat * bridgeFlat;

  // Gentle rolling low-poly forest hills + rim elevation beyond playable zone
  const rolling =
    Math.sin(x * 0.05) * Math.cos(z * 0.05) * 1.45 +
    Math.sin(x * 0.14 + 1.2) * Math.sin(z * 0.12) * 0.55;

  const distOrigin = Math.hypot(x, z);
  const rimLift = Math.max(0, distOrigin - (WORLD_RADIUS - 36)) * 0.35;

  return Math.max(0, rolling * flatness + rimLift) + bridgeRavineOffsetAt(x, z);
}

/**
 * Walkable surface elevation including narrow wooden bridge decks over ravines.
 */
export function floorHeightAt(x: number, z: number): number {
  return Math.max(groundHeightAt(x, z), bridgeDeckHeightAt(x, z));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function addModularTownBlockColliders(
  out: AabbCollider[],
  cx: number,
  cz: number
) {
  // 4 city blocks arranged around +/-5.2m..10.6m leaving 6.4m wide intersecting streets & central plaza
  const blocks: Array<[number, number, number, number]> = [
    [-10.6, -4.4, -10.6, -4.4], // NW block
    [4.4, 10.6, -10.6, -4.4], // NE block
    [-10.6, -4.4, 4.4, 10.6], // SW block (Shop 1 booth fronts at x~-4.2, z~4.5)
    [4.4, 10.6, 4.4, 10.6], // SE block (Shop 2 booth fronts at x~4.2, z~4.5)
  ];
  for (const [minX, maxX, minZ, maxZ] of blocks) {
    out.push({
      minX: cx + minX,
      maxX: cx + maxX,
      minZ: cz + minZ,
      maxZ: cz + maxZ,
      maxY: 5.5,
    });
  }
}

export function createStaticColliders(): AabbCollider[] {
  // Cabin is 7m wide (-3.5..3.5), 7m deep (-3.5..3.5), with an open 2.8m wide front doorway at +Z (-1.4..1.4)
  const colliders: AabbCollider[] = [
    // Cabin back wall
    { minX: -3.7, maxX: 3.7, minZ: -3.7, maxZ: -3.2, maxY: 4.0 },
    // Cabin left wall
    { minX: -3.7, maxX: -3.2, minZ: -3.7, maxZ: 3.7, maxY: 4.0 },
    // Cabin right wall
    { minX: 3.2, maxX: 3.7, minZ: -3.7, maxZ: 3.7, maxY: 4.0 },
    // Cabin front-left wall (leaves doorway open from x=-1.4 to x=+1.4)
    { minX: -3.7, maxX: -1.35, minZ: 3.2, maxZ: 3.7, maxY: 4.0 },
    // Cabin front-right wall
    { minX: 1.35, maxX: 3.7, minZ: 3.2, maxZ: 3.7, maxY: 4.0 },
    // Cabin doorway side-frame trims (leave clear 1.60m hinged door opening x in [-0.80, +0.80])
    { minX: -1.38, maxX: -0.8, minZ: 3.24, maxZ: 3.66, maxY: 4.0 },
    { minX: 0.8, maxX: 1.38, minZ: 3.24, maxZ: 3.66, maxY: 4.0 },
    // Interior workbench (left-back)
    { minX: -3.1, maxX: -1.5, minZ: -2.9, maxZ: -1.7, maxY: 1.2 },
    // Interior potion shelf (left wall between cauldron and bed)
    { minX: -3.25, maxX: -2.6, minZ: -1.35, maxZ: 0.05, maxY: 2.25 },
    // Interior oil tank (right-back)
    { minX: 1.7, maxX: 3.1, minZ: -2.9, maxZ: -1.7, maxY: 1.4 },
    // Interior bed (left-front corner, headboard flush against the front wall)
    { minX: -3.1, maxX: -1.7, minZ: 1.18, maxZ: 3.2, maxY: 0.8 },
    // Interior packing station workbench (right-front corner)
    { minX: 1.75, maxX: 3.15, minZ: 0.4, maxZ: 2.2, maxY: 1.25 },
    // Interior study desk & chair (east window nook)
    { minX: 2.26, maxX: 3.18, minZ: -1.28, maxZ: -0.02, maxY: 1.18 },
    // Relocated low bookcase (west wall gap between potion shelf and bed)
    { minX: -3.25, maxX: -2.74, minZ: 0.08, maxZ: 1.12, maxY: 1.2 },
    // Interior coat & hat rack beside the front doorway (right side)
    { minX: 1.54, maxX: 2.04, minZ: 2.76, maxZ: 3.22, maxY: 1.85 },
  ];

  addModularTownBlockColliders(colliders, TOWN_A.x, TOWN_A.z);
  addModularTownBlockColliders(colliders, TOWN_B.x, TOWN_B.z);
  addModularTownBlockColliders(colliders, TOWN_C.x, TOWN_C.z);

  return colliders;
}

export function createCabinDoorCollider(): AabbCollider {
  return {
    minX: -0.85,
    maxX: 0.85,
    minZ: 3.26,
    maxZ: 3.64,
    maxY: 4.0,
  };
}

export function syncCabinDoorCollider(collider: AabbCollider, openProgress: number): void {
  collider.maxY = openProgress >= 0.65 ? -10 : 4.0;
}

export function resolveHorizontalCollision(
  x: number,
  y: number,
  z: number,
  radius: number,
  colliders: AabbCollider[]
): { x: number; z: number } {
  let outX = x;
  let outZ = z;

  for (const box of colliders) {
    if (y >= box.maxY) continue;
    const closestX = Math.max(box.minX, Math.min(outX, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(outZ, box.maxZ));
    const dx = outX - closestX;
    const dz = outZ - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = radius - dist;
        outX += (dx / dist) * push;
        outZ += (dz / dist) * push;
      } else {
        // Inside AABB: push out along nearest edge
        const leftPen = Math.abs(outX - box.minX);
        const rightPen = Math.abs(box.maxX - outX);
        const topPen = Math.abs(outZ - box.minZ);
        const botPen = Math.abs(box.maxZ - outZ);
        const minPen = Math.min(leftPen, rightPen, topPen, botPen);
        if (minPen === leftPen) outX = box.minX - radius;
        else if (minPen === rightPen) outX = box.maxX + radius;
        else if (minPen === topPen) outZ = box.minZ - radius;
        else outZ = box.maxZ + radius;
      }
    }
  }

  // Clamp inside natural perimeter radius
  const r = Math.hypot(outX, outZ);
  const maxPlayable = WORLD_RADIUS - 6;
  if (r > maxPlayable) {
    const scale = maxPlayable / r;
    outX *= scale;
    outZ *= scale;
  }

  return { x: outX, z: outZ };
}

export function sanitizeMountedTakeoffState(
  body: PlayerBodyState,
  colliders: AabbCollider[],
  takeoffBoost = 1,
  maxAltitude = DRAGONFLY_MAX_FLY_HEIGHT
): void {
  const safeBoost = Number.isFinite(takeoffBoost) ? Math.max(0.5, Math.min(takeoffBoost, 3)) : 1;
  const safeMaxAlt = Number.isFinite(maxAltitude)
    ? Math.max(4.5, Math.min(DRAGONFLY_MAX_FLY_HEIGHT, maxAltitude))
    : DRAGONFLY_MAX_FLY_HEIGHT;
  const rawX = Number.isFinite(body.x) ? body.x : PIER_CENTER.x;
  const rawZ = Number.isFinite(body.z) ? body.z : PIER_CENTER.z;
  const preliminaryY = Number.isFinite(body.y) ? body.y : floorHeightAt(PIER_CENTER.x, PIER_CENTER.z);

  const resolved = resolveHorizontalCollision(rawX, preliminaryY, rawZ, 0.95, colliders);
  body.x = Number.isFinite(resolved.x) ? resolved.x : PIER_CENTER.x;
  body.z = Number.isFinite(resolved.z) ? resolved.z : PIER_CENTER.z;

  const groundY = floorHeightAt(body.x, body.z);
  const safeGroundY = Number.isFinite(groundY) ? groundY : 0;
  const safeCurY = Number.isFinite(body.y) ? body.y : safeGroundY;
  const minTakeoffY = safeGroundY + 2.4 * safeBoost;
  const targetY = Math.max(safeCurY + 1.8 * safeBoost, minTakeoffY);
  body.y = Math.min(safeGroundY + safeMaxAlt, Math.max(safeGroundY + 0.9, targetY));

  body.vx = Number.isFinite(body.vx) ? body.vx : 0;
  body.vz = Number.isFinite(body.vz) ? body.vz : 0;
  body.vy = 4.5 * safeBoost;
  body.yaw = Number.isFinite(body.yaw) ? body.yaw : 0;
  body.pitch = Number.isFinite(body.pitch) ? Math.max(-1.25, Math.min(1.25, body.pitch)) : 0;
  body.grounded = false;
  body.isMounted = true;
}

export function computeMountedDragonflyPose(
  body: Pick<PlayerBodyState, 'x' | 'y' | 'z' | 'vy' | 'yaw'>,
  elapsed: number,
  bankAngle = 0
): MountedDragonflyPose {
  const safeX = Number.isFinite(body.x) ? body.x : PIER_CENTER.x;
  const safeZ = Number.isFinite(body.z) ? body.z : PIER_CENTER.z;
  const safeGround = floorHeightAt(safeX, safeZ);
  const safeY = Number.isFinite(body.y) ? Math.max(safeGround + 0.9, body.y) : safeGround + 2.0;
  const safeYaw = Number.isFinite(body.yaw) ? body.yaw : 0;
  const safeVy = Number.isFinite(body.vy) ? body.vy : 0;
  const safeTime = Number.isFinite(elapsed) ? elapsed : 0;
  const safeBank = Number.isFinite(bankAngle) ? Math.max(-0.22, Math.min(0.22, bankAngle)) : 0;

  const sinY = Math.sin(safeYaw);
  const cosY = Math.cos(safeYaw);
  const hoverBob = Math.sin(safeTime * 5.2) * 0.03;

  // Local +Z of dragonflyGroup is its head; yaw + Math.PI aligns +Z with camera forward (-sinYaw, -cosYaw).
  // Negative rotX lifts the head upward when climbing (+vy).
  const rotX = Math.max(-0.14, Math.min(0.14, -safeVy * 0.02));

  return {
    x: safeX - sinY * DRAGONFLY_MOUNT_FORWARD_OFFSET,
    y: safeY + DRAGONFLY_MOUNT_Y_OFFSET + hoverBob,
    z: safeZ - cosY * DRAGONFLY_MOUNT_FORWARD_OFFSET,
    rotX,
    rotY: safeYaw + Math.PI,
    rotZ: safeBank,
    scale: DRAGONFLY_MOUNT_SCALE,
  };
}

export function stepPlayerMovement(
  body: PlayerBodyState,
  input: MoveInput,
  dt: number,
  colliders: AabbCollider[],
  stamina: number
): { stamina: number; jumped: boolean; landed: boolean; hitCeiling: boolean } {
  const clampedDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.05) : 0;

  if (body.isMounted) {
    if (!Number.isFinite(body.x) || !Number.isFinite(body.z)) {
      body.x = PIER_CENTER.x;
      body.z = PIER_CENTER.z;
    }
    if (!Number.isFinite(body.y)) {
      body.y = floorHeightAt(body.x, body.z) + 2.0;
    }
    if (!Number.isFinite(body.vx)) body.vx = 0;
    if (!Number.isFinite(body.vy)) body.vy = 0;
    if (!Number.isFinite(body.vz)) body.vz = 0;
    if (!Number.isFinite(body.yaw)) body.yaw = 0;

    // Dragonfly flight kinematics: responsive glide + altitude control + Oficina da Libélula upgrades
    const speedUpgrade = input.dragonflySpeedMult ?? 1;
    const agilityUpgrade = input.dragonflyAgilityMult ?? 1;
    const flySpeed = (input.sprint ? 16.5 : 11.2) * speedUpgrade;
    const sinYaw = Math.sin(body.yaw);
    const cosYaw = Math.cos(body.yaw);

    // Forward vector is (-sinYaw, -cosYaw) in Three.js standard YXZ camera space
    const wishX = -sinYaw * input.forward + cosYaw * input.strafe;
    const wishZ = -cosYaw * input.forward - sinYaw * input.strafe;
    const wishLen = Math.hypot(wishX, wishZ);
    const inputMag = Math.min(1, Math.hypot(input.forward, input.strafe));
    const nx = wishLen > 0.001 ? (wishX / wishLen) * inputMag : 0;
    const nz = wishLen > 0.001 ? (wishZ / wishLen) * inputMag : 0;

    const dampFactor = 1 - Math.exp(-6.5 * agilityUpgrade * clampedDt);
    body.vx += (nx * flySpeed - body.vx) * dampFactor;
    body.vz += (nz * flySpeed - body.vz) * dampFactor;

    const maxFlyHeight = Math.max(
      4.5,
      Math.min(DRAGONFLY_MAX_FLY_HEIGHT, input.dragonflyMaxAltitude ?? DRAGONFLY_MAX_FLY_HEIGHT)
    );
    const groundBefore = floorHeightAt(body.x, body.z);
    const relAltBefore = body.y - groundBefore;
    const softZone = 1.15;
    let effectiveAscend = input.ascend;
    if (input.ascend > 0) {
      if (relAltBefore >= maxFlyHeight) {
        effectiveAscend = 0;
      } else if (relAltBefore > maxFlyHeight - softZone) {
        effectiveAscend = input.ascend * ((maxFlyHeight - relAltBefore) / softZone);
      }
    }

    const targetVy = effectiveAscend * 7.5 * agilityUpgrade;
    body.vy += (targetVy - body.vy) * (1 - Math.exp(-7.0 * agilityUpgrade * clampedDt));

    const nextX = body.x + body.vx * clampedDt;
    const nextZ = body.z + body.vz * clampedDt;
    const resolved = resolveHorizontalCollision(nextX, body.y, nextZ, 0.95, colliders);
    const pushX = resolved.x - nextX;
    const pushZ = resolved.z - nextZ;
    const pushLen = Math.hypot(pushX, pushZ);
    if (pushLen > 0.0001) {
      const nX = pushX / pushLen;
      const nZ = pushZ / pushLen;
      const vn = body.vx * nX + body.vz * nZ;
      if (vn < 0) {
        body.vx -= vn * nX;
        body.vz -= vn * nZ;
      }
    }
    body.x = resolved.x;
    body.z = resolved.z;

    const ground = floorHeightAt(body.x, body.z);
    const minFlyY = ground + 0.9;
    const maxFlyY = ground + maxFlyHeight;
    const rawY = body.y + body.vy * clampedDt;
    if (rawY <= minFlyY) {
      body.y = minFlyY;
      if (body.vy < 0) body.vy = 0;
    } else if (rawY >= maxFlyY) {
      // Smoothly level along terrain contours without an abrupt ceiling slam
      if (body.y > maxFlyY + 0.05) {
        body.y = body.y + (maxFlyY - body.y) * (1 - Math.exp(-6.5 * clampedDt));
      } else {
        body.y = maxFlyY;
      }
      if (body.vy > 0) {
        body.vy *= Math.exp(-12 * clampedDt);
        if (body.vy < 0.05) body.vy = 0;
      }
    } else {
      body.y = rawY;
    }
    const hitCeiling = input.ascend > 0 && (body.y >= maxFlyY - 0.14 || rawY >= maxFlyY - 0.05);

    body.grounded = false;
    body.walkDistance += Math.hypot(body.vx, body.vz) * clampedDt;
    // Dragonfly flight never consumes player stamina; allow calm recovery while flying
    const regenMult = Math.max(0.25, Math.min(2, input.staminaRegenMult ?? 1));
    const flightStamina = Math.min(100, stamina + STAMINA_REGEN_PER_SEC * regenMult * clampedDt);
    if (body.staminaExhausted && flightStamina >= STAMINA_RECOVERY_THRESHOLD) {
      body.staminaExhausted = false;
    }
    return { stamina: flightStamina, jumped: false, landed: false, hitCeiling };
  }

  // On-foot FPP physics
  const wantsMove = Math.abs(input.forward) > 0.01 || Math.abs(input.strafe) > 0.01;
  const boostActive = Boolean(input.sprintBoostActive);
  let exhausted = Boolean(body.staminaExhausted) && !boostActive;
  if (stamina <= 0 && !boostActive) {
    exhausted = true;
  }

  const canSprint =
    (input.sprint || boostActive) && wantsMove && !exhausted && (stamina > 0 || boostActive);
  const baseSpeed = canSprint
    ? SPRINT_SPEED * (boostActive ? 1.38 : 1)
    : exhausted
    ? EXHAUSTED_WALK_SPEED
    : WALK_SPEED;
  const speed = baseSpeed * Math.max(0.4, Math.min(1.5, input.walkSpeedMult ?? 1));

  let nextStamina = stamina;
  if (boostActive) {
    nextStamina = 100;
    exhausted = false;
  } else if (canSprint) {
    nextStamina = Math.max(0, stamina - STAMINA_SPRINT_DRAIN_PER_SEC * clampedDt);
    if (nextStamina <= 0) {
      nextStamina = 0;
      exhausted = true;
    }
  } else {
    const regenMult = Math.max(0.25, Math.min(2, input.staminaRegenMult ?? 1));
    nextStamina = Math.min(100, stamina + STAMINA_REGEN_PER_SEC * regenMult * clampedDt);
    if (exhausted && nextStamina >= STAMINA_RECOVERY_THRESHOLD) {
      exhausted = false;
    }
  }
  body.staminaExhausted = exhausted;

  const sinYaw = Math.sin(body.yaw);
  const cosYaw = Math.cos(body.yaw);
  const wishX = -sinYaw * input.forward + cosYaw * input.strafe;
  const wishZ = -cosYaw * input.forward - sinYaw * input.strafe;
  const wishLen = Math.hypot(wishX, wishZ);
  const inputMag = Math.min(1, Math.hypot(input.forward, input.strafe));
  const nx = wishLen > 0.001 ? (wishX / wishLen) * inputMag : 0;
  const nz = wishLen > 0.001 ? (wishZ / wishLen) * inputMag : 0;

  const accel = body.grounded ? 14 : 6;
  const damp = 1 - Math.exp(-accel * clampedDt);
  body.vx += (nx * speed - body.vx) * damp;
  body.vz += (nz * speed - body.vz) * damp;

  // Coyote time & jump buffer
  if (body.grounded) {
    body.coyoteTimer = COYOTE_TIME;
  } else {
    body.coyoteTimer = Math.max(0, body.coyoteTimer - clampedDt);
  }

  if (input.jumpJustPressed) {
    body.jumpBufferTimer = JUMP_BUFFER_TIME;
  } else {
    body.jumpBufferTimer = Math.max(0, body.jumpBufferTimer - clampedDt);
  }

  let jumped = false;
  if (body.jumpBufferTimer > 0 && body.coyoteTimer > 0) {
    body.vy = JUMP_VELOCITY;
    body.grounded = false;
    body.coyoteTimer = 0;
    body.jumpBufferTimer = 0;
    jumped = true;
  }

  // Variable jump cut on early release
  if (!input.jumpHeld && body.vy > 2.0) {
    body.vy *= Math.pow(0.45, clampedDt * 12);
  }

  body.vy -= GRAVITY * clampedDt;

  const prevGrounded = body.grounded;
  const nextX = body.x + body.vx * clampedDt;
  const nextZ = body.z + body.vz * clampedDt;
  const resolved = resolveHorizontalCollision(nextX, body.y, nextZ, PLAYER_RADIUS, colliders);
  body.x = resolved.x;
  body.z = resolved.z;

  const floorY = floorHeightAt(body.x, body.z);
  body.y += body.vy * clampedDt;

  let landed = false;
  if (body.y <= floorY) {
    body.y = floorY;
    if (!prevGrounded && body.vy < -3.0) {
      landed = true;
    }
    body.vy = 0;
    body.grounded = true;
  } else {
    body.grounded = false;
  }

  if (body.grounded) {
    body.walkDistance += Math.hypot(body.vx, body.vz) * clampedDt;
  }

  return { stamina: nextStamina, jumped, landed, hitCeiling: false };
}

export function createInitialDeliveries(day = 1): DeliveryOrder[] {
  return createOrdersForDay(day);
}
