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
    fill: '#B9BEC5',
    stroke: 'rgba(185, 190, 197, 0.55)',
    topEdge: 'rgba(242, 242, 240, 0.72)',
    glow: 'rgba(185, 190, 197, 0.22)',
    chipBorder: 'rgba(185, 190, 197, 0.42)',
    chipBg: 'rgba(23, 25, 29, 0.90)',
    chipText: '#F2F2F0',
  },
  blue: {
    fill: '#F2F2F0',
    stroke: 'rgba(242, 242, 240, 0.65)',
    topEdge: 'rgba(255, 255, 255, 0.85)',
    glow: 'rgba(242, 242, 240, 0.20)',
    chipBorder: 'rgba(242, 242, 240, 0.45)',
    chipBg: 'rgba(23, 25, 29, 0.92)',
    chipText: '#F2F2F0',
  },
  magenta: {
    fill: '#7D848F',
    stroke: 'rgba(185, 190, 197, 0.45)',
    topEdge: 'rgba(242, 242, 240, 0.55)',
    glow: 'rgba(185, 190, 197, 0.18)',
    chipBorder: 'rgba(185, 190, 197, 0.34)',
    chipBg: 'rgba(23, 25, 29, 0.90)',
    chipText: '#F2F2F0',
  },
  neutral: {
    fill: 'rgba(185, 190, 197, 0.40)',
    stroke: 'rgba(185, 190, 197, 0.26)',
    topEdge: 'rgba(242, 242, 240, 0.38)',
    glow: 'rgba(185, 190, 197, 0.10)',
    chipBorder: 'rgba(185, 190, 197, 0.22)',
    chipBg: 'rgba(8, 9, 11, 0.80)',
    chipText: 'rgba(242, 242, 240, 0.78)',
  },
};

const DAY_PALETTES: Record<SignalGroup, GroupPalette> = {
  violet: {
    fill: '#17191D',
    stroke: 'rgba(8, 9, 11, 0.48)',
    topEdge: 'rgba(255, 255, 255, 0.72)',
    glow: 'rgba(8, 9, 11, 0.12)',
    chipBorder: 'rgba(8, 9, 11, 0.32)',
    chipBg: 'rgba(255, 255, 255, 0.96)',
    chipText: '#08090B',
  },
  blue: {
    fill: '#08090B',
    stroke: 'rgba(8, 9, 11, 0.62)',
    topEdge: 'rgba(255, 255, 255, 0.76)',
    glow: 'rgba(8, 9, 11, 0.14)',
    chipBorder: 'rgba(8, 9, 11, 0.42)',
    chipBg: 'rgba(255, 255, 255, 0.96)',
    chipText: '#08090B',
  },
  magenta: {
    fill: '#454A54',
    stroke: 'rgba(8, 9, 11, 0.38)',
    topEdge: 'rgba(255, 255, 255, 0.68)',
    glow: 'rgba(8, 9, 11, 0.10)',
    chipBorder: 'rgba(8, 9, 11, 0.28)',
    chipBg: 'rgba(242, 242, 240, 0.95)',
    chipText: '#08090B',
  },
  neutral: {
    fill: 'rgba(8, 9, 11, 0.34)',
    stroke: 'rgba(8, 9, 11, 0.22)',
    topEdge: 'rgba(255, 255, 255, 0.42)',
    glow: 'rgba(8, 9, 11, 0.08)',
    chipBorder: 'rgba(8, 9, 11, 0.20)',
    chipBg: 'rgba(242, 242, 240, 0.94)',
    chipText: 'rgba(8, 9, 11, 0.72)',
  },
};

export function getGroupPalette(group: SignalGroup, theme: DfTheme): GroupPalette {
  return theme === 'day' ? DAY_PALETTES[group] : NIGHT_PALETTES[group];
}
