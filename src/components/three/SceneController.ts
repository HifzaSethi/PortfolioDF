import * as THREE from 'three';
import { BRAND_DOT } from '../../config/brand';
import { HERO_STAGE_POSES, MOTION_CONFIG } from '../../config/motion';
import type { DfTheme } from '../../hooks/useTheme';
import { detectSoftwareGl } from '../brand/dfMark3D';
import {
  applyThemeToMaterials,
  computeClampedDpr,
  createDfStudioMaterials,
  tweenMaterialsTowardTheme,
  type DfStudioMaterialSet,
} from './dfMaterials';
import { buildDfSculpture, type DfSculptureRig } from './dfSculpture';
import { createDfStudioLighting, type DfStudioLightingRig } from './dfStudioLighting';

export interface SceneControllerOptions {
  theme: DfTheme;
  isRtl: boolean;
  pathname: string;
  reducedMotion: boolean;
  onContextLost?: () => void;
}

interface MetaballLobe {
  cx: number;
  cy: number;
  cz: number;
  r: number;
}

interface BlobSpec {
  id: string;
  basePos: [number, number, number];
  scale: number;
  rotSpeed: [number, number, number];
  initialRot: [number, number, number];
  floatAmp: [number, number, number];
  floatFreq: number;
  phase: number;
  parallaxFactor: number;
  lobes: MetaballLobe[];
  smoothK: number;
}

const BLOB_SPECS: BlobSpec[] = [
  {
    id: 'tri-ul',
    basePos: [-5.1, 2.32, 0.55],
    scale: 0.36,
    rotSpeed: [0.11, 0.15, -0.08],
    initialRot: [0.4, -0.5, 0.35],
    floatAmp: [0.07, 0.09, 0.05],
    floatFreq: 0.42,
    phase: 0.2,
    parallaxFactor: 0.38,
    smoothK: 0.46,
    lobes: [
      { cx: 0.0, cy: 0.0, cz: 0.0, r: 0.45 },
      { cx: -0.34, cy: 0.28, cz: 0.08, r: 0.35 },
      { cx: 0.36, cy: -0.18, cz: -0.06, r: 0.32 },
    ],
  },
  {
    id: 's-lr',
    basePos: [5.15, -2.18, 1.05],
    scale: 0.38,
    rotSpeed: [-0.1, -0.14, -0.09],
    initialRot: [0.2, -0.8, 0.55],
    floatAmp: [0.08, 0.1, 0.05],
    floatFreq: 0.38,
    phase: 3.9,
    parallaxFactor: 0.44,
    smoothK: 0.45,
    lobes: [
      { cx: 0.0, cy: 0.0, cz: 0.0, r: 0.4 },
      { cx: -0.26, cy: 0.34, cz: -0.08, r: 0.32 },
      { cx: 0.28, cy: -0.32, cz: 0.08, r: 0.33 },
    ],
  },
  {
    id: 'crest-ur',
    basePos: [4.85, 2.42, -1.65],
    scale: 0.28,
    rotSpeed: [0.09, -0.12, 0.07],
    initialRot: [-0.35, 0.65, -0.22],
    floatAmp: [0.06, 0.08, 0.05],
    floatFreq: 0.34,
    phase: 2.1,
    parallaxFactor: 0.28,
    smoothK: 0.44,
    lobes: [
      { cx: 0.0, cy: 0.0, cz: 0.0, r: 0.42 },
      { cx: 0.3, cy: 0.22, cz: 0.1, r: 0.3 },
      { cx: -0.28, cy: -0.2, cz: -0.12, r: 0.28 },
    ],
  },
];

function smoothMin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function evalMetaballSdf(
  x: number,
  y: number,
  z: number,
  lobes: MetaballLobe[],
  k: number
): number {
  let d = Math.hypot(x - lobes[0].cx, y - lobes[0].cy, z - lobes[0].cz) - lobes[0].r;
  for (let i = 1; i < lobes.length; i++) {
    const l = lobes[i];
    const dl = Math.hypot(x - l.cx, y - l.cy, z - l.cz) - l.r;
    d = smoothMin(d, dl, k);
  }
  return d;
}

function buildSmoothMetaballGeometry(
  lobes: MetaballLobe[],
  smoothK: number,
  detail = 4
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const eps = 0.0025;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const len = Math.hypot(vx, vy, vz) || 1;
    const dx = vx / len;
    const dy = vy / len;
    const dz = vz / len;

    let lo = 0.05;
    let hi = 2.4;
    let prevT = hi;
    let prevF = evalMetaballSdf(dx * prevT, dy * prevT, dz * prevT, lobes, smoothK);

    for (let s = 1; s <= 24; s++) {
      const t = hi - (s / 24) * (hi - lo);
      const f = evalMetaballSdf(dx * t, dy * t, dz * t, lobes, smoothK);
      if (prevF >= 0 && f <= 0) {
        lo = t;
        hi = prevT;
        break;
      }
      prevT = t;
      prevF = f;
    }

    for (let b = 0; b < 16; b++) {
      const mid = 0.5 * (lo + hi);
      const fMid = evalMetaballSdf(dx * mid, dy * mid, dz * mid, lobes, smoothK);
      if (fMid <= 0) lo = mid;
      else hi = mid;
    }

    const r = 0.5 * (lo + hi);
    const px = dx * r;
    const py = dy * r;
    const pz = dz * r;
    pos.setXYZ(i, px, py, pz);

    const gx =
      evalMetaballSdf(px + eps, py, pz, lobes, smoothK) -
      evalMetaballSdf(px - eps, py, pz, lobes, smoothK);
    const gy =
      evalMetaballSdf(px, py + eps, pz, lobes, smoothK) -
      evalMetaballSdf(px, py - eps, pz, lobes, smoothK);
    const gz =
      evalMetaballSdf(px, py, pz + eps, lobes, smoothK) -
      evalMetaballSdf(px, py, pz - eps, lobes, smoothK);
    const gLen = Math.hypot(gx, gy, gz) || 1;
    norm.setXYZ(i, gx / gLen, gy / gLen, gz / gLen);
  }

  pos.needsUpdate = true;
  norm.needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}

