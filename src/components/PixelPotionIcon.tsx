import React from 'react';
import { POTION_SPRITES } from '../game/ingredientSprites';
import type { PotionId } from '../game/types';

interface PixelPotionIconProps {
  id: PotionId;
  size?: number;
  className?: string;
}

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
