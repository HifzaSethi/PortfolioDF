import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BRAND_DOT } from '../../config/brand';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme, type DfTheme } from '../../hooks/useTheme';
import { useLanguage } from '../../i18n/useLanguage';
import { detectSoftwareGl } from '../brand/dfMark3D';
import { computeClampedDpr } from './dfMaterials';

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
    // Restraint accent piece tucked cleanly at upper-outer corner
    id: 'tri-ul',
    basePos: [-5.15, 2.38, 0.65],
    scale: 0.34,
    rotSpeed: [0.12, 0.16, -0.08],
    initialRot: [0.4, -0.5, 0.35],
    floatAmp: [0.06, 0.09, 0.05],
    floatFreq: 0.42,
    phase: 0.2,
    parallaxFactor: 0.34,
    smoothK: 0.46,
    lobes: [
      { cx: 0.0, cy: 0.0, cz: 0.0, r: 0.44 },
      { cx: -0.34, cy: 0.28, cz: 0.08, r: 0.34 },
      { cx: 0.36, cy: -0.18, cz: -0.06, r: 0.31 },
    ],
  },
  {
    // Lower-outer right flank droplet (strictly outside main reading corridor)
    id: 's-lr',
    basePos: [5.18, -2.25, 1.15],
    scale: 0.35,
    rotSpeed: [-0.11, -0.14, -0.09],
    initialRot: [0.2, -0.8, 0.55],
    floatAmp: [0.07, 0.09, 0.05],
    floatFreq: 0.4,
    phase: 4.0,
    parallaxFactor: 0.42,
    smoothK: 0.45,
    lobes: [
      { cx: 0.0, cy: 0.0, cz: 0.0, r: 0.38 },
      { cx: -0.26, cy: 0.34, cz: -0.08, r: 0.31 },
      { cx: 0.28, cy: -0.32, cz: 0.08, r: 0.32 },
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
  let d =
    Math.hypot(x - lobes[0].cx, y - lobes[0].cy, z - lobes[0].cz) - lobes[0].r;
  for (let i = 1; i < lobes.length; i++) {
    const l = lobes[i];
    const dl = Math.hypot(x - l.cx, y - l.cy, z - l.cz) - l.r;
    d = smoothMin(d, dl, k);
  }
  return d;
}

/**
 * Generates a watertight C∞-smooth liquid mercury multi-lobe metaball geometry
 * by bisecting rays from the origin onto the analytical smooth-union SDF
 * and computing exact gradient normals for liquid-chrome specular fidelity.
 */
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

    // March inward from outer sphere (t = 2.4) to find outer surface crossing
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

    // Refine root with bisection
    for (let b = 0; b < 16; b++) {
      const mid = 0.5 * (lo + hi);
      const fMid = evalMetaballSdf(dx * mid, dy * mid, dz * mid, lobes, smoothK);
      if (fMid <= 0) {
        lo = mid;
      } else {
        hi = mid;
      }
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

/**
 * Builds sculpted swept liquid-metal ribbon geometry with subtle fluid neck modulation
 * along a spatial Catmull-Rom curve representing connected DF. signals.
 */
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

    // Taper smoothly at both ends and introduce subtle liquid mercury swell lobes along curve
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

interface SharedShaderUniforms {
  uTime: { value: number };
  uThemeMix: { value: number }; // 0 = night, 1 = day
  uCobalt: { value: THREE.Color };
  uViolet: { value: THREE.Color };
  uMagenta: { value: THREE.Color };
}

function attachQuicksilverIridescenceShader(
  material: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial,
  uniforms: SharedShaderUniforms,
  waveAmplitude: number
): void {
  material.customProgramCacheKey = () => `df-quicksilver-${waveAmplitude.toFixed(2)}`;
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

    // Chromatic thin-film Fresnel grazing sheen injected in linear light before ACES tone mapping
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

      // Night: dramatic obsidian-cobalt liquid-chrome rim; Day: softer pearl-violet edge sheen
      float qsRimStrength = mix(1.25, 0.42, uThemeMix);
      float qsCoreGlow = pow(1.0 - qsNdotV, 4.2) * mix(0.6, 0.18, uThemeMix);
      outgoingLight += qsFilm * (qsFresnel * qsRimStrength + qsCoreGlow);
      #include <opaque_fragment>
      `
    );
  };
}

export interface DfHeroFieldBackdropProps {
  placement?: 'section' | 'global';
}

export function DfHeroFieldBackdrop({
  placement = 'global',
}: DfHeroFieldBackdropProps) {
  const { theme } = useTheme();
  const { isRtl } = useLanguage();
  const reducedMotion = useReducedMotion();

  const hostRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const themeRef = useRef<DfTheme>(theme);
  const isRtlRef = useRef<boolean>(isRtl);
  const reducedMotionRef = useRef<boolean>(reducedMotion);

  const updateThemeRef = useRef<((next: DfTheme) => void) | null>(null);
  const updateRtlRef = useRef<((nextRtl: boolean) => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  const [fallbackActive, setFallbackActive] = useState(false);

  themeRef.current = theme;
  isRtlRef.current = isRtl;
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    updateThemeRef.current?.(theme);
    requestRenderRef.current?.();
  }, [theme]);

  useEffect(() => {
    updateRtlRef.current?.(isRtl);
    requestRenderRef.current?.();
  }, [isRtl]);

  useEffect(() => {
    requestRenderRef.current?.();
  }, [reducedMotion]);

  useEffect(() => {
    const host = hostRef.current;
    const mount = mountRef.current;
    if (!host || !mount) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    const gl = renderer.getContext();
    if (!gl) {
      renderer.dispose();
      setFallbackActive(true);
      return;
    }

    const isSoftwareGl = detectSoftwareGl(gl);
    const initialW = Math.max(host.clientWidth, 320);
    const initialH = Math.max(host.clientHeight, 320);
    const getBackdropDpr = (width: number) => {
      const base = computeClampedDpr(isSoftwareGl, width);
      return width < 768 ? Math.min(base, 1.25) : base;
    };

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = themeRef.current === 'day' ? 1.05 : 1.24;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(getBackdropDpr(initialW));
    renderer.setSize(initialW, initialH, false);

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.pointerEvents = 'none';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, initialW / initialH, 0.1, 60);
    const baseCamZ = 9.4;
    camera.position.set(0, 0, baseCamZ);
    camera.lookAt(0, 0, 0);

    // Studio PMREM RoomEnvironment for crisp liquid-metal specular highlights
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.035);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const isDayInit = themeRef.current === 'day';

    // Studio Light Rig calibrated to restrained platinum/graphite chrome + single DF magenta highlight
    const hemiLight = new THREE.HemisphereLight(
      isDayInit ? 0xfbf9f6 : 0xb8bdd0,
      isDayInit ? 0xd2cec4 : 0x07070a,
      isDayInit ? 0.95 : 0.55
    );
    scene.add(hemiLight);

    const silverRim = new THREE.DirectionalLight(
      new THREE.Color(isDayInit ? '#B8BCC8' : '#8E94A8'),
      isDayInit ? 1.25 : 2.3
    );
    silverRim.position.set(-4.5, 4.2, -3.5);
    scene.add(silverRim);

    const keyWash = new THREE.DirectionalLight(
      new THREE.Color(isDayInit ? '#E6E2D8' : '#B7BCCF'),
      isDayInit ? 1.2 : 1.9
    );
    keyWash.position.set(4.8, 3.6, 2.8);
    scene.add(keyWash);

    const magentaEdge = new THREE.DirectionalLight(
      new THREE.Color(BRAND_DOT),
      isDayInit ? 0.65 : 1.55
    );
    magentaEdge.position.set(2.4, -3.6, -2.5);
    scene.add(magentaEdge);

    const coolSpecular = new THREE.DirectionalLight(0xf6f6fa, isDayInit ? 1.45 : 1.85);
    coolSpecular.position.set(-1.5, 5.2, 5.5);
    scene.add(coolSpecular);

    const sharedUniforms: SharedShaderUniforms = {
      uTime: { value: 0 },
      uThemeMix: { value: isDayInit ? 1 : 0 },
      uCobalt: { value: new THREE.Color('#8A8F9E') },
      uViolet: { value: new THREE.Color('#C4C7D4') },
      uMagenta: { value: new THREE.Color(BRAND_DOT) },
    };

    const createChromeMaterial = (waveAmp: number) => {
      const mat = isSoftwareGl
        ? new THREE.MeshStandardMaterial({
            color: new THREE.Color(isDayInit ? '#3E414E' : '#161822'),
            metalness: 0.92,
            roughness: 0.16,
            envMapIntensity: isDayInit ? 1.45 : 2.1,
          })
        : new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(isDayInit ? '#363945' : '#12141E'),
            metalness: 0.96,
            roughness: 0.11,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05,
            iridescence: 0.38,
            iridescenceIOR: 1.42,
            iridescenceThicknessRange: [180, 420],
            reflectivity: 1.0,
            envMapIntensity: isDayInit ? 1.55 : 2.25,
          });
      attachQuicksilverIridescenceShader(mat, sharedUniforms, waveAmp);
      return mat;
    };

    const blobMaterial = createChromeMaterial(0);
    const ribbonMaterial = createChromeMaterial(1.0);

    const geometries: THREE.BufferGeometry[] = [];
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // 1. Minimal outer corner liquid-mercury accent pieces
    interface BlobEntry {
      mesh: THREE.Mesh;
      spec: BlobSpec;
    }
    const blobEntries: BlobEntry[] = [];

    const blobDetail = isSoftwareGl || initialW < 768 ? 3 : 4;
    for (const spec of BLOB_SPECS) {
      const geo = buildSmoothMetaballGeometry(spec.lobes, spec.smoothK, blobDetail);
      geometries.push(geo);
      const mesh = new THREE.Mesh(geo, blobMaterial);
      mesh.scale.setScalar(spec.scale);
      mesh.rotation.set(...spec.initialRot);
      worldGroup.add(mesh);
      blobEntries.push({ mesh, spec });
    }

    // 2. Single sweeping horizon ribbon shifted cleanly along the visual flank (away from reading column)
    const buildSingleRibbon = (dir: number) => {
      const points = [
        new THREE.Vector3(-0.4 * dir, -2.55, -3.5),
        new THREE.Vector3(1.6 * dir, -1.65, -2.85),
        new THREE.Vector3(3.6 * dir, -0.55, -2.4),
        new THREE.Vector3(5.6 * dir, 0.35, -2.8),
        new THREE.Vector3(7.1 * dir, -0.35, -3.4),
      ];
      return buildFluidRibbonGeometry(points, 110, 0.19, 20);
    };

    const initialDir = isRtlRef.current ? -1 : 1;
    let ribbonGeo = buildSingleRibbon(initialDir);
    geometries.push(ribbonGeo);

    const primaryRibbonMesh = new THREE.Mesh(ribbonGeo, ribbonMaterial);
    worldGroup.add(primaryRibbonMesh);

    const layoutBlobs = (aspect: number, rtl: boolean) => {
      const dir = rtl ? -1 : 1;
      const spreadX = THREE.MathUtils.clamp(aspect / 1.55, 0.56, 1.08);
      const compactScale = aspect < 0.72 ? 0.64 : aspect < 0.9 ? 0.76 : 1.0;
      const yStretch = aspect < 0.72 ? 1.18 : aspect < 0.9 ? 1.06 : 1.0;
      const ribbonYScale = aspect < 0.9 ? 0.74 : 1.0;

      for (const entry of blobEntries) {
        const [bx, by, bz] = entry.spec.basePos;
        entry.mesh.position.set(bx * spreadX * dir, by * yStretch, bz);
        entry.mesh.scale.setScalar(entry.spec.scale * compactScale);
      }

      primaryRibbonMesh.scale.y = ribbonYScale;
    };

    layoutBlobs(initialW / initialH, isRtlRef.current);

    const tmpMetal = new THREE.Color();
    const tmpHemiSky = new THREE.Color();
    const tmpHemiGround = new THREE.Color();
    const tmpRim = new THREE.Color();
    const tmpKey = new THREE.Color();
    let targetThemeForTween: DfTheme = themeRef.current;
    let themeTweenLeft = 0;

    const snapBackdropTheme = (nextTheme: DfTheme) => {
      const day = nextTheme === 'day';
      sharedUniforms.uThemeMix.value = day ? 1 : 0;

      renderer!.toneMappingExposure = day ? 1.02 : 1.18;
      hemiLight.color.setHex(day ? 0xfbf9f6 : 0xb8bdd0);
      hemiLight.groundColor.setHex(day ? 0xd2cec4 : 0x07070a);
      hemiLight.intensity = day ? 0.95 : 0.55;

      silverRim.color.set(day ? '#B8BCC8' : '#8E94A8');
      silverRim.intensity = day ? 1.25 : 2.3;
      keyWash.color.set(day ? '#E6E2D8' : '#B7BCCF');
      keyWash.intensity = day ? 1.2 : 1.9;
      magentaEdge.intensity = day ? 0.65 : 1.55;
      coolSpecular.intensity = day ? 1.45 : 1.85;

      const metalHex = day ? '#363945' : '#12141E';
      blobMaterial.color.set(metalHex);
      blobMaterial.envMapIntensity = day ? 1.55 : 2.25;
      ribbonMaterial.color.set(metalHex);
      ribbonMaterial.envMapIntensity = day ? 1.45 : 2.15;
    };

    const tweenBackdropTheme = (nextTheme: DfTheme, alpha: number) => {
      const day = nextTheme === 'day';
      sharedUniforms.uThemeMix.value = THREE.MathUtils.lerp(
        sharedUniforms.uThemeMix.value,
        day ? 1 : 0,
        alpha
      );
      renderer!.toneMappingExposure = THREE.MathUtils.lerp(
        renderer!.toneMappingExposure,
        day ? 1.02 : 1.18,
        alpha
      );
      tmpHemiSky.setHex(day ? 0xfbf9f6 : 0xb8bdd0);
      tmpHemiGround.setHex(day ? 0xd2cec4 : 0x07070a);
      hemiLight.color.lerp(tmpHemiSky, alpha);
      hemiLight.groundColor.lerp(tmpHemiGround, alpha);
      hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, day ? 0.95 : 0.55, alpha);

      tmpRim.set(day ? '#B8BCC8' : '#8E94A8');
      silverRim.color.lerp(tmpRim, alpha);
      silverRim.intensity = THREE.MathUtils.lerp(silverRim.intensity, day ? 1.25 : 2.3, alpha);

      tmpKey.set(day ? '#E6E2D8' : '#B7BCCF');
      keyWash.color.lerp(tmpKey, alpha);
      keyWash.intensity = THREE.MathUtils.lerp(keyWash.intensity, day ? 1.2 : 1.9, alpha);
      magentaEdge.intensity = THREE.MathUtils.lerp(magentaEdge.intensity, day ? 0.65 : 1.55, alpha);
      coolSpecular.intensity = THREE.MathUtils.lerp(coolSpecular.intensity, day ? 1.45 : 1.85, alpha);

      tmpMetal.set(day ? '#363945' : '#12141E');
      blobMaterial.color.lerp(tmpMetal, alpha);
      blobMaterial.envMapIntensity = THREE.MathUtils.lerp(
        blobMaterial.envMapIntensity,
        day ? 1.55 : 2.25,
        alpha
      );
      ribbonMaterial.color.lerp(tmpMetal, alpha);
      ribbonMaterial.envMapIntensity = THREE.MathUtils.lerp(
        ribbonMaterial.envMapIntensity,
        day ? 1.45 : 2.15,
        alpha
      );
    };

    updateThemeRef.current = (nextTheme: DfTheme) => {
      targetThemeForTween = nextTheme;
      if (reducedMotionRef.current) {
        snapBackdropTheme(nextTheme);
        themeTweenLeft = 0;
      } else {
        themeTweenLeft = 0.55;
      }
    };

    updateRtlRef.current = (nextRtl: boolean) => {
      const nextDir = nextRtl ? -1 : 1;
      const prevGeo = ribbonGeo;
      ribbonGeo = buildSingleRibbon(nextDir);
      geometries.push(ribbonGeo);
      primaryRibbonMesh.geometry = ribbonGeo;
      prevGeo.dispose();
      layoutBlobs(camera.aspect || 1.5, nextRtl);
    };

    let disposed = false;
    let contextLost = false;
    let frameId = 0;
    let inViewport = true;
    let renderBusy = false;
    let renderDirty = false;

    const motionState = {
      pointerTargetX: 0,
      pointerTargetY: 0,
      pointerX: 0,
      pointerY: 0,
      scrollTarget: 0,
      scrollDamped: 0,
      elapsed: 0,
      lastFrameMs: performance.now(),
    };

    const drawScene = () => {
      if (!renderer || disposed || contextLost) return;
      renderer.render(scene, camera);
    };

    function afterDraw(cb: () => void) {
      if (!renderer || disposed) return;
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
        const status = sync && webgl.getSyncParameter(sync, webgl.SYNC_STATUS);
        if (status === webgl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) webgl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const applyPose = (t: number) => {
      const aspect = camera.aspect || 1.5;
      const spreadX = THREE.MathUtils.clamp(aspect / 1.55, 0.52, 1.08);
      const yStretch = aspect < 0.72 ? 1.2 : aspect < 0.9 ? 1.08 : 1.0;
      const motionScale = aspect < 0.9 ? 0.78 : 1.0;
      const dir = isRtlRef.current ? -1 : 1;
      const scrollPhase = placement === 'global' ? motionState.scrollDamped : 0;

      sharedUniforms.uTime.value = t + scrollPhase * 1.4;

      for (const entry of blobEntries) {
        const { spec, mesh } = entry;
        const [bx, by, bz] = spec.basePos;
        const [ax, ay, az] = spec.floatAmp;
        const [rx, ry, rz] = spec.rotSpeed;
        const [ix, iy, iz] = spec.initialRot;

        const floatX = Math.sin(t * spec.floatFreq + spec.phase) * ax * motionScale;
        const floatY = Math.cos(t * spec.floatFreq * 0.85 + spec.phase) * ay * motionScale;
        const floatZ = Math.sin(t * spec.floatFreq * 0.65 + spec.phase * 1.3) * az * motionScale;
        const scrollDriftY = Math.sin(scrollPhase * 2.2 + spec.phase) * 0.24 * spec.parallaxFactor * motionScale;

        mesh.position.set(
          bx * spreadX * dir + floatX + motionState.pointerX * spec.parallaxFactor,
          by * yStretch + floatY + scrollDriftY + motionState.pointerY * (spec.parallaxFactor * 0.72),
          bz + floatZ
        );
        mesh.rotation.set(
          ix + t * rx + scrollPhase * 0.35,
          iy + t * ry + scrollPhase * 0.45,
          iz + t * rz
        );
      }

      camera.position.x = THREE.MathUtils.clamp(motionState.pointerX * 0.28, -0.35, 0.35);
      camera.position.y = THREE.MathUtils.clamp(
        motionState.pointerY * 0.16 - scrollPhase * 0.18,
        -0.32,
        0.32
      );
      camera.lookAt(0, 0, 0);
    };

    const requestRender = () => {
      if (disposed || contextLost || !renderer) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame(() => {
        if (disposed || contextLost) {
          renderBusy = false;
          return;
        }
        renderDirty = false;
        applyPose(motionState.elapsed);
        drawScene();
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };
    requestRenderRef.current = requestRender;

    const updateSize = () => {
      if (!renderer || disposed) return;
      const w = Math.max(host.clientWidth, 320);
      const h = Math.max(host.clientHeight, 320);
      const aspect = Math.max(0.45, w / h);

      renderer.setPixelRatio(getBackdropDpr(w));
      renderer.setSize(w, h, false);

      camera.aspect = aspect;
      camera.position.z = aspect < 0.85 ? baseCamZ * 1.15 : baseCamZ;
      camera.updateProjectionMatrix();

      layoutBlobs(aspect, isRtlRef.current);

      if (reducedMotionRef.current) {
        requestRender();
      }
    };

    let resizeRaf = 0;
    const resizeObserver = new ResizeObserver(() => {
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        updateSize();
      });
    });
    resizeObserver.observe(host);

    const scheduleNext = () => {
      if (disposed || contextLost || reducedMotionRef.current) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      frameId = 0;
      if (disposed || contextLost) return;

      if (reducedMotionRef.current) {
        requestRender();
        return;
      }

      if (document.hidden || !inViewport) {
        motionState.lastFrameMs = performance.now();
        return;
      }

      const now = performance.now();
      const dt = THREE.MathUtils.clamp((now - motionState.lastFrameMs) / 1000, 0.008, 0.05);
      motionState.lastFrameMs = now;
      motionState.elapsed += dt;

      if (themeTweenLeft > 0) {
        themeTweenLeft = Math.max(0, themeTweenLeft - dt);
        const alpha = 1 - Math.exp(-8.5 * dt);
        tweenBackdropTheme(targetThemeForTween, alpha);
        if (themeTweenLeft === 0) {
          snapBackdropTheme(targetThemeForTween);
        }
      }

      motionState.pointerX = THREE.MathUtils.damp(
        motionState.pointerX,
        motionState.pointerTargetX,
        4.2,
        dt
      );
      motionState.pointerY = THREE.MathUtils.damp(
        motionState.pointerY,
        motionState.pointerTargetY,
        4.2,
        dt
      );
      motionState.scrollDamped = THREE.MathUtils.damp(
        motionState.scrollDamped,
        motionState.scrollTarget,
        3.6,
        dt
      );

      applyPose(motionState.elapsed);
      drawScene();
      scheduleNext();
    };

    const io =
      placement === 'global'
        ? null
        : new IntersectionObserver(
            (entries) => {
              const visible = entries[0]?.isIntersecting ?? true;
              inViewport = visible;
              if (visible && !reducedMotionRef.current && !frameId && !disposed) {
                motionState.lastFrameMs = performance.now();
                scheduleNext();
              }
            },
            { threshold: 0.02 }
          );
    io?.observe(host);

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || reducedMotionRef.current) return;
      motionState.pointerTargetX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      motionState.pointerTargetY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    };

    const onScroll = () => {
      if (placement !== 'global' || reducedMotionRef.current) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      motionState.scrollTarget = THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1);
    };
    onScroll();

    const onVisibilityChange = () => {
      if (!document.hidden && inViewport && !reducedMotionRef.current && !frameId && !disposed) {
        motionState.lastFrameMs = performance.now();
        scheduleNext();
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      setFallbackActive(true);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // Draw initial frame synchronously
    updateSize();
    applyPose(0);
    drawScene();

    if (!reducedMotionRef.current) {
      scheduleNext();
    }

    return () => {
      disposed = true;
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        frameId = 0;
      }
      if (resizeRaf) {
        window.cancelAnimationFrame(resizeRaf);
      }
      resizeObserver.disconnect();
      io?.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (renderer?.domElement) {
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      }

      for (const geom of geometries) {
        geom.dispose();
      }
      blobMaterial.dispose();
      ribbonMaterial.dispose();
      envTarget.dispose();
      scene.clear();

      if (renderer?.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      renderer?.dispose();
      updateThemeRef.current = null;
      updateRtlRef.current = null;
      requestRenderRef.current = null;
    };
  }, [placement]);

  const isDay = theme === 'day';

  // Contrast scrim protecting body typography (keeps copy zone calm & crisp)
  const scrimStyle =
    placement === 'global'
      ? isDay
        ? 'radial-gradient(ellipse 84% 78% at 50% 48%, rgba(244,242,238,0.82) 0%, rgba(244,242,238,0.62) 56%, rgba(244,242,238,0.34) 100%)'
        : 'radial-gradient(ellipse 84% 78% at 50% 48%, rgba(7,7,10,0.68) 0%, rgba(7,7,10,0.46) 56%, rgba(7,7,10,0.22) 100%)'
      : isDay
        ? isRtl
          ? 'linear-gradient(265deg, rgba(244,242,238,0.92) 0%, rgba(244,242,238,0.74) 46%, rgba(244,242,238,0.24) 78%, transparent 100%)'
          : 'linear-gradient(95deg, rgba(244,242,238,0.92) 0%, rgba(244,242,238,0.74) 46%, rgba(244,242,238,0.24) 78%, transparent 100%)'
        : isRtl
          ? 'linear-gradient(265deg, rgba(7,7,10,0.88) 0%, rgba(7,7,10,0.64) 46%, rgba(7,7,10,0.2) 78%, transparent 100%)'
          : 'linear-gradient(95deg, rgba(7,7,10,0.88) 0%, rgba(7,7,10,0.64) 46%, rgba(7,7,10,0.2) 78%, transparent 100%)';

  // Subtle single-accent outer aura — zero competing purple/cobalt gradients
  const perimeterGlowStyle = isDay
    ? 'radial-gradient(ellipse 52% 40% at 88% 96%, rgba(226,51,137,0.045) 0%, transparent 72%)'
    : 'radial-gradient(ellipse 58% 42% at 88% 96%, rgba(226,51,137,0.085) 0%, transparent 74%)';

  const canvasMaskStyle = isRtl
    ? 'linear-gradient(260deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.36) 44%, rgba(0,0,0,0.95) 82%)'
    : 'linear-gradient(100deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.36) 44%, rgba(0,0,0,0.95) 82%)';

  const positionClass =
    placement === 'global'
      ? 'pointer-events-none fixed inset-0 z-0 overflow-hidden select-none'
      : 'pointer-events-none absolute inset-0 z-[2] overflow-hidden select-none';

  return (
    <div ref={hostRef} aria-hidden="true" className={positionClass}>
      {/* 1. Subtle single-accent corner ambient aura */}
      <div
        className="absolute inset-0"
        style={{ backgroundImage: perimeterGlowStyle }}
      />

      {/* 2. Restrained 3D accent chrome sculpture masked cleanly out of text column */}
      {!fallbackActive ? (
        <div
          ref={mountRef}
          className="absolute inset-0 h-full w-full"
          style={{
            WebkitMaskImage: canvasMaskStyle,
            maskImage: canvasMaskStyle,
          }}
        />
      ) : null}

      {/* 3. Contrast protection scrim */}
      <div
        className="absolute inset-0 max-sm:bg-[var(--bg-page)]/28"
        style={{ backgroundImage: scrimStyle }}
      />
    </div>
  );
}

export default DfHeroFieldBackdrop;
