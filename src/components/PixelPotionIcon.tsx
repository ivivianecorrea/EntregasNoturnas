import React from 'react';
import type { PotionId } from '../game/types';

interface PixelPotionIconProps {
  id: PotionId;
  size?: number;
  className?: string;
}

type SpriteSpec = {
  palette: Record<string, string>;
  rows: string[];
};

const POTION_SPRITES: Record<PotionId, SpriteSpec> = {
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

export const PixelPotionIcon: React.FC<PixelPotionIconProps> = ({
  id,
  size = 24,
  className = '',
}) => {
  const sprite = POTION_SPRITES[id];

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
