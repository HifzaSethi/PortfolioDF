import * as THREE from 'three';
import { BRAND_DOT, IDENTITY_PALETTE, getCssToken } from '../../config/brand';
import type { DfTheme } from '../../hooks/useTheme';

export interface ProceduralTextureSet {
  brushedRoughnessMap: THREE.CanvasTexture;
  brushedNormalMap: THREE.CanvasTexture;
  matteRoughnessMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
}

export interface DfStudioMaterialSet {
  markBodyMaterial: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial;
  markDotMaterial: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial;
  glassRingMaterial: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial;
  violetRingMaterial: THREE.MeshStandardMaterial;
  blueNodeMaterial: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial;
  plinthMatteMaterial: THREE.MeshStandardMaterial;
  plinthTrimMaterial: THREE.MeshStandardMaterial;
  shadowPlaneMaterial: THREE.MeshBasicMaterial;
  textures: ProceduralTextureSet;
  dispose: () => void;
}

export function isLowPowerDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) {
    return true;
  }
  if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2) {
    return true;
  }
  return false;
}

export function computeClampedDpr(isSoftwareGl: boolean, width: number): number {
  if (isSoftwareGl) return 1;
  const raw = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const cap = width < 768 ? 1.5 : 2;
  return Math.min(raw, cap);
}

