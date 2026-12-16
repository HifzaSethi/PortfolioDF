import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import dfMark3dRaw from '../../assets/brand/df-mark-3d.svg?raw';
import { BRAND_DOT, IDENTITY_PALETTE, getCssToken } from '../../config/brand';
import type { DfTheme } from '../../hooks/useTheme';
import { useLanguage } from '../../i18n/useLanguage';
import {
  buildDfMarkGroup,
  createDfMaterials,
  detectSoftwareGl,
} from '../brand/dfMark3D';

interface HeroStageProps {
  theme: DfTheme;
  markSlotRef: RefObject<HTMLDivElement | null>;
  playIntro: boolean;
  onPhaseSettle?: () => void;
  onIntroComplete?: () => void;
  onFallback: () => void;
  onReady?: () => void;
}

const SVG_WORLD_SCALE = 3.85 / 419;
const PARTICLE_COUNT = 150;
const NEIGHBOR_K = 3;

const STRAND_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const STRAND_FRAGMENT_SHADER = `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uRes;
  uniform vec2 uPointer;
  uniform float uScroll;
  uniform vec2 uFocal;
  uniform float uIntro;
  uniform float uTheme;
  uniform float uTextSide;
  uniform vec3 uBgColor;
  uniform vec3 uPurpleColor;
  uniform vec3 uBlueColor;
  uniform vec3 uPinkColor;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.43);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = rot * p * 2.04 + vec2(11.3, 23.7);
      a *= 0.5;
    }
    return v;
  }

  // Thin crisp slanted light strand layer (0.6-1.2px perceptual width)
  float strandLayer(vec2 coord, float freq, float thickness, float tShift, float seed) {
    float n = fbm(vec2(coord.x * 0.45 + seed, coord.y * 0.32 + tShift));
    float warp = (n - 0.5) * 0.85;
    float phase = (coord.x + warp) * freq + seed * 3.1;
    float distToLine = abs(fract(phase) - 0.5) / max(0.001, freq);
    float line = 1.0 - smoothstep(0.0, thickness, distToLine);
    // Subtle shimmer variation along the strand length
    float modVal = 0.45 + 0.55 * noise(vec2(floor(phase), coord.y * 0.9 - tShift * 2.2));
    return line * modVal;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = max(1.0, uRes.x / max(1.0, uRes.y));

    // Scroll gently drifts focal point upward/outward
    vec2 focal = clamp(uFocal + vec2(0.0, uScroll * 0.14), vec2(0.15), vec2(0.88));
    vec2 delta = (uv - focal) * vec2(aspect, 1.0);
    float distFocal = length(delta);

    // Subtle pointer pull without distorting headline geometry
    vec2 ptrScreen = uPointer * 0.5 + 0.5;
    vec2 ptrDelta = (uv - ptrScreen) * vec2(aspect, 1.0);
    float distPtr = length(ptrDelta);
    float ptrFalloff = exp(-distPtr * distPtr * 18.0);
    delta += ptrDelta * (0.045 * ptrFalloff);

    // Quadratic convergence bend toward the pink dot focal point
    float quadPull = 1.0 / (1.0 + distFocal * distFocal * 6.5);
    vec2 convergedDelta = delta - delta * vec2(0.42 * quadPull, 0.0);

    // Rotate by the DF. 12-degree forward slant (~0.20944 rad)
    float angle = -0.20944 * uTextSide;
    float cs = cos(angle);
    float sn = sin(angle);
    vec2 slanted = mat2(cs, -sn, sn, cs) * convergedDelta;

    float slowT = uTime * 0.05;
    float pxScale = 1.0 / max(420.0, min(uRes.x, uRes.y));

    float sPurple = strandLayer(slanted, 16.0, pxScale * 6.8, slowT, 1.7);
    float sBlue   = strandLayer(slanted + vec2(0.11, -0.07), 23.0, pxScale * 5.6, -slowT * 0.85, 4.3);
    float sPink   = strandLayer(slanted + vec2(-0.06, 0.14), 31.0, pxScale * 4.8, slowT * 1.1, 8.9);

    // Spatial envelope: focal cone intensity fading cleanly to pure black at outer edges
    float edgeFade = smoothstep(0.0, 0.16, uv.x) * smoothstep(1.0, 0.84, uv.x)
                   * smoothstep(0.0, 0.14, uv.y) * smoothstep(1.0, 0.84, uv.y);
    float focalEnvelope = exp(-distFocal * distFocal * 2.15) * 0.9 + exp(-distFocal * distFocal * 0.65) * 0.35;

    // Keep left 45% (or right 45% in RTL) dark/clean behind text for >= 4.5:1 contrast
    float textPos = mix(uv.x, 1.0 - uv.x, step(0.0, -uTextSide));
    float textProtection = smoothstep(0.32, 0.62, textPos);

    // Controlled by settlement phase of uIntro (0.0 until ~2.55s, eases in through 3.2s)
    float introReveal = smoothstep(0.76, 0.99, uIntro);
    float mask = edgeFade * focalEnvelope * (0.14 + 0.86 * textProtection) * introReveal;

    // Tight localized focal halo right at the pink dot
    float dotCore = exp(-distFocal * distFocal * 28.0) * introReveal * (0.28 + 0.72 * textProtection);

    vec3 col = uBgColor;

    if (uTheme > 0.5) {
      // Day theme (#F4F4F4): thinner darker multiplied strands at subdued contrast
      vec3 darkStrand =
        (vec3(1.0) - uPurpleColor * 0.45) * sPurple * 0.24 +
        (vec3(1.0) - uBlueColor * 0.45)   * sBlue   * 0.22 +
        (vec3(1.0) - uPinkColor * 0.35)   * sPink   * 0.12;
      float density = clamp((sPurple * 0.42 + sBlue * 0.38 + sPink * 0.22) * mask * 0.48, 0.0, 0.34);
      vec3 inkTint = mix(uPurpleColor * 0.42, uBlueColor * 0.45, clamp(sBlue / max(0.01, sPurple + sBlue), 0.0, 1.0));
      col = mix(uBgColor, inkTint * 0.55 + darkStrand * 0.1, density);
      col -= uPinkColor * dotCore * 0.06;
    } else {
      // Night theme (#0A0A0F): additive crisp purple, electric blue, and tight pink strands
      vec3 strands =
        uPurpleColor * (sPurple * 0.74) +
        uBlueColor   * (sBlue   * 0.68) +
        uPinkColor   * (sPink   * 0.46 * exp(-distFocal * distFocal * 3.2));

      col += strands * mask;
      col += uPinkColor * dotCore * 0.24;
    }

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

const BLIT_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const BLIT_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tDiffuse;
  void main() {
    gl_FragColor = texture2D(tDiffuse, vUv);
    #include <colorspace_fragment>
  }
`;

