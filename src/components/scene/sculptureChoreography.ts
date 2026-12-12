import type { DfTheme } from '../../hooks/useTheme';

export interface SculpturePose {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
  opacity: number;
  spread: number;
}

export interface KeyframePose extends SculpturePose {
  at: number; // Normalized scroll progress 0..1
}

/**
 * Desktop Home Page 5-act scroll choreography.
 * Coordinates keep the sculpture balanced beside editorial typography,
 * arcing across problem/isolation -> receding lightly behind dense diagrams -> returning for conversion.
 */
export const HOME_DESKTOP_KEYFRAMES: readonly KeyframePose[] = [
  {
    // Act 1: Hero centerpiece (positioned cleanly in the right spatial stage, clear of headline)
    at: 0,
    x: 2.02,
    y: 0.04,
    z: 0.08,
    rotX: 0.18,
    rotY: -0.42,
    rotZ: -0.21,
    scale: 0.96,
    opacity: 1,
    spread: 0.0,
  },
  {
    // Act 2: Sweeping transition exiting Hero into Section 02
    at: 0.11,
    x: 0.85,
    y: 0.22,
    z: -1.15,
    rotX: 0.28,
    rotY: 0.72,
    rotZ: 0.04,
    scale: 0.74,
    opacity: 0.45,
    spread: 0.26,
  },
  {
    // Exit: Scaled down, drifted clear off-stage, and faded to zero before diagrams/lists/footer
    at: 0.2,
    x: -1.45,
    y: 0.72,
    z: -2.85,
    rotX: 0.2,
    rotY: 1.85,
    rotZ: 0.14,
    scale: 0.34,
    opacity: 0,
    spread: 0.45,
  },
  {
    // Remain cleanly off-stage across deeper sections, forms, and footer
    at: 1,
    x: -1.45,
    y: 0.72,
    z: -2.85,
    rotX: 0.2,
    rotY: 1.85,
    rotZ: 0.14,
    scale: 0.34,
    opacity: 0,
    spread: 0.45,
  },
];

/**
 * Mobile / Compact viewport Home storyboard:
 * Anchors the hero centerpiece below CTA buttons inside its dedicated stage, then exits swiftly by 22% scroll
 * so narrow mobile columns stay clean and unobstructed.
 */
export const HOME_MOBILE_KEYFRAMES: readonly KeyframePose[] = [
  {
    at: 0,
    x: 0,
    y: -1.68,
    z: -0.45,
    rotX: 0.2,
    rotY: -0.35,
    rotZ: -0.21,
    scale: 0.48,
    opacity: 0.96,
    spread: 0.0,
  },
  {
    at: 0.12,
    x: 0.55,
    y: 0.1,
    z: -1.65,
    rotX: 0.28,
    rotY: 0.85,
    rotZ: 0.05,
    scale: 0.44,
    opacity: 0.38,
    spread: 0.24,
  },
  {
    at: 0.22,
    x: 0.8,
    y: 0.7,
    z: -2.6,
    rotX: 0.22,
    rotY: 1.75,
    rotZ: 0.12,
    scale: 0.28,
    opacity: 0,
    spread: 0.38,
  },
  {
    at: 1,
    x: 0.8,
    y: 0.7,
    z: -2.6,
    rotX: 0.22,
    rotY: 1.75,
    rotZ: 0.12,
    scale: 0.28,
    opacity: 0,
    spread: 0.38,
  },
];

export interface RouteSculpturePreset {
  desktop: SculpturePose;
  mobile: SculpturePose;
  scrollSpin: number;
  scrollDriftX: number;
}

const DEFAULT_SUBROUTE_PRESET: RouteSculpturePreset = {
  desktop: {
    x: 2.05,
    y: 0.16,
    z: -1.05,
    rotX: 0.18,
    rotY: -0.45,
    rotZ: -0.21,
    scale: 0.82,
    opacity: 0.68,
    spread: 0.15,
  },
  mobile: {
    x: 0.72,
    y: 0.45,
    z: -1.65,
    rotX: 0.18,
    rotY: -0.35,
    rotZ: -0.21,
    scale: 0.52,
    opacity: 0.32,
    spread: 0.15,
  },
  scrollSpin: Math.PI * 1.4,
  scrollDriftX: -0.7,
};

