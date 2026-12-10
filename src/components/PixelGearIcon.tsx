import React from 'react';

interface PixelGearIconProps {
  size?: number;
}

export const PixelGearIcon: React.FC<PixelGearIconProps> = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className="block shrink-0 drop-shadow-[2px_2px_0px_#000000]"
    aria-hidden="true"
  >
    {/* Dark pixel outline */}
    <rect x="6" y="1" width="4" height="14" fill="#000000" />
    <rect x="1" y="6" width="14" height="4" fill="#000000" />
    <rect x="3" y="3" width="10" height="10" fill="#000000" />
    {/* Crisp white pixel gear teeth & ring */}
    <rect x="7" y="1" width="2" height="2" fill="#ffffff" />
    <rect x="7" y="13" width="2" height="2" fill="#ffffff" />
    <rect x="1" y="7" width="2" height="2" fill="#ffffff" />
    <rect x="13" y="7" width="2" height="2" fill="#ffffff" />
    <rect x="3" y="3" width="2" height="2" fill="#ffffff" />
    <rect x="11" y="3" width="2" height="2" fill="#ffffff" />
    <rect x="3" y="11" width="2" height="2" fill="#ffffff" />
    <rect x="11" y="11" width="2" height="2" fill="#ffffff" />
    <rect x="4" y="4" width="8" height="8" fill="#ffffff" />
    <rect x="3" y="6" width="10" height="4" fill="#ffffff" />
    <rect x="6" y="3" width="4" height="10" fill="#ffffff" />
    {/* Inner axle hole */}
    <rect x="6" y="6" width="4" height="4" fill="#000000" />
    <rect x="7" y="7" width="2" height="2" fill="#ffffff" opacity="0.25" />
  </svg>
);
