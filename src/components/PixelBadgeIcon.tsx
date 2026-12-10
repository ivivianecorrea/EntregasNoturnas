import React from 'react';
import type { BadgeId } from '../game/achievements';

interface PixelBadgeIconProps {
  id: BadgeId;
  unlocked?: boolean;
  size?: number;
}

export const PixelTrophyIcon: React.FC<{ size?: number; gold?: boolean }> = ({
  size = 20,
  gold = true,
}) => {
  const main = gold ? '#ffd966' : '#ffffff';
  const shade = gold ? '#c98e26' : '#a8a8a8';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="block shrink-0 drop-shadow-[2px_2px_0px_#000000]"
      aria-hidden="true"
    >
      <rect x="4" y="2" width="8" height="1" fill="#000000" />
      <rect x="2" y="3" width="2" height="4" fill="#000000" />
      <rect x="12" y="3" width="2" height="4" fill="#000000" />
      <rect x="4" y="3" width="8" height="5" fill="#000000" />
      <rect x="5" y="8" width="6" height="2" fill="#000000" />
      <rect x="6" y="10" width="4" height="2" fill="#000000" />
      <rect x="4" y="12" width="8" height="2" fill="#000000" />

      <rect x="5" y="3" width="6" height="5" fill={main} />
      <rect x="3" y="4" width="1" height="2" fill={shade} />
      <rect x="12" y="4" width="1" height="2" fill={shade} />
      <rect x="6" y="8" width="4" height="2" fill={shade} />
      <rect x="7" y="10" width="2" height="2" fill={main} />
      <rect x="5" y="12" width="6" height="1" fill={main} />
      <rect x="5" y="4" width="2" height="3" fill="#fff7cc" />
    </svg>
  );
};

