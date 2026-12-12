import * as THREE from 'three';
import type { DfTheme } from '../../hooks/useTheme';
import { detectSoftwareGl } from '../brand/dfMark3D';
import {
  getThemeLightingRig,
  samplePoseForRoute,
  type SculpturePose,
} from './sculptureChoreography';

export interface DfSculptureSceneOptions {
  container: HTMLElement;
  theme: DfTheme;
  pathname: string;
  reducedMotion: boolean;
  onReady?: () => void;
  onUnavailable?: () => void;
}

function buildHarmonicRingGeometry(
  majorRadius: number,
  tubeRadius: number,
  radialSegments: number,
  tubularSegments: number,
  waveFreq: number,
  waveAmp: number
): THREE.BufferGeometry {
  const geo = new THREE.TorusGeometry(
    majorRadius,
    tubeRadius,
    radialSegments,
    tubularSegments
  );
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const angle = Math.atan2(v.y, v.x);
    const radialDist = Math.hypot(v.x, v.y);
    const modulate = 1 + Math.sin(angle * waveFreq) * waveAmp;
    const zTwist = Math.cos(angle * (waveFreq - 1)) * waveAmp * 1.45;
    if (radialDist > 0.0001) {
      const factor = (majorRadius + (radialDist - majorRadius) * modulate) / radialDist;
      v.x *= factor;
      v.y *= factor;
    }
    v.z += zTwist;
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildLiquidPrismCore(radius: number, detail: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // Smooth organic wave inflection paired with subtle -12deg shear inspired by liquid-chrome studies
    const nx = v.x / radius;
    const ny = v.y / radius;
    const nz = v.z / radius;
    const harmonic =
      1 +
      0.14 * Math.sin(nx * 2.8 + ny * 2.2) +
      0.1 * Math.cos(ny * 3.4 - nz * 2.5) +
      0.07 * Math.sin(nz * 3.8 + nx * 1.7);
    v.x = v.x * harmonic + v.y * -0.19;
    v.y = v.y * (harmonic * 1.1);
    v.z = v.z * (harmonic * 0.86);
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildMeridianRing(radius: number, points = 96): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= points; i++) {
    const theta = (i / points) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(theta) * radius, Math.sin(theta) * radius, 0));
  }
  return new THREE.BufferGeometry().setFromPoints(pts);
}

/**
 * Builds high-contrast studio softbox environments tailored to Night (obsidian + liquid silver)
 * and Day (bright architectural stone + dark obsidian baffle cards + restrained cobalt edge highlights).
 */
