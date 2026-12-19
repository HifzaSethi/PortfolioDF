import * as THREE from 'three';
import {
  createConduitPulseMaterial,
  createMachinedCollarGeometry,
  createOpticalGlassShaderMaterial,
  createProceduralSurfaceMaps,
  createSeededRandom,
  createVolumetricBeamMaterial,
  disposeObjectTree,
} from '../proceduralKit';
import type { SceneBuildContext, SceneModule, SceneThemePalette, SceneUpdateInput } from '../types';

/**
 * IntelligenceScene — Optical Signal Condenser
 * 4 coaxial optical quartz lenses mounted inside machined collars transform a chaotic
 * cloud of scattered raw signal shards into one razor-sharp focused commercial beam.
 */
export function createIntelligenceScene(ctx: SceneBuildContext): SceneModule {
  const { palette, isMobile, isSoftwareGl, maxAnisotropy } = ctx;
  const root = new THREE.Group();
  root.name = 'IntelligenceOpticalScene';

  const maps = createProceduralSurfaceMaps(maxAnisotropy);
  const bench = new THREE.Group();
  root.add(bench);

  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#1A1F2D' : '#262C3E'),
    metalness: 0.92,
    roughness: 0.22,
    roughnessMap: maps.brushedRoughness,
    clearcoat: 0.55,
    envMapIntensity: 2.2,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#2F364A' : '#D5DCE8'),
    metalness: 0.96,
    roughness: 0.1,
    clearcoat: 1.0,
    envMapIntensity: 2.45,
  });

  const glassMat = createOpticalGlassShaderMaterial(palette, {
    opacity: palette.isDay ? 0.34 : 0.28,
    tintHex: palette.glassTint,
    edgeHex: palette.blueHi,
    accentHex: palette.magentaSoft,
  });

  // 4 Optical Lens Stages (Data -> Context -> Intelligence -> Action)
  const lensGroups: THREE.Group[] = [];
  const lensRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const z = 2.4 - i * 1.6;
    const g = new THREE.Group();
    g.position.z = z;
    const r = 1.65 - i * 0.22;

    const collar = new THREE.Mesh(
      createMachinedCollarGeometry(r + 0.18, r, 28, 0.12, 0.02),
      i % 2 === 0 ? titaniumMat : chromeMat
    );
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, 0.07, 48),
      glassMat
    );
    lens.rotation.x = Math.PI / 2;
    lens.renderOrder = 2 + i;

    const accentRing = new THREE.Mesh(
      new THREE.TorusGeometry(r + 0.06, 0.02, 12, 64),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(i === 3 ? palette.magenta : i % 2 === 0 ? palette.blueHi : palette.magentaSoft),
        emissive: new THREE.Color(i === 3 ? palette.magenta : palette.blue),
        emissiveIntensity: i === 3 ? 0.9 : 0.42,
        metalness: 0.45,
        roughness: 0.15,
      })
    );
    g.add(collar, lens, accentRing);
    bench.add(g);
    lensGroups.push(g);
    lensRings.push(accentRing);
  }

  // Raw scattered signal shards converging into a crisp beam via InstancedMesh
  const shardCount = isMobile ? 90 : isSoftwareGl ? 150 : 260;
  const shardGeo = new THREE.OctahedronGeometry(0.055, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#DCE3F5'),
    metalness: 0.72,
    roughness: 0.18,
  });
  const shards = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
  const rand = createSeededRandom(4409);
  const shardSeeds = Array.from({ length: shardCount }, () => ({
    angle: rand() * Math.PI * 2,
    radius: 0.3 + rand() * 2.2,
    speed: 0.28 + rand() * 0.45,
    phase: rand(),
    scale: 0.55 + rand() * 1.15,
  }));
  const dummy = new THREE.Object3D();
  bench.add(shards);

  // Coherent exit beam & pulse core
  const beamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 2.8),
    new THREE.Vector3(0, 0, -4.6),
  ]);
  const beamMat = createConduitPulseMaterial(palette.blueHi, palette.magenta, 0.72, 0.36);
  const beamLine = new THREE.Mesh(new THREE.TubeGeometry(beamCurve, 40, 0.04, 10, false), beamMat);
  bench.add(beamLine);

  const glowMat = createVolumetricBeamMaterial(palette.magentaSoft, 0.24);
  const glowCone = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 1.85, 6.2, 28, 1, true), glowMat);
  glowCone.rotation.x = Math.PI / 2;
  glowCone.position.z = -1.2;
  bench.add(glowCone);

  const update = (input: SceneUpdateInput) => {
    const { dt, elapsed, scrollProgress, pointerX, pointerY, isRtl, aspect, events, camera, dotAccentLight } = input;
    const dir = isRtl ? -1 : 1;
    const scale = isMobile ? 0.58 : THREE.MathUtils.clamp(aspect / 1.55, 0.78, 1.05);

    bench.scale.setScalar(scale);
    bench.position.x = THREE.MathUtils.damp(bench.position.x, isMobile ? 0 : 1.55 * dir, 3.8, dt);
    bench.position.y = THREE.MathUtils.damp(bench.position.y, isMobile ? 0.65 : 0.05, 3.8, dt);
    bench.rotation.y = THREE.MathUtils.damp(
      bench.rotation.y,
      -0.46 * dir + scrollProgress * 0.55 * dir + pointerX * 0.24,
      3.8,
      dt
    );
    bench.rotation.x = THREE.MathUtils.damp(bench.rotation.x, 0.14 + pointerY * 0.18, 3.8, dt);

    const activeStage = events.intelligenceStage >= 0 ? events.intelligenceStage % 4 : Math.floor(scrollProgress * 4);
    for (let i = 0; i < 4; i++) {
      const mat = lensRings[i].material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, i === activeStage ? 1.6 : 0.35, 5.0, dt);
      lensGroups[i].rotation.z = elapsed * (0.08 + i * 0.04) * (i % 2 === 0 ? 1 : -1);
    }

    // Move shards smoothly from scattered intake (z = +4) through tight focus (z = -3.6)
    for (let i = 0; i < shardCount; i++) {
      const sd = shardSeeds[i];
      const u = (sd.phase + elapsed * sd.speed * 0.22) % 1;
      const z = THREE.MathUtils.lerp(4.0, -3.6, u);
      const funnel = Math.pow(1 - u, 1.65);
      const r = sd.radius * funnel + 0.05;
      const a = sd.angle + elapsed * 0.35;
      dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, z);
      dummy.rotation.set(a, elapsed + i, 0);
      dummy.scale.setScalar(sd.scale * (0.55 + funnel * 0.55));
      dummy.updateMatrix();
      shards.setMatrixAt(i, dummy.matrix);
    }
    shards.instanceMatrix.needsUpdate = true;

    glassMat.uniforms.uTime.value = elapsed;
    beamMat.uniforms.uTime.value = elapsed;
    glowMat.uniforms.uTime.value = elapsed;

    dotAccentLight.position.set(bench.position.x, 0.2, 1.6);
    dotAccentLight.intensity = palette.isDay ? 2.5 : 5.2;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerX * 0.36, 3.6, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.2 + pointerY * 0.2, 3.6, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, (isMobile ? 11.8 : 8.8) - scrollProgress * 1.4, 3.4, dt);
    camera.lookAt(bench.position.x * 0.22, 0, -0.2);
  };

  const onThemeChange = (nextPalette: SceneThemePalette) => {
    titaniumMat.color.set(nextPalette.isDay ? '#1A1F2D' : '#262C3E');
    chromeMat.color.set(nextPalette.isDay ? '#2F364A' : '#D5DCE8');
    glassMat.uniforms.uTint.value.set(nextPalette.glassTint);
    glassMat.uniforms.uDayMix.value = nextPalette.isDay ? 1.0 : 0.0;
    beamMat.uniforms.uColorA.value.set(nextPalette.blueHi);
    beamMat.uniforms.uColorB.value.set(nextPalette.magenta);
    glowMat.uniforms.uColor.value.set(nextPalette.magentaSoft);
  };

  return {
    id: 'intelligence',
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
