import * as THREE from 'three';
import {
  createAmbientParticles,
  createConduitPulseMaterial,
  createOpticalGlassShaderMaterial,
  createProceduralSurfaceMaps,
  disposeObjectTree,
} from '../proceduralKit';
import type { SceneBuildContext, SceneModule, SceneThemePalette, SceneUpdateInput } from '../types';

/**
 * GrowthMarketingScene — Compounding Helical Flywheel
 * A sculpted 5-stage continuous titanium loop encircled by glowing optical pulses
 * and orbiting compounding spheres representing full-lifecycle growth returning to CX.
 */
export function createGrowthMarketingScene(ctx: SceneBuildContext): SceneModule {
  const { palette, isMobile, isSoftwareGl, maxAnisotropy } = ctx;
  const root = new THREE.Group();
  root.name = 'GrowthFlywheelScene';

  const maps = createProceduralSurfaceMaps(maxAnisotropy);
  const wheel = new THREE.Group();
  root.add(wheel);

  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#1A1E2B' : '#262C3E'),
    metalness: 0.92,
    roughness: 0.2,
    roughnessMap: maps.brushedRoughness,
    clearcoat: 0.65,
    envMapIntensity: 2.35,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#2E3446' : '#D5DCE8'),
    metalness: 0.96,
    roughness: 0.09,
    clearcoat: 1.0,
    envMapIntensity: 2.5,
  });

  const glassMat = createOpticalGlassShaderMaterial(palette, {
    opacity: palette.isDay ? 0.3 : 0.25,
    tintHex: palette.glassTint,
    edgeHex: palette.magentaSoft,
    accentHex: palette.blueHi,
  });

  // 5 Segmented sculpted collar arcs representing the 5 lifecycle stages
  const segmentMats: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 5; i++) {
    const startAngle = (i / 5) * Math.PI * 2;
    const segArc = (Math.PI * 2) / 5 - 0.14;
    const segGeo = new THREE.TorusGeometry(2.15, 0.16, 20, 40, segArc);
    const segMesh = new THREE.Mesh(segGeo, i % 2 === 0 ? titaniumMat : chromeMat);
    segMesh.rotation.z = startAngle;
    wheel.add(segMesh);

    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(i % 2 === 0 ? palette.magenta : palette.blueHi),
      emissive: new THREE.Color(i % 2 === 0 ? palette.magenta : palette.blue),
      emissiveIntensity: 0.45,
      metalness: 0.42,
      roughness: 0.15,
    });
    const trim = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.025, 10, 36, segArc), accentMat);
    trim.rotation.z = startAngle;
    wheel.add(trim);
    segmentMats.push(accentMat);
  }

  // Secondary glass Mobius-inspired tilted orbit ring
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.09, 20, 80), glassMat);
  innerRing.rotation.set(0.65, -0.35, 0);
  wheel.add(innerRing);

  // Traveling glowing signal conduit hugging the flywheel loop
  const pulsePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    pulsePts.push(new THREE.Vector3(Math.cos(a) * 2.15, Math.sin(a) * 2.15, Math.sin(a * 2) * 0.28));
  }
  const pulseMat = createConduitPulseMaterial(palette.magenta, palette.blueHi, 0.58, 0.34);
  wheel.add(
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pulsePts, true), 96, 0.024, 8, true), pulseMat)
  );

  // Orbiting compounding spheres that subtly grow each pass
  const beads: THREE.Mesh[] = [];
  const beadGeo = new THREE.SphereGeometry(0.14, 24, 24);
  for (let b = 0; b < 5; b++) {
    const m = new THREE.Mesh(beadGeo, b % 2 === 0 ? segmentMats[0] : segmentMats[1]);
    wheel.add(m);
    beads.push(m);
  }

  const particles = createAmbientParticles(
    isMobile ? 60 : isSoftwareGl ? 95 : 190,
    3.4,
    10.5,
    palette.magentaSoft,
    palette.blueHi,
    7907,
    0.03
  );
  root.add(particles);

  const update = (input: SceneUpdateInput) => {
    const { dt, elapsed, scrollProgress, pointerX, pointerY, isRtl, aspect, camera, dotAccentLight } = input;
    const dir = isRtl ? -1 : 1;
    const scale = isMobile ? 0.58 : THREE.MathUtils.clamp(aspect / 1.55, 0.78, 1.05);

    wheel.scale.setScalar(scale);
    wheel.position.x = THREE.MathUtils.damp(wheel.position.x, isMobile ? 0 : 1.7 * dir, 3.8, dt);
    wheel.position.y = THREE.MathUtils.damp(wheel.position.y, isMobile ? 0.65 : 0.05, 3.8, dt);
    wheel.rotation.z = -(scrollProgress * Math.PI * 1.6 + elapsed * 0.22) * dir;
    wheel.rotation.y = THREE.MathUtils.damp(wheel.rotation.y, -0.34 * dir + pointerX * 0.28, 3.6, dt);
    wheel.rotation.x = THREE.MathUtils.damp(wheel.rotation.x, 0.22 + pointerY * 0.22, 3.6, dt);

    innerRing.rotation.z = elapsed * 0.35;
    glassMat.uniforms.uTime.value = elapsed;
    pulseMat.uniforms.uTime.value = elapsed;

    const activeStage = Math.min(4, Math.floor(scrollProgress * 5));
    segmentMats.forEach((m, i) => {
      m.emissiveIntensity = THREE.MathUtils.damp(m.emissiveIntensity, i === activeStage ? 1.5 : 0.35, 4.8, dt);
    });

    beads.forEach((b, i) => {
      const a = elapsed * (0.65 + scrollProgress * 0.45) + (i / 5) * Math.PI * 2;
      b.position.set(Math.cos(a) * 2.15, Math.sin(a) * 2.15, Math.sin(a * 2) * 0.32);
      b.scale.setScalar(0.75 + (i / 5) * 0.55);
    });

    dotAccentLight.position.set(wheel.position.x, 0.2, 2.1);
    dotAccentLight.intensity = palette.isDay ? 2.5 : 5.0;
    particles.rotation.y = elapsed * 0.015;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerX * 0.34, 3.4, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.14 + pointerY * 0.2, 3.4, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, isMobile ? 11.8 : 9.0, 3.4, dt);
    camera.lookAt(wheel.position.x * 0.22, 0, 0);
  };

  const onThemeChange = (nextPalette: SceneThemePalette) => {
    titaniumMat.color.set(nextPalette.isDay ? '#1A1E2B' : '#262C3E');
    chromeMat.color.set(nextPalette.isDay ? '#2E3446' : '#D5DCE8');
    glassMat.uniforms.uTint.value.set(nextPalette.glassTint);
    glassMat.uniforms.uDayMix.value = nextPalette.isDay ? 1.0 : 0.0;
    pulseMat.uniforms.uColorA.value.set(nextPalette.magenta);
    pulseMat.uniforms.uColorB.value.set(nextPalette.blueHi);
  };

  return {
    id: 'growth-marketing',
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