function buildStudioLightboxEnv(theme: DfTheme): { scene: THREE.Scene; dispose: () => void } {
  const isNight = theme === 'night';
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(isNight ? 0x050608 : 0xdcd9d0);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const addStrip = (
    w: number,
    h: number,
    color: number,
    intensity: number,
    pos: [number, number, number],
    lookAt: [number, number, number]
  ) => {
    const g = new THREE.PlaneGeometry(w, h);
    const m = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
    geos.push(g);
    mats.push(m);
  };

  if (isNight) {
    // Primary vertical key softbox (warm off-white upper right)
    addStrip(5.5, 11, 0xf4f1ea, 2.75, [7, 5, 6], [0, 0, 0]);
    // Signature Digital Field violet edge rim lightbox (upper left rear)
    addStrip(3.6, 12, 0xb34fff, 2.35, [-8, 4, -5], [0, 0, 0]);
    // Overhead diffused soffit
    addStrip(9, 4.5, 0xf4f1ea, 1.75, [0, 9, 1], [0, 0, 0]);
    // Under-belly Electric Blue reflection card
    addStrip(8, 3.2, 0x0057ff, 1.65, [2, -7.5, 3], [0, 0, 0]);
    // Counter-fill cool violet-blue horizon band
    addStrip(6, 2.5, 0x8e6bff, 1.35, [-7, -2, 5], [0, 0, 0]);
  } else {
    // Day mode: dark obsidian baffle cards + Electric Blue & Violet accent reflection strips
    addStrip(5.5, 11, 0xffffff, 2.55, [7, 5, 6], [0, 0, 0]);
    addStrip(5.2, 11, 0x0b0c0f, 0.9, [-8, 4, -5], [0, 0, 0]);
    addStrip(8, 4.5, 0xf4f1ea, 1.5, [0, 9, 1], [0, 0, 0]);
    addStrip(7.5, 3.5, 0xb34fff, 1.15, [2, -7.5, 3], [0, 0, 0]);
    addStrip(5.5, 2.4, 0x0057ff, 1.5, [-7, -2, 5], [0, 0, 0]);
  }

  return {
    scene: envScene,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

const SATELLITE_PALETTE_NIGHT = [0xf4f1ea, 0xb34fff, 0x4084ff, 0xe23389, 0xd8dce3, 0x5c92ff];
const SATELLITE_PALETTE_DAY = [0x0b0c0f, 0x892ce0, 0x0057ff, 0xe23389, 0x1e2430, 0x4e49fa];

export class DfSculptureScene {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly dayEnvTarget: THREE.WebGLRenderTarget;
  private readonly nightEnvTarget: THREE.WebGLRenderTarget;

  private readonly keyLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;

  private readonly rootGroup = new THREE.Group();
  private readonly outerRingGroup = new THREE.Group();
  private readonly innerRingGroup = new THREE.Group();
  private readonly coreGroup = new THREE.Group();
  private readonly meridianGroup = new THREE.Group();
  private readonly satelliteMesh: THREE.InstancedMesh;

  private readonly silverMaterial: THREE.MeshPhysicalMaterial;
  private readonly darkChromeMaterial: THREE.MeshPhysicalMaterial;
  private readonly glassCoreMaterial: THREE.MeshPhysicalMaterial;
  private readonly meridianMaterial: THREE.LineBasicMaterial;
  private readonly satelliteMaterial: THREE.MeshStandardMaterial;

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly baseMaterials: THREE.Material[] = [];

  private theme: DfTheme;
  private pathname: string;
  private reducedMotion: boolean;
  private scrollProgress = 0;
  private pointerX = 0;
  private pointerY = 0;
  private targetPointerX = 0;
  private targetPointerY = 0;

  private currentPose: SculpturePose;
  private targetPose: SculpturePose;

  private isDisposed = false;
  private isPaused = false;
  private isContextLost = false;
  private needsStaticDraw = true;
  private width = 1;
  private height = 1;
  private readonly isSoftwareGl: boolean;

  private onUnavailable?: () => void;

  private constructor(options: DfSculptureSceneOptions, renderer: THREE.WebGLRenderer) {
    this.container = options.container;
    this.renderer = renderer;
    this.theme = options.theme;
    this.pathname = options.pathname;
    this.reducedMotion = options.reducedMotion;
    this.onUnavailable = options.onUnavailable;

    const gl = renderer.getContext();
    this.isSoftwareGl = Boolean(gl && detectSoftwareGl(gl));

    this.scene = new THREE.Scene();

    this.width = Math.max(1, this.container.clientWidth || window.innerWidth);
    this.height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.camera = new THREE.PerspectiveCamera(36, this.width / this.height, 0.1, 45);
    this.camera.position.set(0, 0, 7.6);

    const rig = getThemeLightingRig(this.theme);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = rig.exposure;
    this.renderer.setClearColor(0x000000, 0);

    // Procedural High-Contrast Studio Softbox Environment Maps for Day & Night chiaroscuro
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    pmremGenerator.compileEquirectangularShader();
    const nightLightbox = buildStudioLightboxEnv('night');
    const dayLightbox = buildStudioLightboxEnv('day');
    this.nightEnvTarget = pmremGenerator.fromScene(nightLightbox.scene, 0.035);
    this.dayEnvTarget = pmremGenerator.fromScene(dayLightbox.scene, 0.04);
    this.scene.environment =
      this.theme === 'day' ? this.dayEnvTarget.texture : this.nightEnvTarget.texture;
    nightLightbox.dispose();
    dayLightbox.dispose();
    pmremGenerator.dispose();

    // 3-Point + Hemisphere Studio Lighting
    this.hemiLight = new THREE.HemisphereLight(rig.hemiSky, rig.hemiGround, rig.hemiIntensity);
    this.keyLight = new THREE.DirectionalLight(rig.keyColor, rig.keyIntensity);
    this.keyLight.position.set(4.5, 5.2, 5.4);
    this.fillLight = new THREE.DirectionalLight(rig.fillColor, rig.fillIntensity);
    this.fillLight.position.set(-5.2, -1.8, 3.6);
    this.rimLight = new THREE.DirectionalLight(rig.rimColor, rig.rimIntensity);
    this.rimLight.position.set(-2.5, 4.2, -5.5);

    this.scene.add(this.hemiLight, this.keyLight, this.fillLight, this.rimLight);

    // Calibrated Luxury Materials (Deep Black, Charcoal, Metallic Silver, Soft White)
    this.silverMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(rig.silverTint),
      metalness: 0.98,
      roughness: 0.11,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      anisotropy: this.isSoftwareGl ? 0 : 0.72,
      envMapIntensity: 1.95,
      transparent: true,
      opacity: 1,
    });

    this.darkChromeMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(rig.darkChromeTint),
      metalness: 0.96,
      roughness: 0.09,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 1.0,
      envMapIntensity: 2.3,
      transparent: true,
      opacity: 1,
    });

    // Sculpted Liquid-Obsidian Chrome Core
    this.glassCoreMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(this.theme === 'day' ? 0x10131a : 0x141624),
      metalness: 0.95,
      roughness: 0.075,
      clearcoat: 1.0,
      clearcoatRoughness: 0.035,
      reflectivity: 1.0,
      envMapIntensity: 2.25,
      transparent: true,
      opacity: 1,
    });

    this.meridianMaterial = new THREE.LineBasicMaterial({
      color: new THREE.Color(this.theme === 'day' ? 0x892ce0 : 0xb34fff),
      transparent: true,
      opacity: rig.wireOpacity,
    });

    this.satelliteMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xffffff),
      metalness: 0.65,
      roughness: 0.16,
      envMapIntensity: 1.8,
      transparent: true,
      opacity: 1,
    });

    this.baseMaterials.push(
      this.silverMaterial,
      this.darkChromeMaterial,
      this.glassCoreMaterial,
      this.meridianMaterial,
      this.satelliteMaterial
    );

    const lowSpec = this.isSoftwareGl || this.width < 768;
    const radialSegs = lowSpec ? 22 : 36;
    const tubularSegs = lowSpec ? 84 : 140;

    // 1. Primary sculpted harmonic brushed-silver outer ring
    const outerGeo = buildHarmonicRingGeometry(1.42, 0.115, radialSegs, tubularSegs, 3, 0.065);
    const outerMesh = new THREE.Mesh(outerGeo, this.silverMaterial);
    outerMesh.rotation.set(0.32, 0.18, -0.21);
    this.outerRingGroup.add(outerMesh);
    this.geometries.push(outerGeo);

    // 2. Interlocking smoked dark-chrome cantilever inner ring
    const innerGeo = buildHarmonicRingGeometry(1.04, 0.082, radialSegs, tubularSegs, 2, 0.055);
    const innerMesh = new THREE.Mesh(innerGeo, this.darkChromeMaterial);
    innerMesh.rotation.set(-0.56, 0.68, 0.42);
    this.innerRingGroup.add(innerMesh);
    this.geometries.push(innerGeo);

    // 3. Central high-detail liquid-obsidian chrome prism + fine platinum datum cage
    const prismGeo = buildLiquidPrismCore(0.54, lowSpec ? 4 : 5);
    const prismMesh = new THREE.Mesh(prismGeo, this.glassCoreMaterial);
    const cageGeo = new THREE.IcosahedronGeometry(0.72, 1);
    const cageEdges = new THREE.EdgesGeometry(cageGeo);
    cageGeo.dispose();
    const cageMesh = new THREE.LineSegments(cageEdges, this.meridianMaterial);
    cageMesh.rotation.set(0.4, -0.5, -0.21);
    this.coreGroup.add(prismMesh, cageMesh);
    this.geometries.push(prismGeo, cageEdges);

    // 4. Precision hairline orbital meridians
    const m1Geo = buildMeridianRing(1.76, lowSpec ? 64 : 112);
    const m1 = new THREE.LineLoop(m1Geo, this.meridianMaterial);
    m1.rotation.set(0.92, -0.28, -0.21);
    const m2Geo = buildMeridianRing(1.26, lowSpec ? 64 : 96);
    const m2 = new THREE.LineLoop(m2Geo, this.meridianMaterial);
    m2.rotation.set(-0.48, 0.85, 0.35);
    this.meridianGroup.add(m1, m2);
    this.geometries.push(m1Geo, m2Geo);

    // 5. Instanced Field Signal Satellites orbiting precision axes
    const satGeo = new THREE.OctahedronGeometry(0.052, 0);
    this.geometries.push(satGeo);
    const satCount = 6;
    this.satelliteMesh = new THREE.InstancedMesh(satGeo, this.satelliteMaterial, satCount);
    const dummy = new THREE.Object3D();
    const satPalette =
      this.theme === 'day' ? SATELLITE_PALETTE_DAY : SATELLITE_PALETTE_NIGHT;
    const satColor = new THREE.Color();
    for (let i = 0; i < satCount; i++) {
      const a = (i / satCount) * Math.PI * 2;
      const r = i % 2 === 0 ? 1.76 : 1.26;
      const tilt = i % 2 === 0 ? 0.92 : -0.48;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r * Math.cos(tilt);
      const pz = Math.sin(a) * r * Math.sin(tilt);
      dummy.position.set(px, py, pz);
      dummy.rotation.set(a, a * 0.7, -0.21);
      dummy.scale.setScalar(i % 2 === 0 ? 1 : 0.78);
      dummy.updateMatrix();
      this.satelliteMesh.setMatrixAt(i, dummy.matrix);
      this.satelliteMesh.setColorAt(i, satColor.setHex(satPalette[i]));
    }
    this.satelliteMesh.instanceMatrix.needsUpdate = true;
    if (this.satelliteMesh.instanceColor) {
      this.satelliteMesh.instanceColor.needsUpdate = true;
    }
    this.meridianGroup.add(this.satelliteMesh);

    this.rootGroup.add(
      this.outerRingGroup,
      this.innerRingGroup,
      this.coreGroup,
      this.meridianGroup
    );
    this.scene.add(this.rootGroup);

    const initialPose = samplePoseForRoute(this.pathname, 0, this.width >= 1024);
    this.currentPose = { ...initialPose };
    this.targetPose = { ...initialPose };
    this.applyPoseToScene(0);

    this.bindCanvasEvents();
    this.resize();
    options.onReady?.();
  }

  static create(options: DfSculptureSceneOptions): DfSculptureScene | null {
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      options.onUnavailable?.();
      return null;
    }

    const gl = renderer.getContext();
    if (!gl) {
      renderer.dispose();
      options.onUnavailable?.();
      return null;
    }

    const dom = renderer.domElement;
    dom.style.display = 'block';
    dom.style.width = '100%';
    dom.style.height = '100%';
    dom.style.pointerEvents = 'none';
    dom.setAttribute('aria-hidden', 'true');
    options.container.appendChild(dom);

    return new DfSculptureScene(options, renderer);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.isContextLost = true;
    this.onUnavailable?.();
  };

  private handleContextRestored = () => {
    this.isContextLost = false;
    this.needsStaticDraw = true;
  };

  private bindCanvasEvents(): void {
    const canvas = this.renderer.domElement;
    canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);
  }

  setTheme(theme: DfTheme): void {
    if (this.theme === theme) return;
    this.theme = theme;
    const rig = getThemeLightingRig(theme);
    this.scene.environment =
      theme === 'day' ? this.dayEnvTarget.texture : this.nightEnvTarget.texture;
    this.keyLight.color.setHex(rig.keyColor);
    this.keyLight.intensity = rig.keyIntensity;
    this.fillLight.color.setHex(rig.fillColor);
    this.fillLight.intensity = rig.fillIntensity;
    this.rimLight.color.setHex(rig.rimColor);
    this.rimLight.intensity = rig.rimIntensity;
    this.hemiLight.color.setHex(rig.hemiSky);
    this.hemiLight.groundColor.setHex(rig.hemiGround);
    this.hemiLight.intensity = rig.hemiIntensity;
    this.renderer.toneMappingExposure = rig.exposure;
    this.silverMaterial.color.setHex(rig.silverTint);
    this.darkChromeMaterial.color.setHex(rig.darkChromeTint);
    this.glassCoreMaterial.color.setHex(theme === 'day' ? 0x10131a : 0x141624);
    this.meridianMaterial.color.setHex(theme === 'day' ? 0x892ce0 : 0xb34fff);

    const satPalette =
      theme === 'day' ? SATELLITE_PALETTE_DAY : SATELLITE_PALETTE_NIGHT;
    const satColor = new THREE.Color();
    for (let i = 0; i < satPalette.length; i++) {
      this.satelliteMesh.setColorAt(i, satColor.setHex(satPalette[i]));
    }
    if (this.satelliteMesh.instanceColor) {
      this.satelliteMesh.instanceColor.needsUpdate = true;
    }

    this.needsStaticDraw = true;
  }

  setRoute(pathname: string, scrollProgress = 0): void {
    this.pathname = pathname;
    this.scrollProgress = scrollProgress;
    this.targetPose = samplePoseForRoute(pathname, scrollProgress, this.width >= 1024);
    this.needsStaticDraw = true;
  }

  setScrollProgress(progress: number): void {
    this.scrollProgress = Math.max(0, Math.min(1, progress));
    this.targetPose = samplePoseForRoute(this.pathname, this.scrollProgress, this.width >= 1024);
    this.needsStaticDraw = true;
  }

  setPointer(normX: number, normY: number): void {
    this.targetPointerX = Math.max(-1, Math.min(1, normX));
    this.targetPointerY = Math.max(-1, Math.min(1, normY));
  }

  setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (!paused) {
      this.needsStaticDraw = true;
    }
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    this.needsStaticDraw = true;
  }

  resize(): void {
    if (this.isDisposed) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.width = w;
    this.height = h;

    const isMobile = w < 768;
    const dpr = this.isSoftwareGl
      ? 1
      : Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

    this.camera.aspect = w / h;
    // Widen FOV gently on portrait viewports so wide horizontal rings never clip horizontally
    this.camera.fov = w < 640 ? 44 : w < 1024 ? 40 : 36;
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);

    this.targetPose = samplePoseForRoute(this.pathname, this.scrollProgress, w >= 1024);
    this.needsStaticDraw = true;
  }

  private applyPoseToScene(elapsedSec: number): void {
    const p = this.currentPose;
    const rig = getThemeLightingRig(this.theme);

    const idleBreathY = this.reducedMotion ? 0 : Math.sin(elapsedSec * 0.72) * 0.055;
    const pointerOffsetX = this.reducedMotion ? 0 : this.pointerX * 0.16;
    const pointerOffsetY = this.reducedMotion ? 0 : this.pointerY * 0.12;

    this.rootGroup.position.set(p.x, p.y + idleBreathY, p.z);
    this.rootGroup.rotation.set(
      p.rotX + pointerOffsetY * 0.65,
      p.rotY + pointerOffsetX * 0.85,
      p.rotZ
    );
    this.rootGroup.scale.setScalar(p.scale);

    // Articulated sub-group counter-rotation & editorial "exploded" spread along scroll acts
    const ringSpin = this.reducedMotion ? 0 : elapsedSec * 0.18;
    this.outerRingGroup.rotation.y = ringSpin;
    this.outerRingGroup.position.set(-p.spread * 0.18, p.spread * 0.06, p.spread * 0.16);

    this.innerRingGroup.rotation.x = -ringSpin * 1.25;
    this.innerRingGroup.rotation.z = ringSpin * 0.45;
    this.innerRingGroup.position.set(p.spread * 0.2, -p.spread * 0.08, -p.spread * 0.12);

    this.coreGroup.rotation.y = -ringSpin * 0.7;
    this.coreGroup.rotation.x = this.reducedMotion ? 0 : Math.sin(elapsedSec * 0.45) * 0.14;

    this.meridianGroup.rotation.z = ringSpin * 0.32;
    this.meridianGroup.scale.setScalar(1 + p.spread * 0.14);

    // Smooth opacity modulation per section waypoint
    const alpha = Math.max(0, Math.min(1, p.opacity));
    this.silverMaterial.opacity = alpha;
    this.darkChromeMaterial.opacity = alpha;
    this.glassCoreMaterial.opacity = alpha;
    this.satelliteMaterial.opacity = alpha;
    this.meridianMaterial.opacity = rig.wireOpacity * alpha;
  }

  private isHiddenCleared = false;
  private lastSoftwareRenderMs = 0;

  /**
   * Advances simulation and renders a frame. Designed to be called once per tick
   * from a single shared coordinator (gsap.ticker).
   */
  tick(elapsedSec: number, dtSec: number): void {
    if (this.isDisposed || this.isPaused || this.isContextLost) return;

    if (this.reducedMotion) {
      if (!this.needsStaticDraw) return;
      this.currentPose = { ...this.targetPose };
      this.pointerX = 0;
      this.pointerY = 0;
      if (this.currentPose.opacity <= 0.008) {
        if (!this.isHiddenCleared) {
          this.renderer.clear();
          this.renderer.domElement.style.visibility = 'hidden';
          this.isHiddenCleared = true;
        }
        this.needsStaticDraw = false;
        return;
      }
      if (this.isHiddenCleared) {
        this.renderer.domElement.style.visibility = 'visible';
        this.isHiddenCleared = false;
      }
      this.applyPoseToScene(0);
      this.renderer.render(this.scene, this.camera);
      this.needsStaticDraw = false;
      return;
    }

    const damp = 1 - Math.exp(-Math.min(0.08, Math.max(0.008, dtSec)) * 7.2);
    const opacityDamp = 1 - Math.exp(-Math.min(0.25, Math.max(0.01, dtSec)) * 12);
    const c = this.currentPose;
    const t = this.targetPose;

    c.x += (t.x - c.x) * damp;
    c.y += (t.y - c.y) * damp;
    c.z += (t.z - c.z) * damp;
    c.rotX += (t.rotX - c.rotX) * damp;
    c.rotY += (t.rotY - c.rotY) * damp;
    c.rotZ += (t.rotZ - c.rotZ) * damp;
    c.scale += (t.scale - c.scale) * damp;
    c.opacity += (t.opacity - c.opacity) * opacityDamp;
    c.spread += (t.spread - c.spread) * damp;

    if (t.opacity <= 0.008 && c.opacity <= 0.025) {
      c.opacity = 0;
    }

    this.pointerX += (this.targetPointerX - this.pointerX) * damp;
    this.pointerY += (this.targetPointerY - this.pointerY) * damp;

    if (c.opacity <= 0.008 && t.opacity <= 0.008) {
      if (!this.isHiddenCleared) {
        this.renderer.clear();
        this.renderer.domElement.style.visibility = 'hidden';
        this.renderer.domElement.style.opacity = '0';
        this.isHiddenCleared = true;
      }
      return;
    }

    if (this.isHiddenCleared) {
      this.renderer.domElement.style.visibility = 'visible';
      this.renderer.domElement.style.opacity = '1';
      this.isHiddenCleared = false;
    }

    if (this.isSoftwareGl) {
      const now = performance.now();
      if (!this.needsStaticDraw && now - this.lastSoftwareRenderMs < 75) {
        return;
      }
      this.lastSoftwareRenderMs = now;
    }
    this.needsStaticDraw = false;

    this.applyPoseToScene(elapsedSec);
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    for (const geo of this.geometries) {
      geo.dispose();
    }
    this.geometries.length = 0;

    for (const mat of this.baseMaterials) {
      mat.dispose();
    }
    this.baseMaterials.length = 0;

    this.satelliteMesh.dispose();
    this.dayEnvTarget.dispose();
    this.nightEnvTarget.dispose();
    this.scene.clear();

    this.renderer.dispose();
    if (canvas.parentElement) {
      canvas.parentElement.removeChild(canvas);
    }
  }
}
