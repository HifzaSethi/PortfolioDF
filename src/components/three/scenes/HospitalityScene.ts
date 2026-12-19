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

interface PavilionNode {
  group: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial;
  angle: number;
  basePos: THREE.Vector3;
  index: number;
  dimension: number; // 0..3
}

const PAVILION_COUNT = 14; // All 14 Hospitality touchpoints

/**
 * HospitalityScene — Guest Experience Courtyard
 * Inspired by refined contemporary Gulf architectural modernism: 14 fluted travertine &
 * obsidian pavilion columns arranged around a calm elliptical reflective pool, unified
 * by a flowing luminous guest-journey ribbon (discovery → booking → stay → return).
 */
export function createHospitalityScene(ctx: SceneBuildContext): SceneModule {
  const { palette, isMobile, isSoftwareGl, maxAnisotropy } = ctx;
  const root = new THREE.Group();
  root.name = 'HospitalityCourtyardScene';

  const maps = createProceduralSurfaceMaps(maxAnisotropy);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.isDay ? '#D7D1C6' : '#181B25'),
    metalness: 0.12,
    roughness: 0.72,
    roughnessMap: maps.mineralRoughness,
    bumpMap: maps.mineralBump,
    bumpScale: 0.025,
    envMapIntensity: palette.isDay ? 0.85 : 1.15,
  });

  const bronzeChromeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#2B2D3A' : '#CBD1DE'),
    metalness: 0.94,
    roughness: 0.12,
    clearcoat: 1.0,
    envMapIntensity: palette.isDay ? 1.55 : 2.35,
  });

  const poolMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#141B28' : '#080B12'),
    metalness: 0.92,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: palette.isDay ? 2.2 : 2.8,
  });

  const glassMat = createOpticalGlassShaderMaterial(palette, {
    opacity: palette.isDay ? 0.28 : 0.24,
    tintHex: palette.glassTint,
    edgeHex: palette.magentaSoft,
    accentHex: palette.blueHi,
  });

  const courtyardGroup = new THREE.Group();
  root.add(courtyardGroup);

  // Calm architectural elliptical reflecting pool floor
  const poolBase = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 4.7, 0.16, 64),
    stoneMat
  );
  poolBase.scale.set(1.22, 1, 0.84);
  poolBase.position.y = -0.18;
  courtyardGroup.add(poolBase);

  const waterSurface = new THREE.Mesh(
    new THREE.CylinderGeometry(3.85, 3.85, 0.04, 64),
    poolMat
  );
  waterSurface.scale.set(1.22, 1, 0.84);
  waterSurface.position.y = -0.07;
  courtyardGroup.add(waterSurface);

  // Sculpted central reception/sanctuary oculus hovering above the pool
  const oculusGroup = new THREE.Group();
  oculusGroup.position.y = 0.55;
  const oculusRing = new THREE.Mesh(
    createMachinedCollarGeometry(1.38, 1.06, 36, 0.12, 0.02),
    bronzeChromeMat
  );
  oculusRing.rotation.x = Math.PI / 2;
  const oculusDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.45),
    glassMat
  );
  oculusDome.position.y = -0.08;
  const oculusCore = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.028, 12, 64),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(palette.magenta),
      emissive: new THREE.Color(palette.magenta),
      emissiveIntensity: 0.72,
      metalness: 0.4,
      roughness: 0.15,
    })
  );
  oculusCore.rotation.x = Math.PI / 2;
  oculusCore.position.y = 0.08;
  oculusGroup.add(oculusRing, oculusDome, oculusCore);
  courtyardGroup.add(oculusGroup);

  // Flowing luminous elliptical guest-journey conduit linking all 14 touchpoints
  const journeyPoints: THREE.Vector3[] = [];
  for (let i = 0; i <= PAVILION_COUNT; i++) {
    const a = (i / PAVILION_COUNT) * Math.PI * 2 - Math.PI * 0.5;
    journeyPoints.push(
      new THREE.Vector3(
        Math.cos(a) * 4.15,
        0.24 + Math.sin(a * 2) * 0.16,
        Math.sin(a) * 2.95
      )
    );
  }
  const journeyCurve = new THREE.CatmullRomCurve3(journeyPoints, true);
  const journeyMat = createConduitPulseMaterial(palette.magenta, palette.blueHi, 0.28, 0.34);
  const journeyRibbon = new THREE.Mesh(
    new THREE.TubeGeometry(journeyCurve, 112, 0.024, 8, true),
    journeyMat
  );
  courtyardGroup.add(journeyRibbon);

  // 14 Fluted Architectural Pavilion Columns (touchpoints around the guest journey)
  const pavilions: PavilionNode[] = [];
  const columnGeo = new THREE.CylinderGeometry(0.14, 0.18, 1.35, 10);
  const capGeo = createBeveledPlateGeometry(0.46, 0.075, 0.06, 0.46, 0.012);
  const lampGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.18, 16);

  for (let i = 0; i < PAVILION_COUNT; i++) {
    const angle = (i / PAVILION_COUNT) * Math.PI * 2 - Math.PI * 0.5;
    const dimension = Math.floor((i / PAVILION_COUNT) * 4);
    const rx = 4.15;
    const rz = 2.95;
    const basePos = new THREE.Vector3(Math.cos(angle) * rx, 0, Math.sin(angle) * rz);

    const group = new THREE.Group();
    group.position.copy(basePos);
    group.lookAt(0, 0, 0);

    const col = new THREE.Mesh(columnGeo, stoneMat);
    col.position.y = 0.62;
    group.add(col);

    const cap = new THREE.Mesh(capGeo, bronzeChromeMat);
    cap.position.y = 1.32;
    group.add(cap);

    const isBlue = dimension % 2 === 1;
    const beaconMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isBlue ? palette.blueHi : palette.magenta),
      emissive: new THREE.Color(isBlue ? palette.blue : palette.magenta),
      emissiveIntensity: palette.isDay ? 0.25 : 0.62,
      metalness: 0.4,
      roughness: 0.15,
    });
    const lamp = new THREE.Mesh(lampGeo, beaconMat);
    lamp.position.y = 1.44;
    group.add(lamp);

    courtyardGroup.add(group);
    pavilions.push({ group, beaconMat, angle, basePos, index: i, dimension });
  }

  // Subtle architectural colonnade arch spanning overhead
  const archGeo = new THREE.TorusGeometry(4.2, 0.045, 12, 96, Math.PI);
  const canopyArch = new THREE.Mesh(archGeo, bronzeChromeMat);
  canopyArch.position.y = 1.3;
  canopyArch.scale.set(1.0, 0.62, 1.0);
  courtyardGroup.add(canopyArch);

  const particles = createAmbientParticles(
    isMobile ? 65 : isSoftwareGl ? 105 : 220,
    3.6,
    12.0,
    palette.magentaSoft,
    palette.blueHi,
    9941,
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
    } = input;

    const dir = isRtl ? -1 : 1;
    const scale = isMobile ? 0.54 : THREE.MathUtils.clamp(aspect / 1.55, 0.78, 1.05);

    const activeNode =
      events.hospitalityNodeIndex >= 0
        ? events.hospitalityNodeIndex % PAVILION_COUNT
        : Math.min(PAVILION_COUNT - 1, Math.floor(scrollProgress * PAVILION_COUNT));

    courtyardGroup.scale.setScalar(scale);
    courtyardGroup.position.x = THREE.MathUtils.damp(
      courtyardGroup.position.x,
      isMobile ? 0 : 1.05 * dir,
      3.6,
      dt
    );
    courtyardGroup.position.y = THREE.MathUtils.damp(
      courtyardGroup.position.y,
      isMobile ? -0.45 : -0.68,
      3.6,
      dt
    );
    courtyardGroup.rotation.y = THREE.MathUtils.damp(
      courtyardGroup.rotation.y,
      -0.32 * dir + scrollProgress * Math.PI * 0.65 * dir + pointerX * 0.24,
      3.4,
      dt
    );

    oculusGroup.position.y = 0.58 + Math.sin(elapsed * 0.85) * 0.08;
    oculusRing.rotation.z = elapsed * 0.14;
    glassMat.uniforms.uTime.value = elapsed;
    journeyMat.uniforms.uTime.value = elapsed;

    for (const p of pavilions) {
      const isActive = p.index === activeNode;
      const inActiveDim = p.dimension === events.hospitalityDimension;
      const lift = isActive ? 0.42 : inActiveDim ? 0.16 : 0;
      p.group.position.y = THREE.MathUtils.damp(p.group.position.y, lift, 5.0, dt);
      p.group.scale.y = THREE.MathUtils.damp(p.group.scale.y, isActive ? 1.18 : 1.0, 5.0, dt);
      p.beaconMat.emissiveIntensity = THREE.MathUtils.damp(
        p.beaconMat.emissiveIntensity,
        isActive ? 1.7 : inActiveDim ? 0.85 : palette.isDay ? 0.18 : 0.35,
        5.0,
        dt
      );
    }

    dotAccentLight.position.set(
      courtyardGroup.position.x,
      1.6,
      1.4
    );
    dotAccentLight.intensity = palette.isDay ? 2.6 : 5.2;

    particles.rotation.y = elapsed * 0.016;

    const camZ = (isMobile ? 13.0 : 10.6) - scrollProgress * 1.4;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerX * 0.4, 3.4, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 3.6 + pointerY * 0.32 - scrollProgress * 0.75, 3.4, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, camZ, 3.4, dt);
    camera.lookAt(courtyardGroup.position.x * 0.25, 0.3, 0);
  };

  const onThemeChange = (nextPalette: SceneThemePalette) => {
    stoneMat.color.set(nextPalette.isDay ? '#D7D1C6' : '#181B25');
    bronzeChromeMat.color.set(nextPalette.isDay ? '#2B2D3A' : '#CBD1DE');
    poolMat.color.set(nextPalette.isDay ? '#141B28' : '#080B12');
    glassMat.uniforms.uTint.value.set(nextPalette.glassTint);
    glassMat.uniforms.uDayMix.value = nextPalette.isDay ? 1.0 : 0.0;
    journeyMat.uniforms.uColorA.value.set(nextPalette.magenta);
    journeyMat.uniforms.uColorB.value.set(nextPalette.blueHi);
    (oculusCore.material as THREE.MeshStandardMaterial).color.set(nextPalette.magenta);
    (oculusCore.material as THREE.MeshStandardMaterial).emissive.set(nextPalette.magenta);
  };

  return {
    id: 'hospitality',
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
