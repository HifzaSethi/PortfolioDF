import * as THREE from 'three';
import { BRAND_DOT } from '../../config/brand';
import type { DfTheme } from '../../hooks/useTheme';
import type { SceneThemePalette } from './types';

export function buildThemePalette(theme: DfTheme): SceneThemePalette {
  const isDay = theme === 'day';
  if (isDay) {
    return {
      isDay: true,
      backdrop: '#EAE7E0',
      fog: '#EAE7E0',
      metalPrimary: '#1A1E29',
      metalChrome: '#C8CDD8',
      metalDark: '#262A36',
      architecturalStone: '#CFCAC0',
      glassTint: '#D8DDE8',
      glassEdge: '#1E2A48',
      magenta: '#C41C6F',
      magentaSoft: '#E23389',
      blue: '#0057FF',
      blueHi: '#2970FF',
      hemiSky: '#FFFFFF',
      hemiGround: '#C9C2B6',
      keyLight: '#FFF8F0',
      rimLight: '#D8E1F0',
      exposure: 1.06,
    };
  }
  return {
    isDay: false,
    backdrop: '#07070A',
    fog: '#07070A',
    metalPrimary: '#202433',
    metalChrome: '#DCE1EC',
    metalDark: '#0D0F16',
    architecturalStone: '#151822',
    glassTint: '#8FA0C0',
    glassEdge: '#6DA4FF',
    magenta: BRAND_DOT,
    magentaSoft: '#EC56A0',
    blue: '#0057FF',
    blueHi: '#2970FF',
    hemiSky: '#C4D2FF',
    hemiGround: '#090910',
    keyLight: '#FFF5EB',
    rimLight: '#A8B8E0',
    exposure: 1.18,
  };
}

/** Smooth 2nd-order damped spring for weighty physical transitions */
export class SpringVec3 {
  readonly pos = new THREE.Vector3();
  readonly vel = new THREE.Vector3();
  readonly target = new THREE.Vector3();

  constructor(
    public stiffness = 115,
    public damping = 18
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

  snap(x: number, y: number, z: number): void {
    this.pos.set(x, y, z);
    this.target.set(x, y, z);
    this.vel.set(0, 0, 0);
  }
}

/** Simple deterministic PRNG so scenes never flicker or mismatch across reloads */
export function createSeededRandom(seedInit: number): () => number {
  let seed = seedInit >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export interface ProceduralSurfaceMaps {
  brushedRoughness: THREE.CanvasTexture;
  brushedNormal: THREE.CanvasTexture;
  mineralRoughness: THREE.CanvasTexture;
  mineralBump: THREE.CanvasTexture;
  reticleMap: THREE.CanvasTexture;
  softGlowMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralSurfaceMaps(maxAnisotropy: number): ProceduralSurfaceMaps {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));

  // 1. Directional brushed metal roughness
  const brCanvas = document.createElement('canvas');
  brCanvas.width = 256;
  brCanvas.height = 256;
  const brCtx = brCanvas.getContext('2d');
  if (brCtx) {
    const rand = createSeededRandom(4219);
    brCtx.fillStyle = '#c4c4c4';
    brCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const base = Math.round(148 + rand() * 82);
      brCtx.fillStyle = `rgb(${base},${base},${base})`;
      brCtx.fillRect(0, y, 256, 1);
      for (let s = 0; s < 4; s++) {
        const sx = Math.floor(rand() * 210);
        const sw = 16 + Math.floor(rand() * 64);
        const sv = Math.round(120 + rand() * 110);
        brCtx.fillStyle = `rgba(${sv},${sv},${sv},0.46)`;
        brCtx.fillRect(sx, y, sw, 1);
      }
    }
  }
  const brushedRoughness = new THREE.CanvasTexture(brCanvas);
  brushedRoughness.colorSpace = THREE.NoColorSpace;
  brushedRoughness.wrapS = THREE.RepeatWrapping;
  brushedRoughness.wrapT = THREE.RepeatWrapping;
  brushedRoughness.repeat.set(2, 2);
  brushedRoughness.anisotropy = aniso;

