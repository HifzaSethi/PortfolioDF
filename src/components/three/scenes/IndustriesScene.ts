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

interface SectorEnvironment {
  group: THREE.Group;
  capMat: THREE.MeshStandardMaterial;
  accentRim: THREE.Mesh;
  basePos: THREE.Vector3;
  conduitMat: THREE.ShaderMaterial;
  index: number;
  isBlue: boolean;
}

const SECTOR_COUNT = 9;

/**
 * IndustriesScene — Connected Environments
 * Nine bespoke architectural terraced landscape tiles connected by glowing optical transit
 * conduits forming a continuous horizontal field. Each tile has its own distinct stepped
 * structural form (never generic icons floating in space).
 */
export function createIndustriesScene(ctx: SceneBuildContext): SceneModule {
  const { palette, isMobile, isSoftwareGl, maxAnisotropy } = ctx;
  const root = new THREE.Group();
  root.name = 'IndustriesEnvironmentsScene';

  const maps = createProceduralSurfaceMaps(maxAnisotropy);

  const basaltMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.isDay ? '#CFCBC1' : '#141720'),
    metalness: 0.18,
    roughness: 0.78,
    roughnessMap: maps.mineralRoughness,
    bumpMap: maps.mineralBump,
    bumpScale: 0.03,
    envMapIntensity: palette.isDay ? 0.8 : 1.1,
  });

  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#1D2230' : '#2C3346'),
    metalness: 0.9,
    roughness: 0.22,
    roughnessMap: maps.brushedRoughness,
    clearcoat: 0.55,
    envMapIntensity: palette.isDay ? 1.55 : 2.3,
  });

  const glassMat = createOpticalGlassShaderMaterial(palette, {
    opacity: palette.isDay ? 0.3 : 0.24,
    tintHex: palette.glassTint,
    edgeHex: palette.blueHi,
    accentHex: palette.magentaSoft,
  });

  const campusGroup = new THREE.Group();
  root.add(campusGroup);

  // Subtle expansive datum base grid underneath all 9 environments
  const gridGeo = new THREE.PlaneGeometry(24, 24, 18, 18);
  const gridMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(palette.isDay ? '#2B3142' : '#4E5D82'),
    wireframe: true,
    transparent: true,
    opacity: palette.isDay ? 0.08 : 0.14,
    depthWrite: false,
  });
  const gridPlane = new THREE.Mesh(gridGeo, gridMat);
  gridPlane.rotation.x = -Math.PI / 2;
  gridPlane.position.y = -0.32;
  campusGroup.add(gridPlane);

  const environments: SectorEnvironment[] = [];
  const spacing = 2.45;
  const plinthGeo = createBeveledPlateGeometry(2.02, 0.22, 0.14, 2.02, 0.025);

  for (let i = 0; i < SECTOR_COUNT; i++) {
    const row = Math.floor(i / 3) - 1;
    const col = (i % 3) - 1;
    const isBlue = i % 2 === 1;
    const basePos = new THREE.Vector3(col * spacing, 0, row * spacing);

    const group = new THREE.Group();
    group.position.copy(basePos);

    // Architectural terrain plinth
    const plinth = new THREE.Mesh(plinthGeo, basaltMat);
    plinth.position.y = -0.14;
    plinth.receiveShadow = !isSoftwareGl && !isMobile;
    group.add(plinth);

    const capMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isBlue ? palette.blueHi : palette.magenta),
      emissive: new THREE.Color(isBlue ? palette.blue : palette.magenta),
      emissiveIntensity: palette.isDay ? 0.18 : 0.35,
      metalness: 0.42,
      roughness: 0.18,
    });

    // Unique procedural architectural silhouette per sector (9 distinct mini-environments)
    const archVariant = i % 9;
    if (archVariant === 0) {
      // Real Estate / Architecture — stepped twin towers + skybridge
      const t1 = new THREE.Mesh(createBeveledPlateGeometry(0.46, 1.35, 0.04, 0.46, 0.015), titaniumMat);
      t1.position.set(-0.34, 0.65, -0.18);
      const t2 = new THREE.Mesh(createBeveledPlateGeometry(0.42, 0.96, 0.04, 0.42, 0.015), glassMat);
      t2.position.set(0.32, 0.45, 0.22);
      const bridge = new THREE.Mesh(createBeveledPlateGeometry(0.76, 0.08, 0.02, 0.22, 0.01), capMat);
      bridge.position.set(0, 0.78, 0.02);
      group.add(t1, t2, bridge);
    } else if (archVariant === 1) {
      // Hospitality / Tourism — terraced colonnade courtyard
      for (let k = 0; k < 4; k++) {
        const colMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.9, 16), titaniumMat);
        const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
        colMesh.position.set(Math.cos(a) * 0.5, 0.42, Math.sin(a) * 0.5);
        group.add(colMesh);
      }
      const canopy = new THREE.Mesh(createBeveledPlateGeometry(1.26, 0.08, 0.06, 1.26, 0.012), glassMat);
      canopy.position.y = 0.88;
      group.add(canopy);
    } else if (archVariant === 2) {
      // Retail / E-commerce — stacked display gallery pavilions
      for (let s = 0; s < 3; s++) {
        const shelf = new THREE.Mesh(
          createBeveledPlateGeometry(1.28 - s * 0.24, 0.12, 0.05, 0.98 - s * 0.18, 0.012),
          s === 1 ? glassMat : titaniumMat
        );
        shelf.position.set((s - 1) * 0.12, 0.16 + s * 0.26, (s - 1) * 0.08);
        group.add(shelf);
      }
    } else if (archVariant === 3) {
      // Finance / FinTech — concentric precision vault discs
      for (let d = 0; d < 3; d++) {
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.68 - d * 0.18, 0.68 - d * 0.18, 0.16, 32),
          d === 2 ? capMat : d === 1 ? glassMat : titaniumMat
        );
        disc.position.y = 0.1 + d * 0.22;
        group.add(disc);
      }
    } else if (archVariant === 4) {
      // Healthcare / Wellness — luminous double helical arches
      for (let h = 0; h < 2; h++) {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 16, 48, Math.PI), h === 0 ? titaniumMat : glassMat);
        arch.position.set(0, 0.02, (h - 0.5) * 0.42);
        arch.rotation.y = (h - 0.5) * 0.35;
        group.add(arch);
      }
    } else if (archVariant === 5) {
      // Automotive / Mobility — swept aerodynamic fin blades
      for (let f = 0; f < 4; f++) {
        const fin = new THREE.Mesh(createBeveledPlateGeometry(0.12, 0.48 + f * 0.12, 0.03, 1.15, 0.012), f === 2 ? glassMat : titaniumMat);
        fin.position.set((f - 1.5) * 0.34, 0.22 + f * 0.06, 0);
        fin.rotation.z = -0.18;
        group.add(fin);
      }
    } else if (archVariant === 6) {
      // Education / Knowledge — ascending stepped amphitheater
      for (let st = 0; st < 4; st++) {
        const step = new THREE.Mesh(createBeveledPlateGeometry(1.36, 0.16 + st * 0.16, 0.03, 0.28, 0.012), st === 3 ? capMat : basaltMat);
        step.position.set(0, 0.08 + st * 0.08, -0.45 + st * 0.3);
        group.add(step);
      }
    } else if (archVariant === 7) {
      // Technology / SaaS — hovering glass prism array
      for (let p = 0; p < 3; p++) {
        const prism = new THREE.Mesh(createBeveledPlateGeometry(0.95, 0.1, 0.08, 0.95, 0.012), p === 1 ? glassMat : titaniumMat);
        prism.position.y = 0.2 + p * 0.28;
        prism.rotation.y = p * 0.45;
        group.add(prism);
      }
    } else {
      // Luxury / F&B — sculptural fluted monolith plinth + ruby crown
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.96, 12), titaniumMat);
      col.position.y = 0.48;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.025, 12, 48), capMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.72;
      group.add(col, halo);
    }

    // Fine perimeter illumination edge on top of each tile
    const accentRim = new THREE.Mesh(
      createBeveledPlateGeometry(2.08, 0.025, 0.14, 2.08, 0.004),
      capMat
    );
    accentRim.position.y = -0.02;
    group.add(accentRim);

    // Connecting glowing conduit back toward central campus node
    const conduitCurve = new THREE.CatmullRomCurve3([
      basePos.clone().add(new THREE.Vector3(0, -0.08, 0)),
      basePos.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, -0.22, 0)),
      new THREE.Vector3(0, -0.08, 0),
    ]);
    const conduitMat = createConduitPulseMaterial(
      isBlue ? palette.blueHi : palette.magenta,
      palette.blueHi,
      0.42 + (i % 3) * 0.1,
      0.18
    );
    if (i !== 4) {
      const cMesh = new THREE.Mesh(
        new THREE.TubeGeometry(conduitCurve, 28, 0.016, 6, false),
        conduitMat
      );
      campusGroup.add(cMesh);
    }

    campusGroup.add(group);
    environments.push({ group, capMat, accentRim, basePos, conduitMat, index: i, isBlue });
  }

  const particles = createAmbientParticles(
    isMobile ? 65 : isSoftwareGl ? 105 : 210,
    4.0,
    12.5,
    palette.blueHi,
    palette.magentaSoft,
    8821,
    0.032
  );
  root.add(particles);

  const update = (input: SceneUpdateInput) => {
    const {
      dt,
      elapsed,
      scrollProgress,
      pointerX,
      pointerY,
      isRtl,
      aspect,
      events,
      camera,
      dotAccentLight,
      reducedMotion,
    } = input;

    const dir = isRtl ? -1 : 1;
    const scale = isMobile ? 0.56 : THREE.MathUtils.clamp(aspect / 1.55, 0.78, 1.05);

    const activeIdx =
      events.industryIndex >= 0
        ? events.industryIndex % SECTOR_COUNT
        : Math.min(SECTOR_COUNT - 1, Math.floor(scrollProgress * SECTOR_COUNT));

    campusGroup.scale.setScalar(scale);
    campusGroup.position.x = THREE.MathUtils.damp(
      campusGroup.position.x,
      isMobile ? 0 : 1.15 * dir,
      3.8,
      dt
    );
    campusGroup.position.y = THREE.MathUtils.damp(
      campusGroup.position.y,
      (isMobile ? -0.45 : -0.65) + (reducedMotion ? 0 : Math.sin(elapsed * 0.45) * 0.04),
      3.8,
      dt
    );
    campusGroup.rotation.y = THREE.MathUtils.damp(
      campusGroup.rotation.y,
      -0.46 * dir + scrollProgress * 0.55 * dir + pointerX * 0.22,
      3.5,
      dt
    );

    glassMat.uniforms.uTime.value = elapsed;

    for (const env of environments) {
      const isActive = env.index === activeIdx;
      const targetY = isActive ? 0.58 : 0;
      env.group.position.x = env.basePos.x * dir;
      env.group.position.y = THREE.MathUtils.damp(env.group.position.y, targetY, 5.0, dt);
      env.group.scale.setScalar(
        THREE.MathUtils.damp(env.group.scale.x, isActive ? 1.1 : 0.96, 5.0, dt)
      );
      env.capMat.emissiveIntensity = THREE.MathUtils.damp(
        env.capMat.emissiveIntensity,
        isActive ? 1.4 : palette.isDay ? 0.14 : 0.28,
        5.0,
        dt
      );
      env.conduitMat.uniforms.uTime.value = elapsed;
      env.conduitMat.uniforms.uIntensity.value = THREE.MathUtils.damp(
        env.conduitMat.uniforms.uIntensity.value,
        isActive ? 1.35 : 0.24,
        4.5,
        dt
      );
    }

    dotAccentLight.position.set(
      campusGroup.position.x + environments[activeIdx].basePos.x * dir * scale,
      1.6,
      environments[activeIdx].basePos.z * scale + 1.0
    );
    dotAccentLight.intensity = palette.isDay ? 2.6 : 5.2;

    particles.rotation.y = elapsed * 0.015;

    const camZ = (isMobile ? 13.0 : 10.6) - scrollProgress * 1.45;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerX * 0.45, 3.4, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 4.35 + pointerY * 0.35 - scrollProgress * 0.85, 3.4, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, camZ, 3.4, dt);
    camera.lookAt(campusGroup.position.x * 0.35, 0.1, 0);
  };

  const onThemeChange = (nextPalette: SceneThemePalette) => {
    basaltMat.color.set(nextPalette.isDay ? '#CFCBC1' : '#141720');
    titaniumMat.color.set(nextPalette.isDay ? '#1D2230' : '#2C3346');
    gridMat.color.set(nextPalette.isDay ? '#2B3142' : '#4E5D82');
    glassMat.uniforms.uTint.value.set(nextPalette.glassTint);
    glassMat.uniforms.uDayMix.value = nextPalette.isDay ? 1.0 : 0.0;
    for (const env of environments) {
      env.capMat.color.set(env.isBlue ? nextPalette.blueHi : nextPalette.magenta);
      env.capMat.emissive.set(env.isBlue ? nextPalette.blue : nextPalette.magenta);
      env.conduitMat.uniforms.uColorA.value.set(env.isBlue ? nextPalette.blueHi : nextPalette.magenta);
      env.conduitMat.uniforms.uColorB.value.set(nextPalette.blueHi);
    }
  };

  return {
    id: 'industries',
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
