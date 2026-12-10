export const CELESTIAL_GRID_SIZE = 40;
export const LUNAR_PHASE_COUNT = 8;

export type SunToneId = 'horizon_deep' | 'sunset' | 'golden' | 'midday';

export interface SunPalette {
  id: SunToneId;
  hot: string;
  core: string;
  mid: string;
  rim: string;
  rayBright: string;
  rayTip: string;
  haloInner: string;
  haloOuter: string;
}

export const SUN_PALETTES: Record<SunToneId, SunPalette> = {
  horizon_deep: {
    id: 'horizon_deep',
    hot: '#fff0cc',
    core: '#ffc66e',
    mid: '#f27c38',
    rim: '#c44138',
    rayBright: '#ff9b4a',
    rayTip: '#d95240',
    haloInner: '#f78548',
    haloOuter: '#a63848',
  },
  sunset: {
    id: 'sunset',
    hot: '#fff5cc',
    core: '#ffd866',
    mid: '#f79c36',
    rim: '#d4582a',
    rayBright: '#ffc252',
    rayTip: '#eb7831',
    haloInner: '#ffb34d',
    haloOuter: '#cc5d3b',
  },
  golden: {
    id: 'golden',
    hot: '#fff9d9',
    core: '#ffe678',
    mid: '#ffb938',
    rim: '#e07a22',
    rayBright: '#ffe06b',
    rayTip: '#f59c33',
    haloInner: '#ffd666',
    haloOuter: '#e88b35',
  },
  midday: {
    id: 'midday',
    hot: '#ffffeb',
    core: '#fff28f',
    mid: '#ffd147',
    rim: '#ed9724',
    rayBright: '#fff49c',
    rayTip: '#ffc74d',
    haloInner: '#ffe880',
    haloOuter: '#f5ad42',
  },
};

export interface LunarPhaseInfo {
  index: number;
  name: string;
  illumination: number; // 0..1
  /** Direction along X of sunlight (-1 = lit on left, +1 = lit on right) */
  sunSign: number;
  /** Terminator cosine threshold: nx * sunSign + nz * phaseBias */
  phaseAngleRad: number;
}

const LUNAR_PHASE_TABLE: readonly Omit<LunarPhaseInfo, 'index'>[] = [
  { name: 'Gibosa Crescente', illumination: 0.84, sunSign: 1, phaseAngleRad: 0.62 },
  { name: 'Lua Cheia', illumination: 1.0, sunSign: 1, phaseAngleRad: 0.0 },
  { name: 'Gibosa Minguante', illumination: 0.8, sunSign: -1, phaseAngleRad: 0.72 },
  { name: 'Quarto Minguante', illumination: 0.52, sunSign: -1, phaseAngleRad: 1.48 },
  { name: 'Minguante', illumination: 0.28, sunSign: -1, phaseAngleRad: 2.12 },
  { name: 'Crescente Fina', illumination: 0.25, sunSign: 1, phaseAngleRad: 2.2 },
  { name: 'Quarto Crescente', illumination: 0.52, sunSign: 1, phaseAngleRad: 1.48 },
  { name: 'Gibosa Iluminada', illumination: 0.78, sunSign: 1, phaseAngleRad: 0.78 },
];

export function resolveSunToneForElevation(sunY: number): SunToneId {
  if (sunY < 22) return 'horizon_deep';
  if (sunY < 50) return 'sunset';
  if (sunY < 86) return 'golden';
  return 'midday';
}

export function resolveLunarPhaseForDay(day: number): LunarPhaseInfo {
  const safeDay = Number.isFinite(day) ? Math.max(1, Math.floor(day)) : 1;
  const idx = (safeDay - 1) % LUNAR_PHASE_COUNT;
  return {
    index: idx,
    ...LUNAR_PHASE_TABLE[idx],
  };
}

// 4x4 ordered Bayer dithering matrix normalized to [0, 1)
const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
] as const;

function bayerAt(x: number, y: number): number {
  const bx = ((x % 4) + 4) % 4;
  const by = ((y % 4) + 4) % 4;
  return (BAYER_4X4[by][bx] + 0.5) / 16;
}

export interface PixelPlotter {
  setPixel: (x: number, y: number, color: string) => void;
}

