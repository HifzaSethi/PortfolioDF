import type { DfTheme } from '../../../hooks/useTheme';

interface GlowCoreProps {
  mode: 'hollow' | 'aligned';
  theme: DfTheme;
  isRunning?: boolean;
  reducedMotion?: boolean;
}

// Larger -12deg slanted parallelogram matching the DF. dot geometry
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

  return (
    <g>
      {/* Radial ambient illumination when aligned */}
      {isAligned && (
        <circle
          cx={0}
          cy={0}
          r={theme === 'night' ? 30 : 24}
          fill={theme === 'night' ? 'rgba(226, 51, 137, 0.20)' : 'rgba(179, 79, 255, 0.14)'}
          style={{ transition: 'opacity 420ms ease' }}
        />
      )}

      {/* Expanding concentric slanted rings on 3s staggered cycle */}
      {showRings && (
        <>
          <polygon
            points={RING_POINTS}
            fill="none"
            stroke="#E23389"
            strokeWidth="1.25"
            className="df-glow-ring df-glow-ring-1"
          />
          <polygon
            points={RING_POINTS}
            fill="none"
            stroke="#B34FFF"
            strokeWidth="1.15"
            className="df-glow-ring df-glow-ring-2"
          />
        </>
      )}

      {/* Central DF. objective parallelogram */}
      {isAligned ? (
        <>
          <polygon
            points={CORE_POINTS}
            fill="#E23389"
            stroke={theme === 'night' ? 'rgba(244, 241, 234, 0.72)' : 'rgba(1, 1, 2, 0.35)'}
            strokeWidth="1"
          />
          <line
            x1="-7.5"
            y1="-9.4"
            x2="11.4"
            y2="-9.4"
            stroke={theme === 'night' ? 'rgba(244,241,234,0.88)' : 'rgba(255,255,255,0.65)'}
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </>
      ) : (
        <polygon
          points={CORE_POINTS}
          fill={theme === 'night' ? 'rgba(179, 79, 255, 0.08)' : 'rgba(1, 1, 2, 0.04)'}
          stroke={theme === 'night' ? 'rgba(179, 79, 255, 0.58)' : 'rgba(1, 1, 2, 0.45)'}
          strokeWidth="1.35"
          strokeDasharray="3.2 3.2"
        />
      )}
    </g>
  );
}