export const PixelBadgeIcon: React.FC<PixelBadgeIconProps> = ({
  id,
  unlocked = true,
  size = 36,
}) => {
  const outline = '#120904';
  const c = (hex: string, lockedHex = '#4a3120') => (unlocked ? hex : lockedHex);
  const hi = (hex: string) => (unlocked ? hex : '#63432c');
  const sh = (hex: string) => (unlocked ? hex : '#2e1d11');

  const renderGlyph = () => {
    switch (id) {
      case 'first_flight':
        // Giant dragonfly silhouette / cyan wings
        return (
          <>
            <rect x="2" y="4" width="5" height="2" fill={outline} />
            <rect x="9" y="4" width="5" height="2" fill={outline} />
            <rect x="3" y="7" width="4" height="2" fill={outline} />
            <rect x="9" y="7" width="4" height="2" fill={outline} />
            <rect x="7" y="2" width="2" height="12" fill={outline} />

            <rect x="2" y="4" width="5" height="2" fill={hi('#baf4ff')} />
            <rect x="9" y="4" width="5" height="2" fill={hi('#baf4ff')} />
            <rect x="3" y="7" width="4" height="2" fill={c('#58c4e8')} />
            <rect x="9" y="7" width="4" height="2" fill={c('#58c4e8')} />
            <rect x="7" y="3" width="2" height="10" fill={c('#7ce8ff')} />
            <rect x="7" y="2" width="2" height="2" fill={hi('#ffe066')} />
          </>
        );
      case 'first_delivery':
        // Wax-sealed delivery parcel
        return (
          <>
            <rect x="2" y="3" width="12" height="10" fill={outline} />
            <rect x="3" y="4" width="10" height="8" fill={c('#c88d4f')} />
            <rect x="3" y="4" width="10" height="2" fill={hi('#eab87d')} />
            <rect x="3" y="10" width="10" height="2" fill={sh('#8f5a28')} />
            <rect x="7" y="4" width="2" height="8" fill={c('#ffd966')} />
            <rect x="6" y="7" width="4" height="3" fill={c('#d13838')} />
            <rect x="7" y="8" width="2" height="1" fill={hi('#ff8787')} />
          </>
        );
      case 'valley_cartographer':
        // Unrolled parchment map & trail
        return (
          <>
            <rect x="2" y="2" width="12" height="12" fill={outline} />
            <rect x="3" y="3" width="10" height="10" fill={c('#e8cf9b')} />
            <rect x="3" y="3" width="10" height="2" fill={hi('#f7e8c4')} />
            <rect x="4" y="10" width="8" height="2" fill={sh('#bfa065')} />
            <rect x="4" y="6" width="2" height="2" fill={c('#4f9c68')} />
            <rect x="7" y="7" width="2" height="2" fill={c('#4f9c68')} />
            <rect x="10" y="5" width="2" height="2" fill={c('#d13838')} />
            <rect x="6" y="9" width="2" height="1" fill={c('#6d4c2f')} />
          </>
        );
      case 'night_survivor':
        // Warm glowing lantern against night crescent
        return (
          <>
            <rect x="6" y="1" width="4" height="2" fill={outline} />
            <rect x="5" y="3" width="6" height="1" fill={outline} />
            <rect x="4" y="4" width="8" height="8" fill={outline} />
            <rect x="5" y="12" width="6" height="2" fill={outline} />

            <rect x="7" y="2" width="2" height="1" fill={c('#a89a8c')} />
            <rect x="5" y="4" width="6" height="8" fill={c('#7d6cf0')} />
            <rect x="6" y="5" width="4" height="6" fill={hi('#ffe480')} />
            <rect x="7" y="6" width="2" height="4" fill={hi('#fff8d1')} />
            <rect x="5" y="12" width="6" height="1" fill={sh('#594331')} />
          </>
        );
      case 'wildlife_friend':
        // Golden glowing paw / forest spirit emblem
        return (
          <>
            <rect x="3" y="4" width="2" height="3" fill={outline} />
            <rect x="6" y="2" width="2" height="3" fill={outline} />
            <rect x="9" y="2" width="2" height="3" fill={outline} />
            <rect x="12" y="4" width="2" height="3" fill={outline} />
            <rect x="4" y="7" width="8" height="6" fill={outline} />

            <rect x="3" y="4" width="2" height="2" fill={hi('#ffd699')} />
            <rect x="6" y="3" width="2" height="2" fill={hi('#ffd699')} />
            <rect x="9" y="3" width="2" height="2" fill={hi('#ffd699')} />
            <rect x="12" y="4" width="2" height="2" fill={hi('#ffd699')} />
            <rect x="5" y="8" width="6" height="4" fill={c('#f5b873')} />
            <rect x="6" y="9" width="3" height="2" fill={hi('#ffe7c2')} />
          </>
        );
      case 'storm_courier':
        // Storm cloud, rain & golden lightning bolt
        return (
          <>
            <rect x="3" y="3" width="9" height="4" fill={outline} />
            <rect x="2" y="5" width="12" height="3" fill={outline} />
            <rect x="3" y="4" width="9" height="3" fill={c('#6d97c9')} />
            <rect x="4" y="3" width="5" height="2" fill={hi('#b4d6ff')} />
            <rect x="4" y="9" width="1" height="3" fill={c('#93c5fd')} />
            <rect x="11" y="9" width="1" height="3" fill={c('#93c5fd')} />
            <rect x="7" y="8" width="3" height="2" fill={hi('#ffe047')} />
            <rect x="6" y="10" width="3" height="2" fill={hi('#ffe047')} />
            <rect x="7" y="12" width="2" height="2" fill={c('#f5b027')} />
          </>
        );
      case 'first_brew':
        // Bubbling dark iron cauldron with magenta potion glow
        return (
          <>
            <rect x="4" y="4" width="8" height="2" fill={outline} />
            <rect x="3" y="6" width="10" height="6" fill={outline} />
            <rect x="4" y="12" width="2" height="2" fill={outline} />
            <rect x="10" y="12" width="2" height="2" fill={outline} />

            <rect x="5" y="5" width="6" height="2" fill={hi('#f9a8d4')} />
            <rect x="4" y="7" width="8" height="4" fill={c('#47404f')} />
            <rect x="5" y="8" width="2" height="2" fill={sh('#766c82')} />
            <rect x="6" y="2" width="2" height="2" fill={hi('#fbcfe8')} />
            <rect x="9" y="3" width="1" height="1" fill={hi('#f472b6')} />
          </>
        );
      case 'garden_keeper':
        // Sprouting botanical leaf above garden soil
        return (
          <>
            <rect x="2" y="10" width="12" height="4" fill={outline} />
            <rect x="3" y="11" width="10" height="2" fill={c('#6b3f20')} />
            <rect x="7" y="5" width="2" height="6" fill={outline} />
            <rect x="3" y="4" width="4" height="3" fill={outline} />
            <rect x="9" y="3" width="4" height="3" fill={outline} />

            <rect x="7" y="5" width="2" height="6" fill={c('#48b578')} />
            <rect x="3" y="4" width="4" height="2" fill={hi('#86efac')} />
            <rect x="9" y="3" width="4" height="2" fill={c('#6ee7b7')} />
          </>
        );
      case 'recipe_collector':
        // Open alchemy tome / grimoire
        return (
          <>
            <rect x="2" y="3" width="12" height="10" fill={outline} />
            <rect x="3" y="4" width="5" height="8" fill={c('#f5e6c8')} />
            <rect x="8" y="4" width="5" height="8" fill={c('#e4cfa3')} />
            <rect x="7" y="4" width="2" height="8" fill={sh('#6b411d')} />
            <rect x="4" y="6" width="2" height="1" fill={c('#b45309')} />
            <rect x="4" y="8" width="2" height="1" fill={c('#b45309')} />
            <rect x="9" y="6" width="3" height="2" fill={hi('#fcd34d')} />
            <rect x="9" y="9" width="2" height="1" fill={c('#b45309')} />
          </>
        );
      case 'master_alchemist':
        // Crowned radiant alembic / golden star flask
        return (
          <>
            <rect x="6" y="1" width="4" height="2" fill={outline} />
            <rect x="4" y="3" width="8" height="2" fill={outline} />
            <rect x="6" y="5" width="4" height="2" fill={outline} />
            <rect x="3" y="7" width="10" height="7" fill={outline} />

            <rect x="4" y="3" width="2" height="1" fill={hi('#fde047')} />
            <rect x="7" y="2" width="2" height="2" fill={hi('#fff59d')} />
            <rect x="10" y="3" width="2" height="1" fill={hi('#fde047')} />
            <rect x="7" y="5" width="2" height="2" fill={c('#cbd5e1')} />
            <rect x="4" y="8" width="8" height="5" fill={c('#fbbf24')} />
            <rect x="5" y="9" width="3" height="2" fill={hi('#fef08a')} />
          </>
        );
      case 'rare_essence':
        // Faceted glowing rare crystal / golden spore drop
        return (
          <>
            <rect x="6" y="1" width="4" height="2" fill={outline} />
            <rect x="4" y="3" width="8" height="3" fill={outline} />
            <rect x="3" y="6" width="10" height="4" fill={outline} />
            <rect x="5" y="10" width="6" height="3" fill={outline} />
            <rect x="7" y="13" width="2" height="2" fill={outline} />

            <rect x="6" y="2" width="4" height="2" fill={hi('#fef08a')} />
            <rect x="5" y="4" width="6" height="2" fill={hi('#fde047')} />
            <rect x="4" y="6" width="8" height="4" fill={c('#eab308')} />
            <rect x="6" y="10" width="4" height="3" fill={sh('#ca8a04')} />
            <rect x="5" y="6" width="2" height="3" fill={hi('#ffffff')} />
          </>
        );
      case 'warm_remedy':
        // Steaming ceramic mug of hot cabin tea
        return (
          <>
            <rect x="6" y="1" width="1" height="3" fill={hi('#ffffff')} />
            <rect x="9" y="2" width="1" height="2" fill={hi('#fde68a')} />
            <rect x="3" y="5" width="8" height="8" fill={outline} />
            <rect x="11" y="7" width="3" height="4" fill={outline} />

            <rect x="4" y="6" width="6" height="6" fill={c('#e11d48')} />
            <rect x="4" y="6" width="6" height="2" fill={hi('#fda4af')} />
            <rect x="5" y="8" width="2" height="3" fill={hi('#fb7185')} />
            <rect x="11" y="8" width="2" height="2" fill={c('#fda4af')} />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="block shrink-0"
      aria-hidden="true"
    >
      {renderGlyph()}
    </svg>
  );
};