export function createCanvasPlotter(
  ctx: CanvasRenderingContext2D,
  clearWidth?: number,
  clearHeight?: number
): PixelPlotter {
  ctx.imageSmoothingEnabled = false;
  if (clearWidth && clearHeight) {
    ctx.clearRect(0, 0, clearWidth, clearHeight);
  }
  return {
    setPixel: (x, y, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    },
  };
}

/**
 * Draws the artisanal 40x40 pixel-art Sun body + stepped corona rays.
 * Frame 0 and Frame 1 alternate cardinal/diagonal ray extension and rim shimmer pixels.
 */
export function paintPixelSunBody(
  plotter: PixelPlotter,
  toneId: SunToneId,
  frame: 0 | 1,
  gridSize = CELESTIAL_GRID_SIZE
): number {
  const pal = SUN_PALETTES[toneId];
  const center = (gridSize - 1) * 0.5;
  const scale = gridSize / CELESTIAL_GRID_SIZE;
  const discRadius = 9.4 * scale;
  let painted = 0;

  // 1. Solar disc with upper-left highlight & Bayer-dithered thermal layers
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const dx = x - center;
      const dy = y - center;
      const r = Math.hypot(dx, dy);
      if (r <= discRadius) {
        const dither = bayerAt(x, y);
        const hotDist = Math.hypot(dx + 1.8 * scale, dy + 2.0 * scale);
        const normR = r / discRadius;
        const sparkleShift = ((x * 5 + y * 9 + frame * 3) % 13) === 0;

        let color: string;
        if (hotDist < 3.4 * scale || (hotDist < 4.3 * scale && dither < 0.45)) {
          color = pal.hot;
        } else if (normR < 0.58 || (normR < 0.68 && dither < 0.55)) {
          color = sparkleShift && normR > 0.35 ? pal.hot : pal.core;
        } else if (normR < 0.84 || (normR < 0.92 && dither < 0.52)) {
          color = sparkleShift ? pal.core : pal.mid;
        } else {
          color = frame === 1 && sparkleShift ? pal.mid : pal.rim;
        }
        plotter.setPixel(x, y, color);
        painted += 1;
      }
    }
  }

  // 2. Crisp hand-stepped pixel corona rays (4 cardinal + 4 diagonal)
  const cx = Math.round(center);
  const cy = Math.round(center);
  const startR = Math.round(discRadius) + 1;
  const cardinalLen = Math.round((frame === 0 ? 7 : 5) * scale);
  const diagLen = Math.round((frame === 0 ? 4 : 6) * scale);

  const cardinalDirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const;

  for (const [vx, vy] of cardinalDirs) {
    for (let step = 0; step < cardinalLen; step++) {
      const px = cx + vx * (startR + step);
      const py = cy + vy * (startR + step);
      if (px < 0 || py < 0 || px >= gridSize || py >= gridSize) continue;
      const col = step < cardinalLen - 2 ? pal.rayBright : pal.rayTip;
      plotter.setPixel(px, py, col);
      painted += 1;
      // 2-pixel wide base near the solar disc for warm artisanal silhouette
      if (step <= Math.floor(cardinalLen * 0.45)) {
        const sx = px + (vy !== 0 ? -1 : 0);
        const sy = py + (vx !== 0 ? -1 : 0);
        if (sx >= 0 && sy >= 0 && sx < gridSize && sy < gridSize) {
          plotter.setPixel(sx, sy, pal.rayTip);
          painted += 1;
        }
      }
    }
  }

  const diagDirs = [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ] as const;

  for (const [vx, vy] of diagDirs) {
    for (let step = 0; step < diagLen; step++) {
      const base = Math.round(discRadius * 0.72) + 1 + step;
      const px = cx + vx * base;
      const py = cy + vy * base;
      if (px < 0 || py < 0 || px >= gridSize || py >= gridSize) continue;
      const col = step < diagLen - 1 ? pal.rayBright : pal.rayTip;
      plotter.setPixel(px, py, col);
      painted += 1;
    }
  }

  // 3. Tiny corner pixel twinkle sparks (shimmer between Frame 0 & Frame 1)
  if (gridSize >= 32) {
    const sparks =
      frame === 0
        ? [
            [cx - 11, cy - 6],
            [cx + 10, cy - 8],
            [cx - 9, cy + 10],
            [cx + 11, cy + 6],
          ]
        : [
            [cx - 7, cy - 12],
            [cx + 12, cy - 4],
            [cx - 12, cy + 5],
            [cx + 7, cy + 11],
          ];
    for (const [sx, sy] of sparks) {
      if (sx >= 0 && sy >= 0 && sx < gridSize && sy < gridSize) {
        plotter.setPixel(sx, sy, pal.rayBright);
        painted += 1;
      }
    }
  }

  return painted;
}

