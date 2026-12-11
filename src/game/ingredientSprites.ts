import type { IngredientId, PotionId, RecipeId } from './types';

export interface PixelSpriteSpec {
  palette: Record<string, string>;
  rows: string[];
}

// 16x16 crisp pixel-art sprites for every alchemy ingredient
export const INGREDIENT_SPRITES: Record<IngredientId, PixelSpriteSpec> = {
  flor_orvalho: {
    palette: {
      K: '#0b1824',
      B: '#2b709c',
      C: '#68d8ff',
      L: '#d4f6ff',
      G: '#2f6e3f',
      H: '#5cb866',
      Y: '#ffe885',
    },
    rows: [
      '................',
      '.....KK..KK.....',
      '....KCCKKCCK....',
      '...KCLLCCLLCK...',
      '..KCCLLYYLLCCK..',
      '..KBCYYYYYYCBK..',
      '...KBCCYYCCBK...',
      '....KBBBBBBK....',
      '.....KKGGKK.....',
      '...KK.KGGK.KK...',
      '..KHHKKGGKKHHK..',
      '...KHGKGGKGHK...',
      '....KKKGGKKK....',
      '......KGGK......',
      '......KGGK......',
      '.......KK.......',
    ],
  },
  cogumelo_vidro: {
    palette: {
      K: '#190f29',
      D: '#5f3299',
      V: '#9b5de5',
      P: '#c79bff',
      W: '#f0e2ff',
      S: '#cbb8d9',
      T: '#f2e8f7',
    },
    rows: [
      '................',
      '.....KKKKKK.....',
      '...KKPVVVVPKK...',
      '..KPVWWVVPPWPK..',
      '.KPVWWVVVVPVPPK.',
      '.KVVVVVVVVVVVVK.',
      '.KDDVVPVVVPVDDK.',
      '..KKDDDDDDDDKK..',
      '....KKSTTSKK....',
      '.....KSTTSK.....',
      '.....KSTTSK.....',
      '.....KSTTSK.....',
      '....KKSTTSKK....',
      '....KSTTTTSK....',
      '.....KKKKKK.....',
      '................',
    ],
  },
  folha_cinza: {
    palette: {
      K: '#112119',
      D: '#385e49',
      M: '#6da383',
      L: '#a4d4b4',
      S: '#e2f5e9',
    },
    rows: [
      '................',
      '...........KKK..',
      '.........KKLLK..',
      '.......KKMLSSK..',
      '......KMMSSMK...',
      '....KKMMSSMMK...',
      '...KMMLSSMMDK...',
      '..KMMSSMMMDK....',
      '..KMLSSMDKK.....',
      '..KMSSMDK.......',
      '..KMSMDK........',
      '..KDDKK.........',
      '..KDK...........',
      '.KDK............',
      '.KK.............',
      '................',
    ],
  },
  oleo_luminoso: {
    palette: {
      K: '#241305',
      C: '#8c5a2b',
      G: '#cfe8f2',
      W: '#ffffff',
      A: '#d97a16',
      O: '#ffb347',
      Y: '#fff08a',
    },
    rows: [
      '................',
      '......KKKK......',
      '......KCCK......',
      '.....KKCCKK.....',
      '.....KGGGGK.....',
      '......KGGK......',
      '....KKGGGGKK....',
      '...KGGWWWWGGK...',
      '..KGOYYYYYYOGK..',
      '..KGOYYOOYYOGK..',
      '..KAOYOOOOYOAK..',
      '..KAAOOOOOOAAK..',
      '..KAAOOOOOOAAK..',
      '...KKAAAAAAKK...',
      '....KKKKKKKK....',
      '................',
    ],
  },
  resina: {
    palette: {
      K: '#12210e',
      D: '#2d6329',
      G: '#5ab34c',
      L: '#9ee878',
      W: '#e7ffd4',
    },
    rows: [
      '................',
      '.......KK.......',
      '......KLLK......',
      '.....KLLWLK.....',
      '....KGGWWGGK....',
      '....KGGLLGGK....',
      '...KGGGGGGGGK...',
      '..KDGGGGGGGGDK..',
      '..KDGGGGGLLGDK..',
      '..KDDGGGGGDDDK..',
      '..KDDDGGGDDDDK..',
      '...KDDDDDDDDK...',
      '....KKDDDDKK....',
      '......KKKK......',
      '................',
      '................',
    ],
  },
  esporo_dourado: {
    palette: {
      K: '#241805',
      O: '#c97b18',
      G: '#f2b830',
      Y: '#ffe875',
      W: '#fffbe0',
    },
    rows: [
      '................',
      '.....KKKKKK.....',
      '...KKYYYYYYKK...',
      '..KYWWYYYYGGYK..',
      '.KYWWYYYYGGGGYK.',
      '.KGGGGGGGGGGGGK.',
      '.KOOOGGYGGGGOGK.',
      '..KKOOOOOOOOOK..',
      '....KKYYYYKK....',
      '....KYW..WYK....',
      '.....KGGGGK.....',
      '....KGOOOOGK....',
      '....KOGGGOGK....',
      '.....KKKKKK.....',
      '................',
      '................',
    ],
  },
  lagrima_espelho: {
    palette: {
      K: '#0d1b2e',
      D: '#2a5f9e',
      B: '#5daeff',
      L: '#a6e0ff',
      W: '#f0fbff',
    },
    rows: [
      '................',
      '.......KK.......',
      '......KLLK......',
      '.....KLWWLK.....',
      '.....KLWWBK.....',
      '....KLLWBBBK....',
      '...KBLLBBBBBK...',
      '..KBBBBBBBBBDK..',
      '..KBBLLBBBBDDK..',
      '..KBBLLBBBDDDK..',
      '..KDBBBBBDDDDK..',
      '...KDDDDDDDDK...',
      '....KKDDDDKK....',
      '......KKKK......',
      '................',
      '................',
    ],
  },
  seiva_salgueiro: {
    palette: {
      K: '#211008',
      D: '#7a2f14',
      A: '#bf5324',
      O: '#e88b3c',
      Y: '#ffd080',
    },
    rows: [
      '................',
      '......KKKK......',
      '.....KAAAAK.....',
      '....KAOYYOAK....',
      '....KAAOOAAK....',
      '...KDDAAAADDK...',
      '..KDDAAOOAADDK..',
      '..KDAOOYYOOADK..',
      '..KDAAOOOOAADK..',
      '..KDDDAAAADDDK..',
      '...KDDDDDDDDK...',
      '....KKDDDDKK....',
      '......KKKK......',
      '................',
      '................',
      '................',
    ],
  },
};