function buildFluidRibbonGeometry(
  points: THREE.Vector3[],
  tubularSegments: number,
  radius: number,
  radialSegments: number
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.55);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const centerTmp = new THREE.Vector3();
  const vertTmp = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    const u = THREE.MathUtils.clamp(uv.getX(i), 0, 1);
    const vAngle = uv.getY(i) * Math.PI * 2;
    curve.getPointAt(u, centerTmp);
    vertTmp.fromBufferAttribute(pos, i).sub(centerTmp);

    const endTaper = Math.sin(u * Math.PI);
    const swell = 0.62 + 0.52 * Math.pow(endTaper, 0.7) * (1 + 0.34 * Math.sin(u * 15.0));
    const oval = 1 + 0.18 * Math.cos(vAngle * 2.0 + u * 6.0);
    vertTmp.multiplyScalar(swell * oval);
    pos.setXYZ(i, centerTmp.x + vertTmp.x, centerTmp.y + vertTmp.y, centerTmp.z + vertTmp.z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

interface QuicksilverUniforms {
  uTime: { value: number };
  uThemeMix: { value: number };
  uCobalt: { value: THREE.Color };
  uViolet: { value: THREE.Color };
  uMagenta: { value: THREE.Color };
}

function attachQuicksilverIridescenceShader(
  material: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial,
  uniforms: QuicksilverUniforms,
  waveAmplitude: number
): void {
  material.customProgramCacheKey = () => `df-global-quicksilver-${waveAmplitude.toFixed(2)}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uThemeMix = uniforms.uThemeMix;
    shader.uniforms.uCobalt = uniforms.uCobalt;
    shader.uniforms.uViolet = uniforms.uViolet;
    shader.uniforms.uMagenta = uniforms.uMagenta;

    shader.vertexShader =
      `uniform float uTime;\nvarying vec3 vQsWorldPos;\nvarying vec3 vQsViewNormal;\nvarying vec3 vQsViewPos;\n` +
      shader.vertexShader;

    if (waveAmplitude > 0) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `
        #include <beginnormal_vertex>
        float qsSlopeX = cos(position.x * 1.15 + uTime * 0.7) * 0.126;
        float qsSlopeZ = -sin(position.z * 1.5 - uTime * 0.55) * 0.09;
        objectNormal = normalize(objectNormal + vec3(-qsSlopeX, 0.0, -qsSlopeZ) * ${waveAmplitude.toFixed(3)});
        `
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float qsWave = sin(transformed.x * 1.15 + uTime * 0.7) * 0.11 + cos(transformed.z * 1.5 - uTime * 0.55) * 0.06;
        transformed.y += qsWave * ${waveAmplitude.toFixed(3)};
        `
      );
    }

    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      #include <project_vertex>
      vQsWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vQsViewNormal = normalize(normalMatrix * objectNormal);
      vQsViewPos = mvPosition.xyz;
      `
    );

    shader.fragmentShader =
      `
      uniform float uTime;
      uniform float uThemeMix;
      uniform vec3 uCobalt;
      uniform vec3 uViolet;
      uniform vec3 uMagenta;
      varying vec3 vQsWorldPos;
      varying vec3 vQsViewNormal;
      varying vec3 vQsViewPos;
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 qsN = normalize(vQsViewNormal);
      vec3 qsV = normalize(-vQsViewPos);
      float qsNdotV = clamp(abs(dot(qsN, qsV)), 0.0, 1.0);
      float qsFresnel = pow(1.0 - qsNdotV, 2.35);

      float qsPhase = dot(qsN.xy, vec2(0.75, 0.65)) * 1.45 + vQsWorldPos.x * 0.22 + uTime * 0.18;
      float qsBand = 0.5 + 0.5 * sin(qsPhase * 2.1);
      float qsPinkRim = smoothstep(0.66, 0.98, 0.5 + 0.5 * cos(qsPhase * 1.65 - 0.8));

      vec3 qsFilm = mix(uCobalt, uViolet, qsBand);
      qsFilm = mix(qsFilm, uMagenta, qsPinkRim * 0.58);

      // High-contrast obsidian rim in Day mode + dramatic chrome sheen in Night mode
      float qsRimStrength = mix(1.22, 0.52, uThemeMix);
      float qsCoreGlow = pow(1.0 - qsNdotV, 4.0) * mix(0.55, 0.22, uThemeMix);
      outgoingLight += qsFilm * (qsFresnel * qsRimStrength + qsCoreGlow);
      #include <opaque_fragment>
      `
    );
  };
}

/** 2nd-order damped spring in 3D for smooth, weighty cursor repulsion & inertia */
class SpringVec3 {
  readonly pos = new THREE.Vector3();
  readonly vel = new THREE.Vector3();
  readonly target = new THREE.Vector3();

  constructor(
    public stiffness: number = MOTION_CONFIG.three.pointerSpring.stiffness,
    public damping: number = MOTION_CONFIG.three.pointerSpring.damping
  ) {}

  step(dt: number): void {
    const k = this.stiffness;
    const c = this.damping;

    const ax = -k * (this.pos.x - this.target.x) - c * this.vel.x;
    const ay = -k * (this.pos.y - this.target.y) - c * this.vel.y;
    const az = -k * (this.pos.z - this.target.z) - c * this.vel.z;

    this.vel.x += ax * dt;
    this.vel.y += ay * dt;
    this.vel.z += az * dt;

    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
    this.pos.z += this.vel.z * dt;
  }

  reset(): void {
    this.pos.set(0, 0, 0);
    this.vel.set(0, 0, 0);
    this.target.set(0, 0, 0);
  }
}

interface BlobEntry {
  mesh: THREE.Mesh;
  spec: BlobSpec;
  spring: SpringVec3;
}

interface ChoreographyState {
  anchorWeightHero: number;
  anchorWeightDot: number;
  sculptureScale: number;
  sculptureFlankX: number;
  sculptureOffsetY: number;
  sculptureZ: number;
  yawOffset: number;
  pitchOffset: number;
  rollOffset: number;
  dotSeparation: number;
  dotSnapProgress: number;
  ringScale: number;
  cameraZDelta: number;
  cameraYDelta: number;
  ribbonShiftY: number;
}

export class SceneController {
  private readonly host: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly materials: DfStudioMaterialSet;
  private readonly sculpture: DfSculptureRig;
  private readonly lighting: DfStudioLightingRig;
  private readonly isSoftwareGl: boolean;

  private readonly blobMaterial: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial;
  private readonly ribbonMaterial: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial;
  private readonly blobEntries: BlobEntry[] = [];
  private ribbonMesh: THREE.Mesh;
  private ribbonGeo: THREE.BufferGeometry;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly sharedUniforms: QuicksilverUniforms;
  private readonly worldGroup = new THREE.Group();

  private theme: DfTheme;
  private appliedTheme: DfTheme;
  private themeTweenRemaining = 0;
  private isRtl: boolean;
  private pathname: string;
  private reducedMotion: boolean;
  private onContextLost?: () => void;

  private disposed = false;
  private contextLost = false;
  private frameId = 0;
  private resizeRaf = 0;
  private renderBusy = false;
  private renderDirty = false;
  private lastFrameMs = performance.now();
  private elapsed = 0;
  private choreoEpoch = 0;
  private slowFrameCount = 0;
  private perfDowngraded = false;

  private readonly baseCamZ = 9.8;
  private pointerTargetX = 0;
  private pointerTargetY = 0;
  private pointerX = 0;
  private pointerY = 0;
  private scrollProgress = 0;
  private scrollDamped = 0;
  private heroPoseIndex: number | null = null;
  private ecosystemFocusRatio = 0;

  private readonly sculptureSpring = new SpringVec3(120, 18);
  private readonly choreo: ChoreographyState = {
    anchorWeightHero: 1,
    anchorWeightDot: 0,
    sculptureScale: 0.88,
    sculptureFlankX: 2.35,
    sculptureOffsetY: 0.15,
    sculptureZ: 0.2,
    yawOffset: -0.22,
    pitchOffset: 0.08,
    rollOffset: 0,
    dotSeparation: 0,
    dotSnapProgress: 1,
    ringScale: 1,
    cameraZDelta: 0,
    cameraYDelta: 0,
    ribbonShiftY: 0,
  };

  private anchorElements = new Map<string, HTMLElement>();
  private heroAnchorWorld = new THREE.Vector3(2.35, 0.15, 0.2);
  private dotAnchorWorld = new THREE.Vector3(-2.1, 0, 0.2);
  private hasHeroAnchor = false;
  private hasDotAnchor = false;

  private scrollCtx: { revert: () => void } | null = null;
  private scrollMountTimer = 0;
  private resizeObserver: ResizeObserver;

  // Scratch vectors & colors (zero per-frame heap allocations)
  private readonly _proj = new THREE.Vector3();
  private readonly _tmpColor = new THREE.Color();
  private readonly _targetSculpturePos = new THREE.Vector3();
  private readonly _tmpHemiSky = new THREE.Color();

  constructor(host: HTMLElement, options: SceneControllerOptions) {
    this.host = host;
    this.theme = options.theme;
    this.appliedTheme = options.theme;
    this.isRtl = options.isRtl;
    this.pathname = options.pathname;
    this.reducedMotion = options.reducedMotion;
    this.onContextLost = options.onContextLost;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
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

    const initialW = Math.max(host.clientWidth, 320);
    const initialH = Math.max(host.clientHeight, 320);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = this.theme === 'day' ? 1.04 : 1.18;
    renderer.setPixelRatio(computeClampedDpr(this.isSoftwareGl, initialW));
    renderer.setSize(initialW, initialH, false);
    if (!this.isSoftwareGl) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.pointerEvents = 'none';
    host.appendChild(renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, initialW / initialH, 0.1, 60);
    this.camera.position.set(0, 0.08, this.baseCamZ);
    this.camera.lookAt(0, 0, 0);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.materials = createDfStudioMaterials(this.theme, this.isSoftwareGl, maxAnisotropy);
    this.sculpture = buildDfSculpture(this.materials, 'emblem');

    // Hide grounded cylinder plinth meshes on the full-viewport global scene so silhouettes float crisply over sections
    for (const child of this.sculpture.root.children) {
      if (child !== this.sculpture.emblemGroup) {
        child.visible = false;
      }
    }
    this.sculpture.emblemGroup.position.set(0, 0, 0);
    this.scene.add(this.sculpture.root);

    this.lighting = createDfStudioLighting(
      this.scene,
      renderer,
      this.theme,
      this.isSoftwareGl,
      this.sculpture.dotCenterLocal
    );

    const isDayInit = this.theme === 'day';
    this.sharedUniforms = {
      uTime: { value: 0 },
      uThemeMix: { value: isDayInit ? 1 : 0 },
      uCobalt: { value: new THREE.Color('#7C8296') },
      uViolet: { value: new THREE.Color('#C4C7D4') },
      uMagenta: { value: new THREE.Color(BRAND_DOT) },
    };

    const createChromeMaterial = (waveAmp: number) => {
      const mat = this.isSoftwareGl
        ? new THREE.MeshStandardMaterial({
            color: new THREE.Color(isDayInit ? '#222532' : '#161822'),
            metalness: 0.92,
            roughness: 0.14,
            envMapIntensity: isDayInit ? 1.45 : 2.15,
          })
        : new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(isDayInit ? '#1D202C' : '#12141E'),
            metalness: 0.96,
            roughness: 0.1,
            clearcoat: 1.0,
            clearcoatRoughness: 0.04,
            iridescence: 0.36,
            iridescenceIOR: 1.44,
            iridescenceThicknessRange: [180, 420],
            reflectivity: 1.0,
            envMapIntensity: isDayInit ? 1.55 : 2.25,
          });
      attachQuicksilverIridescenceShader(mat, this.sharedUniforms, waveAmp);
      return mat;
    };

    this.blobMaterial = createChromeMaterial(0);
    this.ribbonMaterial = createChromeMaterial(1.0);
    this.scene.add(this.worldGroup);

    const blobDetail = this.isSoftwareGl ? 2 : 3;
    for (const spec of BLOB_SPECS) {
      const geo = buildSmoothMetaballGeometry(spec.lobes, spec.smoothK, blobDetail);
      this.geometries.push(geo);
      const mesh = new THREE.Mesh(geo, this.blobMaterial);
      mesh.scale.setScalar(spec.scale);
      mesh.rotation.set(...spec.initialRot);
      this.worldGroup.add(mesh);
      this.blobEntries.push({
        mesh,
        spec,
        spring: new SpringVec3(),
      });
    }

    const dir = this.isRtl ? -1 : 1;
    this.ribbonGeo = this.buildRibbonForDirection(dir);
    this.geometries.push(this.ribbonGeo);
    this.ribbonMesh = new THREE.Mesh(this.ribbonGeo, this.ribbonMaterial);
    this.worldGroup.add(this.ribbonMesh);

    if (!this.isSoftwareGl) {
      renderer.compile(this.scene, this.camera);
    }

    this.layoutBlobs(initialW / initialH);
    this.bindEvents();

    this.resizeObserver = new ResizeObserver(() => {
      if (this.resizeRaf) window.cancelAnimationFrame(this.resizeRaf);
      this.resizeRaf = window.requestAnimationFrame(() => {
        this.resizeRaf = 0;
        this.handleResize();
      });
    });
    this.resizeObserver.observe(host);

    this.refreshAnchors();
    this.applyRouteChoreography();
    this.applyPose(0, true);
    this.drawScene();

    if (!this.reducedMotion) {
      this.scheduleNext();
    }
  }

  private buildRibbonForDirection(dir: number): THREE.BufferGeometry {
    const points = [
      new THREE.Vector3(-0.6 * dir, -2.6, -3.6),
      new THREE.Vector3(1.5 * dir, -1.65, -2.85),
      new THREE.Vector3(3.6 * dir, -0.5, -2.4),
      new THREE.Vector3(5.6 * dir, 0.4, -2.8),
      new THREE.Vector3(7.2 * dir, -0.35, -3.4),
    ];
    return buildFluidRibbonGeometry(points, 108, 0.18, 20);
  }

  private layoutBlobs(aspect: number): void {
    const dir = this.isRtl ? -1 : 1;
    const spreadX = THREE.MathUtils.clamp(aspect / 1.55, 0.62, 1.08);
    const compactScale = aspect < 0.85 ? 0.78 : 1.0;

    for (const entry of this.blobEntries) {
      const [bx, by, bz] = entry.spec.basePos;
      entry.mesh.position.set(bx * spreadX * dir, by, bz);
      entry.mesh.scale.setScalar(entry.spec.scale * compactScale);
    }
    this.ribbonMesh.scale.y = aspect < 0.9 ? 0.76 : 1.0;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(this.host.clientWidth, 320);
    const h = Math.max(this.host.clientHeight, 320);
    const aspect = Math.max(0.5, w / h);

    this.renderer.setPixelRatio(
      this.perfDowngraded ? 1 : computeClampedDpr(this.isSoftwareGl, w)
    );
    this.renderer.setSize(w, h, false);

    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.layoutBlobs(aspect);
    this.refreshAnchors();

    if (this.reducedMotion) {
      this.requestRender();
    }
  }

  private projectElementToWorld(el: HTMLElement, targetZ: number, out: THREE.Vector3): boolean {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;

    const ndcX = (cx / vw) * 2 - 1;
    const ndcY = -((cy / vh) * 2 - 1);

    const dist = Math.max(1, this.camera.position.z - targetZ);
    const vHeight = 2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) * dist;
    const vWidth = vHeight * (this.camera.aspect || 1);

    out.set(ndcX * vWidth * 0.5, ndcY * vHeight * 0.5, targetZ);
    return true;
  }

  private refreshAnchors(): void {
    this.anchorElements.clear();
    const nodes = document.querySelectorAll<HTMLElement>('[data-scene-anchor]');
    for (const el of nodes) {
      const key = el.getAttribute('data-scene-anchor');
      if (key) {
        this.anchorElements.set(key, el);
      }
    }
    this.updateAnchorWorldCoordinates();
  }

  private updateAnchorWorldCoordinates(): void {
    const heroEl = this.anchorElements.get('hero');
    this.hasHeroAnchor = heroEl
      ? this.projectElementToWorld(heroEl, 0.2, this.heroAnchorWorld)
      : false;

    const dotEl = this.anchorElements.get('the-dot');
    this.hasDotAnchor = dotEl
      ? this.projectElementToWorld(dotEl, 0.2, this.dotAnchorWorld)
      : false;
  }

  private onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch' || this.reducedMotion) return;
    this.pointerTargetX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    this.pointerTargetY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
  };

  private onScroll = (): void => {
    this.updateAnchorWorldCoordinates();
    if (this.reducedMotion) return;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    this.scrollProgress = THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1);
  };

  private onVisibilityChange = (): void => {
    if (!document.hidden && !this.reducedMotion && !this.frameId && !this.disposed) {
      this.lastFrameMs = performance.now();
      this.scheduleNext();
    }
  };

  private onScenePoseEvent = (e: Event): void => {
    const detail = (e as CustomEvent<{ poseIndex?: number | null }>).detail;
    this.heroPoseIndex = typeof detail?.poseIndex === 'number' ? detail.poseIndex : null;
    if (this.reducedMotion) this.requestRender();
  };

  private onIntelStageEvent = (e: Event): void => {
    const detail = (e as CustomEvent<{ index?: number }>).detail;
    if (typeof detail?.index === 'number') {
      this.heroPoseIndex = detail.index;
      if (this.reducedMotion) this.requestRender();
    }
  };

  private onEcoNodeEvent = (e: Event): void => {
    const detail = (e as CustomEvent<{ index?: number; total?: number }>).detail;
    if (typeof detail?.index === 'number') {
      const total = Math.max(2, detail.total ?? 10);
      this.ecosystemFocusRatio = THREE.MathUtils.clamp(detail.index / (total - 1), 0, 1);
      if (this.reducedMotion) this.requestRender();
    }
  };

  private onWebGlContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.onContextLost?.();
  };

  private bindEvents(): void {
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('scroll', this.onScroll, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('df:scene-pose', this.onScenePoseEvent);
    window.addEventListener('df:select-intelligence-stage', this.onIntelStageEvent);
    window.addEventListener('df:select-ecosystem-node', this.onEcoNodeEvent);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onWebGlContextLost);
    this.onScroll();
  }

  public setTheme(nextTheme: DfTheme): void {
    if (this.theme === nextTheme) return;
    this.theme = nextTheme;
    if (this.reducedMotion) {
      this.snapTheme(nextTheme);
      this.appliedTheme = nextTheme;
      this.themeTweenRemaining = 0;
      this.requestRender();
    } else {
      this.themeTweenRemaining = MOTION_CONFIG.durations.themeTweenMs / 1000;
    }
  }

  private snapTheme(nextTheme: DfTheme): void {
    const day = nextTheme === 'day';
    this.lighting.updateTheme(nextTheme);
    applyThemeToMaterials(this.materials, nextTheme, this.isSoftwareGl);
    this.sharedUniforms.uThemeMix.value = day ? 1 : 0;

    const chromeHex = day ? '#1D202C' : '#12141E';
    this.blobMaterial.color.set(chromeHex);
    this.blobMaterial.envMapIntensity = day ? 1.55 : 2.25;
    this.ribbonMaterial.color.set(chromeHex);
    this.ribbonMaterial.envMapIntensity = day ? 1.45 : 2.15;
    this.renderer.toneMappingExposure = day ? 1.04 : 1.18;
  }

  private tweenTheme(nextTheme: DfTheme, dt: number): void {
    const day = nextTheme === 'day';
    const alpha = 1 - Math.exp(-6.2 * dt);

    this.lighting.tweenTheme(nextTheme, alpha);
    tweenMaterialsTowardTheme(this.materials, nextTheme, this.isSoftwareGl, alpha);
    this.sharedUniforms.uThemeMix.value = THREE.MathUtils.lerp(
      this.sharedUniforms.uThemeMix.value,
      day ? 1 : 0,
      alpha
    );

    this._tmpColor.set(day ? '#1D202C' : '#12141E');
    this.blobMaterial.color.lerp(this._tmpColor, alpha);
    this.blobMaterial.envMapIntensity = THREE.MathUtils.lerp(
      this.blobMaterial.envMapIntensity,
      day ? 1.55 : 2.25,
      alpha
    );
    this.ribbonMaterial.color.lerp(this._tmpColor, alpha);
    this.ribbonMaterial.envMapIntensity = THREE.MathUtils.lerp(
      this.ribbonMaterial.envMapIntensity,
      day ? 1.45 : 2.15,
      alpha
    );
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(
      this.renderer.toneMappingExposure,
      day ? 1.04 : 1.18,
      alpha
    );

    this._tmpHemiSky.setHex(day ? 0xffffff : 0xc8d4ff);
    this.lighting.hemisphereLight.color.lerp(this._tmpHemiSky, alpha);
  }

  public setRtl(nextRtl: boolean): void {
    if (this.isRtl === nextRtl) return;
    this.isRtl = nextRtl;
    const prevGeo = this.ribbonGeo;
    this.ribbonGeo = this.buildRibbonForDirection(nextRtl ? -1 : 1);
    this.geometries.push(this.ribbonGeo);
    this.ribbonMesh.geometry = this.ribbonGeo;
    prevGeo.dispose();

    this.layoutBlobs(this.camera.aspect || 1.5);
    this.refreshAnchors();
    this.applyRouteChoreography();
    this.requestRender();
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
      this.scrollCtx?.revert();
      this.scrollCtx = null;
      this.applyDefaultChoreography();
      this.applyPose(0, true);
      this.drawScene();
    } else {
      this.applyRouteChoreography();
      this.lastFrameMs = performance.now();
      this.scheduleNext();
    }
  }

  public syncRoute(nextPathname: string): void {
    this.pathname = nextPathname;
    if (this.scrollMountTimer) {
      window.clearTimeout(this.scrollMountTimer);
    }
    this.scrollMountTimer = window.setTimeout(() => {
      this.scrollMountTimer = 0;
      if (this.disposed) return;
      this.refreshAnchors();
      this.applyRouteChoreography();
      this.onScroll();
      if (this.reducedMotion) {
        this.applyPose(0, true);
        this.drawScene();
      }
    }, 60);
  }

  private applyDefaultChoreography(): void {
    const dir = this.isRtl ? -1 : 1;
    const cleanPath = this.pathname.replace(/^\/ar(\/|$)/, '/') || '/';
    const isHome = cleanPath === '/';
    const isAbout = cleanPath === '/about';

    this.choreo.anchorWeightHero = isHome ? 1 : 0;
    this.choreo.anchorWeightDot = 0;
    this.choreo.sculptureScale = isHome ? 0.88 : 0.78;
    this.choreo.sculptureFlankX = 2.45 * dir;
    this.choreo.sculptureOffsetY = 0.14;
    this.choreo.sculptureZ = isHome ? 0.2 : -0.35;
    this.choreo.yawOffset = -0.22 * dir;
    this.choreo.pitchOffset = 0.08;
    this.choreo.rollOffset = 0;
    this.choreo.dotSeparation = isAbout ? 0.9 : 0;
    this.choreo.dotSnapProgress = isAbout ? 0 : 1;
    this.choreo.ringScale = 1;
    this.choreo.cameraZDelta = 0;
    this.choreo.cameraYDelta = 0;
    this.choreo.ribbonShiftY = 0;
  }

  private applyRouteChoreography(): void {
    const epoch = ++this.choreoEpoch;
    this.scrollCtx?.revert();
    this.scrollCtx = null;
    this.applyDefaultChoreography();

    if (this.reducedMotion) return;

    const dir = this.isRtl ? -1 : 1;
    const cleanPath = this.pathname.replace(/^\/ar(\/|$)/, '/') || '/';

    void Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([gsapMod, stMod]) => {
      if (this.disposed || epoch !== this.choreoEpoch) return;
      const gsap = gsapMod.default;
      const { ScrollTrigger } = stMod;
      gsap.registerPlugin(ScrollTrigger);

      const mainEl = document.getElementById('main-content');
      if (!mainEl) return;

      this.scrollCtx = gsap.context(() => {
        if (cleanPath === '/') {
          // Unified Lusion-style home journey scrubbing through Hero -> Silo Gap -> Ecosystem -> Intelligence -> Services -> Industries -> Contact
          const siloEl = this.anchorElements.get('silo-gap');
          const ecoEl = this.anchorElements.get('ecosystem');
          const intelEl = this.anchorElements.get('intelligence');
          const servicesEl = this.anchorElements.get('services');
          const industriesEl = this.anchorElements.get('industries');
          const contactEl = this.anchorElements.get('contact');

          if (siloEl) {
            gsap.to(this.choreo, {
              anchorWeightHero: 0,
              sculptureScale: 0.78,
              sculptureFlankX: 3.15 * dir,
              sculptureZ: -0.45,
              yawOffset: -0.45 * dir,
              dotSeparation: 0.65,
              cameraZDelta: -0.45,
              ease: 'none',
              immediateRender: false,
              scrollTrigger: {
                trigger: siloEl,
                start: 'top bottom',
                end: 'center center',
                scrub: MOTION_CONFIG.scrub.default,
              },
            });
          }

          if (ecoEl) {
            gsap.to(this.choreo, {
              sculptureScale: 0.84,
              sculptureFlankX: -3.2 * dir,
              sculptureZ: -0.25,
              yawOffset: 0.34 * dir,
              dotSeparation: 0.0,
              ringScale: 1.18,
              cameraZDelta: -0.2,
              ease: 'none',
              immediateRender: false,
              scrollTrigger: {
                trigger: ecoEl,
                start: 'top bottom',
                end: 'center center',
                scrub: MOTION_CONFIG.scrub.default,
              },
            });
          }

          if (intelEl) {
            gsap.to(this.choreo, {
              sculptureScale: 0.76,
              sculptureFlankX: 3.2 * dir,
              sculptureOffsetY: 0.28,
              sculptureZ: -0.6,
              yawOffset: -0.28 * dir,
              pitchOffset: 0.14,
              ringScale: 1.06,
              cameraZDelta: -0.85,
              ease: 'none',
              immediateRender: false,
              scrollTrigger: {
                trigger: intelEl,
                start: 'top bottom',
                end: 'center center',
                scrub: MOTION_CONFIG.scrub.default,
              },
            });
          }

          if (servicesEl) {
            gsap.to(this.choreo, {
              sculptureScale: 0.74,
              sculptureFlankX: -3.15 * dir,
              sculptureOffsetY: -0.1,
              sculptureZ: -0.5,
              yawOffset: 0.38 * dir,
              pitchOffset: -0.06,
              ringScale: 1.0,
              cameraZDelta: -0.35,
              ease: 'none',
              immediateRender: false,
              scrollTrigger: {
                trigger: servicesEl,
                start: 'top bottom',
                end: 'center center',
                scrub: MOTION_CONFIG.scrub.default,
              },
            });
          }

          if (industriesEl) {
            gsap.to(this.choreo, {
              sculptureScale: 0.78,
              sculptureFlankX: 3.25 * dir,
              sculptureOffsetY: 0.12,
              sculptureZ: -0.35,
              yawOffset: -0.36 * dir,
              ringScale: 1.12,
              cameraZDelta: -0.15,
              ease: 'none',
              immediateRender: false,
              scrollTrigger: {
                trigger: industriesEl,
                start: 'top bottom',
                end: 'center center',
                scrub: MOTION_CONFIG.scrub.default,
              },
            });
          }

          if (contactEl) {
            gsap.to(this.choreo, {
              sculptureScale: 0.82,
              sculptureFlankX: 2.95 * dir,
              sculptureOffsetY: 0.05,
              sculptureZ: 0.15,
              yawOffset: -0.18 * dir,
              pitchOffset: 0.05,
              cameraZDelta: -0.55,
              ease: 'none',
              immediateRender: false,
              scrollTrigger: {
                trigger: contactEl,
                start: 'top bottom',
                end: 'center center',
                scrub: MOTION_CONFIG.scrub.default,
              },
            });
          }
        } else if (cleanPath === '/about') {
          const dotAnchor = this.anchorElements.get('the-dot');
          if (dotAnchor) {
            gsap.to(this.choreo, {
              anchorWeightDot: 1,
              sculptureScale: 0.86,
              sculptureZ: 0.2,
              yawOffset: -0.16 * dir,
              dotSnapProgress: 1,
              dotSeparation: 0,
              ease: 'none',
              immediateRender: false,
              scrollTrigger: {
                trigger: dotAnchor,
                start: 'top 92%',
                end: 'center 48%',
                scrub: MOTION_CONFIG.scrub.default,
              },
            });

            gsap.to(this.choreo, {
              anchorWeightDot: 0,
              sculptureFlankX: 3.1 * dir,
              sculptureScale: 0.72,
              sculptureZ: -0.5,
              ease: 'none',
              immediateRender: false,
              scrollTrigger: {
                trigger: dotAnchor,
                start: 'bottom 35%',
                end: 'bottom top',
                scrub: MOTION_CONFIG.scrub.default,
              },
            });
          }
        } else {
          // Sub-routes: steady architectural sweep driven by page scroll
          gsap.to(this.choreo, {
            sculptureFlankX: -2.95 * dir,
            yawOffset: 0.36 * dir,
            pitchOffset: -0.06,
            ringScale: 1.12,
            cameraZDelta: -0.55,
            ribbonShiftY: 0.4,
            ease: 'none',
            immediateRender: false,
            scrollTrigger: {
              trigger: mainEl,
              start: 'top top',
              end: 'bottom bottom',
              scrub: MOTION_CONFIG.scrub.default,
            },
          });
        }
      }, mainEl);
    });
  }

  private applyPose(dt: number, instant = false): void {
    const t = this.elapsed;
    const aspect = this.camera.aspect || 1.5;
    const dir = this.isRtl ? -1 : 1;

    this.sharedUniforms.uTime.value = t + this.scrollDamped * 1.4;

    // 1. Update target position of DF. sculpture (DOM Anchor blend + flank drift)
    this.updateAnchorWorldCoordinates();
    const flankX = this.choreo.sculptureFlankX * THREE.MathUtils.clamp(aspect / 1.5, 0.7, 1.05);
    this._targetSculpturePos.set(flankX, this.choreo.sculptureOffsetY, this.choreo.sculptureZ);

    if (this.hasHeroAnchor && this.choreo.anchorWeightHero > 0.001) {
      this._targetSculpturePos.lerp(this.heroAnchorWorld, this.choreo.anchorWeightHero);
    }
    if (this.hasDotAnchor && this.choreo.anchorWeightDot > 0.001) {
      this._targetSculpturePos.lerp(this.dotAnchorWorld, this.choreo.anchorWeightDot);
    }

    // Add gentle pointer repulsion/nudge via second-order spring on the sculpture
    const ptrWorldX = this.pointerX * 0.22;
    const ptrWorldY = this.pointerY * 0.16;
    this.sculptureSpring.target.set(
      this._targetSculpturePos.x + ptrWorldX,
      this._targetSculpturePos.y + ptrWorldY,
      this._targetSculpturePos.z
    );

    if (instant) {
      this.sculptureSpring.pos.copy(this.sculptureSpring.target);
    } else {
      this.sculptureSpring.step(dt);
    }

    const breathY = this.reducedMotion ? 0 : Math.sin(t * 1.05) * 0.042;
    this.sculpture.root.position.set(
      this.sculptureSpring.pos.x,
      this.sculptureSpring.pos.y + breathY,
      this.sculptureSpring.pos.z
    );

    const scaleClamp = aspect < 1.05 ? 0.85 : 1.0;
    this.sculpture.root.scale.setScalar(this.choreo.sculptureScale * scaleClamp);

    // Sculpture pose rotation (respects hero pipeline pose & ecosystem selection + ±12° pointer parallax)
    const activePose =
      this.heroPoseIndex !== null && this.heroPoseIndex >= 0
        ? HERO_STAGE_POSES[this.heroPoseIndex % HERO_STAGE_POSES.length]
        : null;
    const maxPtrRad = MOTION_CONFIG.three.maxPointerParallaxRad;

    const ecoArcYaw = (this.ecosystemFocusRatio - 0.5) * 0.24 * dir;
    const targetYaw =
      (activePose ? activePose.yaw : this.choreo.yawOffset + ecoArcYaw) +
      Math.sin(t * 0.38) * 0.08 +
      this.pointerX * maxPtrRad * 0.85;
    const targetPitch =
      (activePose ? activePose.pitch : this.choreo.pitchOffset) +
      this.pointerY * maxPtrRad * 0.5;
    const targetRoll = activePose ? activePose.roll : this.choreo.rollOffset;

    if (instant) {
      this.sculpture.emblemGroup.rotation.set(targetPitch, targetYaw, targetRoll);
    } else {
      this.sculpture.emblemGroup.rotation.y = THREE.MathUtils.damp(
        this.sculpture.emblemGroup.rotation.y,
        targetYaw,
        4.6,
        dt
      );
      this.sculpture.emblemGroup.rotation.x = THREE.MathUtils.damp(
        this.sculpture.emblemGroup.rotation.x,
        targetPitch,
        4.6,
        dt
      );
      this.sculpture.emblemGroup.rotation.z = THREE.MathUtils.damp(
        this.sculpture.emblemGroup.rotation.z,
        targetRoll,
        4.6,
        dt
      );
    }

    // Separate / snap the magenta dot on Silo Gap or #the-dot
    if (this.sculpture.dotMesh) {
      const snapLoose = 1 - THREE.MathUtils.smoothstep(this.choreo.dotSnapProgress, 0.08, 0.88);
      const driftAmount = Math.max(this.choreo.dotSeparation, snapLoose * 1.45);
      this.sculpture.dotMesh.position.set(
        this.sculpture.dotHomePosition.x + (this.isRtl ? 1 : -1) * driftAmount,
        this.sculpture.dotHomePosition.y + driftAmount * 0.42,
        this.sculpture.dotHomePosition.z + driftAmount * 0.55
      );
      this.sculpture.dotMesh.rotation.set(
        driftAmount * 0.25,
        driftAmount * -0.32,
        driftAmount * 0.18
      );
    }

    // Orbital rings & node
    const ringTargetTilt = activePose ? activePose.ringTilt : 0.14;
    this.sculpture.violetRingMesh.rotation.z = ringTargetTilt + t * 0.075;
    this.sculpture.violetRingMesh.scale.setScalar(this.choreo.ringScale);
    this.sculpture.glassRingMesh.rotation.y =
      -0.14 + Math.sin(t * 0.34) * 0.12 + (activePose ? activePose.yaw * 0.2 : 0);
    this.sculpture.glassRingMesh.scale.setScalar(this.choreo.ringScale);

    const orbitAngle = t * 0.52 + this.ecosystemFocusRatio * Math.PI * 0.65;
    const orbitRadius = 1.72 * this.choreo.ringScale;
    this.sculpture.blueNodeMesh.position.set(
      Math.cos(orbitAngle) * orbitRadius,
      Math.sin(orbitAngle) * orbitRadius * 0.24,
      Math.sin(orbitAngle) * 0.42 - 0.1
    );
    this.sculpture.blueNodeMesh.rotation.y = orbitAngle * 1.5;

    if (this.themeTweenRemaining === 0 && activePose && !instant) {
      const baseDotIntensity =
        this.theme === 'day'
          ? this.isSoftwareGl
            ? 0.14
            : 0.1
          : this.isSoftwareGl
            ? 0.34
            : 0.28;
      this.materials.markDotMaterial.emissiveIntensity = THREE.MathUtils.damp(
        this.materials.markDotMaterial.emissiveIntensity,
        baseDotIntensity + activePose.dotEmissiveBoost,
        5.0,
        dt
      );
    }

    // 2. Metaball Blobs with 2nd-Order Damped Spring Pointer Repulsion
    const spreadX = THREE.MathUtils.clamp(aspect / 1.5, 0.62, 1.08);
    const { repulsionRadius, repulsionStrength } = MOTION_CONFIG.three.pointerSpring;

    for (const entry of this.blobEntries) {
      const { spec, mesh, spring } = entry;
      const [bx, by, bz] = spec.basePos;
      const [ax, ay, az] = spec.floatAmp;
      const [rx, ry, rz] = spec.rotSpeed;
      const [ix, iy, iz] = spec.initialRot;

      const baseWorldX = bx * spreadX * dir;
      const baseWorldY = by - this.scrollDamped * 0.65 * spec.parallaxFactor;
      const baseWorldZ = bz;

      // Project blob position to NDC for cursor repulsion calculation
      this._proj.set(baseWorldX, baseWorldY, baseWorldZ).project(this.camera);
      const dxNdc = this._proj.x - this.pointerX;
      const dyNdc = this._proj.y - this.pointerY;
      const distNdc = Math.hypot(dxNdc, dyNdc);

      if (!this.reducedMotion && distNdc < repulsionRadius && distNdc > 0.0001) {
        const push = (1 - distNdc / repulsionRadius) * repulsionStrength;
        spring.target.set((dxNdc / distNdc) * push, (dyNdc / distNdc) * push, push * 0.35);
      } else {
        spring.target.set(0, 0, 0);
      }

      if (instant) {
        spring.pos.copy(spring.target);
      } else {
        spring.step(dt);
      }

      const floatX = this.reducedMotion ? 0 : Math.sin(t * spec.floatFreq + spec.phase) * ax;
      const floatY = this.reducedMotion ? 0 : Math.cos(t * spec.floatFreq * 0.85 + spec.phase) * ay;
      const floatZ = this.reducedMotion ? 0 : Math.sin(t * spec.floatFreq * 0.65 + spec.phase * 1.3) * az;

      mesh.position.set(
        baseWorldX + floatX + spring.pos.x + this.pointerX * spec.parallaxFactor * 0.55,
        baseWorldY + floatY + spring.pos.y + this.pointerY * spec.parallaxFactor * 0.42,
        baseWorldZ + floatZ + spring.pos.z
      );
      mesh.rotation.set(
        ix + t * rx + this.scrollDamped * 0.45,
        iy + t * ry + this.scrollDamped * 0.6,
        iz + t * rz
      );
    }

    // 3. Swept Chrome Ribbon
    this.ribbonMesh.position.y =
      this.choreo.ribbonShiftY - this.scrollDamped * 0.45 + this.pointerY * 0.14;
    this.ribbonMesh.rotation.y = this.pointerX * 0.06 + this.scrollDamped * 0.12 * dir;

    // 4. Camera Parallax + Scroll Depth
    this.camera.position.x = THREE.MathUtils.clamp(this.pointerX * 0.24, -0.32, 0.32);
    this.camera.position.y = THREE.MathUtils.clamp(
      0.08 + this.pointerY * 0.14 + this.choreo.cameraYDelta,
      -0.36,
      0.36
    );
    this.camera.position.z =
      this.baseCamZ * (aspect < 0.9 ? 1.16 : 1.0) + this.choreo.cameraZDelta;
    this.camera.lookAt(0, 0, 0);
  }

  private drawScene(): void {
    if (this.disposed || this.contextLost) return;
    this.renderer.render(this.scene, this.camera);
  }

  private afterDraw(cb: () => void): void {
    if (this.disposed) return;
    const webgl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof webgl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = webgl.fenceSync(webgl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    webgl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) webgl.deleteSync(sync);
        return;
      }
      const status = sync && webgl.getSyncParameter(sync, webgl.SYNC_STATUS);
      if (status === webgl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) webgl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private requestRender(): void {
    if (this.disposed || this.contextLost) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = window.requestAnimationFrame(() => {
      if (this.disposed || this.contextLost) {
        this.renderBusy = false;
        return;
      }
      this.renderDirty = false;
      this.applyPose(0.016, true);
      this.drawScene();
      const done = () => {
        this.renderBusy = false;
        if (this.renderDirty && !this.disposed) {
          this.requestRender();
        }
      };
      if (this.isSoftwareGl) this.afterDraw(done);
      else done();
    });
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

    if (this.reducedMotion) {
      this.requestRender();
      return;
    }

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
      if (rawDeltaMs > 28 && rawDeltaMs < 250) {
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

    if (this.appliedTheme !== this.theme) {
      this.appliedTheme = this.theme;
      this.themeTweenRemaining = MOTION_CONFIG.durations.themeTweenMs / 1000;
    }
    if (this.themeTweenRemaining > 0) {
      this.themeTweenRemaining = Math.max(0, this.themeTweenRemaining - dt);
      this.tweenTheme(this.theme, dt);
      if (this.themeTweenRemaining === 0) {
        this.snapTheme(this.theme);
      }
    }

    this.pointerX = THREE.MathUtils.damp(this.pointerX, this.pointerTargetX, 5.2, dt);
    this.pointerY = THREE.MathUtils.damp(this.pointerY, this.pointerTargetY, 5.2, dt);
    this.scrollDamped = THREE.MathUtils.damp(this.scrollDamped, this.scrollProgress, 4.2, dt);

    this.applyPose(dt, false);
    this.drawScene();
    this.scheduleNext();
  };

  public dispose(): void {
    this.disposed = true;
    this.choreoEpoch += 1;
    if (this.frameId) {
      window.cancelAnimationFrame(this.frameId);
      window.clearTimeout(this.frameId);
      this.frameId = 0;
    }
    if (this.resizeRaf) {
      window.cancelAnimationFrame(this.resizeRaf);
      this.resizeRaf = 0;
    }
    if (this.scrollMountTimer) {
      window.clearTimeout(this.scrollMountTimer);
      this.scrollMountTimer = 0;
    }

    this.scrollCtx?.revert();
    this.scrollCtx = null;
    this.resizeObserver.disconnect();

    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('scroll', this.onScroll);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('df:scene-pose', this.onScenePoseEvent);
    window.removeEventListener('df:select-intelligence-stage', this.onIntelStageEvent);
    window.removeEventListener('df:select-ecosystem-node', this.onEcoNodeEvent);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onWebGlContextLost);

    for (const geo of this.geometries) {
      geo.dispose();
    }
    this.blobMaterial.dispose();
    this.ribbonMaterial.dispose();
    this.sculpture.dispose();
    this.lighting.dispose();
    this.materials.dispose();
    this.scene.clear();

    if (this.renderer.domElement.parentNode === this.host) {
      this.host.removeChild(this.renderer.domElement);
    }
    this.renderer.dispose();
  }
}