/**
 * Draws the Bayer-dithered pixel-art atmospheric Sun halo (zero smooth alpha blur).
 */
export function paintPixelSunHalo(
  plotter: PixelPlotter,
  toneId: SunToneId,
  frame: 0 | 1,
  gridSize = CELESTIAL_GRID_SIZE
): number {
  const pal = SUN_PALETTES[toneId];
  const center = (gridSize - 1) * 0.5;
  const maxR = gridSize * 0.48;
  const innerR = 9.0 * (gridSize / CELESTIAL_GRID_SIZE);
  let painted = 0;

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const dx = x - center;
      const dy = y - center;
      const r = Math.hypot(dx, dy);
      if (r < innerR * 0.8 || r > maxR) continue;

      const t = (r - innerR * 0.8) / (maxR - innerR * 0.8);
      const angle = Math.atan2(dy, dx);
      const starBoost = Math.pow(Math.max(0, Math.cos(angle * 4 + frame * 0.2)), 4) * 0.16;
      const density = Math.max(0, 0.72 - t * 0.78 + starBoost);
      if (bayerAt(x + frame, y) < density) {
        plotter.setPixel(x, y, t < 0.45 ? pal.haloInner : pal.haloOuter);
        painted += 1;
      }
    }
  }

  return painted;
}

interface MoonCrater {
  x: number;
  y: number;
  r: number;
  rimBright: boolean;
}

const MOON_CRATERS: readonly MoonCrater[] = [
  { x: -3.2, y: -2.4, r: 2.35, rimBright: true },
  { x: 2.9, y: 2.6, r: 2.65, rimBright: true },
  { x: 3.1, y: -3.2, r: 1.55, rimBright: false },
  { x: -1.6, y: 3.8, r: 1.7, rimBright: true },
  { x: -4.8, y: 1.2, r: 1.25, rimBright: false },
];

function isInLunarMare(nx: number, ny: number): boolean {
  // Hand-shaped organic lunar sea clusters (Imbrium, Serenitatis, Tranquillitatis, Procellarum)
  const m1 = Math.hypot((nx + 0.34) * 1.15, ny + 0.22) < 0.31;
  const m2 = Math.hypot(nx - 0.12, (ny + 0.34) * 1.2) < 0.24;
  const m3 = Math.hypot(nx - 0.38, ny - 0.04) < 0.22;
  const m4 = Math.hypot(nx + 0.22, (ny - 0.28) * 1.3) < 0.19;
  return m1 || m2 || m3 || m4;
}

/**
 * Draws the artisanal 40x40 pixel-art Moon with sculpted craters, lunar maria,
 * cool silver-indigo palette, earthshine dark side, and 8 lunar phases.
 */
