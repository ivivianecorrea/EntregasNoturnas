import React from 'react';

interface WaxSealProps {
  className?: string;
}

export const WaxSeal: React.FC<WaxSealProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 40 40"
    className={`pointer-events-none h-9 w-9 shrink-0 drop-shadow-[0_2px_4px_rgba(24,6,3,0.65)] ${className}`}
    aria-hidden="true"
  >
    <path
      d="M20 2 C25 2, 29 4, 33 7 C37 11, 38 16, 37 21 C38 26, 35 31, 31 35 C26 38, 21 38, 16 37 C11 38, 6 35, 4 30 C2 25, 3 20, 3 15 C2 10, 6 5, 11 4 C14 2, 17 2, 20 2 Z"
      fill="#8f1f18"
      stroke="#57100b"
      strokeWidth="1.5"
    />
    <circle
      cx="20"
      cy="20"
      r="11"
      fill="#a82a20"
      stroke="#66140e"
      strokeWidth="1.4"
    />
    <path
      d="M20 12 L23 17 L17 17 Z M17.5 18 L22.5 18 L21.5 26 L18.5 26 Z"
      fill="#ebd09b"
      opacity="0.88"
    />
  </svg>
);
