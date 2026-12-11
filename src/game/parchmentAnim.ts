export type ParchmentAnimPhase = 'closed' | 'opening' | 'open' | 'closing';

export const LIST_SCROLL_OPEN_MS = 420;
export const LIST_SCROLL_CLOSE_MS = 300;

export const BOARD_SCROLL_OPEN_MS = 380;
export const BOARD_SCROLL_STAGGER_MS = 60;
export const BOARD_SCROLL_CLOSE_MS = 300;
export const BOARD_SCROLL_COUNT = 3;

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function easeOutCubic(t: number): number {
  const u = clamp01(t);
  return 1 - Math.pow(1 - u, 3);
}

export function invertEaseOutCubic(visual: number): number {
  const v = clamp01(visual);
  return 1 - Math.cbrt(1 - v);
}

export function easeInQuad(t: number): number {
  const u = clamp01(t);
  return u * u;
}

export function computeSingleScrollState(
  phase: ParchmentAnimPhase,
  elapsedMs: number,
  openDurationMs = LIST_SCROLL_OPEN_MS,
  closeDurationMs = LIST_SCROLL_CLOSE_MS,
  startProgress = phase === 'closing' ? 1 : 0
): {
  phase: ParchmentAnimPhase;
  progress: number;
  contentVisible: boolean;
} {
  if (phase === 'closed') {
    return { phase: 'closed', progress: 0, contentVisible: false };
  }
  if (phase === 'open') {
    return { phase: 'open', progress: 1, contentVisible: true };
  }

  const safeElapsed = Math.max(0, elapsedMs);
  if (phase === 'opening') {
    const startU = invertEaseOutCubic(clamp01(startProgress));
    const remainingMs = Math.max(1, openDurationMs * (1 - startU));
    const localU = clamp01(safeElapsed / remainingMs);
    const u = startU + (1 - startU) * localU;
    const progress = easeOutCubic(u);
    if (localU >= 1) {
      return { phase: 'open', progress: 1, contentVisible: true };
    }
    return {
      phase: 'opening',
      progress,
      // Reveal cleanly only in the final settling instants once the sheet is nearly open
      contentVisible: u >= 0.94,
    };
  }

  // Closing: hide internal text immediately so characters never squash or clip
  const clampedStart = clamp01(startProgress);
  if (clampedStart <= 0) {
    return { phase: 'closed', progress: 0, contentVisible: false };
  }
  const remainingMs = Math.max(1, closeDurationMs * clampedStart);
  const localU = clamp01(safeElapsed / remainingMs);
  const progress = clampedStart * (1 - easeInQuad(localU));
  if (localU >= 1 || progress <= 0.002) {
    return { phase: 'closed', progress: 0, contentVisible: false };
  }
  return {
    phase: 'closing',
    progress,
    contentVisible: false,
  };
}

export interface CascadeScrollItemState {
  progress: number;
  contentVisible: boolean;
}

export function computeCascadeScrollsState(
  phase: ParchmentAnimPhase,
  elapsedMs: number,
  count = BOARD_SCROLL_COUNT,
  openDurationMs = BOARD_SCROLL_OPEN_MS,
  staggerMs = BOARD_SCROLL_STAGGER_MS,
  closeDurationMs = BOARD_SCROLL_CLOSE_MS,
  startProgresses?: ReadonlyArray<number>
): {
  phase: ParchmentAnimPhase;
  items: CascadeScrollItemState[];
} {
  if (phase === 'closed') {
    return {
      phase: 'closed',
      items: Array.from({ length: count }, () => ({ progress: 0, contentVisible: false })),
    };
  }
  if (phase === 'open') {
    return {
      phase: 'open',
      items: Array.from({ length: count }, () => ({ progress: 1, contentVisible: true })),
    };
  }

  const safeElapsed = Math.max(0, elapsedMs);
  if (phase === 'opening') {
    const items: CascadeScrollItemState[] = [];
    let allFinished = true;
    for (let i = 0; i < count; i++) {
      const startP = clamp01(startProgresses?.[i] ?? 0);
      const delay = startP > 0.02 ? 0 : i * staggerMs;
      const itemElapsed = Math.max(0, safeElapsed - delay);
      const startU = invertEaseOutCubic(startP);
      const remainingMs = Math.max(1, openDurationMs * (1 - startU));
      const localU = clamp01(itemElapsed / remainingMs);
      const u = startU + (1 - startU) * localU;
      const progress = easeOutCubic(u);
      const done = localU >= 1;
      if (!done) allFinished = false;
      items.push({
        progress: done ? 1 : progress,
        contentVisible: done,
      });
    }
    return {
      phase: allFinished ? 'open' : 'opening',
      items,
    };
  }

  // Closing: hide all content immediately and roll all scrolls simultaneously to center
  const items: CascadeScrollItemState[] = [];
  let allClosed = true;
  for (let i = 0; i < count; i++) {
    const startP = clamp01(startProgresses?.[i] ?? 1);
    if (startP <= 0) {
      items.push({ progress: 0, contentVisible: false });
      continue;
    }
    const remainingMs = Math.max(1, closeDurationMs * startP);
    const localU = clamp01(safeElapsed / remainingMs);
    const progress = startP * (1 - easeInQuad(localU));
    const closed = localU >= 1 || progress <= 0.002;
    if (!closed) allClosed = false;
    items.push({
      progress: closed ? 0 : progress,
      contentVisible: false,
    });
  }
  return {
    phase: allClosed ? 'closed' : 'closing',
    items,
  };
}

export function computeScrollRollPositions(
  pxHeight: number,
  rollHeight: number,
  openProgress: number
): {
  topRollY: number;
  bottomRollY: number;
  bodyTop: number;
  bodyBottom: number;
  openBodyHeight: number;
} {
  const p = clamp01(openProgress);
  const safeH = Math.max(rollHeight * 2, Math.round(pxHeight));
  const centerY = Math.floor(safeH / 2);
  const topRollY = Math.round((centerY - rollHeight) * (1 - p));
  const bottomRollY = Math.round(centerY + (safeH - rollHeight - centerY) * p);
  const bodyTop = topRollY + rollHeight;
  const bodyBottom = bottomRollY - 1;
  const openBodyHeight = Math.max(0, bodyBottom - bodyTop + 1);
  return {
    topRollY,
    bottomRollY,
    bodyTop,
    bodyBottom,
    openBodyHeight,
  };
}