  // 2. Brushed normal micro-grooves
  const bnCanvas = document.createElement('canvas');
  bnCanvas.width = 256;
  bnCanvas.height = 256;
  const bnCtx = bnCanvas.getContext('2d');
  if (bnCtx) {
    const rand = createSeededRandom(7919);
    bnCtx.fillStyle = 'rgb(128,128,255)';
    bnCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const gy = Math.round(118 + rand() * 20);
      const rx = Math.round(124 + rand() * 8);
      bnCtx.fillStyle = `rgb(${rx},${gy},255)`;
      bnCtx.fillRect(0, y, 256, 1);
    }
  }
  const brushedNormal = new THREE.CanvasTexture(bnCanvas);
  brushedNormal.colorSpace = THREE.NoColorSpace;
  brushedNormal.wrapS = THREE.RepeatWrapping;
  brushedNormal.wrapT = THREE.RepeatWrapping;
  brushedNormal.repeat.set(3, 3);
  brushedNormal.anisotropy = aniso;

  // 3. Architectural matte stone / basalt micro-grain roughness & bump
  const mrCanvas = document.createElement('canvas');
  mrCanvas.width = 256;
  mrCanvas.height = 256;
  const mrCtx = mrCanvas.getContext('2d');
  const mbCanvas = document.createElement('canvas');
  mbCanvas.width = 256;
  mbCanvas.height = 256;
  const mbCtx = mbCanvas.getContext('2d');
  if (mrCtx && mbCtx) {
    const rand = createSeededRandom(9137);
    mrCtx.fillStyle = '#d4d4d4';
    mrCtx.fillRect(0, 0, 256, 256);
    mbCtx.fillStyle = '#808080';
    mbCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
      const x = Math.floor(rand() * 256);
      const y = Math.floor(rand() * 256);
      const sz = rand() > 0.85 ? 2 : 1;
      const v = Math.round(175 + rand() * 72);
      mrCtx.fillStyle = `rgb(${v},${v},${v})`;
      mrCtx.fillRect(x, y, sz, sz);
      const bv = Math.round(92 + rand() * 72);
      mbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      mbCtx.fillRect(x, y, sz, sz);
    }
    // Fine architectural seam lines
    mbCtx.strokeStyle = 'rgba(40,40,40,0.45)';
    mbCtx.lineWidth = 1;
    mbCtx.strokeRect(0.5, 0.5, 255, 255);
    mbCtx.beginPath();
    mbCtx.moveTo(0, 128.5);
    mbCtx.lineTo(256, 128.5);
    mbCtx.stroke();
  }
  const mineralRoughness = new THREE.CanvasTexture(mrCanvas);
  mineralRoughness.colorSpace = THREE.NoColorSpace;
  mineralRoughness.wrapS = THREE.RepeatWrapping;
  mineralRoughness.wrapT = THREE.RepeatWrapping;
  mineralRoughness.repeat.set(2, 2);
  mineralRoughness.anisotropy = aniso;

  const mineralBump = new THREE.CanvasTexture(mbCanvas);
  mineralBump.colorSpace = THREE.NoColorSpace;
  mineralBump.wrapS = THREE.RepeatWrapping;
  mineralBump.wrapT = THREE.RepeatWrapping;
  mineralBump.repeat.set(2, 2);
  mineralBump.anisotropy = aniso;

  // 4. Precision optical calibration reticle dial (transparent radial SVG-style texture)
  const rtCanvas = document.createElement('canvas');
  rtCanvas.width = 512;
  rtCanvas.height = 512;
  const rtCtx = rtCanvas.getContext('2d');
  if (rtCtx) {
    rtCtx.clearRect(0, 0, 512, 512);
    const cx = 256;
    const cy = 256;
    rtCtx.strokeStyle = 'rgba(220,226,240,0.45)';
    rtCtx.lineWidth = 1.25;
    [136, 196, 224, 242].forEach((r, idx) => {
      rtCtx.beginPath();
      rtCtx.setLineDash(idx === 1 ? [6, 8] : []);
      rtCtx.arc(cx, cy, r, 0, Math.PI * 2);
      rtCtx.stroke();
    });
    rtCtx.setLineDash([]);
    // Precision degree ticks
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const major = i % 6 === 0;
      const r0 = major ? 210 : 218;
      const r1 = 224;
      rtCtx.strokeStyle = major ? 'rgba(226,51,137,0.75)' : 'rgba(220,226,240,0.32)';
      rtCtx.lineWidth = major ? 1.8 : 1;
      rtCtx.beginPath();
      rtCtx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      rtCtx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      rtCtx.stroke();
    }
    // Cardinal crosshairs
    rtCtx.strokeStyle = 'rgba(41,112,255,0.42)';
    rtCtx.lineWidth = 1;
    for (let c = 0; c < 4; c++) {
      const a = (c * Math.PI) / 2;
      rtCtx.beginPath();
      rtCtx.moveTo(cx + Math.cos(a) * 145, cy + Math.sin(a) * 145);
      rtCtx.lineTo(cx + Math.cos(a) * 188, cy + Math.sin(a) * 188);
      rtCtx.stroke();
    }
  }
  const reticleMap = new THREE.CanvasTexture(rtCanvas);
  reticleMap.colorSpace = THREE.SRGBColorSpace;
  reticleMap.anisotropy = aniso;

  // 5. Soft radial volumetric glow sprite (zero harsh edges)
  const sgCanvas = document.createElement('canvas');
  sgCanvas.width = 256;
  sgCanvas.height = 256;
  const sgCtx = sgCanvas.getContext('2d');
  if (sgCtx) {
    sgCtx.clearRect(0, 0, 256, 256);
    const g = sgCtx.createRadialGradient(128, 128, 4, 128, 128, 124);
    g.addColorStop(0.0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.24, 'rgba(255,255,255,0.48)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.12)');
    g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    sgCtx.fillStyle = g;
    sgCtx.fillRect(0, 0, 256, 256);
  }
  const softGlowMap = new THREE.CanvasTexture(sgCanvas);
  softGlowMap.colorSpace = THREE.SRGBColorSpace;

  return {
    brushedRoughness,
    brushedNormal,
    mineralRoughness,
    mineralBump,
    reticleMap,
    softGlowMap,
    dispose: () => {
      brushedRoughness.dispose();
      brushedNormal.dispose();
      mineralRoughness.dispose();
      mineralBump.dispose();
      reticleMap.dispose();
      softGlowMap.dispose();
    },
  };
}

