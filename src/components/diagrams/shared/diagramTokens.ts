import type { DfTheme } from '../../../hooks/useTheme';

export type SignalGroup = 'obsidian' | 'cobalt' | 'silver' | 'neutral';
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
  obsidian: {
    fill: '#F4F1EA',
    stroke: 'rgba(201, 146, 255, 0.72)',
    topEdge: 'rgba(244, 241, 234, 0.92)',
    glow: 'rgba(179, 79, 255, 0.24)',
    chipBorder: 'rgba(201, 146, 255, 0.52)',
    chipBg: 'rgba(11, 13, 20, 0.92)',
    chipText: '#F4F1EA',
  },
  cobalt: {
    fill: '#5C92FF',
    stroke: 'rgba(124, 167, 255, 0.74)',
    topEdge: 'rgba(244, 241, 234, 0.85)',
    glow: 'rgba(0, 87, 255, 0.26)',
    chipBorder: 'rgba(92, 146, 255, 0.56)',
    chipBg: 'rgba(11, 13, 20, 0.92)',
    chipText: '#F4F1EA',
  },
  silver: {
    fill: '#B34FFF',
    stroke: 'rgba(201, 146, 255, 0.72)',
    topEdge: 'rgba(244, 241, 234, 0.82)',
    glow: 'rgba(179, 79, 255, 0.24)',
    chipBorder: 'rgba(179, 79, 255, 0.56)',
    chipBg: 'rgba(11, 13, 20, 0.92)',
    chipText: '#F4F1EA',
  },
  neutral: {
    fill: 'rgba(216, 220, 227, 0.28)',
    stroke: 'rgba(244, 241, 234, 0.26)',
    topEdge: 'rgba(244, 241, 234, 0.38)',
    glow: 'rgba(179, 79, 255, 0.14)',
    chipBorder: 'rgba(244, 241, 234, 0.24)',
    chipBg: 'rgba(5, 6, 9, 0.88)',
    chipText: 'rgba(244, 241, 234, 0.84)',
  },
};

const DAY_PALETTES: Record<SignalGroup, GroupPalette> = {
  obsidian: {
    fill: '#11141E',
    stroke: 'rgba(11, 13, 20, 0.68)',
    topEdge: 'rgba(255, 255, 255, 0.72)',
    glow: 'rgba(11, 13, 20, 0.12)',
    chipBorder: 'rgba(11, 13, 20, 0.38)',
    chipBg: 'rgba(244, 241, 234, 0.96)',
    chipText: '#050609',
  },
  cobalt: {
    fill: '#0057FF',
    stroke: 'rgba(0, 87, 255, 0.68)',
    topEdge: 'rgba(255, 255, 255, 0.78)',
    glow: 'rgba(0, 87, 255, 0.16)',
    chipBorder: 'rgba(0, 87, 255, 0.48)',
    chipBg: 'rgba(244, 241, 234, 0.96)',
    chipText: '#050609',
  },
  silver: {
    fill: '#892CE0',
    stroke: 'rgba(137, 44, 224, 0.68)',
    topEdge: 'rgba(255, 255, 255, 0.76)',
    glow: 'rgba(137, 44, 224, 0.16)',
    chipBorder: 'rgba(137, 44, 224, 0.48)',
    chipBg: 'rgba(244, 241, 234, 0.96)',
    chipText: '#050609',
  },
  neutral: {
    fill: 'rgba(11, 13, 20, 0.28)',
    stroke: 'rgba(11, 13, 20, 0.20)',
    topEdge: 'rgba(255, 255, 255, 0.44)',
    glow: 'rgba(11, 13, 20, 0.06)',
    chipBorder: 'rgba(11, 13, 20, 0.18)',
    chipBg: 'rgba(244, 241, 234, 0.94)',
    chipText: 'rgba(5, 6, 9, 0.78)',
  },
};

export function getGroupPalette(group: SignalGroup, theme: DfTheme): GroupPalette {
  return theme === 'day' ? DAY_PALETTES[group] : NIGHT_PALETTES[group];
}
