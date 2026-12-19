import * as THREE from 'three';
import { MOTION_CONFIG } from '../../config/motion';
import type { DfTheme } from '../../hooks/useTheme';
import { detectSoftwareGl } from '../brand/dfMark3D';
import { computeClampedDpr } from './dfMaterials';
import { createDfStudioLighting, type DfStudioLightingRig } from './dfStudioLighting';
import { buildThemePalette } from './proceduralKit';
import {
  resolveRouteSceneId,
  type RouteSceneId,
  type SceneBuildContext,
  type SceneEventState,
  type SceneModule,
  type SceneModuleFactory,
  type SceneThemePalette,
} from './types';

export interface SceneControllerOptions {
  theme: DfTheme;
  isRtl: boolean;
  pathname: string;
  reducedMotion: boolean;
  onContextLost?: () => void;
}

/**
 * Lazy-loaded route-to-module map.
 * Only the active route's 3D scene module is imported and mounted at any time.
 */
async function loadSceneFactory(id: RouteSceneId): Promise<SceneModuleFactory> {
  switch (id) {
    case 'home':
      return (await import('./scenes/HomeScene')).createHomeScene;
    case 'about':
      return (await import('./scenes/AboutScene')).createAboutScene;
    case 'services':
      return (await import('./scenes/ServicesScene')).createServicesScene;
    case 'intelligence':
      return (await import('./scenes/IntelligenceScene')).createIntelligenceScene;
    case 'performance-marketing':
      return (await import('./scenes/PerformanceMarketingScene')).createPerformanceMarketingScene;
    case 'search-intelligence':
      return (await import('./scenes/SearchIntelligenceScene')).createSearchIntelligenceScene;
    case 'growth-marketing':
      return (await import('./scenes/GrowthMarketingScene')).createGrowthMarketingScene;
    case 'digital-transformation':
      return (await import('./scenes/DigitalTransformationScene')).createDigitalTransformationScene;
    case 'studio':
      return (await import('./scenes/StudioScene')).createStudioScene;
    case 'industries':
      return (await import('./scenes/IndustriesScene')).createIndustriesScene;
    case 'hospitality':
      return (await import('./scenes/HospitalityScene')).createHospitalityScene;
    case 'contact':
      return (await import('./scenes/ContactScene')).createContactScene;
    case 'legal':
      return (await import('./scenes/QuietGlassScene')).createQuietGlassScene;
    case 'not-found':
      return (await import('./scenes/NotFoundScene')).createNotFoundScene;
  }
}

export class SceneController {
  private readonly host: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly lighting: DfStudioLightingRig;
  private readonly isSoftwareGl: boolean;
  private readonly maxAnisotropy: number;

  private activeModule: SceneModule | null = null;
  private activeSceneId: RouteSceneId | null = null;
  private mountEpoch = 0;

  private theme: DfTheme;
  private palette: SceneThemePalette;
  private themeTweenRemaining = 0;
  private isRtl: boolean;
  private pathname: string;
  private reducedMotion: boolean;
  private isMobile: boolean;
  private onContextLost?: () => void;

  private disposed = false;
  private contextLost = false;
  private frameId = 0;
  private resizeRaf = 0;
  private lastFrameMs = performance.now();
  private elapsed = 0;
  private slowFrameCount = 0;
  private perfDowngraded = false;

  private pointerTargetX = 0;
  private pointerTargetY = 0;
  private pointerX = 0;
  private pointerY = 0;
  private scrollProgress = 0;
  private scrollDamped = 0;
  private prevScrollDamped = 0;
  private scrollVelocity = 0;
  private enterScale = 0;
  private transitionPulse = 0;

  private readonly events: SceneEventState = {
    poseIndex: null,
    ecosystemNodeIndex: 0,
    ecosystemTotal: 10,
    intelligenceStage: 0,
    serviceIndex: -1,
    studioStep: -1,
    industryIndex: -1,
    hospitalityNodeIndex: -1,
    hospitalityDimension: 0,
    searchDisciplineIndex: -1,
    performanceChannelIndex: -1,
    transformPillarIndex: -1,
    contactPulseTime: 0,
  };