const FRAGMENT_POINTS_VERTEX = `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aAlpha;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (260.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRAGMENT_POINTS_FRAGMENT = `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    // Rotate point coordinate by -12 deg slant to form micro-slashes
    float c = 0.9781;
    float s = -0.2079;
    vec2 sp = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
    float d = length(vec2(sp.x * 2.4, sp.y * 0.75));
    float alpha = (1.0 - smoothstep(0.18, 0.48, d)) * vAlpha;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

interface ConvergenceTargets {
  targets: Float32Array;
  edgePairs: Uint16Array;
  edgeSeeds: Float32Array;
}

function sampleMarkTargets(): ConvergenceTargets {
  const loader = new SVGLoader();
  const svgData = loader.parse(dfMark3dRaw);

  // Measure centered bounding box identically to buildDfMarkGroup
  const measureGroup = new THREE.Group();
  const contourPoints: THREE.Vector2[] = [];
  const triangles: Array<{ a: THREE.Vector2; b: THREE.Vector2; c: THREE.Vector2; area: number }> = [];

  for (const path of svgData.paths) {
    const shapes = path.toShapes();
    for (const shape of shapes) {
      const pts = shape.getSpacedPoints(84);
      for (const pt of pts) {
        contourPoints.push(pt);
      }
      const shapePts = shape.getPoints(18);
      const holePts = shape.holes.map((h) => h.getPoints(10));
      const allPts = [...shapePts, ...holePts.flat()];
      const faces = THREE.ShapeUtils.triangulateShape(shapePts, holePts);
      for (const face of faces) {
        const a = allPts[face[0]];
        const b = allPts[face[1]];
        const c = allPts[face[2]];
        if (!a || !b || !c) continue;
        const area = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) * 0.5;
        if (area > 0.001) {
          triangles.push({ a, b, c, area });
        }
      }
    }
  }

  // Compute exact mark bbox center in local 3D world space
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const pt of contourPoints) {
    const wx = pt.x * SVG_WORLD_SCALE;
    const wy = -pt.y * SVG_WORLD_SCALE;
    if (wx < minX) minX = wx;
    if (wx > maxX) maxX = wx;
    if (wy < minY) minY = wy;
    if (wy > maxY) maxY = wy;
  }
  const cx = Number.isFinite(minX) ? (minX + maxX) * 0.5 : 0;
  const cy = Number.isFinite(minY) ? (minY + maxY) * 0.5 : 0;
  measureGroup.clear();

  const targets = new Float32Array(PARTICLE_COUNT * 3);
  const contourQuota = Math.round(PARTICLE_COUNT * 0.7); // 70% contours, 30% interior

  // Deterministic pseudo-random helper so assembly silhouette is crisp every run
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < contourQuota; i++) {
    const idx = Math.floor((i / Math.max(1, contourQuota)) * contourPoints.length);
    const pt = contourPoints[idx] ?? new THREE.Vector2(0, 0);
    targets[i * 3] = pt.x * SVG_WORLD_SCALE - cx;
    targets[i * 3 + 1] = -pt.y * SVG_WORLD_SCALE - cy;
    targets[i * 3 + 2] = (rand() - 0.5) * 0.22;
  }

  const totalArea = triangles.reduce((acc, tri) => acc + tri.area, 0);
  for (let i = contourQuota; i < PARTICLE_COUNT; i++) {
    if (triangles.length === 0 || totalArea <= 0) {
      const pt = contourPoints[i % Math.max(1, contourPoints.length)] ?? new THREE.Vector2(0, 0);
      targets[i * 3] = pt.x * SVG_WORLD_SCALE - cx;
      targets[i * 3 + 1] = -pt.y * SVG_WORLD_SCALE - cy;
      targets[i * 3 + 2] = (rand() - 0.5) * 0.22;
      continue;
    }

    let pick = rand() * totalArea;
    let chosen = triangles[0];
    for (const tri of triangles) {
      pick -= tri.area;
      if (pick <= 0) {
        chosen = tri;
        break;
      }
    }

    let r1 = rand();
    let r2 = rand();
    if (r1 + r2 > 1) {
      r1 = 1 - r1;
      r2 = 1 - r2;
    }
    const r0 = 1 - r1 - r2;
    const sx = chosen.a.x * r0 + chosen.b.x * r1 + chosen.c.x * r2;
    const sy = chosen.a.y * r0 + chosen.b.y * r1 + chosen.c.y * r2;

    targets[i * 3] = sx * SVG_WORLD_SCALE - cx;
    targets[i * 3 + 1] = -sy * SVG_WORLD_SCALE - cy;
    targets[i * 3 + 2] = (rand() - 0.5) * 0.28;
  }

  // Build precomputed nearest-3 neighbor links (deduplicated)
  const edgeSet = new Set<string>();
  const edgeList: number[] = [];

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const ix = targets[i * 3];
    const iy = targets[i * 3 + 1];
    const iz = targets[i * 3 + 2];

    const nearest: Array<{ idx: number; d2: number }> = [];
    for (let j = 0; j < PARTICLE_COUNT; j++) {
      if (i === j) continue;
      const dx = targets[j * 3] - ix;
      const dy = targets[j * 3 + 1] - iy;
      const dz = targets[j * 3 + 2] - iz;
      const d2 = dx * dx + dy * dy + dz * dz;
      nearest.push({ idx: j, d2 });
    }
    nearest.sort((a, b) => a.d2 - b.d2);

    for (let k = 0; k < Math.min(NEIGHBOR_K, nearest.length); k++) {
      const j = nearest[k].idx;
      const lo = Math.min(i, j);
      const hi = Math.max(i, j);
      const key = `${lo}:${hi}`;
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        edgeList.push(lo, hi);
      }
    }
  }

  const edgePairs = new Uint16Array(edgeList);
  const edgeCount = edgeList.length / 2;
  const edgeSeeds = new Float32Array(edgeCount);
  for (let e = 0; e < edgeCount; e++) {
    edgeSeeds[e] = rand();
  }

  return { targets, edgePairs, edgeSeeds };
}

function createPinkDotGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255, 46, 158, 0.85)');
    grad.addColorStop(0.32, 'rgba(255, 46, 158, 0.34)');
    grad.addColorStop(1, 'rgba(255, 46, 158, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function readThemePalette(theme: DfTheme) {
  const isDay = theme === 'day';
  const bgHex = getCssToken(
    isDay ? '--white' : '--black',
    isDay ? IDENTITY_PALETTE.white : IDENTITY_PALETTE.black
  );
  const purpleHex = getCssToken(
    isDay ? '--purple' : '--purple-soft',
    isDay ? IDENTITY_PALETTE.purple : IDENTITY_PALETTE.purpleSoft
  );
  const blueHex = getCssToken(
    isDay ? '--blue' : '--blue-hi',
    isDay ? IDENTITY_PALETTE.blue : IDENTITY_PALETTE.blueHi
  );
  const pinkHex = getCssToken('--pink', IDENTITY_PALETTE.pink);
  return { isDay, bgHex, purpleHex, blueHex, pinkHex };
}

function power3InOut(t: number): number {
  if (t < 0.5) return 4 * t * t * t;
  const inv = -2 * t + 2;
  return 1 - (inv * inv * inv) / 2;
}

function expoOut(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

const _dotLocalWorld = new THREE.Vector3(1.38, -0.62, 0.12);
const _projectedVec = new THREE.Vector3();

export default function HeroStage({
  theme,
  markSlotRef,
  playIntro,
  onPhaseSettle,
  onIntroComplete,
  onFallback,
  onReady,
}: HeroStageProps) {
  const { isRtl } = useLanguage();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const themeRef = useRef<DfTheme>(theme);
  const isRtlRef = useRef<boolean>(isRtl);
  const onFallbackRef = useRef(onFallback);
  const onReadyRef = useRef(onReady);
  const onPhaseSettleRef = useRef(onPhaseSettle);
  const onIntroCompleteRef = useRef(onIntroComplete);

  themeRef.current = theme;
  isRtlRef.current = isRtl;
  onFallbackRef.current = onFallback;
  onReadyRef.current = onReady;
  onPhaseSettleRef.current = onPhaseSettle;
  onIntroCompleteRef.current = onIntroComplete;

  const [showSkip, setShowSkip] = useState<boolean>(playIntro);
  const skipTriggerRef = useRef<(() => void) | null>(null);
  const updateThemePaletteRef = useRef<((nextTheme: DfTheme) => void) | null>(null);

  const handleSkipClick = useCallback(() => {
    skipTriggerRef.current?.();
  }, []);

  useEffect(() => {
    updateThemePaletteRef.current?.(theme);
  }, [theme]);

  useEffect(() => {
    const container = hostRef.current;
    const slotEl = markSlotRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      onFallbackRef.current();
      return;
    }

    const gl = renderer.getContext();
    if (!gl) {
      renderer.dispose();
      onFallbackRef.current();
      return;
    }

    const isSoftwareGl = detectSoftwareGl(gl);
    const shaderScale = isSoftwareGl ? 0.5 : 0.68;
    const pixelRatio = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);

    renderer.setPixelRatio(pixelRatio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.autoClear = false;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // -------------------------------------------------------------------------
    // PASS 1 + 2: Strand Background Shader (0.6-0.75 render target + blit)
    // -------------------------------------------------------------------------
    const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);

    const initialPalette = readThemePalette(themeRef.current);
    const strandUniforms = {
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2(1280, 720) },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uScroll: { value: 0 },
      uFocal: { value: new THREE.Vector2(isRtlRef.current ? 0.28 : 0.72, 0.48) },
      uIntro: { value: playIntro ? 0 : 1 },
      uTheme: { value: initialPalette.isDay ? 1 : 0 },
      uTextSide: { value: isRtlRef.current ? -1 : 1 },
      uBgColor: { value: new THREE.Color(initialPalette.bgHex) },
      uPurpleColor: { value: new THREE.Color(initialPalette.purpleHex) },
      uBlueColor: { value: new THREE.Color(initialPalette.blueHex) },
      uPinkColor: { value: new THREE.Color(initialPalette.pinkHex) },
    };

    const strandMat = new THREE.ShaderMaterial({
      uniforms: strandUniforms,
      vertexShader: STRAND_VERTEX_SHADER,
      fragmentShader: STRAND_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const strandScene = new THREE.Scene();
    strandScene.add(new THREE.Mesh(quadGeo, strandMat));

    const strandTarget = new THREE.WebGLRenderTarget(640, 360, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });

    const blitMat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: strandTarget.texture } },
      vertexShader: BLIT_VERTEX_SHADER,
      fragmentShader: BLIT_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const blitScene = new THREE.Scene();
    blitScene.add(new THREE.Mesh(quadGeo, blitMat));

    // -------------------------------------------------------------------------
    // PASS 3: Perspective Scene (Fragments + Lines + Dot Ring + Extruded Mark)
    // -------------------------------------------------------------------------
    const markScene = new THREE.Scene();
    const markCamera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 100);
    markCamera.position.set(0, 0, 10.5);
    markCamera.lookAt(0, 0, 0);

    let envTarget: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmrem.fromScene(roomEnv, 0.04);
      markScene.environment = envTarget.texture;
      roomEnv.dispose();
      pmrem.dispose();
    } else {
      markScene.add(new THREE.HemisphereLight(0xf4f4f4, 0x0a0a0f, 1.35));
    }

    const ambientLight = new THREE.AmbientLight(0xf4f4f4, initialPalette.isDay ? 0.65 : 0.34);
    const keyLight = new THREE.DirectionalLight(0xffffff, isSoftwareGl ? 2.15 : 1.95);
    keyLight.position.set(-4.5, 5.2, 6.4);

    const fillLight = new THREE.DirectionalLight(0xf4f4f4, isSoftwareGl ? 1.5 : 1.25);
    fillLight.position.set(3.2, 1.6, 6.2);

    const purpleRim = new THREE.PointLight(
      new THREE.Color(initialPalette.purpleHex),
      initialPalette.isDay ? 18 : 30,
      24,
      1.4
    );
    purpleRim.position.set(-4.2, -2.2, 2.4);

    const blueRim = new THREE.PointLight(
      new THREE.Color(initialPalette.blueHex),
      initialPalette.isDay ? 16 : 28,
      24,
      1.4
    );
    blueRim.position.set(4.6, 2.4, 2.2);

    const pinkGlowLight = new THREE.PointLight(
      new THREE.Color(BRAND_DOT),
      initialPalette.isDay ? 6 : 12,
      10,
      1.6
    );
    pinkGlowLight.position.set(1.2, -0.8, 1.4);

    markScene.add(ambientLight, keyLight, fillLight, purpleRim, blueRim, pinkGlowLight);

    let { chromeMaterial, dotMaterial } = createDfMaterials(themeRef.current, isSoftwareGl);
    chromeMaterial.transparent = playIntro;
    chromeMaterial.opacity = playIntro ? 0 : 1;
    dotMaterial.transparent = playIntro;
    dotMaterial.opacity = playIntro ? 0 : 1;

    const { markGroup, geometries } = buildDfMarkGroup(chromeMaterial, dotMaterial);

    const markPivot = new THREE.Group();
    markPivot.add(markGroup);

    // Saturated Pink Dot glow halo sprite
    const dotGlowTex = createPinkDotGlowTexture();
    const dotGlowMat = new THREE.SpriteMaterial({
      map: dotGlowTex,
      transparent: true,
      opacity: playIntro ? 0 : initialPalette.isDay ? 0.36 : 0.78,
      depthWrite: false,
      blending: initialPalette.isDay ? THREE.NormalBlending : THREE.AdditiveBlending,
    });
    const dotGlowSprite = new THREE.Sprite(dotGlowMat);
    dotGlowSprite.position.set(1.38, -0.62, -0.32);
    dotGlowSprite.scale.set(2.2, 2.2, 1);
    markPivot.add(dotGlowSprite);

    // Assembly dot pulse ring
    const ringGeo = new THREE.RingGeometry(0.18, 0.24, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(BRAND_DOT),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: initialPalette.isDay ? THREE.NormalBlending : THREE.AdditiveBlending,
    });
    const pulseRingMesh = new THREE.Mesh(ringGeo, ringMat);
    pulseRingMesh.position.set(1.38, -0.62, 0.2);
    markPivot.add(pulseRingMesh);

    // Convergence particles + neighbor lines (built only when intro runs)
    const { targets, edgePairs, edgeSeeds } = sampleMarkTargets();
    const startCoords = new Float32Array(PARTICLE_COUNT * 3);
    const pSeeds = new Float32Array(PARTICLE_COUNT);
    const pSpeeds = new Float32Array(PARTICLE_COUNT);
    const pColorTypes = new Uint8Array(PARTICLE_COUNT); // 0 white, 1 blue, 2 purple

    let seed = 9001;
    const rng = () => {
      seed = (seed * 48271) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      startCoords[i * 3] = (rng() - 0.5) * 9.5;
      startCoords[i * 3 + 1] = (rng() - 0.5) * 5.2;
      startCoords[i * 3 + 2] = (rng() - 0.5) * 3.8;
      pSeeds[i] = rng();
      pSpeeds[i] = 0.55 + rng() * 0.9;
      const r = rng();
      pColorTypes[i] = r > 0.84 ? 2 : r > 0.68 ? 1 : 0;
    }

    const ptPositions = new Float32Array(PARTICLE_COUNT * 3);
    const ptColors = new Float32Array(PARTICLE_COUNT * 3);
    const ptSizes = new Float32Array(PARTICLE_COUNT);
    const ptAlphas = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      ptSizes[i] = 0.22 + pSeeds[i] * 0.22;
    }

    const ptGeo = new THREE.BufferGeometry();
    const ptPosAttr = new THREE.BufferAttribute(ptPositions, 3);
    const ptColAttr = new THREE.BufferAttribute(ptColors, 3);
    const ptAlphaAttr = new THREE.BufferAttribute(ptAlphas, 1);
    ptGeo.setAttribute('position', ptPosAttr);
    ptGeo.setAttribute('aColor', ptColAttr);
    ptGeo.setAttribute('aSize', new THREE.BufferAttribute(ptSizes, 1));
    ptGeo.setAttribute('aAlpha', ptAlphaAttr);

    const ptMat = new THREE.ShaderMaterial({
      vertexShader: FRAGMENT_POINTS_VERTEX,
      fragmentShader: FRAGMENT_POINTS_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: initialPalette.isDay ? THREE.NormalBlending : THREE.AdditiveBlending,
    });
    const ptPoints = new THREE.Points(ptGeo, ptMat);
    ptPoints.visible = playIntro;
    markPivot.add(ptPoints);

    const edgeCount = edgePairs.length / 2;
    const linePositions = new Float32Array(edgeCount * 6);
    const lineColors = new Float32Array(edgeCount * 8); // rgba via vertex attribute or RGB * alpha fade

    const lineGeo = new THREE.BufferGeometry();
    const linePosAttr = new THREE.BufferAttribute(linePositions, 3);
    const lineColAttr = new THREE.BufferAttribute(lineColors, 4);
    lineGeo.setAttribute('position', linePosAttr);
    lineGeo.setAttribute('color', lineColAttr);

    const lineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: initialPalette.isDay ? THREE.NormalBlending : THREE.AdditiveBlending,
    });
    const lineSegments = new THREE.LineSegments(lineGeo, lineMat);
    lineSegments.visible = playIntro;
    markPivot.add(lineSegments);

    markScene.add(markPivot);

    const disposables: Array<{ dispose: () => void }> = [
      quadGeo,
      strandMat,
      strandTarget,
      blitMat,
      dotGlowTex,
      dotGlowMat,
      ringGeo,
      ringMat,
      ptGeo,
      ptMat,
      lineGeo,
      lineMat,
      ...geometries,
    ];
    if (envTarget) disposables.push(envTarget);

    // Slot alignment in 3D world space
    const slotLayout = {
      worldX: isRtlRef.current ? -2.3 : 2.3,
      worldY: 0,
      scale: 1,
    };

    const updateLayout = () => {
      if (!renderer) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      const aspect = Math.max(0.5, w / h);

      renderer.setSize(w, h, false);
      strandTarget.setSize(
        Math.max(160, Math.round(w * shaderScale)),
        Math.max(160, Math.round(h * shaderScale))
      );
      strandUniforms.uRes.value.set(w, h);
      strandUniforms.uTextSide.value = isRtlRef.current ? -1 : 1;

      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(17));
      const worldZ = w < 1024 ? 11.4 : 10.2;
      markCamera.aspect = aspect;
      markCamera.position.set(0, 0, worldZ);
      markCamera.lookAt(0, 0, 0);
      markCamera.updateProjectionMatrix();

      const visibleH = 2 * worldZ * tanHalfFov;
      const visibleW = visibleH * aspect;

      const currentSlot = markSlotRef.current;
      if (currentSlot) {
        const heroRect = container.getBoundingClientRect();
        const slotRect = currentSlot.getBoundingClientRect();
        if (heroRect.width > 0 && heroRect.height > 0 && slotRect.width > 0) {
          const normX = (slotRect.left + slotRect.width * 0.5 - heroRect.left) / heroRect.width;
          const normY = (slotRect.top + slotRect.height * 0.5 - heroRect.top) / heroRect.height;
          slotLayout.worldX = (normX - 0.5) * visibleW;
          slotLayout.worldY = -(normY - 0.5) * visibleH;

          const targetSlotWorldW = (slotRect.width / heroRect.width) * visibleW;
          const baseMarkW = 3.85;
          slotLayout.scale = Math.max(0.66, Math.min(1.22, (targetSlotWorldW * 0.74) / baseMarkW));
          return;
        }
      }
      slotLayout.worldX = visibleW * (isRtlRef.current ? -0.22 : 0.22);
      slotLayout.worldY = 0;
      slotLayout.scale = 1;
    };
    updateLayout();

    let resizeRafId = 0;
    const resizeObserver = new ResizeObserver(() => {
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        if (!disposed) updateLayout();
      });
    });
    resizeObserver.observe(container);
    if (slotEl) resizeObserver.observe(slotEl);

    updateThemePaletteRef.current = (nextTheme: DfTheme) => {
      const p = readThemePalette(nextTheme);
      strandUniforms.uTheme.value = p.isDay ? 1 : 0;
      strandUniforms.uBgColor.value.set(p.bgHex);
      strandUniforms.uPurpleColor.value.set(p.purpleHex);
      strandUniforms.uBlueColor.value.set(p.blueHex);
      strandUniforms.uPinkColor.value.set(p.pinkHex);

      ambientLight.intensity = p.isDay ? 0.65 : 0.34;
      purpleRim.color.set(p.purpleHex);
      purpleRim.intensity = p.isDay ? 18 : 30;
      blueRim.color.set(p.blueHex);
      blueRim.intensity = p.isDay ? 16 : 28;
      pinkGlowLight.intensity = p.isDay ? 6 : 12;

      dotGlowMat.opacity = p.isDay ? 0.36 : 0.78;
      dotGlowMat.blending = p.isDay ? THREE.NormalBlending : THREE.AdditiveBlending;
      dotGlowMat.needsUpdate = true;

      const prevChrome = chromeMaterial;
      const prevDot = dotMaterial;
      const nextMats = createDfMaterials(nextTheme, isSoftwareGl);
      chromeMaterial = nextMats.chromeMaterial;
      dotMaterial = nextMats.dotMaterial;
      chromeMaterial.transparent = prevChrome.transparent;
      chromeMaterial.opacity = prevChrome.opacity;
      dotMaterial.transparent = prevDot.transparent;
      dotMaterial.opacity = prevDot.opacity;

      markGroup.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.material = child.material === prevDot ? dotMaterial : chromeMaterial;
        }
      });
      prevChrome.dispose();
      prevDot.dispose();
    };

    // -------------------------------------------------------------------------
    // GSAP ~3.2s Convergence Timeline (Isolation -> Connection -> Assembly -> Settle)
    // -------------------------------------------------------------------------
    const introState = {
      timeSec: playIntro ? 0 : 3.2,
      settledNotified: !playIntro,
      completedNotified: !playIntro,
    };

    let introTl: { progress: (v?: number) => number; kill: () => void } | null = null;
    let skipTween: { kill: () => void } | null = null;
    let disposed = false;

    const finishImmediately = () => {
      introState.timeSec = 3.2;
      strandUniforms.uIntro.value = 1;
      ptPoints.visible = false;
      lineSegments.visible = false;
      ringMat.opacity = 0;
      chromeMaterial.opacity = 1;
      chromeMaterial.transparent = false;
      dotMaterial.opacity = 1;
      dotMaterial.transparent = false;
      keyLight.position.set(-4.5, 5.2, 6.4);
      setShowSkip(false);
      if (!introState.settledNotified) {
        introState.settledNotified = true;
        onPhaseSettleRef.current?.();
      }
      if (!introState.completedNotified) {
        introState.completedNotified = true;
        onIntroCompleteRef.current?.();
      }
    };

    if (playIntro) {
      void import('gsap').then((gsapMod) => {
        if (disposed || introState.completedNotified) return;
        const gsap = gsapMod.default;
        const tl = gsap.timeline({
          onUpdate: () => {
            strandUniforms.uIntro.value = Math.min(1, introState.timeSec / 3.2);
            if (!introState.settledNotified && introState.timeSec >= 2.7) {
              introState.settledNotified = true;
              onPhaseSettleRef.current?.();
            }
          },
          onComplete: () => {
            finishImmediately();
          },
        });
        tl.to(introState, { timeSec: 3.2, duration: 3.2, ease: 'none' });
        introTl = tl;

        skipTriggerRef.current = () => {
          if (introState.completedNotified) return;
          skipTween?.kill();
          if (introTl) {
            skipTween = gsap.to(introTl, {
              progress: 1,
              duration: 0.18,
              ease: 'power2.out',
              onComplete: finishImmediately,
            });
          } else {
            finishImmediately();
          }
        };
      });

      // Fallback skip handler even before GSAP chunk settles
      skipTriggerRef.current = () => {
        finishImmediately();
      };
    }

    const onWindowKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !introState.completedNotified) {
        e.preventDefault();
        skipTriggerRef.current?.();
      }
    };
    if (playIntro) {
      window.addEventListener('keydown', onWindowKeyDown);
    }

    // -------------------------------------------------------------------------
    // Pointer, Scroll & Draggable 3D Mark Controls
    // -------------------------------------------------------------------------
    const pointerState = {
      targetX: 0,
      targetY: 0,
      currentX: 0,
      currentY: 0,
    };

    const markState = {
      yaw: -0.22,
      pitch: 0.08,
      velYaw: 0,
      velPitch: 0,
      isDragging: false,
      lastX: 0,
      lastY: 0,
      startX: 0,
      startY: 0,
      downTime: 0,
      lastInputTime: 0,
      idleWeight: 1,
      pulseActive: false,
      pulseAngle: 0,
      pulseVel: 0,
      pulseElapsed: 0,
    };

    const markInteracted = () => {
      markState.lastInputTime = performance.now();
      markState.idleWeight = 0;
    };

    const triggerSpin = (dir: number) => {
      if (markState.pulseActive) return;
      markInteracted();
      markState.pulseActive = true;
      markState.pulseAngle = -dir * Math.PI * 2;
      markState.pulseVel = 0;
      markState.pulseElapsed = 0;
    };

    const onWindowPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointerState.targetX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerState.targetY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    };

    const onSlotPointerDown = (e: PointerEvent) => {
      const target = e.currentTarget as HTMLDivElement;
      target.setPointerCapture(e.pointerId);
      markState.isDragging = true;
      markState.lastX = e.clientX;
      markState.lastY = e.clientY;
      markState.startX = e.clientX;
      markState.startY = e.clientY;
      markState.downTime = performance.now();
      markState.velYaw = 0;
      markState.velPitch = 0;
      markInteracted();
    };

    const onSlotPointerMove = (e: PointerEvent) => {
      if (!markState.isDragging) return;
      const dx = e.clientX - markState.lastX;
      const dy = e.clientY - markState.lastY;
      markState.lastX = e.clientX;
      markState.lastY = e.clientY;
      const dyaw = dx * 0.011;
      const dpitch = dy * 0.0065;
      markState.yaw += dyaw;
      markState.pitch = Math.max(-0.58, Math.min(0.58, markState.pitch + dpitch));
      markState.velYaw = dyaw * 46;
      markState.velPitch = dpitch * 46;
    };

    const onSlotPointerUp = (e: PointerEvent) => {
      if (!markState.isDragging) return;
      markState.isDragging = false;
      const target = e.currentTarget as HTMLDivElement;
      if (target.hasPointerCapture(e.pointerId)) {
        target.releasePointerCapture(e.pointerId);
      }
      const dist = Math.hypot(e.clientX - markState.startX, e.clientY - markState.startY);
      if (dist < 6 && performance.now() - markState.downTime < 260) {
        const rect = target.getBoundingClientRect();
        triggerSpin(e.clientX >= rect.left + rect.width * 0.5 ? 1 : -1);
      }
    };

    const onSlotPointerCancel = () => {
      markState.isDragging = false;
    };

    const onSlotKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        markInteracted();
        markState.yaw -= 0.26;
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        markInteracted();
        markState.yaw += 0.26;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        markInteracted();
        markState.pitch = Math.max(-0.58, markState.pitch - 0.14);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        markInteracted();
        markState.pitch = Math.min(0.58, markState.pitch + 0.14);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerSpin(1);
      }
    };

    window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
    if (slotEl) {
      slotEl.addEventListener('pointerdown', onSlotPointerDown);
      slotEl.addEventListener('pointermove', onSlotPointerMove);
      slotEl.addEventListener('pointerup', onSlotPointerUp);
      slotEl.addEventListener('pointercancel', onSlotPointerCancel);
      slotEl.addEventListener('keydown', onSlotKeyDown);
    }

    const updateScroll = () => {
      const heroRect = container.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, -heroRect.top / Math.max(1, heroRect.height)));
      strandUniforms.uScroll.value = progress;
    };
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });

    let inViewport = true;
    const io = new IntersectionObserver(
      (entries) => {
        inViewport = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(container);

    let contextLost = false;
    let readyFired = false;
    let frameId = 0;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      onFallbackRef.current();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const lowPowerHardware =
      typeof navigator !== 'undefined' &&
      typeof navigator.hardwareConcurrency === 'number' &&
      navigator.hardwareConcurrency <= 4;
    const maxFps = isSoftwareGl || lowPowerHardware ? 30 : 60;
    const minFrameMs = 1000 / maxFps;

    let lastRenderMs = performance.now();
    let elapsed = 0;

    const whiteRgb = new THREE.Color(0xf4f4f4);
    const blueRgb = new THREE.Color(initialPalette.blueHex);
    const purpleRgb = new THREE.Color(initialPalette.purpleHex);
    const blackRgb = new THREE.Color(0x161622);

    const updateIntroGeometry = (tSec: number, isDayTheme: boolean) => {
      // Stage 1: Isolation (0.0 -> 0.9)
      // Stage 2: Connection (0.9 -> 2.1)
      // Stage 3: Assembly (2.1 -> 2.7)
      // Stage 4: Settle (2.7 -> 3.2)

      const ptVisibleAlpha = tSec < 2.1 ? 1 : Math.max(0, 1 - (tSec - 2.1) / 0.42);
      ptPoints.visible = ptVisibleAlpha > 0.01;
      lineSegments.visible = tSec >= 0.85 && ptVisibleAlpha > 0.01;

      if (ptPoints.visible) {
        const baseDotRgb = isDayTheme ? blackRgb : whiteRgb;
        blueRgb.set(isDayTheme ? IDENTITY_PALETTE.blue : IDENTITY_PALETTE.blueHi);
        purpleRgb.set(isDayTheme ? IDENTITY_PALETTE.purple : IDENTITY_PALETTE.purpleSoft);

        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const sx = startCoords[i * 3] + Math.sin(tSec * pSpeeds[i] + pSeeds[i] * 6.28) * 0.35;
          const sy = startCoords[i * 3 + 1] + Math.cos(tSec * pSpeeds[i] * 0.85 + pSeeds[i] * 4.1) * 0.28;
          const sz = startCoords[i * 3 + 2] + Math.sin(tSec * 0.7 + i) * 0.22;

          const tx = targets[i * 3];
          const ty = targets[i * 3 + 1];
          const tz = targets[i * 3 + 2];

          // Staggered arrival across 0.9 -> 2.1s
          const localStart = 0.9 + pSeeds[i] * 0.28;
          const localDur = 0.86;
          const rawPull = Math.max(0, Math.min(1, (tSec - localStart) / localDur));
          const pull = power3InOut(rawPull);

          // Decaying curl swirl orthogonal to motion
          const swirlAmp = Math.sin(rawPull * Math.PI) * (1 - pull) * 0.55;
          const swirlX = Math.cos(pSeeds[i] * 12.0 + tSec * 3.1) * swirlAmp;
          const swirlY = Math.sin(pSeeds[i] * 12.0 + tSec * 2.7) * swirlAmp;

          ptPositions[i * 3] = sx + (tx - sx) * pull + swirlX;
          ptPositions[i * 3 + 1] = sy + (ty - sy) * pull + swirlY;
          ptPositions[i * 3 + 2] = sz + (tz - sz) * pull;

          const cType = pColorTypes[i];
          const targetCol = cType === 2 ? purpleRgb : cType === 1 ? blueRgb : baseDotRgb;
          const baseAlpha = cType === 0 ? 0.35 + 0.55 * pull : 0.45 + 0.5 * pull;
          ptColors[i * 3] = baseDotRgb.r + (targetCol.r - baseDotRgb.r) * (0.35 + 0.65 * pull);
          ptColors[i * 3 + 1] = baseDotRgb.g + (targetCol.g - baseDotRgb.g) * (0.35 + 0.65 * pull);
          ptColors[i * 3 + 2] = baseDotRgb.b + (targetCol.b - baseDotRgb.b) * (0.35 + 0.65 * pull);
          ptAlphas[i] = baseAlpha * ptVisibleAlpha;
        }
        ptPosAttr.needsUpdate = true;
        ptColAttr.needsUpdate = true;
        ptAlphaAttr.needsUpdate = true;
      }

      if (lineSegments.visible) {
        const lineStageIn = Math.max(0, Math.min(1, (tSec - 0.9) / 0.6));
        const lineStageOut = tSec < 2.1 ? 1 : Math.max(0, 1 - (tSec - 2.1) / 0.38);
        for (let e = 0; e < edgeCount; e++) {
          const iA = edgePairs[e * 2];
          const iB = edgePairs[e * 2 + 1];

          const ax = ptPositions[iA * 3];
          const ay = ptPositions[iA * 3 + 1];
          const az = ptPositions[iA * 3 + 2];
          const bx = ptPositions[iB * 3];
          const by = ptPositions[iB * 3 + 1];
          const bz = ptPositions[iB * 3 + 2];

          linePositions[e * 6] = ax;
          linePositions[e * 6 + 1] = ay;
          linePositions[e * 6 + 2] = az;
          linePositions[e * 6 + 3] = bx;
          linePositions[e * 6 + 4] = by;
          linePositions[e * 6 + 5] = bz;

          const dist = Math.hypot(bx - ax, by - ay, bz - az);
          const prox = Math.max(0, Math.min(1, 1.35 - dist * 0.42));
          const colMix = edgeSeeds[e];
          const col = colMix > 0.5 ? purpleRgb : blueRgb;
          const a = prox * lineStageIn * lineStageOut * (isDayTheme ? 0.38 : 0.62);

          for (let v = 0; v < 2; v++) {
            const base = e * 8 + v * 4;
            lineColors[base] = whiteRgb.r + (col.r - whiteRgb.r) * lineStageIn;
            lineColors[base + 1] = whiteRgb.g + (col.g - whiteRgb.g) * lineStageIn;
            lineColors[base + 2] = whiteRgb.b + (col.b - whiteRgb.b) * lineStageIn;
            lineColors[base + 3] = a;
          }
        }
        linePosAttr.needsUpdate = true;
        lineColAttr.needsUpdate = true;
      }

      // Real extruded DF. mark fade-in during Assembly (2.1 -> 2.5s)
      const markFade = Math.max(0, Math.min(1, (tSec - 2.1) / 0.4));
      chromeMaterial.opacity = markFade;
      dotMaterial.opacity = markFade;

      // Key light specular sweep left-to-right across mark during 2.1 -> 2.7s
      if (tSec >= 2.05 && tSec <= 2.75) {
        const sp = Math.max(0, Math.min(1, (tSec - 2.05) / 0.65));
        keyLight.position.set(-7.5 + sp * 15.0, 4.6, 6.8);
        keyLight.intensity = (isSoftwareGl ? 2.2 : 2.1) * (1 + Math.sin(sp * Math.PI) * 0.55);
      } else {
        keyLight.position.set(-4.5, 5.2, 6.4);
        keyLight.intensity = isSoftwareGl ? 2.15 : 1.95;
      }

      // Pink dot appears around 0.9s; pulses ring once during 2.1 -> 2.7s
      const dotAppear = Math.max(0, Math.min(1, (tSec - 0.9) / 0.35));
      dotGlowMat.opacity = dotAppear * (isDayTheme ? 0.36 : 0.78);
      dotGlowSprite.scale.setScalar(dotAppear * (1.4 + 0.8 * markFade));

      if (tSec >= 2.1 && tSec <= 2.72) {
        const rp = (tSec - 2.1) / 0.62;
        pulseRingMesh.scale.setScalar(0.6 + rp * 4.4);
        ringMat.opacity = Math.sin(rp * Math.PI) * (isDayTheme ? 0.55 : 0.82);
      } else {
        ringMat.opacity = 0;
      }
    };

    function afterDraw(cb: () => void) {
      if (!renderer) return;
      const webgl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof webgl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = webgl.fenceSync(webgl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      webgl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) webgl.deleteSync(sync);
          return;
        }
        const state = sync && webgl.getSyncParameter(sync, webgl.SYNC_STATUS);
        if (state === webgl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) webgl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const renderFrame = (now: number) => {
      if (disposed || contextLost || !renderer) return;

      if (document.hidden || !inViewport) {
        lastRenderMs = now;
        frameId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const rawDtMs = now - lastRenderMs;
      if (!isSoftwareGl && rawDtMs < minFrameMs * 0.92 && readyFired) {
        frameId = window.requestAnimationFrame(renderFrame);
        return;
      }

      lastRenderMs = now;
      const dt = Math.min(Math.max(rawDtMs / 1000, 0.008), 0.05);
      elapsed += dt;

      // Ease pointer uniform smoothly
      const ptrAlpha = 1 - Math.exp(-dt * 5.5);
      pointerState.currentX += (pointerState.targetX - pointerState.currentX) * ptrAlpha;
      pointerState.currentY += (pointerState.targetY - pointerState.currentY) * ptrAlpha;
      strandUniforms.uPointer.value.set(pointerState.currentX, pointerState.currentY);
      strandUniforms.uTime.value = elapsed;

      const isDayTheme = themeRef.current === 'day';
      if (playIntro && !introState.completedNotified) {
        updateIntroGeometry(introState.timeSec, isDayTheme);
      }

      // Settlement easing from screen center (0, 0) to hero slot (2.7 -> 3.2s)
      const settleRaw = playIntro
        ? Math.max(0, Math.min(1, (introState.timeSec - 2.7) / 0.5))
        : 1;
      const settleMix = expoOut(settleRaw);

      // Mark physics: drag inertia, 1.5s return-to-float, Enter 360 spin
      if (!markState.isDragging) {
        const sinceInput = now - markState.lastInputTime;
        if (markState.lastInputTime > 0 && sinceInput > 1500) {
          markState.idleWeight = Math.min(1, markState.idleWeight + dt / 1.1);
          markState.pitch += (0.08 - markState.pitch) * (1 - Math.exp(-dt / 0.8));
          const targetYaw = -0.18 + Math.sin(elapsed * 0.45) * 0.24;
          markState.yaw += (targetYaw - markState.yaw) * (1 - Math.exp(-dt * 0.85)) * markState.idleWeight;
        }

        const damp = Math.pow(0.94, dt * 60);
        markState.yaw += markState.velYaw * dt;
        markState.pitch = Math.max(-0.58, Math.min(0.58, markState.pitch + markState.velPitch * dt));
        markState.velYaw *= damp;
        markState.velPitch *= damp;

        if (markState.lastInputTime === 0) {
          markState.yaw = -0.18 + Math.sin(elapsed * 0.45) * 0.24;
        }
      }

      let pulseScale = 1;
      let rimBoost = 1;
      if (markState.pulseActive) {
        markState.pulseElapsed += dt;
        const force = -90 * markState.pulseAngle - 14 * markState.pulseVel;
        markState.pulseVel += force * dt;
        markState.pulseAngle += markState.pulseVel * dt;

        if (markState.pulseElapsed < 0.4) {
          pulseScale = 1 + 0.055 * Math.sin((markState.pulseElapsed / 0.4) * Math.PI);
        }
        if (markState.pulseElapsed < 0.6) {
          const k = 1 - markState.pulseElapsed / 0.6;
          rimBoost = 1 + 0.65 * k * k;
        }
        if (
          markState.pulseElapsed > 0.35 &&
          Math.abs(markState.pulseAngle) < 0.005 &&
          Math.abs(markState.pulseVel) < 0.03
        ) {
          markState.pulseAngle = 0;
          markState.pulseVel = 0;
          markState.pulseActive = false;
        }
      }

      const floatBob = Math.sin(elapsed * 0.95) * 0.09 * settleMix;
      const pitchSway = Math.sin(elapsed * 0.72) * 0.05 * markState.idleWeight;

      const curX = slotLayout.worldX * settleMix;
      const curY = slotLayout.worldY * settleMix + floatBob;
      const curScale = (1.12 + (slotLayout.scale - 1.12) * settleMix) * pulseScale;

      markPivot.position.set(curX, curY, 0);
      markPivot.rotation.set(
        markState.pitch * settleMix + pitchSway,
        (markState.yaw + markState.pulseAngle) * (0.25 + 0.75 * settleMix),
        0
      );
      markPivot.scale.setScalar(curScale);
      markPivot.updateMatrixWorld();

      // Project the pink dot position into UV space so strands bend directly toward it
      _projectedVec.copy(_dotLocalWorld).applyMatrix4(markPivot.matrixWorld).project(markCamera);
      strandUniforms.uFocal.value.set(
        Math.max(0.12, Math.min(0.9, _projectedVec.x * 0.5 + 0.5)),
        Math.max(0.12, Math.min(0.88, _projectedVec.y * 0.5 + 0.5))
      );

      purpleRim.intensity = (isDayTheme ? 18 : 30) * rimBoost;
      blueRim.intensity = (isDayTheme ? 16 : 28) * rimBoost;
      pinkGlowLight.intensity = (isDayTheme ? 6 : 12) * rimBoost;

      // Pass 1: Strand shader into scaled render target
      renderer.setRenderTarget(strandTarget);
      renderer.clear(true, false, false);
      renderer.render(strandScene, orthoCam);

      // Pass 2: Blit onto screen
      renderer.setRenderTarget(null);
      renderer.clear(true, true, false);
      renderer.render(blitScene, orthoCam);

      // Pass 3: Clear depth and render perspective mark + particles
      renderer.clearDepth();
      renderer.render(markScene, markCamera);

      if (!readyFired) {
        readyFired = true;
        onReadyRef.current?.();
      }

      if (isSoftwareGl) {
        afterDraw(() => {
          if (!disposed) {
            renderFrame(performance.now());
          }
        });
      } else {
        frameId = window.requestAnimationFrame(renderFrame);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(strandScene, orthoCam);
      renderer.compile(markScene, markCamera);
    }
    frameId = window.requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      introTl?.kill();
      skipTween?.kill();
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      resizeObserver.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('scroll', updateScroll);
      if (playIntro) {
        window.removeEventListener('keydown', onWindowKeyDown);
      }
      if (slotEl) {
        slotEl.removeEventListener('pointerdown', onSlotPointerDown);
        slotEl.removeEventListener('pointermove', onSlotPointerMove);
        slotEl.removeEventListener('pointerup', onSlotPointerUp);
        slotEl.removeEventListener('pointercancel', onSlotPointerCancel);
        slotEl.removeEventListener('keydown', onSlotKeyDown);
      }

      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.dispose();
        renderer.domElement.remove();
      }
      chromeMaterial.dispose();
      dotMaterial.dispose();
      for (const item of disposables) {
        item.dispose();
      }
    };
  }, [markSlotRef, playIntro]);

  return (
    <>
      <div
        ref={hostRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      />
      {showSkip && (
        <div className="pointer-events-auto absolute bottom-5 start-5 sm:bottom-8 sm:start-8 z-30">
          <button
            type="button"
            onClick={handleSkipClick}
            className={`inline-flex min-h-[44px] items-center justify-center rounded-full border px-4 py-2 text-xs font-semibold backdrop-blur-md transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] ${
              theme === 'day'
                ? 'border-[var(--border-strong)] bg-[var(--white)]/85 text-[var(--black)] hover:border-[var(--blue)]'
                : 'border-[var(--border-dark-strong)] bg-[var(--black)]/80 text-[var(--white)] hover:border-[var(--purple-soft)]'
            }`}
          >
            {isRtl ? 'تخطي الحركة' : 'Skip animation'}
          </button>
        </div>
      )}
    </>
  );
}
