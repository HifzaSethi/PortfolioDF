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
          fill={theme === 'night' ? 'rgba(242, 242, 240, 0.14)' : 'rgba(8, 9, 11, 0.08)'}
          style={{ transition: 'opacity 420ms ease' }}
        />
      )}

      {/* Expanding concentric slanted rings on 3s staggered cycle */}
      {showRings && (
        <>
          <polygon
            points={RING_POINTS}
            fill="none"
            stroke={theme === 'night' ? '#F2F2F0' : '#08090B'}
            strokeWidth="1.2"
            className="df-glow-ring df-glow-ring-1"
          />
          <polygon
            points={RING_POINTS}
            fill="none"
            stroke={theme === 'night' ? '#B9BEC5' : '#454A54'}
            strokeWidth="1.1"
            className="df-glow-ring df-glow-ring-2"
          />
        </>
      )}

      {/* Central DF. objective parallelogram */}
      {isAligned ? (
        <>
          <polygon
            points={CORE_POINTS}
            fill={theme === 'night' ? '#F2F2F0' : '#08090B'}
            stroke={theme === 'night' ? 'rgba(185, 190, 197, 0.55)' : 'rgba(8, 9, 11, 0.35)'}
            strokeWidth="1"
          />
          <line
            x1="-7.5"
            y1="-9.4"
            x2="11.4"
            y2="-9.4"
            stroke={theme === 'night' ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.55)'}
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </>
      ) : (
        <polygon
          points={CORE_POINTS}
          fill={theme === 'night' ? 'rgba(185, 190, 197, 0.08)' : 'rgba(8, 9, 11, 0.05)'}
          stroke={theme === 'night' ? 'rgba(185, 190, 197, 0.65)' : 'rgba(8, 9, 11, 0.55)'}
          strokeWidth="1.35"
          strokeDasharray="3.2 3.2"
        />
      )}
    </g>
  );
}