export function createBrushedRoughnessTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, 0, 256, 256);

    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let y = 0; y < 256; y++) {
      const v = Math.round(165 + rand() * 75);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, 256, 1);

      // Subtle micro-streak variations for brushed metal realism
      const streaks = 3;
      for (let s = 0; s < streaks; s++) {
        const sx = Math.floor(rand() * 220);
        const sw = 18 + Math.floor(rand() * 48);
        const sv = Math.round(145 + rand() * 95);
        ctx.fillStyle = `rgba(${sv},${sv},${sv},0.42)`;
        ctx.fillRect(sx, y, sw, 1);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createBrushedNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Neutral normal blue (128, 128, 255) with delicate horizontal brushed grain in R/G
    ctx.fillStyle = 'rgb(128, 128, 255)';
    ctx.fillRect(0, 0, 256, 256);

    let seed = 7919;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let y = 0; y < 256; y++) {
      const gy = Math.round(122 + rand() * 12);
      const rx = Math.round(124 + rand() * 8);
      ctx.fillStyle = `rgb(${rx}, ${gy}, 255)`;
      ctx.fillRect(0, y, 256, 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createMatteMineralRoughnessTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#dadada';
    ctx.fillRect(0, 0, 256, 256);

    let seed = 3191;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 3200; i++) {
      const x = Math.floor(rand() * 256);
      const y = Math.floor(rand() * 256);
      const sz = rand() > 0.8 ? 2 : 1;
      const v = Math.round(188 + rand() * 58);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, sz, sz);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 122);
    grad.addColorStop(0.0, 'rgba(1, 1, 2, 0.72)');
    grad.addColorStop(0.45, 'rgba(1, 1, 2, 0.34)');
    grad.addColorStop(0.8, 'rgba(1, 1, 2, 0.08)');
    grad.addColorStop(1.0, 'rgba(1, 1, 2, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createDfStudioMaterials(
  theme: DfTheme,
  isSoftwareGl: boolean,
  maxAnisotropy: number
): DfStudioMaterialSet {
  const isDay = theme === 'day';

  const textures: ProceduralTextureSet = {
    brushedRoughnessMap: createBrushedRoughnessTexture(maxAnisotropy),
    brushedNormalMap: createBrushedNormalTexture(maxAnisotropy),
    matteRoughnessMap: createMatteMineralRoughnessTexture(maxAnisotropy),
    contactShadowMap: createContactShadowTexture(),
  };

  const blackHex = getCssToken('--black', IDENTITY_PALETTE.black);
  const purpleHex = isDay
    ? getCssToken('--accent', '#7D2AE8')
    : getCssToken('--purple', IDENTITY_PALETTE.purple);
  const blueHex = getCssToken('--blue', IDENTITY_PALETTE.blue);
  const pinkHex = getCssToken('--pink', BRAND_DOT);

  // 1. Primary Sculpted DF. Silhouette — Brushed Satin Titanium (high specular contrast against obsidian & gallery stone)
  const markBodyMaterial = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color(isDay ? '#1D1E26' : '#2C3042'),
        metalness: 0.84,
        roughness: 0.22,
        roughnessMap: textures.brushedRoughnessMap,
        normalMap: textures.brushedNormalMap,
        normalScale: new THREE.Vector2(0.16, 0.16),
        envMapIntensity: isDay ? 1.55 : 2.45,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(isDay ? '#181A24' : '#2A2E40'),
        metalness: 0.9,
        roughness: 0.21,
        roughnessMap: textures.brushedRoughnessMap,
        normalMap: textures.brushedNormalMap,
        normalScale: new THREE.Vector2(0.18, 0.18),
        clearcoat: 0.52,
        clearcoatRoughness: 0.11,
        anisotropy: 0.72,
        anisotropyRotation: -0.21,
        reflectivity: 1.0,
        envMapIntensity: isDay ? 1.75 : 2.65,
      });

  // 2. Sculpted Magenta Dot — High-Gloss Ruby-Magenta Lacquer
  const markDotMaterial = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color(pinkHex),
        emissive: new THREE.Color(pinkHex),
        emissiveIntensity: isDay ? 0.14 : 0.34,
        metalness: 0.36,
        roughness: 0.12,
        envMapIntensity: 1.6,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(pinkHex),
        emissive: new THREE.Color(pinkHex),
        emissiveIntensity: isDay ? 0.1 : 0.28,
        metalness: 0.32,
        roughness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        iridescence: 0.26,
        iridescenceIOR: 1.38,
        reflectivity: 1.0,
        envMapIntensity: isDay ? 1.8 : 2.2,
      });

  // 3. Optical Crystal Ring — Real Transmission Glass on GPU, Translucent Crystal Fallback on SoftwareGL
  const glassRingMaterial = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color(isDay ? '#C9BBE6' : '#8A78B8'),
        metalness: 0.12,
        roughness: 0.09,
        transparent: true,
        opacity: isDay ? 0.42 : 0.34,
        depthWrite: false,
        envMapIntensity: 1.5,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(isDay ? '#F8F5FF' : '#DCD6F7'),
        metalness: 0.0,
        roughness: 0.05,
        transmission: 0.92,
        ior: 1.54,
        thickness: 0.65,
        attenuationColor: new THREE.Color(purpleHex),
        attenuationDistance: 2.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        depthWrite: false,
        envMapIntensity: isDay ? 1.6 : 2.0,
      });

  // 4. Calibrated Violet Bezel Ring — Satin Anodized Alloy
  const violetRingMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(purpleHex),
    metalness: 0.85,
    roughness: 0.26,
    roughnessMap: textures.brushedRoughnessMap,
    envMapIntensity: isDay ? 1.5 : 1.9,
  });

  // 5. Electric Blue Calibration Node — Machined Lacquered Cobalt
  const blueNodeMaterial = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color(blueHex),
        emissive: new THREE.Color(blueHex),
        emissiveIntensity: isDay ? 0.1 : 0.24,
        metalness: 0.72,
        roughness: 0.15,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(blueHex),
        emissive: new THREE.Color(blueHex),
        emissiveIntensity: isDay ? 0.08 : 0.22,
        metalness: 0.76,
        roughness: 0.14,
        clearcoat: 0.9,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.9,
      });

  // 6. Matte Architectural Plinth — Deep Matte Basalt / Warm Gallery Stone (Δroughness >= 0.58 vs metal)
  const plinthMatteMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(isDay ? '#D9D3C5' : '#0E0F16'),
    metalness: 0.1,
    roughness: 0.84,
    roughnessMap: textures.matteRoughnessMap,
    envMapIntensity: isDay ? 0.7 : 0.9,
  });

  // 7. Plinth Chamfer Collar — Dark Satin Graphite Trim
  const plinthTrimMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(isDay ? '#4A4B57' : blackHex),
    metalness: 0.68,
    roughness: 0.34,
    roughnessMap: textures.brushedRoughnessMap,
    envMapIntensity: isDay ? 1.2 : 1.5,
  });

  // 8. Soft Contact Shadow Plane
  const shadowPlaneMaterial = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: isDay ? 0.32 : 0.55,
    depthWrite: false,
  });

  const dispose = () => {
    markBodyMaterial.dispose();
    markDotMaterial.dispose();
    glassRingMaterial.dispose();
    violetRingMaterial.dispose();
    blueNodeMaterial.dispose();
    plinthMatteMaterial.dispose();
    plinthTrimMaterial.dispose();
    shadowPlaneMaterial.dispose();
    textures.brushedRoughnessMap.dispose();
    textures.brushedNormalMap.dispose();
    textures.matteRoughnessMap.dispose();
    textures.contactShadowMap.dispose();
  };

  return {
    markBodyMaterial,
    markDotMaterial,
    glassRingMaterial,
    violetRingMaterial,
    blueNodeMaterial,
    plinthMatteMaterial,
    plinthTrimMaterial,
    shadowPlaneMaterial,
    textures,
    dispose,
  };
}