  private resizeObserver: ResizeObserver;

  constructor(host: HTMLElement, options: SceneControllerOptions) {
    this.host = host;
    this.theme = options.theme;
    this.palette = buildThemePalette(options.theme);
    this.isRtl = options.isRtl;
    this.pathname = options.pathname;
    this.reducedMotion = options.reducedMotion;
    this.onContextLost = options.onContextLost;

    const initialW = Math.max(host.clientWidth, 320);
    const initialH = Math.max(host.clientHeight, 320);
    this.isMobile = initialW < 768;

    const renderer = new THREE.WebGLRenderer({
      antialias: !this.isMobile,
      alpha: false,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    if (!gl) {
      renderer.dispose();
      throw new Error('WebGL context unavailable');
    }

    this.renderer = renderer;
    this.isSoftwareGl = detectSoftwareGl(gl);
    this.maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = this.palette.exposure;
    renderer.setPixelRatio(
      this.isMobile ? 1 : computeClampedDpr(this.isSoftwareGl, initialW)
    );
    renderer.setSize(initialW, initialH, false);
    if (!this.isSoftwareGl && !this.isMobile) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.pointerEvents = 'none';
    host.appendChild(renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, initialW / initialH, 0.1, 70);
    this.camera.position.set(0, 0.16, this.isMobile ? 12.2 : 9.8);
    this.camera.lookAt(0, 0, 0);

    // Persistent PMREM RoomEnvironment + balanced warm/cool studio rig + RectAreaLights
    this.lighting = createDfStudioLighting(
      this.scene,
      renderer,
      this.theme,
      this.isSoftwareGl || this.isMobile,
      new THREE.Vector3(1.2, 0.2, 0.2)
    );

    this.bindEvents();

    this.resizeObserver = new ResizeObserver(() => {
      if (this.resizeRaf) window.cancelAnimationFrame(this.resizeRaf);
      this.resizeRaf = window.requestAnimationFrame(() => {
        this.resizeRaf = 0;
        this.handleResize();
      });
    });
    this.resizeObserver.observe(host);

    // Lazy-mount the initial route's bespoke 3D scene immediately
    void this.mountRouteScene(this.pathname);

    if (!this.reducedMotion) {
      this.scheduleNext();
    }
  }

  private async mountRouteScene(pathname: string): Promise<void> {
    const nextId = resolveRouteSceneId(pathname);
    if (this.activeSceneId === nextId && this.activeModule) return;

    const epoch = ++this.mountEpoch;
    try {
      const factory = await loadSceneFactory(nextId);
      if (this.disposed || epoch !== this.mountEpoch) return;

      // Immediately dispose previous route's GPU resources so only 1 scene is mounted
      if (this.activeModule) {
        this.scene.remove(this.activeModule.root);
        this.activeModule.dispose();
        this.activeModule = null;
      }

      const aspect = Math.max(0.45, this.camera.aspect || 1.5);
      const ctx: SceneBuildContext = {
        scene: this.scene,
        renderer: this.renderer,
        theme: this.theme,
        palette: this.palette,
        isRtl: this.isRtl,
        isMobile: this.isMobile,
        isSoftwareGl: this.isSoftwareGl,
        maxAnisotropy: this.maxAnisotropy,
        aspect,
      };

      const nextMod = factory(ctx);
      this.activeModule = nextMod;
      this.activeSceneId = nextId;
      this.enterScale = this.reducedMotion ? 1 : 0.94;
      nextMod.root.scale.setScalar(this.enterScale);
      this.scene.add(nextMod.root);

      // Reset route-specific transient selection states
      this.events.serviceIndex = -1;
      this.events.studioStep = -1;
      this.events.industryIndex = -1;
      this.events.hospitalityNodeIndex = -1;
      this.events.searchDisciplineIndex = -1;
      this.events.performanceChannelIndex = -1;
      this.events.transformPillarIndex = -1;
      this.onScroll();

      if (!this.isSoftwareGl && !this.isMobile) {
        this.renderer.compile(this.scene, this.camera);
      }

      // Draw initial frame cleanly
      this.updateActiveScene(0.016);
      this.drawScene();
    } catch {
      // Fail gracefully — never break page content
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(this.host.clientWidth, 320);
    const h = Math.max(this.host.clientHeight, 320);
    const aspect = Math.max(0.45, w / h);
    this.isMobile = w < 768;

    this.renderer.setPixelRatio(
      this.perfDowngraded || this.isMobile ? 1 : computeClampedDpr(this.isSoftwareGl, w)
    );
    this.renderer.setSize(w, h, false);

    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.activeModule?.onResize(aspect, this.isMobile);

    if (this.reducedMotion) {
      this.updateActiveScene(0.016);
      this.drawScene();
    }
  }

  private onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch' || this.reducedMotion) return;
    this.pointerTargetX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    this.pointerTargetY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
  };

  private onScroll = (): void => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    this.scrollProgress = THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1);
    if (this.reducedMotion && this.activeModule) {
      this.scrollDamped = this.scrollProgress;
      this.updateActiveScene(0.016);
      this.drawScene();
    }
  };

