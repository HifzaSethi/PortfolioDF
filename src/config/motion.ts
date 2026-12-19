/**
 * Shared Motion Configuration — Digital Field. (DF.)
 * Single source of truth for CSS, GSAP/ScrollTrigger, Lenis, and Three.js motion physics.
 * Restraint, calm studio damping, zero bounce/elastic overshoot.
 */

export const MOTION_CONFIG = {
  easeCss: 'cubic-bezier(0.22, 1, 0.36, 1)',
  easeGsap: 'power3.out',
  easeScrub: 'none',

  durations: {
    microMs: 240,
    hoverInMs: 220,
    hoverOutMs: 300,
    baseMs: 320,
    revealMs: 850,
    revealMinMs: 700,
    revealMaxMs: 1100,
    heroMs: 920,
    themeTweenMs: 800,
    introMaxMs: 1450,
  },

  scrub: {
    default: 1,
    pin: 1,
    parallax: 1,
  },

  stagger: {
    tight: 0.045,
    normal: 0.06,
    wide: 0.08,
  },

  distance: {
    revealY: 22,
    eyebrowX: 20,
    cardY: 26,
    parallaxRatio: 0.1,
  },

  magnetic: {
    radiusPx: 80,
    maxOffsetPx: 10,
    dampRate: 14,
  },

  tilt: {
    maxDeg: 6,
    perspectivePx: 1000,
    dampRate: 12,
    liftZPx: 22,
    maxCardWidthPx: 580,
  },

  cursor: {
    dotDampRate: 32,
    ringDampRate: 11,
    interactiveScale: 1.75,
    dragScale: 2.65,
  },

  three: {
    dprMobileCap: 1.5,
    dprDesktopCap: 1.75,
    /** ±12° pointer parallax in radians */
    maxPointerParallaxRad: (12 * Math.PI) / 180,
    pointerSpring: {
      stiffness: 135,
      damping: 19,
      repulsionRadius: 0.85,
      repulsionStrength: 0.44,
    },
  },
} as const;

export interface HeroStagePose {
  id: 'data' | 'context' | 'intelligence' | 'action';
  yaw: number;
  pitch: number;
  roll: number;
  ringTilt: number;
  dotEmissiveBoost: number;
}

/** Distinct calm studio poses linked to Data -> Context -> Intelligence -> Action rows */
export const HERO_STAGE_POSES: readonly HeroStagePose[] = [
  {
    id: 'data',
    yaw: -0.34,
    pitch: 0.11,
    roll: 0.0,
    ringTilt: -0.16,
    dotEmissiveBoost: 0.06,
  },
  {
    id: 'context',
    yaw: 0.24,
    pitch: 0.05,
    roll: 0.04,
    ringTilt: 0.24,
    dotEmissiveBoost: 0.14,
  },
  {
    id: 'intelligence',
    yaw: -0.08,
    pitch: -0.12,
    roll: -0.03,
    ringTilt: 0.45,
    dotEmissiveBoost: 0.26,
  },
  {
    id: 'action',
    yaw: 0.4,
    pitch: 0.14,
    roll: -0.04,
    ringTilt: -0.32,
    dotEmissiveBoost: 0.42,
  },
] as const;

export type HeadlineMotionStyle =
  | 'mask-rise'
  | 'depth-perspective'
  | 'rail-slide'
  | 'tracking-resolve'
  | 'env-crossfade'
  | 'cinema-unveil'
  | 'optical-focus'
  | 'louver-wipe'
  | 'strata-stack'
  | 'loop-settle'
  | 'chassis-lock'
  | 'horizon-calm';

export type RouteAccentTone = 'magenta' | 'blue' | 'platinum';

export interface RouteMotionProfile {
  headlineStyle: HeadlineMotionStyle;
  /** Seconds for headline reveal */
  durationSec: number;
  /** Seconds between lines / staggered children */
  staggerSec: number;
  ease: string;
  distanceY: number;
  distanceX: number;
  perspectivePx: number;
  /** Accent tint for button spotlight sheen & cinematic route sweep */
  accentTone: RouteAccentTone;
  sweepColor: string;
  buttonGlow: string;
  /** Brief one-line cue emitted into CSS variable for micro-interaction coherence */
  buttonShiftPx: number;
}