export const POTION_SPRITES: Record<PotionId, PixelSpriteSpec> = {
  elixir_orvalho: {
    palette: {
      K: '#121824',
      C: '#8c5a2b',
      G: '#cfe8f2',
      B: '#266ca8',
      L: '#68d8ff',
      W: '#e8fbff',
    },
    rows: [
      '................',
      '......KKKK......',
      '......KCCK......',
      '.....KKCCKK.....',
      '.....KGGGGK.....',
      '......KGGK......',
      '....KKGGGGKK....',
      '...KGGWWWWGGK...',
      '..KGLWWWWWWLGK..',
      '..KLLLLLLLLLLK..',
      '..KBBLLLLLLBBK..',
      '..KBBBBBBBBBBK..',
      '..KBBBBBBBBBBK..',
      '...KKBBBBBBKK...',
      '....KKKKKKKK....',
      '................',
    ],
  },
  tonico_nevoa: {
    palette: {
      K: '#1a1126',
      C: '#8c5a2b',
      G: '#dcd6eb',
      D: '#5b398c',
      V: '#9b6ee6',
      W: '#f0e6ff',
    },
    rows: [
      '................',
      '......KKKK......',
      '......KCCK......',
      '.....KKCCKK.....',
      '.....KGGGGK.....',
      '.....KGGGGK.....',
      '....KKGGGGKK....',
      '....KGWGGWGK....',
      '...KGWVVVVWGK...',
      '...KVVVVVVVVK...',
      '..KDDVVVVVVDDK..',
      '..KDDDDDDDDDDK..',
      '..KDDDDDDDDDDK..',
      '...KKDDDDDDKK...',
      '....KKKKKKKK....',
      '................',
    ],
  },
  essencia_cinzas: {
    palette: {
      K: '#111f1a',
      C: '#8c5a2b',
      G: '#d2e8df',
      D: '#246652',
      M: '#5ac4a3',
      W: '#e6fff6',
    },
    rows: [
      '................',
      '......KKKK......',
      '......KCCK......',
      '.....KKCCKK.....',
      '.....KGGGGK.....',
      '......KGGK......',
      '...KKKGGGGKKK...',
      '..KGGWWWWWWGGK..',
      '..KGMWWWWWWMGK..',
      '..KMMMMMMMMMMK..',
      '..KDDMMMMMMDDK..',
      '..KDDDDDDDDDDK..',
      '..KDDDDDDDDDDK..',
      '..KDDDDDDDDDDK..',
      '...KKKKKKKKKK...',
      '................',
    ],
  },
};