export function paintPixelMoonBody(
  plotter: PixelPlotter,
  phase: LunarPhaseInfo,
  frame: 0 | 1,
  gridSize = CELESTIAL_GRID_SIZE
): number {
  const center = (gridSize - 1) * 0.5;
  const scale = gridSize / CELESTIAL_GRID_SIZE;
  const discRadius = 8.9 * scale;
  let painted = 0;

  // Light vector in unit sphere space for phase terminator
  const sinP = Math.sin(phase.phaseAngleRad) * phase.sunSign;
  const cosP = Math.cos(phase.phaseAngleRad);

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const dx = x - center;
      const dy = y - center;
      const r = Math.hypot(dx, dy);
      if (r > discRadius) continue;

      const nx = dx / discRadius;
      const ny = dy / discRadius;
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const dither = bayerAt(x, y);

      // Compute illumination across sphere normal
      const ndotl = phase.illumination >= 0.99 ? nz * 0.95 + 0.15 : nx * sinP + nz * cosP;
      const litFactor = ndotl + (dither - 0.5) * 0.14;

      // Evaluate hand-placed crater relief in local pixel units
      const lx = dx / scale;
      const ly = dy / scale;
      let craterTone: 'bowl' | 'rim' | null = null;
      for (const c of MOON_CRATERS) {
        const cd = Math.hypot(lx - c.x, ly - c.y);
        if (cd < c.r * 0.72) {
          craterTone = 'bowl';
          break;
        }
        if (cd <= c.r * 1.08) {
          const rimSide = (lx - c.x) * (phase.sunSign >= 0 ? 1 : -1) + (ly - c.y) * 0.55;
          if (rimSide > 0.25 && c.rimBright) {
            craterTone = 'rim';
          } else if (rimSide < -0.25) {
            craterTone = 'bowl';
          }
          break;
        }
      }

      const inMare = isInLunarMare(nx, ny);
      const isOuterLimb = r > discRadius - 1.05 * scale;

      let color: string;
      if (litFactor <= 0.04) {
        // Dark earthshine side so lunar orb silhouette & subtle maria still read against deep sky
        if (isOuterLimb) color = '#17203d';
        else if (craterTone === 'bowl' || inMare) color = '#1c284a';
        else color = '#263561';
      } else if (litFactor < 0.26) {
        // Terminator twilight shadow band
        if (craterTone === 'rim') color = '#8ea6d9';
        else if (craterTone === 'bowl' || inMare) color = '#46598a';
        else color = '#6177ab';
      } else if (litFactor < 0.58) {
        // Mid sunlit silver-blue surface
        if (craterTone === 'rim') color = '#e6f0ff';
        else if (craterTone === 'bowl') color = '#5e74a6';
        else if (inMare) color = '#7991c4';
        else color = '#b5caf0';
      } else {
        // Bright peak lunar highlands & sunlit crater rims
        if (craterTone === 'bowl') color = '#7289bd';
        else if (craterTone === 'rim' || (!inMare && !isOuterLimb && nz > 0.58)) color = '#f2f7ff';
        else if (inMare) color = '#8da5d6';
        else color = '#ceddf7';
      }

      plotter.setPixel(x, y, color);
      painted += 1;
    }
  }

  // Subtle nocturnal starlight glints near the illuminated limb
  if (gridSize >= 32) {
    const glintX = Math.round(center + phase.sunSign * 11.5 * scale);
    const glintY = Math.round(center - (frame === 0 ? 7.0 : 5.0) * scale);
    if (glintX >= 0 && glintY >= 0 && glintX < gridSize && glintY < gridSize) {
      plotter.setPixel(glintX, glintY, '#e3eeff');
      painted += 1;
    }
  }

  return painted;
}

/**
 * Draws the Bayer-dithered nocturnal lunar halo in cool silver-indigo tones,
 * modulated by lunar phase illumination and subtle 2-frame pixel shimmer.
 */
export function paintPixelMoonHalo(
  plotter: PixelPlotter,
  phase: LunarPhaseInfo,
  frame: 0 | 1,
  gridSize = CELESTIAL_GRID_SIZE
): number {
  const center = (gridSize - 1) * 0.5;
  const scale = gridSize / CELESTIAL_GRID_SIZE;
  const innerR = 8.4 * scale;
  const maxR = (13.2 + phase.illumination * 4.8) * scale;
  let painted = 0;

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const dx = x - center;
      const dy = y - center;
      const r = Math.hypot(dx, dy);
      if (r < innerR || r > maxR) continue;

      const t = (r - innerR) / (maxR - innerR);
      // Bias glow slightly toward the illuminated side on partial phases
      const sideBias =
        phase.illumination >= 0.95 ? 0 : (dx / Math.max(1, r)) * phase.sunSign * 0.16;
      const density = Math.max(0, (0.58 - t * 0.62) * (0.65 + phase.illumination * 0.35) + sideBias);

      if (bayerAt(x + frame * 2, y + frame) < density) {
        const col = t < 0.38 ? '#b3ccff' : t < 0.72 ? '#789be0' : '#4a66ad';
        plotter.setPixel(x, y, col);
        painted += 1;
      }
    }
  }

  return painted;
}
