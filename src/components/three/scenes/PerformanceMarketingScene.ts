import * as THREE from 'three';
import {
  createAmbientParticles,
  createBeveledPlateGeometry,
  createProceduralSurfaceMaps,
  createVolumetricBeamMaterial,
  disposeObjectTree,
} from '../proceduralKit';
import type { SceneBuildContext, SceneModule, SceneThemePalette, SceneUpdateInput } from '../types';

/**
 * PerformanceMarketingScene — Kinetic Allocation Louvers
 * Six monumental anodized louver blades in a curved colonnade rebalance smoothly
 * across channel selection and scroll, visualizing dynamic budget allocation.
 */
export function createPerformanceMarketingScene(ctx: SceneBuildContext): SceneModule {
  const { palette, isMobile, isSoftwareGl, maxAnisotropy } = ctx;
  const root = new THREE.Group();
  root.name = 'PerformanceLouversScene';

  const maps = createProceduralSurfaceMaps(maxAnisotropy);
  const rig = new THREE.Group();
  root.add(rig);

  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#1A1E2B' : '#232838'),
    metalness: 0.92,
    roughness: 0.24,
    roughnessMap: maps.brushedRoughness,
    normalMap: maps.brushedNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    clearcoat: 0.55,
    envMapIntensity: 2.3,
  });

  const blades: { pivot: THREE.Group; stripMat: THREE.MeshStandardMaterial; isBlue: boolean; index: number }[] = [];
  const bladeGeo = createBeveledPlateGeometry(0.88, 4.1, 0.06, 0.14, 0.02);
  const stripGeo = new THREE.BoxGeometry(0.036, 3.85, 0.16);

  for (let i = 0; i < 6; i++) {
    const t = i / 5 - 0.5;
    const pivot = new THREE.Group();
    pivot.position.set(t * 5.2, 0, Math.abs(t) * -1.4);

    const blade = new THREE.Mesh(bladeGeo, titaniumMat);
    pivot.add(blade);

    const isBlue = i % 2 === 1;
    const stripMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isBlue ? palette.blueHi : palette.magenta),
      emissive: new THREE.Color(isBlue ? palette.blue : palette.magenta),
      emissiveIntensity: 0.35,
      metalness: 0.4,
      roughness: 0.14,
    });
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.position.x = 0.44;
    pivot.add(strip);

    rig.add(pivot);
    blades.push({ pivot, stripMat, isBlue, index: i });
  }

  // Sweeping light plane behind louvers
  const glowMat = createVolumetricBeamMaterial(palette.blueHi, 0.22);
  const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 5.4), glowMat);
  glowPlane.position.set(0, 0, -2.4);
  rig.add(glowPlane);

  const particles = createAmbientParticles(
    isMobile ? 60 : isSoftwareGl ? 95 : 190,
    3.5,
    10.5,
    palette.blueHi,
    palette.magentaSoft,
    6101,
    0.03
  );
  root.add(particles);

  const update = (input: SceneUpdateInput) => {
    const { dt, elapsed, scrollProgress, pointerX, pointerY, isRtl, aspect, events, camera, dotAccentLight } = input;
    const dir = isRtl ? -1 : 1;
    const scale = isMobile ? 0.56 : THREE.MathUtils.clamp(aspect / 1.55, 0.78, 1.05);

    const activeChannel =
      events.performanceChannelIndex >= 0
        ? events.performanceChannelIndex % 6
        : Math.min(5, Math.floor(scrollProgress * 6));

    rig.scale.setScalar(scale);
    rig.position.x = THREE.MathUtils.damp(rig.position.x, isMobile ? 0 : 1.75 * dir, 3.8, dt);
    rig.position.y = THREE.MathUtils.damp(rig.position.y, isMobile ? 0.65 : 0.05, 3.8, dt);
    rig.rotation.y = THREE.MathUtils.damp(rig.rotation.y, -0.28 * dir + pointerX * 0.16, 3.8, dt);

    for (const b of blades) {
      const isActive = b.index === activeChannel;
      const wave = Math.sin(elapsed * 0.65 + b.index * 0.7 + scrollProgress * Math.PI * 1.5) * 0.14;
      const targetAngle = (isActive ? 0.12 : 0.88) * dir + wave;
      b.pivot.rotation.y = THREE.MathUtils.damp(b.pivot.rotation.y, targetAngle, 4.6, dt);
      b.pivot.position.z = THREE.MathUtils.damp(
        b.pivot.position.z,
        Math.abs(b.index / 5 - 0.5) * -1.4 + (isActive ? 0.65 : 0),
        4.6,
        dt
      );
      b.stripMat.emissiveIntensity = THREE.MathUtils.damp(
        b.stripMat.emissiveIntensity,
        isActive ? 1.7 : palette.isDay ? 0.2 : 0.38,
        5.0,
        dt
      );
    }

    glowMat.uniforms.uTime.value = elapsed;
    dotAccentLight.position.set(rig.position.x, 0.4, 2.2);
    dotAccentLight.intensity = palette.isDay ? 2.4 : 4.8;
    particles.rotation.y = elapsed * 0.015;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerX * 0.34, 3.4, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.18 + pointerY * 0.22, 3.4, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, isMobile ? 12.2 : 9.4, 3.4, dt);
    camera.lookAt(rig.position.x * 0.22, 0, 0);
  };

  const onThemeChange = (nextPalette: SceneThemePalette) => {
    titaniumMat.color.set(nextPalette.isDay ? '#1A1E2B' : '#232838');
    glowMat.uniforms.uColor.value.set(nextPalette.blueHi);
    for (const b of blades) {
      b.stripMat.color.set(b.isBlue ? nextPalette.blueHi : nextPalette.magenta);
      b.stripMat.emissive.set(b.isBlue ? nextPalette.blue : nextPalette.magenta);
    }
  };

  return {
    id: 'performance-marketing',
    root,
    update,
    onThemeChange,
    onRtlChange: () => {},
    onResize: () => {},
    dispose: () => {
      disposeObjectTree(root);
      maps.dispose();
    },
  };
}
