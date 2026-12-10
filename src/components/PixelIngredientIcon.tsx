import React from 'react';
import type { IngredientId } from '../game/types';

interface PixelIngredientIconProps {
  id: IngredientId;
  size?: number;
  className?: string;
}

type SpriteSpec = {
  palette: Record<string, string>;
  rows: string[];
};

// 16x16 crisp pixel-art sprites for every alchemy ingredient
const INGREDIENT_SPRITES: Record<IngredientId, SpriteSpec> = {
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

export const PixelIngredientIcon: React.FC<PixelIngredientIconProps> = ({
  id,
  size = 24,
  className = '',
}) => {
  const sprite = INGREDIENT_SPRITES[id];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`shrink-0 [image-rendering:pixelated] ${className}`}
    >
      {sprite.rows.map((row, y) =>
        Array.from(row).map((ch, x) => {
          const fill = sprite.palette[ch];
          if (!fill) return null;
          return <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />;
        })
      )}
    </svg>
  );
};
