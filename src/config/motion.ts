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