export const HEAL_TONIC_SPRITE: PixelSpriteSpec = {
  palette: {
    K: '#140708',
    C: '#8c5a2b',
    G: '#b4cec8',
    R: '#d92332',
    H: '#ff4d5a',
    W: '#ffffff',
  },
  rows: [
    '................',
    '......KKKK......',
    '......KCCK......',
    '.....KKCCKK.....',
    '.....KGGGGK.....',
    '......KGGK......',
    '....KKGGGGKK....',
    '...KGGWWWWGGK...',
    '..KGRHHHHHHRGK..',
    '..KGRRRRRRRRRK..',
    '..KRRRRRRRRRRK..',
    '..KRRRRRRRRRRK..',
    '..KRRRRRRRRRRK..',
    '...KKRRRRRRKK...',
    '....KKKKKKKK....',
    '................',
  ],
};

export const OIL_SOLAR_SPRITE: PixelSpriteSpec = {
  palette: {
    K: '#241305',
    C: '#8c5a2b',
    G: '#f2e0a2',
    O: '#d97a16',
    Y: '#ffd942',
    W: '#fff9d6',
  },
  rows: [
    '................',
    '......KKKK......',
    '......KCCK......',
    '.....KKCCKK.....',
    '.....KGGGGK.....',
    '......KGGK......',
    '....KKGGGGKK....',
    '...KGGWWWWGGK...',
    '..KGOYYYYYYOGK..',
    '..KGOYYWWYYOGK..',
    '..KOOYYYYYYOOK..',
    '..KOOOOOOOOOOK..',
    '..KOOOOOOOOOOK..',
    '...KKOOOOOOKK...',
    '....KKKKKKKK....',
    '................',
  ],
};

export const OIL_BRASA_SPRITE: PixelSpriteSpec = {
  palette: {
    K: '#210d07',
    C: '#8c5a2b',
    G: '#cfe8f2',
    R: '#c4421a',
    O: '#ff8229',
    B: '#68d8ff',
    W: '#fff3d1',
  },
  rows: [
    '................',
    '......KKKK......',
    '......KCCK......',
    '.....KKCCKK.....',
    '.....KGGGGK.....',
    '......KGGK......',
    '....KKGGGGKK....',
    '...KGGWWWWGGK...',
    '..KGROOOOOORGK..',
    '..KGROWWWWORGK..',
    '..KRROOBBOORRK..',
    '..KRRRBBBBRRRK..',
    '..KRRRRRRRRRRK..',
    '...KKRRRRRRKK...',
    '....KKKKKKKK....',
    '................',
  ],
};

export const OIL_CRISTALINO_SPRITE: PixelSpriteSpec = {
  palette: {
    K: '#1b1126',
    C: '#8c5a2b',
    G: '#e8dcf7',
    V: '#b366ff',
    Y: '#ffe066',
    W: '#fff7ff',
  },
  rows: [
    '................',
    '......KKKK......',
    '......KCCK......',
    '.....KKCCKK.....',
    '.....KGGGGK.....',
    '......KGGK......',
    '....KKGGGGKK....',
    '...KGGWWWWGGK...',
    '..KGVYYYYYYVGK..',
    '..KGVYYWWYYVGK..',
    '..KVVYYYYYYVVK..',
    '..KVVVVVVVVVVK..',
    '..KVVVVVVVVVVK..',
    '...KKVVVVVVKK...',
    '....KKKKKKKK....',
    '................',
  ],
};

export const OIL_CINZAS_SPRITE: PixelSpriteSpec = {
  palette: {
    K: '#141c17',
    C: '#8c5a2b',
    G: '#d8ebe0',
    M: '#75b88f',
    Y: '#ffcf5c',
    W: '#f2fff7',
  },
  rows: [
    '................',
    '......KKKK......',
    '......KCCK......',
    '.....KKCCKK.....',
    '.....KGGGGK.....',
    '......KGGK......',
    '....KKGGGGKK....',
    '...KGGWWWWGGK...',
    '..KGMYYYYYYMGK..',
    '..KGMYWWWWYMGK..',
    '..KMMYYYYYYMMK..',
    '..KMMMMMMMMMMK..',
    '..KMMMMMMMMMMK..',
    '...KKMMMMMMKK...',
    '....KKKKKKKK....',
    '................',
  ],
};

export const SOUND_FLASK_SPRITE: PixelSpriteSpec = {
  palette: {
    K: '#121024',
    C: '#8c5a2b',
    G: '#cfd8eb',
    B: '#4c75c9',
    L: '#9cc4ff',
    W: '#f0f7ff',
  },
  rows: [
    '................',
    '......KKKK......',
    '......KCCK......',
    '.....KKCCKK.....',
    '.....KGGGGK.....',
    '......KGGK......',
    '....KKGGGGKK....',
    '...KGGWWWWGGK...',
    '..KGBLLLLLLBGK..',
    '..KGBLWWWWLBGK..',
    '..KBBLLLLLLBBK..',
    '..KBBBBBBBBBBK..',
    '..KBBBBBBBBBBK..',
    '...KKBBBBBBKK...',
    '....KKKKKKKK....',
    '................',
  ],
};

