import { getCssToken } from '../../../config/brand';
import type { DfTheme } from '../../../hooks/useTheme';

interface GlowCoreProps {
  mode: 'hollow' | 'aligned';
  theme: DfTheme;
  isRunning?: boolean;
  reducedMotion?: boolean;
}

const CORE_POINTS = '-8,-10 12,-10 8,10 -12,10';
const RING_POINTS = '-12,-15 18,-15 12,15 -18,15';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const parsed = Number.parseInt(clean, 16);
  if (Number.isNaN(parsed)) return `rgba(179, 79, 255, ${alpha})`;
  return `rgba(${(parsed >> 16) & 255}, ${(parsed >> 8) & 255}, ${parsed & 255}, ${alpha})`;
}

export function GlowCore({
  mode,
  theme,
  isRunning = true,
  reducedMotion = false,
}: GlowCoreProps) {
  const isAligned = mode === 'aligned';
  const showRings = isAligned && !reducedMotion && isRunning;
  const isNight = theme === 'night';

  const purple = getCssToken('--purple', '#B34FFF');
  const purpleSoft = getCssToken('--purple-soft', '#B34FFF');
  const blue = getCssToken('--blue', '#0057FF');
  const blueHi = getCssToken('--blue-hi', '#1A73FF');
  const gray = getCssToken('--gray', '#C1C1C1');
  const black = getCssToken('--black', '#010102');
  const white = getCssToken('--white', '#F4F1EA');

  const coreFill = isNight ? purpleSoft : purple;
  const ringPrimary = isNight ? purpleSoft : purple;
  const ringSecondary = isNight ? blueHi : blue;

  return (
    <g>
      {isAligned && (
        <circle
          cx={0}
          cy={0}
          r={isNight ? 30 : 24}
          fill={isNight ? hexToRgba(purpleSoft, 0.2) : hexToRgba(purple, 0.14)}
          style={{ transition: 'opacity 420ms ease' }}
        />
      )}

      {showRings && (
        <>
          <polygon
            points={RING_POINTS}
            fill="none"
            stroke={ringPrimary}
            strokeWidth="1.25"
            className="df-glow-ring df-glow-ring-1"
          />
          <polygon
            points={RING_POINTS}
            fill="none"
            stroke={ringSecondary}
            strokeWidth="1.15"
            className="df-glow-ring df-glow-ring-2"
          />
        </>
      )}

      {isAligned ? (
        <>
          <polygon
            points={CORE_POINTS}
            fill={coreFill}
            stroke={isNight ? hexToRgba(black, 0.55) : hexToRgba(black, 0.25)}
            strokeWidth="1"
          />
          <line
            x1="-7.5"
            y1="-9.4"
            x2="11.4"
            y2="-9.4"
            stroke={hexToRgba(white, 0.85)}
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </>
      ) : (
        <polygon
          points={CORE_POINTS}
          fill={isNight ? hexToRgba(gray, 0.08) : hexToRgba(black, 0.04)}
          stroke={isNight ? hexToRgba(gray, 0.56) : hexToRgba(black, 0.45)}
          strokeWidth="1.35"
          strokeDasharray="3.2 3.2"
        />
      )}
    </g>
  );
}
