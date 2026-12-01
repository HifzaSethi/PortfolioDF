import type { DfTheme } from '../../../hooks/useTheme';

export type SignalGroup = 'violet' | 'blue' | 'magenta' | 'neutral';
export type SignalNodeState = 'idle' | 'active' | 'dim';

export const DIAGRAM_EASE: [number, number, number, number] = [0.77, 0, 0.18, 1];
export const DIAGRAM_SPRING = {
  type: 'spring' as const,
  stiffness: 90,
  damping: 16,
};

export interface GroupPalette {
  fill: string;
  stroke: string;
  topEdge: string;
  glow: string;
  chipBorder: string;
  chipBg: string;
  chipText: string;
}

const NIGHT_PALETTES: Record<SignalGroup, GroupPalette> = {
  violet: {
    fill: '#B34FFF',
    stroke: 'rgba(179, 79, 255, 0.5)',
    topEdge: 'rgba(244, 241, 234, 0.6)',
    glow: 'rgba(179, 79, 255, 0.28)',
    chipBorder: 'rgba(179, 79, 255, 0.45)',
    chipBg: 'rgba(179, 79, 255, 0.14)',
    chipText: '#F4F1EA',
  },
  blue: {
    fill: '#0057FF',
    stroke: 'rgba(77, 139, 255, 0.62)',
    topEdge: 'rgba(244, 241, 234, 0.65)',
    glow: 'rgba(0, 87, 255, 0.34)',
    chipBorder: 'rgba(77, 139, 255, 0.5)',
    chipBg: 'rgba(0, 87, 255, 0.18)',
    chipText: '#F4F1EA',
  },
  magenta: {
    fill: '#E23389',
    stroke: 'rgba(226, 51, 137, 0.52)',
    topEdge: 'rgba(244, 241, 234, 0.6)',
    glow: 'rgba(226, 51, 137, 0.28)',
    chipBorder: 'rgba(226, 51, 137, 0.48)',
    chipBg: 'rgba(226, 51, 137, 0.15)',
    chipText: '#F4F1EA',
  },
  neutral: {
    fill: 'rgba(244, 241, 234, 0.42)',
    stroke: 'rgba(244, 241, 234, 0.26)',
    topEdge: 'rgba(244, 241, 234, 0.42)',
    glow: 'rgba(179, 79, 255, 0.14)',
    chipBorder: 'rgba(255, 255, 255, 0.18)',
    chipBg: 'rgba(1, 1, 2, 0.72)',
    chipText: 'rgba(244, 241, 234, 0.78)',
  },
};

const DAY_PALETTES: Record<SignalGroup, GroupPalette> = {
  violet: {
    fill: '#9C2EF5',
    stroke: 'rgba(140, 32, 224, 0.55)',
    topEdge: 'rgba(255, 255, 255, 0.72)',
    glow: 'rgba(1, 1, 2, 0.14)',
    chipBorder: 'rgba(156, 46, 245, 0.45)',
    chipBg: 'rgba(244, 241, 234, 0.94)',
    chipText: '#010102',
  },
  blue: {
    fill: '#0057FF',
    stroke: 'rgba(0, 87, 255, 0.55)',
    topEdge: 'rgba(255, 255, 255, 0.72)',
    glow: 'rgba(1, 1, 2, 0.14)',
    chipBorder: 'rgba(0, 87, 255, 0.45)',
    chipBg: 'rgba(244, 241, 234, 0.94)',
    chipText: '#010102',
  },
  magenta: {
    fill: '#CC2174',
    stroke: 'rgba(204, 33, 116, 0.55)',
    topEdge: 'rgba(255, 255, 255, 0.72)',
    glow: 'rgba(1, 1, 2, 0.14)',
    chipBorder: 'rgba(204, 33, 116, 0.45)',
    chipBg: 'rgba(244, 241, 234, 0.94)',
    chipText: '#010102',
  },
  neutral: {
    fill: 'rgba(1, 1, 2, 0.36)',
    stroke: 'rgba(1, 1, 2, 0.24)',
    topEdge: 'rgba(255, 255, 255, 0.42)',
    glow: 'rgba(1, 1, 2, 0.08)',
    chipBorder: 'rgba(1, 1, 2, 0.22)',
    chipBg: 'rgba(244, 241, 234, 0.92)',
    chipText: 'rgba(1, 1, 2, 0.72)',
  },
};

export function getGroupPalette(group: SignalGroup, theme: DfTheme): GroupPalette {
  return theme === 'day' ? DAY_PALETTES[group] : NIGHT_PALETTES[group];
}
