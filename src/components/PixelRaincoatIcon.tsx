import React from 'react';

interface PixelRaincoatIconProps {
  size?: number;
  worn?: boolean;
}

export const PixelRaincoatIcon: React.FC<PixelRaincoatIconProps> = ({
  size = 20,
  worn = false,
}) => {
  const outline = '#120a03';
  const main = worn ? '#ffe047' : '#f0b926';
  const highlight = '#fff08a';
  const shade = '#b87614';
  const trim = '#5c3412';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="block shrink-0"
      aria-hidden="true"
    >
      {/* Hood */}
      <rect x="6" y="1" width="4" height="1" fill={outline} />
      <rect x="5" y="2" width="1" height="2" fill={outline} />
      <rect x="10" y="2" width="1" height="2" fill={outline} />
      <rect x="6" y="2" width="4" height="2" fill={main} />
      <rect x="6" y="2" width="2" height="1" fill={highlight} />

      {/* Shoulders & Sleeves */}
      <rect x="3" y="4" width="10" height="1" fill={outline} />
      <rect x="2" y="5" width="1" height="5" fill={outline} />
      <rect x="13" y="5" width="1" height="5" fill={outline} />
      <rect x="3" y="5" width="10" height="3" fill={main} />
      <rect x="4" y="5" width="3" height="2" fill={highlight} />
      <rect x="3" y="8" width="2" height="2" fill={shade} />
      <rect x="11" y="8" width="2" height="2" fill={shade} />
      <rect x="3" y="10" width="2" height="1" fill={outline} />
      <rect x="11" y="10" width="2" height="1" fill={outline} />

      {/* Coat body & flared hem */}
      <rect x="4" y="8" width="1" height="6" fill={outline} />
      <rect x="11" y="8" width="1" height="6" fill={outline} />
      <rect x="5" y="8" width="6" height="6" fill={main} />
      <rect x="5" y="8" width="2" height="5" fill={highlight} />
      <rect x="9" y="8" width="2" height="6" fill={shade} />

      {/* Center placket & buttons */}
      <rect x="7" y="4" width="2" height="10" fill={shade} />
      <rect x="7" y="6" width="1" height="1" fill={trim} />
      <rect x="7" y="9" width="1" height="1" fill={trim} />
      <rect x="7" y="12" width="1" height="1" fill={trim} />

      {/* Bottom outline */}
      <rect x="5" y="14" width="6" height="1" fill={outline} />
    </svg>
  );
};