/**
 * Single-pass optical quartz glass shader (avoids expensive multi-pass transmission FBO)
 * Produces realistic fresnel reflections, chromatic edge shimmer, and crisp inner depth.
 */
export function createOpticalGlassShaderMaterial(
  palette: SceneThemePalette,
  options?: { opacity?: number; tintHex?: string; edgeHex?: string; accentHex?: string }
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: options?.opacity ?? (palette.isDay ? 0.34 : 0.24) },
      uTint: { value: new THREE.Color(options?.tintHex ?? palette.glassTint) },
      uEdge: { value: new THREE.Color(options?.edgeHex ?? palette.blueHi) },
      uAccent: { value: new THREE.Color(options?.accentHex ?? palette.magentaSoft) },
      uDayMix: { value: palette.isDay ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uTint;
      uniform vec3 uEdge;
      uniform vec3 uAccent;
      uniform float uDayMix;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec2 vUv;
      void main() {
        vec3 N = normalize(vNormalV);
        vec3 V = normalize(vViewPos);
        float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 2.6);
        float sheen = smoothstep(0.68, 0.99, sin(vUv.x * 6.283 + vUv.y * 4.0 + uTime * 0.45) * 0.5 + 0.5);
        vec3 rimColor = mix(uEdge, uAccent, smoothstep(0.2, 0.85, vUv.x + N.y * 0.35));
        vec3 color = mix(uTint * mix(0.75, 0.52, uDayMix), rimColor, fresnel * 0.88 + sheen * 0.22);
        // Subtle specular sweep highlight
        vec3 L = normalize(vec3(-0.4, 0.72, 0.65));
        vec3 H = normalize(L + V);
        float spec = pow(max(abs(dot(N, H)), 0.0), 42.0);
        color += vec3(1.0, 0.98, 1.0) * spec * mix(0.85, 0.55, uDayMix);
        float alpha = clamp(uOpacity * 0.35 + fresnel * (uOpacity * 1.65) + spec * 0.35, 0.0, 0.92);
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });
}