export const ROUTE_MOTION_PROFILES: Record<string, RouteMotionProfile> = {
  home: {
    headlineStyle: 'mask-rise',
    durationSec: 0.9,
    staggerSec: 0.06,
    ease: 'power3.out',
    distanceY: 22,
    distanceX: 0,
    perspectivePx: 1000,
    accentTone: 'magenta',
    sweepColor: 'rgba(226, 51, 137, 0.22)',
    buttonGlow: 'rgba(226, 51, 137, 0.34)',
    buttonShiftPx: 3,
  },
  about: {
    headlineStyle: 'depth-perspective',
    durationSec: 0.96,
    staggerSec: 0.075,
    ease: 'power3.out',
    distanceY: 20,
    distanceX: 0,
    perspectivePx: 1100,
    accentTone: 'platinum',
    sweepColor: 'rgba(236, 86, 160, 0.16)',
    buttonGlow: 'rgba(226, 51, 137, 0.26)',
    buttonShiftPx: 3,
  },
  services: {
    headlineStyle: 'rail-slide',
    durationSec: 0.78,
    staggerSec: 0.055,
    ease: 'power3.out',
    distanceY: 12,
    distanceX: 28,
    perspectivePx: 1000,
    accentTone: 'blue',
    sweepColor: 'rgba(0, 87, 255, 0.2)',
    buttonGlow: 'rgba(0, 87, 255, 0.32)',
    buttonShiftPx: 4,
  },
  intelligence: {
    headlineStyle: 'optical-focus',
    durationSec: 0.88,
    staggerSec: 0.06,
    ease: 'power3.out',
    distanceY: 14,
    distanceX: 0,
    perspectivePx: 1050,
    accentTone: 'blue',
    sweepColor: 'rgba(41, 112, 255, 0.22)',
    buttonGlow: 'rgba(41, 112, 255, 0.34)',
    buttonShiftPx: 3,
  },
  'performance-marketing': {
    headlineStyle: 'louver-wipe',
    durationSec: 0.74,
    staggerSec: 0.05,
    ease: 'power4.out',
    distanceY: 16,
    distanceX: 16,
    perspectivePx: 950,
    accentTone: 'magenta',
    sweepColor: 'rgba(226, 51, 137, 0.24)',
    buttonGlow: 'rgba(226, 51, 137, 0.36)',
    buttonShiftPx: 4,
  },
  'search-intelligence': {
    headlineStyle: 'strata-stack',
    durationSec: 0.82,
    staggerSec: 0.065,
    ease: 'power3.out',
    distanceY: 26,
    distanceX: 0,
    perspectivePx: 1000,
    accentTone: 'blue',
    sweepColor: 'rgba(0, 87, 255, 0.19)',
    buttonGlow: 'rgba(0, 87, 255, 0.3)',
    buttonShiftPx: 3,
  },
  'growth-marketing': {
    headlineStyle: 'loop-settle',
    durationSec: 0.84,
    staggerSec: 0.055,
    ease: 'power3.out',
    distanceY: 18,
    distanceX: 12,
    perspectivePx: 1000,
    accentTone: 'magenta',
    sweepColor: 'rgba(236, 86, 160, 0.21)',
    buttonGlow: 'rgba(226, 51, 137, 0.32)',
    buttonShiftPx: 4,
  },
  'digital-transformation': {
    headlineStyle: 'chassis-lock',
    durationSec: 0.76,
    staggerSec: 0.05,
    ease: 'power3.out',
    distanceY: 14,
    distanceX: 14,
    perspectivePx: 1100,
    accentTone: 'blue',
    sweepColor: 'rgba(0, 87, 255, 0.22)',
    buttonGlow: 'rgba(41, 112, 255, 0.32)',
    buttonShiftPx: 3,
  },
  studio: {
    headlineStyle: 'tracking-resolve',
    durationSec: 0.94,
    staggerSec: 0.07,
    ease: 'power3.out',
    distanceY: 16,
    distanceX: 0,
    perspectivePx: 1000,
    accentTone: 'magenta',
    sweepColor: 'rgba(226, 51, 137, 0.2)',
    buttonGlow: 'rgba(226, 51, 137, 0.36)',
    buttonShiftPx: 3,
  },
  industries: {
    headlineStyle: 'env-crossfade',
    durationSec: 0.8,
    staggerSec: 0.055,
    ease: 'power3.out',
    distanceY: 18,
    distanceX: 0,
    perspectivePx: 1000,
    accentTone: 'platinum',
    sweepColor: 'rgba(255, 255, 255, 0.14)',
    buttonGlow: 'rgba(226, 51, 137, 0.28)',
    buttonShiftPx: 3,
  },
  hospitality: {
    headlineStyle: 'cinema-unveil',
    durationSec: 1.08,
    staggerSec: 0.09,
    ease: 'power2.out',
    distanceY: 14,
    distanceX: 0,
    perspectivePx: 1200,
    accentTone: 'magenta',
    sweepColor: 'rgba(236, 86, 160, 0.18)',
    buttonGlow: 'rgba(236, 86, 160, 0.28)',
    buttonShiftPx: 2,
  },
  contact: {
    headlineStyle: 'horizon-calm',
    durationSec: 0.78,
    staggerSec: 0.055,
    ease: 'power2.out',
    distanceY: 12,
    distanceX: 0,
    perspectivePx: 1000,
    accentTone: 'magenta',
    sweepColor: 'rgba(226, 51, 137, 0.18)',
    buttonGlow: 'rgba(226, 51, 137, 0.3)',
    buttonShiftPx: 3,
  },
  legal: {
    headlineStyle: 'horizon-calm',
    durationSec: 0.65,
    staggerSec: 0.04,
    ease: 'power2.out',
    distanceY: 10,
    distanceX: 0,
    perspectivePx: 900,
    accentTone: 'platinum',
    sweepColor: 'rgba(255, 255, 255, 0.1)',
    buttonGlow: 'rgba(226, 51, 137, 0.22)',
    buttonShiftPx: 2,
  },
  'not-found': {
    headlineStyle: 'depth-perspective',
    durationSec: 0.85,
    staggerSec: 0.06,
    ease: 'power3.out',
    distanceY: 18,
    distanceX: 0,
    perspectivePx: 1000,
    accentTone: 'magenta',
    sweepColor: 'rgba(226, 51, 137, 0.18)',
    buttonGlow: 'rgba(226, 51, 137, 0.3)',
    buttonShiftPx: 3,
  },
};

export function getRouteMotionProfile(sceneId: string): RouteMotionProfile {
  return ROUTE_MOTION_PROFILES[sceneId] ?? ROUTE_MOTION_PROFILES.home;
}

