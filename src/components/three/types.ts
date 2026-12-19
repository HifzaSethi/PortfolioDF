import type * as THREE from 'three';
import type { DfTheme } from '../../hooks/useTheme';

export type RouteSceneId =
  | 'home'
  | 'about'
  | 'services'
  | 'intelligence'
  | 'performance-marketing'
  | 'search-intelligence'
  | 'growth-marketing'
  | 'digital-transformation'
  | 'studio'
  | 'industries'
  | 'hospitality'
  | 'contact'
  | 'legal'
  | 'not-found';

export interface SceneThemePalette {
  isDay: boolean;
  backdrop: string;
  fog: string;
  metalPrimary: string;
  metalChrome: string;
  metalDark: string;
  architecturalStone: string;
  glassTint: string;
  glassEdge: string;
  magenta: string;
  magentaSoft: string;
  blue: string;
  blueHi: string;
  hemiSky: string;
  hemiGround: string;
  keyLight: string;
  rimLight: string;
  exposure: number;
}

export interface SceneEventState {
  poseIndex: number | null;
  ecosystemNodeIndex: number;
  ecosystemTotal: number;
  intelligenceStage: number;
  serviceIndex: number;
  studioStep: number;
  industryIndex: number;
  hospitalityNodeIndex: number;
  hospitalityDimension: number;
  searchDisciplineIndex: number;
  performanceChannelIndex: number;
  transformPillarIndex: number;
  contactPulseTime: number;
}

export interface SceneUpdateInput {
  dt: number;
  elapsed: number;
  scrollProgress: number;
  scrollVelocity: number;
  pointerX: number;
  pointerY: number;
  theme: DfTheme;
  isRtl: boolean;
  isMobile: boolean;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  aspect: number;
  events: SceneEventState;
  camera: THREE.PerspectiveCamera;
  keyLight: THREE.DirectionalLight;
  fillLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  dotAccentLight: THREE.PointLight;
  renderer: THREE.WebGLRenderer;
}

export interface SceneBuildContext {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  theme: DfTheme;
  palette: SceneThemePalette;
  isRtl: boolean;
  isMobile: boolean;
  isSoftwareGl: boolean;
  maxAnisotropy: number;
  aspect: number;
}

export interface SceneModule {
  id: RouteSceneId;
  root: THREE.Group;
  /** Optional anchor selector weights or custom scroll cue handling */
  update: (input: SceneUpdateInput) => void;
  onThemeChange: (palette: SceneThemePalette, instant: boolean) => void;
  onRtlChange: (isRtl: boolean) => void;
  onResize: (aspect: number, isMobile: boolean) => void;
  /** Called immediately when user leaves this route (always free GPU memory) */
  dispose: () => void;
}

export type SceneModuleFactory = (ctx: SceneBuildContext) => SceneModule;

export function resolveRouteSceneId(pathname: string): RouteSceneId {
  const clean = (pathname.replace(/^\/ar(\/|$)/, '/') || '/').replace(/\/+$/, '') || '/';
  switch (clean) {
    case '/':
      return 'home';
    case '/about':
      return 'about';
    case '/services':
      return 'services';
    case '/services/intelligence':
      return 'intelligence';
    case '/services/performance-marketing':
      return 'performance-marketing';
    case '/services/search-intelligence':
      return 'search-intelligence';
    case '/services/growth-marketing':
      return 'growth-marketing';
    case '/services/digital-transformation':
      return 'digital-transformation';
    case '/studio':
      return 'studio';
    case '/industries':
      return 'industries';
    case '/hospitality':
      return 'hospitality';
    case '/contact':
      return 'contact';
    case '/privacy':
    case '/cookies':
      return 'legal';
    default:
      return 'not-found';
  }
}
