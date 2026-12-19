import * as THREE from 'three';
import {
  createAmbientParticles,
  createBeveledPlateGeometry,
  createConduitPulseMaterial,
  createMachinedCollarGeometry,
  createOpticalGlassShaderMaterial,
  createProceduralSurfaceMaps,
  disposeObjectTree,
} from '../proceduralKit';
import type { SceneBuildContext, SceneModule, SceneThemePalette, SceneUpdateInput } from '../types';

interface ServiceStation {
  group: THREE.Group;
  rotor: THREE.Object3D;
  accentMat: THREE.MeshStandardMaterial;
  conduitMat: THREE.ShaderMaterial;
  baseX: number;
  index: number;
  isBlue: boolean;
}

const STATION_COUNT = 6; // 5 core practices + DF. Studio

/**
 * ServicesScene — Performance Mechanism
 * An interactive architectural drive rail housing 6 distinct precision-machined
 * mechanical assemblies (one per real practice + DF. Studio). Hovering/selecting
 * or scrolling advances a station forward, illuminates its optical links, and shifts lighting.
 */
export function createServicesScene(ctx: SceneBuildContext): SceneModule {
  const { palette, isMobile, isSoftwareGl, maxAnisotropy } = ctx;
  const root = new THREE.Group();
  root.name = 'ServicesMechanismScene';

  const maps = createProceduralSurfaceMaps(maxAnisotropy);

  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#1A1F2D' : '#262C3E'),
    metalness: 0.92,
    roughness: 0.22,
    roughnessMap: maps.brushedRoughness,
    normalMap: maps.brushedNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    clearcoat: 0.55,
    envMapIntensity: palette.isDay ? 1.55 : 2.35,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#2E3446' : '#D5DCE8'),
    metalness: 0.96,
    roughness: 0.1,
    clearcoat: 1.0,
    envMapIntensity: palette.isDay ? 1.65 : 2.5,
  });

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.isDay ? '#141720' : '#0B0D14'),
    metalness: 0.65,
    roughness: 0.36,
    roughnessMap: maps.mineralRoughness,
    envMapIntensity: 1.45,
  });

  const glassMat = createOpticalGlassShaderMaterial(palette, {
    opacity: palette.isDay ? 0.32 : 0.26,
    tintHex: palette.glassTint,
    edgeHex: palette.blueHi,
    accentHex: palette.magentaSoft,
  });

  const railGroup = new THREE.Group();
  root.add(railGroup);

  // Horizontal precision architectural drive shaft & dual rail tracks
  const span = 12.0;
  const railBarGeo = new THREE.CylinderGeometry(0.032, 0.032, span + 4, 24);
  const topRail = new THREE.Mesh(railBarGeo, chromeMat);
  topRail.rotation.z = Math.PI / 2;
  topRail.position.set(0, 1.52, -0.45);
  railGroup.add(topRail);

  const botRail = new THREE.Mesh(railBarGeo, titaniumMat);
  botRail.rotation.z = Math.PI / 2;
  botRail.position.set(0, -1.52, -0.45);
  railGroup.add(botRail);

  // Continuous energized optical filament along the central axis
  const mainAxisCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-span * 0.65, 0, -0.45),
    new THREE.Vector3(0, 0, -0.45),
    new THREE.Vector3(span * 0.65, 0, -0.45),
  ]);
  const mainAxisMat = createConduitPulseMaterial(palette.blueHi, palette.magenta, 0.38, 0.24);
  const mainAxisMesh = new THREE.Mesh(
    new THREE.TubeGeometry(mainAxisCurve, 56, 0.022, 8, false),
    mainAxisMat
  );
  railGroup.add(mainAxisMesh);

  const stations: ServiceStation[] = [];
  const spacing = 2.35;

  for (let i = 0; i < STATION_COUNT; i++) {
    const isBlue = i % 2 === 1;
    const isStudio = i === STATION_COUNT - 1;
    const baseX = (i - (STATION_COUNT - 1) * 0.5) * spacing;
    const group = new THREE.Group();
    group.position.set(baseX, 0, 0);

    // Common chassis mounting yoke attached to top/bottom drive rails
    const yoke = new THREE.Mesh(
      createBeveledPlateGeometry(0.18, 3.16, 0.04, 0.14, 0.014),
      titaniumMat
    );
    yoke.position.z = -0.45;
    group.add(yoke);

    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isBlue ? palette.blueHi : palette.magenta),
      emissive: new THREE.Color(isBlue ? palette.blue : palette.magenta),
      emissiveIntensity: palette.isDay ? 0.22 : 0.58,
      metalness: 0.45,
      roughness: 0.15,
    });

    // Distinct mechanical silhouette for each of the 6 actual services
    const rotor = new THREE.Group();
    group.add(rotor);

    if (i === 0) {
      // 01 Intelligence — Optical Concentric Lens Assembly
      const c1 = new THREE.Mesh(createMachinedCollarGeometry(0.92, 0.72, 24, 0.14, 0.02), chromeMat);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 36), glassMat);
      lens.rotation.x = Math.PI / 2;
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), accentMat);
      const innerCollar = new THREE.Mesh(createMachinedCollarGeometry(0.5, 0.36, 12, 0.18, 0.015), titaniumMat);
      innerCollar.rotation.y = 0.35;
      rotor.add(c1, lens, innerCollar, core);
    } else if (i === 1) {
      // 02 Performance Marketing — Precision Radial Aperture / Louver Wheel
      const ring = new THREE.Mesh(createMachinedCollarGeometry(0.92, 0.76, 18, 0.12, 0.02), titaniumMat);
      rotor.add(ring);
      const bladeGeo = createBeveledPlateGeometry(0.18, 0.62, 0.02, 0.04, 0.008);
      for (let b = 0; b < 8; b++) {
        const a = (b / 8) * Math.PI * 2;
        const blade = new THREE.Mesh(bladeGeo, b % 2 === 0 ? chromeMat : obsidianMat);
        blade.position.set(Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0);
        blade.rotation.set(0.28, 0, a + 0.55);
        rotor.add(blade);
      }
      rotor.add(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 12, 32), accentMat));
    } else if (i === 2) {
      // 03 Search Intelligence — Stacked Refractive Strata Wafers
      for (let s = 0; s < 5; s++) {
        const sz = 1.15 - s * 0.14;
        const plate = new THREE.Mesh(
          createBeveledPlateGeometry(sz, sz * 0.12, 0.03, sz, 0.012),
          s % 2 === 0 ? glassMat : s === 2 ? accentMat : chromeMat
        );
        plate.position.y = (s - 2) * 0.24;
        rotor.add(plate);
      }
    } else if (i === 3) {
      // 04 Growth Marketing — Compounding Helical Flywheel
      const outer = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.11, 20, 64), chromeMat);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 16, 48), titaniumMat);
      inner.rotation.x = Math.PI * 0.35;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 24), accentMat);
      bead.position.set(0.76, 0, 0);
      rotor.add(outer, inner, bead);
    } else if (i === 4) {
      // 05 Digital Transformation — Interlocking Architectural Node Matrix
      const outerFrame = new THREE.Mesh(createMachinedCollarGeometry(0.88, 0.68, 4, 0.18, 0.025), titaniumMat);
      const innerCube = new THREE.Mesh(createMachinedCollarGeometry(0.56, 0.36, 4, 0.26, 0.02), chromeMat);
      innerCube.rotation.z = Math.PI / 4;
      const coreNode = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 20), accentMat);
      rotor.add(outerFrame, innerCube, coreNode);
    } else {
      // 06 DF. Studio — Matte Obsidian Cinema Iris Chamber
      const bezel = new THREE.Mesh(createMachinedCollarGeometry(0.96, 0.64, 12, 0.26, 0.025), obsidianMat);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.028, 12, 48), accentMat);
      const gate = new THREE.Mesh(createBeveledPlateGeometry(1.12, 0.52, 0.02, 0.03, 0.008), glassMat);
      gate.position.z = 0.22;
      rotor.add(bezel, rim, gate);
    }

    // Individual vertical optical link pulse dropping from yoke to main shaft
    const linkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -1.5, -0.45),
      new THREE.Vector3(0, 0, -0.2),
      new THREE.Vector3(0, 1.5, -0.45),
    ]);
    const conduitMat = createConduitPulseMaterial(
      isStudio ? palette.magenta : isBlue ? palette.blueHi : palette.magenta,
      palette.blueHi,
      0.55,
      0.16
    );
    const linkMesh = new THREE.Mesh(new THREE.TubeGeometry(linkCurve, 24, 0.015, 6, false), conduitMat);
    group.add(linkMesh);

    railGroup.add(group);
    stations.push({ group, rotor, accentMat, conduitMat, baseX, index: i, isBlue });
  }

  const particles = createAmbientParticles(
    isMobile ? 70 : isSoftwareGl ? 110 : 210,
    4.0,
    12.0,
    palette.blueHi,
    palette.magentaSoft,
    5521,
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
    const scale = isMobile ? 0.58 : THREE.MathUtils.clamp(aspect / 1.55, 0.8, 1.08);
    railGroup.scale.setScalar(scale);

    // Derive active station from explicit interaction OR scroll progress across horizontal track
    const scrollIdx = Math.min(
      STATION_COUNT - 1,
      Math.max(0, Math.round(scrollProgress * (STATION_COUNT - 1)))
    );
    const activeIdx =
      events.serviceIndex >= 0 ? events.serviceIndex % STATION_COUNT : scrollIdx;
    const targetRailOffset = -(activeIdx - (STATION_COUNT - 1) * 0.5) * spacing * dir;

    railGroup.position.x = THREE.MathUtils.damp(
      railGroup.position.x,
      targetRailOffset * scale + (isMobile ? 0 : 0.45 * dir),
      4.2,
      dt
    );
    railGroup.position.y = THREE.MathUtils.damp(
      railGroup.position.y,
      (isMobile ? 0.72 : -0.08) + (reducedMotion ? 0 : Math.sin(elapsed * 0.55) * 0.05),
      4.0,
      dt
    );

    mainAxisMat.uniforms.uTime.value = elapsed;

    for (const s of stations) {
      const isActive = s.index === activeIdx;
      s.group.position.x = s.baseX * dir;
      s.group.position.z = THREE.MathUtils.damp(
        s.group.position.z,
        isActive ? 1.55 : -0.45,
        4.6,
        dt
      );
      const targetScale = isActive ? 1.24 : 0.82;
      s.group.scale.setScalar(THREE.MathUtils.damp(s.group.scale.x, targetScale, 5.2, dt));

      // Distinct mechanical rotation cadence
      const spinSpeed = isActive ? 0.48 : 0.16;
      if (s.index === 2) {
        s.rotor.rotation.y = elapsed * spinSpeed + pointerX * 0.28;
        s.rotor.rotation.x = 0.28 + pointerY * 0.18;
      } else {
        s.rotor.rotation.z = elapsed * spinSpeed * (s.index % 2 === 0 ? 1 : -1);
        s.rotor.rotation.y = pointerX * (isActive ? 0.34 : 0.16) + Math.sin(elapsed * 0.4 + s.index) * 0.18;
        s.rotor.rotation.x = pointerY * 0.18;
      }

      s.accentMat.emissiveIntensity = THREE.MathUtils.damp(
        s.accentMat.emissiveIntensity,
        isActive ? 1.55 : palette.isDay ? 0.16 : 0.38,
        5.0,
        dt
      );
      s.conduitMat.uniforms.uTime.value = elapsed;
      s.conduitMat.uniforms.uIntensity.value = THREE.MathUtils.damp(
        s.conduitMat.uniforms.uIntensity.value,
        isActive ? 1.25 : 0.22,
        4.5,
        dt
      );
    }

    dotAccentLight.position.set(isMobile ? 0 : 0.45 * dir, 0.2, 2.5);
    dotAccentLight.intensity = palette.isDay ? 2.6 : 5.2;

    particles.rotation.y = elapsed * 0.018;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerX * 0.45, 3.6, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.24 + pointerY * 0.26, 3.6, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, isMobile ? 11.4 : 8.6, 3.4, dt);
    camera.lookAt(0, 0, 0);
  };

  const onThemeChange = (nextPalette: SceneThemePalette) => {
    titaniumMat.color.set(nextPalette.isDay ? '#1A1F2D' : '#262C3E');
    chromeMat.color.set(nextPalette.isDay ? '#2E3446' : '#D5DCE8');
    glassMat.uniforms.uTint.value.set(nextPalette.glassTint);
    glassMat.uniforms.uDayMix.value = nextPalette.isDay ? 1.0 : 0.0;
    mainAxisMat.uniforms.uColorA.value.set(nextPalette.blueHi);
    mainAxisMat.uniforms.uColorB.value.set(nextPalette.magenta);
    for (const s of stations) {
      s.accentMat.color.set(s.isBlue ? nextPalette.blueHi : nextPalette.magenta);
      s.accentMat.emissive.set(s.isBlue ? nextPalette.blue : nextPalette.magenta);
      s.conduitMat.uniforms.uColorA.value.set(s.isBlue ? nextPalette.blueHi : nextPalette.magenta);
      s.conduitMat.uniforms.uColorB.value.set(nextPalette.blueHi);
    }
  };

  return {
    id: 'services',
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
