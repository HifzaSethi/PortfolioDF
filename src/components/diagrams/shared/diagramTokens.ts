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
    stroke: 'rgba(179, 79, 255, 0.65)',
    topEdge: 'rgba(244, 241, 234, 0.78)',
    glow: 'rgba(179, 79, 255, 0.25)',
    chipBorder: 'rgba(179, 79, 255, 0.55)',
    chipBg: 'rgba(14, 14, 19, 0.92)',
    chipText: '#F4F1EA',
  },
  blue: {
    fill: '#0057FF',
    stroke: 'rgba(0, 87, 255, 0.72)',
    topEdge: 'rgba(244, 241, 234, 0.78)',
    glow: 'rgba(0, 87, 255, 0.25)',
    chipBorder: 'rgba(0, 87, 255, 0.62)',
    chipBg: 'rgba(14, 14, 19, 0.92)',
    chipText: '#F4F1EA',
  },
  magenta: {
    fill: '#E23389',
    stroke: 'rgba(226, 51, 137, 0.68)',
    topEdge: 'rgba(244, 241, 234, 0.78)',
    glow: 'rgba(226, 51, 137, 0.25)',
    chipBorder: 'rgba(226, 51, 137, 0.55)',
    chipBg: 'rgba(14, 14, 19, 0.92)',
    chipText: '#F4F1EA',
  },
  neutral: {
    fill: 'rgba(179, 79, 255, 0.26)',
    stroke: 'rgba(244, 241, 234, 0.26)',
    topEdge: 'rgba(244, 241, 234, 0.38)',
    glow: 'rgba(179, 79, 255, 0.12)',
    chipBorder: 'rgba(244, 241, 234, 0.24)',
    chipBg: 'rgba(1, 1, 2, 0.84)',
    chipText: 'rgba(244, 241, 234, 0.80)',
  },
};

const DAY_PALETTES: Record<SignalGroup, GroupPalette> = {
  violet: {
    fill: '#9A36EB',
    stroke: 'rgba(154, 54, 235, 0.58)',
    topEdge: 'rgba(255, 255, 255, 0.76)',
    glow: 'rgba(179, 79, 255, 0.18)',
    chipBorder: 'rgba(154, 54, 235, 0.50)',
    chipBg: 'rgba(250, 248, 244, 0.96)',
    chipText: '#010102',
  },
  blue: {
    fill: '#0057FF',
    stroke: 'rgba(0, 87, 255, 0.65)',
    topEdge: 'rgba(255, 255, 255, 0.78)',
    glow: 'rgba(0, 87, 255, 0.16)',
    chipBorder: 'rgba(0, 87, 255, 0.52)',
    chipBg: 'rgba(250, 248, 244, 0.96)',
    chipText: '#010102',
  },
  magenta: {
    fill: '#E23389',
    stroke: 'rgba(226, 51, 137, 0.58)',
    topEdge: 'rgba(255, 255, 255, 0.74)',
    glow: 'rgba(226, 51, 137, 0.16)',
    chipBorder: 'rgba(226, 51, 137, 0.52)',
    chipBg: 'rgba(250, 248, 244, 0.96)',
    chipText: '#010102',
  },
  neutral: {
    fill: 'rgba(1, 1, 2, 0.30)',
    stroke: 'rgba(1, 1, 2, 0.22)',
    topEdge: 'rgba(255, 255, 255, 0.44)',
    glow: 'rgba(1, 1, 2, 0.08)',
    chipBorder: 'rgba(1, 1, 2, 0.20)',
    chipBg: 'rgba(244, 241, 234, 0.94)',
    chipText: 'rgba(1, 1, 2, 0.76)',
  },
};

export function getGroupPalette(group: SignalGroup, theme: DfTheme): GroupPalette {
  return theme === 'day' ? DAY_PALETTES[group] : NIGHT_PALETTES[group];
}
