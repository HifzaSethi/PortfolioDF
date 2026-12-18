import { getCssToken } from '../../../config/brand';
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

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const parsed = Number.parseInt(full, 16);
  if (Number.isNaN(parsed)) return `rgba(226, 51, 137, ${alpha})`;
  const r = (parsed >> 16) & 255;
  const g = (parsed >> 8) & 255;
  const b = parsed & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getGroupPalette(group: SignalGroup, theme: DfTheme): GroupPalette {
  const black = getCssToken('--ink', '#0B0B0F');
  const white = getCssToken('--white', '#F4F4F6');
  const gray = getCssToken('--gray', '#C1C1C1');
  const pink = getCssToken('--pink', '#E23389');
  const pinkHi = getCssToken('--pink-hi', '#EC56A0');

  if (theme === 'day') {
    const dayPalettes: Record<SignalGroup, GroupPalette> = {
      obsidian: {
        fill: black,
        stroke: hexToRgba(black, 0.56),
        topEdge: hexToRgba('#FFFFFF', 0.72),
        glow: hexToRgba(black, 0.08),
        chipBorder: hexToRgba(black, 0.24),
        chipBg: hexToRgba('#FFFFFF', 0.96),
        chipText: black,
      },
      cobalt: {
        fill: pink,
        stroke: hexToRgba(pink, 0.65),
        topEdge: hexToRgba('#FFFFFF', 0.78),
        glow: hexToRgba(pink, 0.14),
        chipBorder: hexToRgba(pink, 0.42),
        chipBg: hexToRgba('#FFFFFF', 0.96),
        chipText: black,
      },
      silver: {
        fill: '#4B4E5C',
        stroke: hexToRgba(black, 0.36),
        topEdge: hexToRgba('#FFFFFF', 0.72),
        glow: hexToRgba(black, 0.08),
        chipBorder: hexToRgba(black, 0.22),
        chipBg: hexToRgba('#FFFFFF', 0.96),
        chipText: black,
      },
      neutral: {
        fill: hexToRgba(black, 0.26),
        stroke: hexToRgba(black, 0.18),
        topEdge: hexToRgba('#FFFFFF', 0.44),
        glow: hexToRgba(black, 0.05),
        chipBorder: hexToRgba(black, 0.16),
        chipBg: hexToRgba('#FFFFFF', 0.94),
        chipText: hexToRgba(black, 0.78),
      },
    };
    return dayPalettes[group];
  }

  const nightPalettes: Record<SignalGroup, GroupPalette> = {
    obsidian: {
      fill: white,
      stroke: hexToRgba(white, 0.48),
      topEdge: hexToRgba(white, 0.92),
      glow: hexToRgba(pink, 0.18),
      chipBorder: hexToRgba(white, 0.24),
      chipBg: hexToRgba('#14141B', 0.92),
      chipText: white,
    },
    cobalt: {
      fill: pink,
      stroke: hexToRgba(pinkHi, 0.72),
      topEdge: hexToRgba(white, 0.85),
      glow: hexToRgba(pink, 0.24),
      chipBorder: hexToRgba(pinkHi, 0.52),
      chipBg: hexToRgba('#14141B', 0.92),
      chipText: white,
    },
    silver: {
      fill: gray,
      stroke: hexToRgba(white, 0.38),
      topEdge: hexToRgba(white, 0.78),
      glow: hexToRgba(white, 0.12),
      chipBorder: hexToRgba(white, 0.22),
      chipBg: hexToRgba('#14141B', 0.92),
      chipText: white,
    },
    neutral: {
      fill: hexToRgba(gray, 0.26),
      stroke: hexToRgba(white, 0.22),
      topEdge: hexToRgba(white, 0.35),
      glow: hexToRgba(pink, 0.10),
      chipBorder: hexToRgba(white, 0.18),
      chipBg: hexToRgba('#14141B', 0.88),
      chipText: hexToRgba(white, 0.82),
    },
  };

  return nightPalettes[group];
}