/**
 * Animated optical fiber-optic conduit shader with traveling magenta & electric-blue light pulses
 */
export function createConduitPulseMaterial(
  colorA: string,
  colorB: string,
  speed = 0.65,
  baseOpacity = 0.16
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
      uSpeed: { value: speed },
      uBaseOpacity: { value: baseOpacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uSpeed;
      uniform float uBaseOpacity;
      varying vec2 vUv;
      void main() {
        float u = vUv.x;
        float t1 = fract(u - uTime * uSpeed);
        float t2 = fract(u - uTime * (uSpeed * 0.65) + 0.45);
        float pulse1 = smoothstep(0.0, 0.08, t1) * (1.0 - smoothstep(0.08, 0.24, t1));
        float pulse2 = smoothstep(0.0, 0.06, t2) * (1.0 - smoothstep(0.06, 0.18, t2));
        float endFade = smoothstep(0.0, 0.06, u) * smoothstep(1.0, 0.94, u);
        vec3 baseCol = mix(uColorA, uColorB, u);
        vec3 pulseCol = uColorA * pulse1 * 1.4 + uColorB * pulse2 * 1.2 + vec3(1.0) * (pulse1 * 0.35);
        float alpha = clamp((uBaseOpacity + pulse1 * 0.85 + pulse2 * 0.65) * endFade * uIntensity, 0.0, 1.0);
        gl_FragColor = vec4(baseCol * 0.65 + pulseCol, alpha);
      }
    `,
  });
}

/**
 * Volumetric-looking light cone shader (smooth axial & fresnel fade, zero hard geometry edge)
 */
export function createVolumetricBeamMaterial(
  colorHex: string,
  opacity = 0.22
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vec3 N = normalize(vNormalV);
        vec3 V = normalize(vViewPos);
        float rim = pow(clamp(abs(dot(N, V)), 0.0, 1.0), 1.6);
        float axial = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.06, vUv.y);
        float shimmer = 0.9 + 0.1 * sin(vUv.x * 18.84 + uTime * 0.9);
        float a = rim * axial * uOpacity * shimmer;
        gl_FragColor = vec4(uColor, clamp(a, 0.0, 1.0));
      }
    `,
  });
}

/**
 * Builds a subtle ambient micro-particle field for spatial depth
 */
export function createAmbientParticles(
  count: number,
  radiusMin: number,
  radiusMax: number,
  colorA: string,
  colorB: string,
  seed = 1337,
  size = 0.032
): THREE.Points {
  const rand = createSeededRandom(seed);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const cA = new THREE.Color(colorA);
  const cB = new THREE.Color(colorB);
  const tmp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const r = radiusMin + Math.pow(rand(), 0.72) * (radiusMax - radiusMin);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.68;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) * 0.8;
    const mix = rand();
    tmp.copy(cA).lerp(cB, mix > 0.72 ? mix : 0.12);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size,
    vertexColors: true,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

/**
 * Creates a chamfered rounded-rect ExtrudeGeometry centered cleanly at origin
 */
export function createBeveledPlateGeometry(
  width: number,
  height: number,
  radius: number,
  depth: number,
  bevelSize = 0.025
): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw * 0.45, hh * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 4,
    curveSegments: 12,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a chamfered hexagonal or octagonal machined ring frame with inner aperture
 */
export function createMachinedCollarGeometry(
  outerR: number,
  innerR: number,
  sides: number,
  depth: number,
  bevel = 0.018
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + Math.PI / sides;
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const hole = new THREE.Path();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + Math.PI / sides;
    const x = Math.cos(a) * innerR;
    const y = Math.sin(a) * innerR;
    if (i === 0) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/** Dispose every geometry/material inside a Group cleanly */
export function disposeObjectTree(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      geometries.add(mesh.geometry);
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => materials.add(m));
      } else {
        materials.add(mesh.material);
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}
