import type { ActiveControlMode, InputModePreference } from './types';

export const INPUT_MODE_ORDER: InputModePreference[] = ['auto', 'pc', 'touch'];

export const INPUT_MODE_LABELS: Record<InputModePreference, string> = {
  auto: 'Auto',
  pc: 'PC',
  touch: 'Touch',
};

export interface InputEnvironmentInfo {
  hasCoarsePointer?: boolean;
  maxTouchPoints?: number;
  viewportWidth?: number;
  viewportHeight?: number;
}

export function nextInputModePreference(current: InputModePreference): InputModePreference {
  const idx = INPUT_MODE_ORDER.indexOf(current);
  if (idx === -1) return 'auto';
  return INPUT_MODE_ORDER[(idx + 1) % INPUT_MODE_ORDER.length];
}

export function detectInitialControlMode(env?: InputEnvironmentInfo): ActiveControlMode {
  let hasCoarsePointer = env?.hasCoarsePointer;
  let maxTouchPoints = env?.maxTouchPoints;
  let viewportWidth = env?.viewportWidth;
  let viewportHeight = env?.viewportHeight;

  if (typeof window !== 'undefined') {
    if (hasCoarsePointer === undefined) {
      hasCoarsePointer =
        typeof window.matchMedia === 'function'
          ? window.matchMedia('(pointer: coarse)').matches
          : false;
    }
    if (maxTouchPoints === undefined && typeof navigator !== 'undefined') {
      maxTouchPoints = navigator.maxTouchPoints ?? 0;
    }
    if (viewportWidth === undefined) {
      viewportWidth = window.innerWidth;
    }
    if (viewportHeight === undefined) {
      viewportHeight = window.innerHeight;
    }
  }

  const coarse = Boolean(hasCoarsePointer);
  const touchPoints = maxTouchPoints ?? 0;
  const w = viewportWidth ?? 1280;
  const h = viewportHeight ?? 720;
  const shortest = Math.min(w, h);
  const longest = Math.max(w, h);

  if (coarse && touchPoints > 0 && (shortest <= 960 || longest <= 1380)) {
    return 'touch';
  }
  if (touchPoints > 0 && shortest <= 768) {
    return 'touch';
  }
  return 'pc';
}

export function resolveActiveControlMode(
  preference: InputModePreference,
  detectedMode: ActiveControlMode
): ActiveControlMode {
  if (preference === 'pc') return 'pc';
  if (preference === 'touch') return 'touch';
  return detectedMode;
}

const TOUCH_REPLACEMENTS: Array<[RegExp, string]> = [
  [/^\s*\[E\]\s*/i, 'Interagir: '],
  [/^\s*\[F\]\s*/i, 'Esvaziar: '],
  [/\[E \/ Esc\]/gi, ''],
  [/\[2 \/ Esc\]/gi, ''],
  [/\[3 \/ Esc\]/gi, ''],
  [/\[1 \/ Esc\]/gi, 'Mochila'],
  [/aperte \[F\] ou \[E\]/gi, 'toque em Esvaziar ou Interagir'],
  [/Aperte \[F\] ou \[E\]/g, 'Toque em Esvaziar ou Interagir'],
  [/\[F\]\s*ou\s*\[E\]/gi, 'Esvaziar ou Interagir'],
  [/\[Aperte E repetidamente para se soltar\]/gi, '[Toque em SOLTAR! repetidamente]'],
  [/aperte \[E\]/gi, 'toque em Interagir'],
  [/Aperte \[E\]/g, 'Toque em Interagir'],
  [/pressione \[E\]/gi, 'toque em Interagir'],
  [/Pressione \[E\]/g, 'Toque em Interagir'],
  [/Aperte \[5\]/g, 'Toque em Caixa'],
  [/aperte \[5\]/gi, 'toque em Caixa'],
  [/Lampião \(Botão Direito\)/gi, 'Botão Lampião'],
  [/Botão Direito do mouse/gi, 'botão Lampião'],
  [/Botão Direito/gi, 'botão Lampião'],
  [/1º clique:/gi, '1º toque:'],
  [/2º clique:/gi, '2º toque:'],
  [/3º clique:/gi, '3º toque:'],
  [/\[Espaço\] sobe · \[Ctrl\] desce/gi, 'Subir / Descer altitude'],
  [/\[WASD\]/gi, 'Analógico'],
  [/\[Espaço\]/gi, 'Subir'],
  [/\[C \/ Ctrl\]/gi, 'Descer'],
  [/\[Ctrl\]/gi, 'Descer'],
  [/\[Clique\]/gi, 'Toque'],
  [/clique em /gi, 'toque em '],
  [/Clique em /g, 'Toque em '],
  [/Aperte \[H\]/g, 'Toque em Chá'],
  [/aperte \[H\]/gi, 'toque em Chá'],
  [/\[E\]/gi, ''],
  [/\[R\]/gi, 'Óleo'],
  [/\[H\]/gi, 'Chá'],
  [/\[1\]/gi, ''],
  [/\[2\]/gi, ''],
  [/\[3\]/gi, ''],
  [/\[4\]/gi, ''],
  [/\[5\]/gi, ''],
  [/use \[X\] para sacar a câmera e \[Z\] para abrir o Bestiário/gi, 'toque em Câmera para fotografar e em Bestiário para ler'],
  [/Use \[X\] para sacar a câmera e \[Z\] para abrir o Bestiário/g, 'Toque em Câmera para fotografar e em Bestiário para ler'],
  [/use \[X\] para sacar a câmera/gi, 'toque em Câmera para fotografar'],
  [/Use \[X\] para sacar a câmera/g, 'Toque em Câmera para fotografar'],
  [/\[X\]/gi, 'Câmera'],
  [/\[Z\]/gi, 'Bestiário'],
  [/\[K\]/gi, ''],
  [/\[G\]/gi, ''],
  [/\[T\]/gi, ''],
  [/\[J\]/gi, ''],
];

export function adaptControlPromptText(text: string, mode: ActiveControlMode): string {
  if (!text || mode === 'pc') return text;

  let adapted = text;
  for (const [pattern, replacement] of TOUCH_REPLACEMENTS) {
    adapted = adapted.replace(pattern, replacement);
  }

  return adapted
    .replace(/\(\s*\)/g, '')
    .replace(/[^\S\n]{2,}/g, ' ')
    .replace(/[^\S\n]+([.,!?:;])/g, '$1')
    .replace(/:[^\S\n]*([.,!?])/g, '$1')
    .replace(/[^\S\n]+\n/g, '\n')
    .replace(/\n[^\S\n]+/g, '\n')
    .trim();
}