  private onVisibilityChange = (): void => {
    if (!document.hidden && !this.reducedMotion && !this.frameId && !this.disposed) {
      this.lastFrameMs = performance.now();
      this.scheduleNext();
    }
  };

  private onWebGlContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.onContextLost?.();
  };

  private onScenePose = (e: Event) => {
    const d = (e as CustomEvent<{ poseIndex?: number | null }>).detail;
    this.events.poseIndex = typeof d?.poseIndex === 'number' ? d.poseIndex : null;
  };

  private onIntelStage = (e: Event) => {
    const d = (e as CustomEvent<{ index?: number }>).detail;
    if (typeof d?.index === 'number') {
      this.events.intelligenceStage = d.index;
      this.events.poseIndex = d.index;
    }
  };

  private onEcoNode = (e: Event) => {
    const d = (e as CustomEvent<{ index?: number; total?: number }>).detail;
    if (typeof d?.index === 'number') {
      this.events.ecosystemNodeIndex = d.index;
      this.events.ecosystemTotal = Math.max(2, d.total ?? 10);
    }
  };

  private onSelectService = (e: Event) => {
    const d = (e as CustomEvent<{ index?: number }>).detail;
    if (typeof d?.index === 'number') this.events.serviceIndex = d.index;
  };

  private onSelectStudioStep = (e: Event) => {
    const d = (e as CustomEvent<{ index?: number }>).detail;
    if (typeof d?.index === 'number') this.events.studioStep = d.index;
  };

  private onSelectIndustry = (e: Event) => {
    const d = (e as CustomEvent<{ index?: number }>).detail;
    if (typeof d?.index === 'number') this.events.industryIndex = d.index;
  };

  private onSelectHospitalityNode = (e: Event) => {
    const d = (e as CustomEvent<{ index?: number; dimension?: number }>).detail;
    if (typeof d?.index === 'number') this.events.hospitalityNodeIndex = d.index;
    if (typeof d?.dimension === 'number') this.events.hospitalityDimension = d.dimension;
  };

  private onSelectSearchDiscipline = (e: Event) => {
    const d = (e as CustomEvent<{ index?: number }>).detail;
    if (typeof d?.index === 'number') this.events.searchDisciplineIndex = d.index;
  };

  private onSelectPerformanceChannel = (e: Event) => {
    const d = (e as CustomEvent<{ index?: number }>).detail;
    if (typeof d?.index === 'number') this.events.performanceChannelIndex = d.index;
  };

  private onSelectTransformPillar = (e: Event) => {
    const d = (e as CustomEvent<{ index?: number }>).detail;
    if (typeof d?.index === 'number') this.events.transformPillarIndex = d.index;
  };

  private onContactPulse = () => {
    this.events.contactPulseTime = this.elapsed;
  };

  private onRouteTransition = () => {
    if (this.reducedMotion) return;
    this.transitionPulse = 1;
    this.enterScale = Math.min(this.enterScale, 0.955);
  };

  private bindEvents(): void {
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('scroll', this.onScroll, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('df:scene-pose', this.onScenePose);
    window.addEventListener('df:select-intelligence-stage', this.onIntelStage);
    window.addEventListener('df:select-ecosystem-node', this.onEcoNode);
    window.addEventListener('df:select-service', this.onSelectService);
    window.addEventListener('df:select-studio-step', this.onSelectStudioStep);
    window.addEventListener('df:select-industry', this.onSelectIndustry);
    window.addEventListener('df:select-hospitality-node', this.onSelectHospitalityNode);
    window.addEventListener('df:select-search-discipline', this.onSelectSearchDiscipline);
    window.addEventListener('df:select-performance-channel', this.onSelectPerformanceChannel);
    window.addEventListener('df:select-transform-pillar', this.onSelectTransformPillar);
    window.addEventListener('df:contact-pulse', this.onContactPulse);
    window.addEventListener('df:route-transition', this.onRouteTransition);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onWebGlContextLost);
    this.onScroll();
  }

  public setTheme(nextTheme: DfTheme): void {
    if (this.theme === nextTheme) return;
    this.theme = nextTheme;
    this.palette = buildThemePalette(nextTheme);
    this.activeModule?.onThemeChange(this.palette, this.reducedMotion);
    if (this.reducedMotion) {
      this.lighting.updateTheme(nextTheme);
      this.renderer.toneMappingExposure = this.palette.exposure;
      this.drawScene();
    } else {
      this.themeTweenRemaining = MOTION_CONFIG.durations.themeTweenMs / 1000;
    }
  }

  public setRtl(nextRtl: boolean): void {
    if (this.isRtl === nextRtl) return;
    this.isRtl = nextRtl;
    this.activeModule?.onRtlChange(nextRtl);
    if (this.reducedMotion) {
      this.updateActiveScene(0.016);
      this.drawScene();
    }
  }

  public setReducedMotion(nextReduced: boolean): void {
    if (this.reducedMotion === nextReduced) return;
    this.reducedMotion = nextReduced;
    if (nextReduced) {
      if (this.frameId) {
        window.cancelAnimationFrame(this.frameId);
        window.clearTimeout(this.frameId);
        this.frameId = 0;
      }
      this.updateActiveScene(0.016);
      this.drawScene();
    } else {
      this.lastFrameMs = performance.now();
      this.scheduleNext();
    }
  }

  public syncRoute(nextPathname: string): void {
    if (this.pathname === nextPathname) return;
    this.pathname = nextPathname;
    void this.mountRouteScene(nextPathname);
  }

  private updateActiveScene(dt: number): void {
    if (!this.activeModule) return;

    this.enterScale = THREE.MathUtils.damp(this.enterScale, 1.0, 4.8, dt);
    this.transitionPulse = THREE.MathUtils.damp(this.transitionPulse, 0, 5.2, dt);
    this.activeModule.root.scale.setScalar(this.enterScale);
    if (this.transitionPulse > 0.002 && !this.reducedMotion) {
      this.activeModule.root.position.z = -this.transitionPulse * 0.42;
      if (this.themeTweenRemaining === 0) {
        this.renderer.toneMappingExposure =
          this.palette.exposure + this.transitionPulse * 0.08;
      }
    } else if (this.activeModule.root.position.z !== 0) {
      this.activeModule.root.position.z = 0;
      if (this.themeTweenRemaining === 0) {
        this.renderer.toneMappingExposure = this.palette.exposure;
      }
    }

    this.activeModule.update({
      dt,
      elapsed: this.elapsed,
      scrollProgress: this.scrollDamped,
      scrollVelocity: this.scrollVelocity,
      pointerX: this.pointerX,
      pointerY: this.pointerY,
      theme: this.theme,
      isRtl: this.isRtl,
      isMobile: this.isMobile,
      isSoftwareGl: this.isSoftwareGl,
      reducedMotion: this.reducedMotion,
      aspect: this.camera.aspect || 1.5,
      events: this.events,
      camera: this.camera,
      keyLight: this.lighting.keyLight,
      fillLight: this.lighting.fillLight,
      rimLight: this.lighting.rimLight,
      dotAccentLight: this.lighting.dotAccentLight,
      renderer: this.renderer,
    });
  }

  private drawScene(): void {
    if (this.disposed || this.contextLost) return;
    this.renderer.render(this.scene, this.camera);
  }

  private afterDraw(cb: () => void): void {
    if (this.disposed) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNext(): void {
    if (this.disposed || this.contextLost || this.reducedMotion) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = window.requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    this.frameId = 0;
    if (this.disposed || this.contextLost) return;

    if (document.hidden) {
      this.lastFrameMs = performance.now();
      return;
    }

    const now = performance.now();
    const rawDeltaMs = now - this.lastFrameMs;
    const dt = THREE.MathUtils.clamp(rawDeltaMs / 1000, 0.008, 0.05);
    this.lastFrameMs = now;
    this.elapsed += dt;

    if (!this.isSoftwareGl && !this.perfDowngraded) {
      if (rawDeltaMs > 30 && rawDeltaMs < 250) {
        this.slowFrameCount += 1;
        if (this.slowFrameCount >= 18) {
          this.perfDowngraded = true;
          this.renderer.setPixelRatio(1);
          this.renderer.shadowMap.autoUpdate = false;
        }
      } else {
        this.slowFrameCount = Math.max(0, this.slowFrameCount - 1);
      }
    }

    if (this.themeTweenRemaining > 0) {
      this.themeTweenRemaining = Math.max(0, this.themeTweenRemaining - dt);
      const alpha = 1 - Math.exp(-6.2 * dt);
      this.lighting.tweenTheme(this.theme, alpha);
      this.renderer.toneMappingExposure = THREE.MathUtils.lerp(
        this.renderer.toneMappingExposure,
        this.palette.exposure,
        alpha
      );
      if (this.themeTweenRemaining === 0) {
        this.lighting.updateTheme(this.theme);
        this.renderer.toneMappingExposure = this.palette.exposure;
      }
    }

    this.pointerX = THREE.MathUtils.damp(this.pointerX, this.pointerTargetX, 5.0, dt);
    this.pointerY = THREE.MathUtils.damp(this.pointerY, this.pointerTargetY, 5.0, dt);
    this.prevScrollDamped = this.scrollDamped;
    this.scrollDamped = THREE.MathUtils.damp(this.scrollDamped, this.scrollProgress, 4.4, dt);
    this.scrollVelocity = (this.scrollDamped - this.prevScrollDamped) / dt;

    this.updateActiveScene(dt);
    this.drawScene();
    this.scheduleNext();
  };

  public dispose(): void {
    this.disposed = true;
    this.mountEpoch += 1;
    if (this.frameId) {
      window.cancelAnimationFrame(this.frameId);
      window.clearTimeout(this.frameId);
      this.frameId = 0;
    }
    if (this.resizeRaf) {
      window.cancelAnimationFrame(this.resizeRaf);
      this.resizeRaf = 0;
    }

    this.resizeObserver.disconnect();
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('scroll', this.onScroll);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('df:scene-pose', this.onScenePose);
    window.removeEventListener('df:select-intelligence-stage', this.onIntelStage);
    window.removeEventListener('df:select-ecosystem-node', this.onEcoNode);
    window.removeEventListener('df:select-service', this.onSelectService);
    window.removeEventListener('df:select-studio-step', this.onSelectStudioStep);
    window.removeEventListener('df:select-industry', this.onSelectIndustry);
    window.removeEventListener('df:select-hospitality-node', this.onSelectHospitalityNode);
    window.removeEventListener('df:select-search-discipline', this.onSelectSearchDiscipline);
    window.removeEventListener('df:select-performance-channel', this.onSelectPerformanceChannel);
    window.removeEventListener('df:select-transform-pillar', this.onSelectTransformPillar);
    window.removeEventListener('df:contact-pulse', this.onContactPulse);
    window.removeEventListener('df:route-transition', this.onRouteTransition);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onWebGlContextLost);

    if (this.activeModule) {
      this.scene.remove(this.activeModule.root);
      this.activeModule.dispose();
      this.activeModule = null;
    }
    this.lighting.dispose();
    this.scene.clear();

    if (this.renderer.domElement.parentNode === this.host) {
      this.host.removeChild(this.renderer.domElement);
    }
    this.renderer.dispose();
  }
}