const ROUTE_PRESETS: Record<string, RouteSculpturePreset> = {
  '/about': {
    desktop: {
      x: 2.02,
      y: 0.12,
      z: -0.95,
      rotX: 0.14,
      rotY: -0.3,
      rotZ: -0.21,
      scale: 0.86,
      opacity: 0.72,
      spread: 0.22,
    },
    mobile: {
      x: 0.68,
      y: 0.42,
      z: -1.6,
      rotX: 0.14,
      rotY: -0.3,
      rotZ: -0.21,
      scale: 0.54,
      opacity: 0.34,
      spread: 0.2,
    },
    scrollSpin: Math.PI * 1.8,
    scrollDriftX: -1.45,
  },
  '/services': {
    desktop: {
      x: 1.98,
      y: 0.1,
      z: -0.9,
      rotX: 0.22,
      rotY: 0.45,
      rotZ: -0.21,
      scale: 0.86,
      opacity: 0.72,
      spread: 0.36,
    },
    mobile: DEFAULT_SUBROUTE_PRESET.mobile,
    scrollSpin: Math.PI * 1.6,
    scrollDriftX: -1.1,
  },
  '/studio': {
    desktop: {
      x: 2.32,
      y: -0.82,
      z: -1.95,
      rotX: -0.16,
      rotY: 1.15,
      rotZ: -0.16,
      scale: 0.64,
      opacity: 0.34,
      spread: 0.18,
    },
    mobile: DEFAULT_SUBROUTE_PRESET.mobile,
    scrollSpin: Math.PI * 1.35,
    scrollDriftX: -1.65,
  },
  '/hospitality': {
    desktop: {
      x: 2.3,
      y: -0.8,
      z: -1.95,
      rotX: 0.2,
      rotY: -0.8,
      rotZ: -0.21,
      scale: 0.64,
      opacity: 0.34,
      spread: 0.26,
    },
    mobile: DEFAULT_SUBROUTE_PRESET.mobile,
    scrollSpin: Math.PI * 1.5,
    scrollDriftX: -1.6,
  },
  '/contact': {
    desktop: {
      x: 1.95,
      y: -0.05,
      z: -0.8,
      rotX: 0.14,
      rotY: -0.65,
      rotZ: -0.21,
      scale: 0.88,
      opacity: 0.74,
      spread: 0.1,
    },
    mobile: {
      x: 0.65,
      y: 0.45,
      z: -1.7,
      rotX: 0.14,
      rotY: -0.5,
      rotZ: -0.21,
      scale: 0.5,
      opacity: 0.28,
      spread: 0.1,
    },
    scrollSpin: Math.PI * 0.9,
    scrollDriftX: -0.45,
  },
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function samplePoseForRoute(
  pathname: string,
  progress: number,
  isDesktop: boolean
): SculpturePose {
  const p = Math.max(0, Math.min(1, progress));

  if (pathname === '/') {
    const frames = isDesktop ? HOME_DESKTOP_KEYFRAMES : HOME_MOBILE_KEYFRAMES;
    for (let i = 0; i < frames.length - 1; i++) {
      const a = frames[i];
      const b = frames[i + 1];
      if (p >= a.at && p <= b.at) {
        const localT = smoothstep01((p - a.at) / Math.max(0.0001, b.at - a.at));
        return {
          x: lerp(a.x, b.x, localT),
          y: lerp(a.y, b.y, localT),
          z: lerp(a.z, b.z, localT),
          rotX: lerp(a.rotX, b.rotX, localT),
          rotY: lerp(a.rotY, b.rotY, localT),
          rotZ: lerp(a.rotZ, b.rotZ, localT),
          scale: lerp(a.scale, b.scale, localT),
          opacity: lerp(a.opacity, b.opacity, localT),
          spread: lerp(a.spread, b.spread, localT),
        };
      }
    }
    return frames[frames.length - 1];
  }

  const preset = ROUTE_PRESETS[pathname] ?? DEFAULT_SUBROUTE_PRESET;
  const base = isDesktop ? preset.desktop : preset.mobile;
  // Exit cleanly before first viewport finishes scrolling (0 -> 22% scroll)
  const exitProgress = smoothstep01(Math.min(1, p / 0.22));
  const fadeOut = lerp(1, 0, exitProgress);

  return {
    x: base.x + (isDesktop ? preset.scrollDriftX * exitProgress : 0),
    y: base.y + exitProgress * 0.55,
    z: base.z - exitProgress * 1.65,
    rotX: base.rotX + exitProgress * 0.18,
    rotY: base.rotY + preset.scrollSpin * exitProgress * 0.45,
    rotZ: base.rotZ,
    scale: base.scale * lerp(1, 0.45, exitProgress),
    opacity: base.opacity * fadeOut,
    spread: base.spread + exitProgress * 0.28,
  };
}

export interface ThemeLightingRig {
  keyColor: number;
  keyIntensity: number;
  fillColor: number;
  fillIntensity: number;
  rimColor: number;
  rimIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  exposure: number;
  silverTint: number;
  darkChromeTint: number;
  wireOpacity: number;
}

export function getThemeLightingRig(theme: DfTheme): ThemeLightingRig {
  if (theme === 'night') {
    return {
      keyColor: 0xf4f1ea,
      keyIntensity: 2.35,
      fillColor: 0x0057ff,
      fillIntensity: 1.25,
      rimColor: 0xb34fff,
      rimIntensity: 2.5,
      hemiSky: 0xf4f1ea,
      hemiGround: 0x050609,
      hemiIntensity: 0.74,
      exposure: 1.24,
      silverTint: 0xe4e0f2,
      darkChromeTint: 0x0e1018,
      wireOpacity: 0.44,
    };
  }

  // Day mode (#F4F1EA): crisp obsidian chrome contrast + Electric Blue & Violet rim highlights
  return {
    keyColor: 0xffffff,
    keyIntensity: 2.15,
    fillColor: 0x0057ff,
    fillIntensity: 0.95,
    rimColor: 0xb34fff,
    rimIntensity: 1.95,
    hemiSky: 0xf4f1ea,
    hemiGround: 0x11141e,
    hemiIntensity: 0.86,
    exposure: 1.12,
    silverTint: 0x9aa4b4,
    darkChromeTint: 0x0b0c0f,
    wireOpacity: 0.38,
  };
}
