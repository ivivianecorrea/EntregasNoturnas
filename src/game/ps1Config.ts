export interface Ps1Resolution {
  width: number;
  height: number;
}

/**
 * Computes native PS1 internal resolution:
 * - 426x240 for 16:9 / widescreen viewports
 * - 320x240 for 4:3 viewports
 * - 240x320 for portrait viewports
 */
export function computePs1InternalSize(viewportWidth: number, viewportHeight: number): Ps1Resolution {
  const w = Math.max(1, viewportWidth);
  const h = Math.max(1, viewportHeight);
  const aspect = w / h;

  if (aspect < 1.0) {
    return {
      width: 240,
      height: Math.max(280, Math.min(426, Math.round(240 / aspect))),
    };
  }

  if (aspect < 1.5) {
    return { width: 320, height: 240 };
  }

  return { width: 426, height: 240 };
}
