import React from 'react';
import { INGREDIENT_SPRITES } from '../game/ingredientSprites';
import type { IngredientId } from '../game/types';

interface PixelIngredientIconProps {
  id: IngredientId;
  size?: number;
  className?: string;
}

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
