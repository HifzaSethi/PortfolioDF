import type { DfTheme } from '../../../hooks/useTheme';

interface GlowCoreProps {
  mode: 'hollow' | 'aligned';
  theme: DfTheme;
  isRunning?: boolean;
  reducedMotion?: boolean;
}

const CORE_POINTS = '-8,-10 12,-10 8,10 -12,10';
const RING_POINTS = '-12,-15 18,-15 12,15 -18,15';

export function GlowCore({
  mode,
  theme,
  isRunning = true,
  reducedMotion = false,
}: GlowCoreProps) {
  const isAligned = mode === 'aligned';
  const showRings = isAligned && !reducedMotion && isRunning;
  const isNight = theme === 'night';

  const coreFill = isNight ? '#B34FFF' : '#892CE0';
  const ringPrimary = isNight ? '#B34FFF' : '#892CE0';
  const ringSecondary = isNight ? '#5C92FF' : '#0057FF';

  return (
    <g>
      {isAligned && (
        <circle
          cx={0}
          cy={0}
          r={isNight ? 30 : 24}
          fill={isNight ? 'rgba(179, 79, 255, 0.20)' : 'rgba(137, 44, 224, 0.14)'}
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
            stroke={isNight ? 'rgba(5, 6, 9, 0.55)' : 'rgba(11, 13, 20, 0.25)'}
            strokeWidth="1"
          />
          <line
            x1="-7.5"
            y1="-9.4"
            x2="11.4"
            y2="-9.4"
            stroke="rgba(255,255,255,0.8)"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </>
      ) : (
        <polygon
          points={CORE_POINTS}
          fill={isNight ? 'rgba(216, 220, 227, 0.08)' : 'rgba(11, 12, 15, 0.04)'}
          stroke={isNight ? 'rgba(216, 220, 227, 0.56)' : 'rgba(11, 12, 15, 0.45)'}
          strokeWidth="1.35"
          strokeDasharray="3.2 3.2"
        />
      )}
    </g>
  );
}
