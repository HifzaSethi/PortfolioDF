import type { DfTheme } from '../../../hooks/useTheme';
import { getGroupPalette, type SignalGroup, type SignalNodeState } from './diagramTokens';

interface SignalNodeProps {
  group?: SignalGroup;
  state?: SignalNodeState;
  theme: DfTheme;
  scale?: number;
}

// -12deg slanted parallelogram shard centered at (0, 0), base ~14x14px
const SHARD_POINTS = '-5.5,-7 8.5,-7 5.5,7 -8.5,7';
const HALO_POINTS = '-8,-9.5 11,-9.5 8,9.5 -11,9.5';

export function SignalNode({
  group = 'obsidian',
  state = 'active',
  theme,
  scale = 1,
}: SignalNodeProps) {
  const palette = getGroupPalette(state === 'dim' ? 'neutral' : group, theme);
  const bodyOpacity = state === 'dim' ? 0.56 : 1;

  return (
    <g
      transform={scale !== 1 ? `scale(${scale})` : undefined}
      style={{ opacity: bodyOpacity, transition: 'opacity 320ms ease' }}
    >
      {/* Subtle 0.25 outer glow / Day elevation halo */}
      <polygon
        points={HALO_POINTS}
        fill={palette.glow}
        opacity={state === 'active' ? 0.95 : state === 'idle' ? 0.55 : 0.3}
      />

      {/* Primary parallelogram body */}
      <polygon
        points={SHARD_POINTS}
        fill={palette.fill}
        stroke={palette.stroke}
        strokeWidth="0.9"
      />

      {/* 1px lighter top specular edge */}
      <line
        x1="-5.2"
        y1="-6.6"
        x2="8.2"
        y2="-6.6"
        stroke={palette.topEdge}
        strokeWidth="1.15"
        strokeLinecap="round"
      />

      {/* Crisp internal micro-highlight */}
      <polygon points="-3,-4.5 5.2,-4.5 4.2,-1.5 -4,-1.5" fill="#FFFFFF" opacity={state === 'dim' ? 0.08 : 0.16} />
    </g>
  );
}
