import React, { useEffect, useRef, useState } from 'react';
import {
  createCanvasPlotter,
  paintPixelMoonBody,
  paintPixelMoonHalo,
  paintPixelSunBody,
  paintPixelSunHalo,
  resolveLunarPhaseForDay,
  resolveSunToneForElevation,
} from '../game/celestialArt';
import { computeCelestialSkyPositions, isNightPeriod } from '../game/timeCycle';

interface PixelCelestialIconProps {
  hourFloat: number;
  day: number;
  sizeClass?: string;
}

const HUD_GRID = 32;

export const PixelCelestialIcon: React.FC<PixelCelestialIconProps> = ({
  hourFloat,
  day,
  sizeClass = 'h-6 w-6',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [frame, setFrame] = useState<0 | 1>(0);

  const isNight = isNightPeriod(hourFloat);
  const celestial = computeCelestialSkyPositions(hourFloat, 122);
  const sunTone = resolveSunToneForElevation(celestial.sunPos.y);
  const lunarPhase = resolveLunarPhaseForDay(day);

  useEffect(() => {
    const id = window.setInterval(() => {
      setFrame((prev) => (prev === 0 ? 1 : 0));
    }, 650);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const plotter = createCanvasPlotter(ctx, HUD_GRID, HUD_GRID);
    if (isNight) {
      paintPixelMoonHalo(plotter, lunarPhase, frame, HUD_GRID);
      paintPixelMoonBody(plotter, lunarPhase, frame, HUD_GRID);
    } else {
      paintPixelSunHalo(plotter, sunTone, frame, HUD_GRID);
      paintPixelSunBody(plotter, sunTone, frame, HUD_GRID);
    }
  }, [isNight, sunTone, lunarPhase, frame]);

  const title = isNight ? `Lua: ${lunarPhase.name}` : 'Sol no vale';

  return (
    <canvas
      ref={canvasRef}
      width={HUD_GRID}
      height={HUD_GRID}
      title={title}
      aria-label={title}
      className={`${sizeClass} block shrink-0 drop-shadow-[2px_2px_0px_#000000] [image-rendering:pixelated]`}
    />
  );
};