export function applyThemeToMaterials(
  mats: DfStudioMaterialSet,
  theme: DfTheme,
  isSoftwareGl: boolean
): void {
  const isDay = theme === 'day';
  const blackHex = getCssToken('--black', IDENTITY_PALETTE.black);
  const purpleHex = isDay
    ? getCssToken('--accent', '#7D2AE8')
    : getCssToken('--purple', IDENTITY_PALETTE.purple);
  const pinkHex = getCssToken('--pink', BRAND_DOT);

  mats.markBodyMaterial.color.set(isDay ? '#181A24' : '#2A2E40');
  mats.markBodyMaterial.envMapIntensity = isDay ? (isSoftwareGl ? 1.55 : 1.75) : isSoftwareGl ? 2.45 : 2.65;

  mats.markDotMaterial.color.set(pinkHex);
  mats.markDotMaterial.emissive.set(pinkHex);
  mats.markDotMaterial.emissiveIntensity = isDay ? (isSoftwareGl ? 0.14 : 0.1) : isSoftwareGl ? 0.34 : 0.28;
  mats.markDotMaterial.envMapIntensity = isDay ? 1.8 : 2.2;

  if (mats.glassRingMaterial instanceof THREE.MeshPhysicalMaterial && !isSoftwareGl) {
    mats.glassRingMaterial.color.set(isDay ? '#F8F5FF' : '#DCD6F7');
    mats.glassRingMaterial.attenuationColor.set(purpleHex);
    mats.glassRingMaterial.envMapIntensity = isDay ? 1.6 : 2.0;
  } else {
    mats.glassRingMaterial.color.set(isDay ? '#C9BBE6' : '#8A78B8');
    mats.glassRingMaterial.opacity = isDay ? 0.42 : 0.34;
  }

  mats.violetRingMaterial.color.set(purpleHex);
  mats.violetRingMaterial.envMapIntensity = isDay ? 1.5 : 1.9;

  mats.blueNodeMaterial.emissiveIntensity = isDay ? (isSoftwareGl ? 0.1 : 0.08) : isSoftwareGl ? 0.24 : 0.22;

  mats.plinthMatteMaterial.color.set(isDay ? '#D9D3C5' : '#0E0F16');
  mats.plinthMatteMaterial.envMapIntensity = isDay ? 0.7 : 0.9;

  mats.plinthTrimMaterial.color.set(isDay ? '#4A4B57' : blackHex);
  mats.plinthTrimMaterial.envMapIntensity = isDay ? 1.2 : 1.5;

  mats.shadowPlaneMaterial.opacity = isDay ? 0.32 : 0.55;
}