export const SPRINT_TONIC_SPRITE: PixelSpriteSpec = {
  palette: {
    K: '#112114',
    C: '#8c5a2b',
    G: '#d4f2db',
    E: '#369952',
    L: '#80eb8e',
    Y: '#ffe86b',
    W: '#f2fff5',
  },
  rows: [
    '................',
    '......KKKK......',
    '......KCCK......',
    '.....KKCCKK.....',
    '.....KGGGGK.....',
    '......KGGK......',
    '....KKGGGGKK....',
    '...KGGWWWWGGK...',
    '..KGEYYYYYYEGK..',
    '..KGELLYYLLEGK..',
    '..KEELLYYLLEEK..',
    '..KEEEEEEEEEEEK.',
    '..KEEEEEEEEEEEK.',
    '...KKEEEEEEKK...',
    '....KKKKKKKK....',
    '................',
  ],
};

export const WARM_ELIXIR_SPRITE: PixelSpriteSpec = {
  palette: {
    K: '#210d06',
    C: '#8c5a2b',
    G: '#ffe4cc',
    D: '#bf3415',
    O: '#ff7729',
    Y: '#ffd147',
    W: '#fff4d6',
  },
  rows: [
    '................',
    '......KKKK......',
    '......KCCK......',
    '.....KKCCKK.....',
    '.....KGGGGK.....',
    '......KGGK......',
    '....KKGGGGKK....',
    '...KGGWWWWGGK...',
    '..KGDYYYYYYDGK..',
    '..KGDYYWWYYDGK..',
    '..KDDYYYYYYDDK..',
    '..KDOOOOOOOODK..',
    '..KDDDDDDDDDDK..',
    '...KKDDDDDDKK...',
    '....KKKKKKKK....',
    '................',
  ],
};

export const RECIPE_RESULT_SPRITES: Record<RecipeId, PixelSpriteSpec> = {
  elixir_orvalho: POTION_SPRITES.elixir_orvalho,
  tonico_nevoa: POTION_SPRITES.tonico_nevoa,
  essencia_cinzas: POTION_SPRITES.essencia_cinzas,
  oleo_solar: OIL_SOLAR_SPRITE,
  oleo_brasa: OIL_BRASA_SPRITE,
  oleo_cristalino: OIL_CRISTALINO_SPRITE,
  oleo_cinzas: OIL_CINZAS_SPRITE,
  cura_campestre: HEAL_TONIC_SPRITE,
  frasco_suspiro: SOUND_FLASK_SPRITE,
  tonico_agilidade: SPRINT_TONIC_SPRITE,
  elixir_termico: WARM_ELIXIR_SPRITE,
};

export function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  spec: PixelSpriteSpec,
  dx: number,
  dy: number,
  pixelScale = 1
): void {
  for (let y = 0; y < spec.rows.length; y++) {
    const row = spec.rows[y];
    for (let x = 0; x < row.length; x++) {
      const fill = spec.palette[row[x]];
      if (!fill) continue;
      ctx.fillStyle = fill;
      ctx.fillRect(dx + x * pixelScale, dy + y * pixelScale, pixelScale, pixelScale);
    }
  }
}

export function drawBlackSilhouetteSprite(
  ctx: CanvasRenderingContext2D,
  spec: PixelSpriteSpec,
  dx: number,
  dy: number,
  pixelScale = 1,
  silhouetteColor = '#0c0a09'
): void {
  ctx.fillStyle = silhouetteColor;
  for (let y = 0; y < spec.rows.length; y++) {
    const row = spec.rows[y];
    for (let x = 0; x < row.length; x++) {
      if (!spec.palette[row[x]]) continue;
      ctx.fillRect(dx + x * pixelScale, dy + y * pixelScale, pixelScale, pixelScale);
    }
  }
}

const QUESTION_BADGE_ROWS = [
  '.OOO.',
  'OQQQO',
  'OOQQO',
  '.OQQO',
  '.OOOO',
  '.OQQO',
  '.OOOO',
];

export function drawMuralItemSprite(
  ctx: CanvasRenderingContext2D,
  spec: PixelSpriteSpec,
  dx: number,
  dy: number,
  discovered: boolean,
  pixelScale = 1
): void {
  if (discovered) {
    drawPixelSprite(ctx, spec, dx, dy, pixelScale);
    return;
  }
  drawBlackSilhouetteSprite(ctx, spec, dx, dy, pixelScale, '#0a0807');
  const qx = dx + 5 * pixelScale;
  const qy = dy + 5 * pixelScale;
  for (let y = 0; y < QUESTION_BADGE_ROWS.length; y++) {
    const row = QUESTION_BADGE_ROWS[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      ctx.fillStyle = ch === 'O' ? '#050403' : '#f2dfb0';
      ctx.fillRect(qx + x * pixelScale, qy + y * pixelScale, pixelScale, pixelScale);
    }
  }
}
