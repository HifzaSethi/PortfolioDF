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
  if (Number.isNaN(parsed)) return `rgba(179, 79, 255, ${alpha})`;
  const r = (parsed >> 16) & 255;
  const g = (parsed >> 8) & 255;
  const b = parsed & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getGroupPalette(group: SignalGroup, theme: DfTheme): GroupPalette {
  const black = getCssToken('--black', '#010102');
  const white = getCssToken('--white', '#F4F1EA');
  const gray = getCssToken('--gray', '#C1C1C1');
  const blue = getCssToken('--blue', '#0057FF');
  const blueHi = getCssToken('--blue-hi', '#1A73FF');
  const purple = getCssToken('--purple', '#B34FFF');
  const purpleSoft = getCssToken('--purple-soft', '#B34FFF');

  if (theme === 'day') {
    const dayPalettes: Record<SignalGroup, GroupPalette> = {
      obsidian: {
        fill: black,
        stroke: hexToRgba(black, 0.68),
        topEdge: hexToRgba('#FFFFFF', 0.72),
        glow: hexToRgba(black, 0.12),
        chipBorder: hexToRgba(black, 0.38),
        chipBg: hexToRgba(white, 0.96),
        chipText: black,
      },
      cobalt: {
        fill: blue,
        stroke: hexToRgba(blue, 0.68),
        topEdge: hexToRgba('#FFFFFF', 0.78),
        glow: hexToRgba(blue, 0.16),
        chipBorder: hexToRgba(blue, 0.48),
        chipBg: hexToRgba(white, 0.96),
        chipText: black,
      },
      silver: {
        fill: purple,
        stroke: hexToRgba(purple, 0.68),
        topEdge: hexToRgba('#FFFFFF', 0.76),
        glow: hexToRgba(purple, 0.16),
        chipBorder: hexToRgba(purple, 0.48),
        chipBg: hexToRgba(white, 0.96),
        chipText: black,
      },
      neutral: {
        fill: hexToRgba(black, 0.28),
        stroke: hexToRgba(black, 0.22),
        topEdge: hexToRgba('#FFFFFF', 0.44),
        glow: hexToRgba(black, 0.06),
        chipBorder: hexToRgba(black, 0.2),
        chipBg: hexToRgba(white, 0.94),
        chipText: hexToRgba(black, 0.8),
      },
    };
    return dayPalettes[group];
  }

  const nightPalettes: Record<SignalGroup, GroupPalette> = {
    obsidian: {
      fill: white,
      stroke: hexToRgba(purpleSoft, 0.72),
      topEdge: hexToRgba(white, 0.92),
      glow: hexToRgba(purpleSoft, 0.24),
      chipBorder: hexToRgba(purpleSoft, 0.52),
      chipBg: hexToRgba(black, 0.92),
      chipText: white,
    },
    cobalt: {
      fill: blueHi,
      stroke: hexToRgba(blueHi, 0.74),
      topEdge: hexToRgba(white, 0.85),
      glow: hexToRgba(blue, 0.26),
      chipBorder: hexToRgba(blueHi, 0.56),
      chipBg: hexToRgba(black, 0.92),
      chipText: white,
    },
    silver: {
      fill: purpleSoft,
      stroke: hexToRgba(purpleSoft, 0.72),
      topEdge: hexToRgba(white, 0.82),
      glow: hexToRgba(purple, 0.24),
      chipBorder: hexToRgba(purpleSoft, 0.56),
      chipBg: hexToRgba(black, 0.92),
      chipText: white,
    },
    neutral: {
      fill: hexToRgba(gray, 0.28),
      stroke: hexToRgba(white, 0.26),
      topEdge: hexToRgba(white, 0.38),
      glow: hexToRgba(purple, 0.14),
      chipBorder: hexToRgba(white, 0.24),
      chipBg: hexToRgba(black, 0.88),
      chipText: hexToRgba(white, 0.84),
    },
  };

  return nightPalettes[group];
}
