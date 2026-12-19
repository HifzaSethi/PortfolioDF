import * as THREE from 'three';
import {
  createAmbientParticles,
  createBeveledPlateGeometry,
  createConduitPulseMaterial,
  createOpticalGlassShaderMaterial,
  createProceduralSurfaceMaps,
  disposeObjectTree,
} from '../proceduralKit';
import type { SceneBuildContext, SceneModule, SceneThemePalette, SceneUpdateInput } from '../types';

/**
 * DigitalTransformationScene — Architectural Systems Chassis
 * Five modular structural architecture blocks initially floating apart out of alignment
 * physically lock into one unified operating core with illuminated fiber-optic bridges.
 */
export function createDigitalTransformationScene(ctx: SceneBuildContext): SceneModule {
  const { palette, isMobile, isSoftwareGl, maxAnisotropy } = ctx;
  const root = new THREE.Group();
  root.name = 'DigitalTransformationChassisScene';

  const maps = createProceduralSurfaceMaps(maxAnisotropy);
  const chassis = new THREE.Group();
  root.add(chassis);

  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#1A1F2E' : '#23293A'),
    metalness: 0.9,
    roughness: 0.24,
    roughnessMap: maps.brushedRoughness,
    normalMap: maps.brushedNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    clearcoat: 0.55,
    envMapIntensity: 2.25,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#2E3446' : '#D5DCE8'),
    metalness: 0.96,
    roughness: 0.1,
    clearcoat: 1.0,
    envMapIntensity: 2.5,
  });

  const glassMat = createOpticalGlassShaderMaterial(palette, {
    opacity: palette.isDay ? 0.34 : 0.28,
    tintHex: palette.glassTint,
    edgeHex: palette.blueHi,
    accentHex: palette.magentaSoft,
  });

  const explodedCoords = [
    new THREE.Vector3(0, 0, 0),          // 0: Core Platform
    new THREE.Vector3(-2.6, 1.85, 0.9),  // 1: Data & Analytics
    new THREE.Vector3(2.55, 1.65, -0.7), // 2: Web & Commerce
    new THREE.Vector3(-2.45, -1.7, -0.8),// 3: CRM & Retention
    new THREE.Vector3(2.65, -1.6, 0.85), // 4: Automation & AI
  ];

  const lockedCoords = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-1.32, 0.92, 0.22),
    new THREE.Vector3(1.32, 0.92, -0.22),
    new THREE.Vector3(-1.32, -0.92, -0.22),
    new THREE.Vector3(1.32, -0.92, 0.22),
  ];

  const blocks: { group: THREE.Group; coreMat: THREE.MeshStandardMaterial; conduitMat: THREE.ShaderMaterial | null; isBlue: boolean; index: number }[] = [];
  const outerGeo = createBeveledPlateGeometry(1.18, 0.88, 0.12, 0.64, 0.025);
  const innerGeo = createBeveledPlateGeometry(0.84, 0.54, 0.08, 0.72, 0.015);
  const flangeGeo = createBeveledPlateGeometry(1.26, 0.09, 0.02, 0.72, 0.01);

  for (let i = 0; i < 5; i++) {
    const isBlue = i % 2 === 1;
    const g = new THREE.Group();
    const housing = new THREE.Mesh(outerGeo, i === 0 ? chromeMat : titaniumMat);
    const windowCore = new THREE.Mesh(innerGeo, glassMat);
    const flange = new THREE.Mesh(flangeGeo, chromeMat);
    flange.position.y = 0.45;

    const coreMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(i === 0 || !isBlue ? palette.magenta : palette.blueHi),
      emissive: new THREE.Color(i === 0 || !isBlue ? palette.magenta : palette.blue),
      emissiveIntensity: i === 0 ? 0.85 : 0.35,
      metalness: 0.45,
      roughness: 0.15,
    });
    const sparkBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.76), coreMat);

    g.add(housing, windowCore, flange, sparkBar);
    g.position.copy(explodedCoords[i]);
    chassis.add(g);

    let conduitMat: THREE.ShaderMaterial | null = null;
    if (i > 0) {
      const curve = new THREE.CatmullRomCurve3([
        lockedCoords[i].clone(),
        lockedCoords[i].clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 0, i % 2 === 0 ? 0.35 : -0.35)),
        new THREE.Vector3(0, 0, 0),
      ]);
      conduitMat = createConduitPulseMaterial(
        isBlue ? palette.blueHi : palette.magenta,
        palette.magentaSoft,
        0.62,
        0.24
      );
      const bridge = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.028, 8, false), conduitMat);
      chassis.add(bridge);
    }

    blocks.push({ group: g, coreMat, conduitMat, isBlue, index: i });
  }

  const particles = createAmbientParticles(
    isMobile ? 60 : isSoftwareGl ? 95 : 190,
    3.6,
    11.0,
    palette.blueHi,
    palette.magentaSoft,
    8089,
    0.03
  );
  root.add(particles);

  const update = (input: SceneUpdateInput) => {
    const { dt, elapsed, scrollProgress, pointerX, pointerY, isRtl, aspect, events, camera, dotAccentLight } = input;
    const dir = isRtl ? -1 : 1;
    const scale = isMobile ? 0.56 : THREE.MathUtils.clamp(aspect / 1.55, 0.78, 1.05);

    const lockProgress = THREE.MathUtils.smoothstep(scrollProgress, 0.1, 0.65);
    const activePillar = events.transformPillarIndex >= 0 ? events.transformPillarIndex % 5 : -1;

    chassis.scale.setScalar(scale);
    chassis.position.x = THREE.MathUtils.damp(chassis.position.x, isMobile ? 0 : 1.7 * dir, 3.8, dt);
    chassis.position.y = THREE.MathUtils.damp(chassis.position.y, isMobile ? 0.65 : 0.05, 3.8, dt);
    chassis.rotation.y = THREE.MathUtils.damp(chassis.rotation.y, -0.45 * dir + pointerX * 0.28 + elapsed * 0.06, 3.6, dt);
    chassis.rotation.x = THREE.MathUtils.damp(chassis.rotation.x, 0.24 + pointerY * 0.18, 3.6, dt);

    for (const b of blocks) {
      const tx = THREE.MathUtils.lerp(explodedCoords[b.index].x, lockedCoords[b.index].x, lockProgress) * dir;
      const ty = THREE.MathUtils.lerp(explodedCoords[b.index].y, lockedCoords[b.index].y, lockProgress);
      const tz = THREE.MathUtils.lerp(explodedCoords[b.index].z, lockedCoords[b.index].z, lockProgress);
      const isActive = b.index === activePillar;

      b.group.position.set(
        THREE.MathUtils.damp(b.group.position.x, tx, 4.4, dt),
        THREE.MathUtils.damp(b.group.position.y, ty + Math.sin(elapsed * 0.8 + b.index) * 0.05 * (1 - lockProgress), 4.4, dt),
        THREE.MathUtils.damp(b.group.position.z, tz + (isActive ? 0.65 : 0), 4.4, dt)
      );
      b.coreMat.emissiveIntensity = THREE.MathUtils.damp(
        b.coreMat.emissiveIntensity,
        isActive ? 1.8 : 0.35 + lockProgress * 0.55,
        5.0,
        dt
      );
      if (b.conduitMat) {
        b.conduitMat.uniforms.uTime.value = elapsed;
        b.conduitMat.uniforms.uIntensity.value = THREE.MathUtils.damp(
          b.conduitMat.uniforms.uIntensity.value,
          0.18 + lockProgress * 1.15 + (isActive ? 0.55 : 0),
          4.5,
          dt
        );
      }
    }

    glassMat.uniforms.uTime.value = elapsed;
    dotAccentLight.position.set(chassis.position.x, 0.2, 2.0);
    dotAccentLight.intensity = palette.isDay ? 2.5 : 5.0;
    particles.rotation.y = elapsed * 0.015;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerX * 0.36, 3.4, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.6 + pointerY * 0.24, 3.4, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, (isMobile ? 12.6 : 9.4) - lockProgress * 1.1, 3.4, dt);
    camera.lookAt(chassis.position.x * 0.22, 0, 0);
  };

  const onThemeChange = (nextPalette: SceneThemePalette) => {
    titaniumMat.color.set(nextPalette.isDay ? '#1A1F2E' : '#23293A');
    chromeMat.color.set(nextPalette.isDay ? '#2E3446' : '#D5DCE8');
    glassMat.uniforms.uTint.value.set(nextPalette.glassTint);
    glassMat.uniforms.uDayMix.value = nextPalette.isDay ? 1.0 : 0.0;
    for (const b of blocks) {
      b.coreMat.color.set(b.index === 0 || !b.isBlue ? nextPalette.magenta : nextPalette.blueHi);
      b.coreMat.emissive.set(b.index === 0 || !b.isBlue ? nextPalette.magenta : nextPalette.blue);
    }
  };

  return {
    id: 'digital-transformation',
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
