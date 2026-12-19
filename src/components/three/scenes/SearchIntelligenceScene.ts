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
 * SearchIntelligenceScene — Discovery Strata Stack
 * Six vertically stacked glass & brushed-chrome wafers representing SEO, AEO, GEO, GAIO, AXO, SXO
 * linked by vertical signal plumb-lines. Selecting a discipline glides focus directly to that floor.
 */
export function createSearchIntelligenceScene(ctx: SceneBuildContext): SceneModule {
  const { palette, isMobile, isSoftwareGl, maxAnisotropy } = ctx;
  const root = new THREE.Group();
  root.name = 'SearchStrataScene';

  const maps = createProceduralSurfaceMaps(maxAnisotropy);
  const stack = new THREE.Group();
  root.add(stack);

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#2B3142' : '#CDD5E4'),
    metalness: 0.94,
    roughness: 0.12,
    clearcoat: 1.0,
    envMapIntensity: 2.35,
  });

  const wafers: { group: THREE.Group; glassMat: THREE.ShaderMaterial; rimMat: THREE.MeshStandardMaterial; index: number; isBlue: boolean }[] = [];
  const spacingY = 0.72;

  for (let i = 0; i < 6; i++) {
    const isBlue = i % 2 === 1;
    const sz = 3.2 - i * 0.18;
    const group = new THREE.Group();
    group.position.y = (i - 2.5) * spacingY;

    const glassMat = createOpticalGlassShaderMaterial(palette, {
      opacity: palette.isDay ? 0.3 : 0.24,
      tintHex: palette.glassTint,
      edgeHex: isBlue ? palette.blueHi : palette.magentaSoft,
      accentHex: isBlue ? palette.magentaSoft : palette.blueHi,
    });
    const slab = new THREE.Mesh(
      createBeveledPlateGeometry(sz, 0.065, 0.18, sz, 0.015),
      glassMat
    );
    slab.renderOrder = 2 + i;
    group.add(slab);

    const rimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isBlue ? palette.blueHi : palette.magenta),
      emissive: new THREE.Color(isBlue ? palette.blue : palette.magenta),
      emissiveIntensity: 0.25,
      metalness: 0.5,
      roughness: 0.15,
    });
    const edgeLoop = new THREE.Mesh(new THREE.TorusGeometry(sz * 0.44, 0.016, 10, 48), rimMat);
    edgeLoop.rotation.x = Math.PI / 2;
    edgeLoop.position.y = 0.04;
    group.add(edgeLoop);

    const cornerGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.14, 12);
    const d = sz * 0.42;
    for (const [cx, cz] of [
      [-d, -d],
      [d, -d],
      [d, d],
      [-d, d],
    ]) {
      const pin = new THREE.Mesh(cornerGeo, chromeMat);
      pin.position.set(cx, 0, cz);
      group.add(pin);
    }

    stack.add(group);
    wafers.push({ group, glassMat, rimMat, index: i, isBlue });
  }

  // Central vertical glowing plumb-line connecting all 6 discovery strata
  const plumbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -2.8, 0),
    new THREE.Vector3(0, 2.8, 0),
  ]);
  const plumbMat = createConduitPulseMaterial(palette.blueHi, palette.magenta, 0.55, 0.32);
  stack.add(new THREE.Mesh(new THREE.TubeGeometry(plumbCurve, 40, 0.022, 8, false), plumbMat));

  const particles = createAmbientParticles(
    isMobile ? 60 : isSoftwareGl ? 95 : 190,
    3.4,
    10.5,
    palette.blueHi,
    palette.magentaSoft,
    7001,
    0.03
  );
  root.add(particles);

  const update = (input: SceneUpdateInput) => {
    const { dt, elapsed, scrollProgress, pointerX, pointerY, isRtl, aspect, events, camera, dotAccentLight } = input;
    const dir = isRtl ? -1 : 1;
    const scale = isMobile ? 0.58 : THREE.MathUtils.clamp(aspect / 1.55, 0.78, 1.05);

    const activeIdx =
      events.searchDisciplineIndex >= 0
        ? events.searchDisciplineIndex % 6
        : Math.min(5, Math.floor(scrollProgress * 6));

    stack.scale.setScalar(scale);
    stack.position.x = THREE.MathUtils.damp(stack.position.x, isMobile ? 0 : 1.75 * dir, 3.8, dt);
    stack.position.y = THREE.MathUtils.damp(stack.position.y, isMobile ? 0.55 : -0.1, 3.8, dt);
    stack.rotation.y = THREE.MathUtils.damp(
      stack.rotation.y,
      -0.45 * dir + elapsed * 0.08 + pointerX * 0.28,
      3.6,
      dt
    );
    stack.rotation.x = THREE.MathUtils.damp(stack.rotation.x, 0.24 + pointerY * 0.16, 3.6, dt);

    for (const w of wafers) {
      const isActive = w.index === activeIdx;
      const spread = isActive ? (w.index - 2.5) * (spacingY + 0.14) : (w.index - 2.5) * spacingY;
      w.group.position.y = THREE.MathUtils.damp(w.group.position.y, spread, 5.0, dt);
      w.group.scale.setScalar(THREE.MathUtils.damp(w.group.scale.x, isActive ? 1.14 : 0.94, 5.0, dt));
      w.rimMat.emissiveIntensity = THREE.MathUtils.damp(w.rimMat.emissiveIntensity, isActive ? 1.6 : 0.22, 5.0, dt);
      w.glassMat.uniforms.uTime.value = elapsed;
    }

    plumbMat.uniforms.uTime.value = elapsed;
    dotAccentLight.position.set(stack.position.x, (activeIdx - 2.5) * spacingY, 1.8);
    dotAccentLight.intensity = palette.isDay ? 2.4 : 4.8;
    particles.rotation.y = elapsed * 0.015;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerX * 0.36, 3.4, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 1.35 + pointerY * 0.25, 3.4, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, isMobile ? 12.0 : 9.2, 3.4, dt);
    camera.lookAt(stack.position.x * 0.22, 0, 0);
  };

  const onThemeChange = (nextPalette: SceneThemePalette) => {
    chromeMat.color.set(nextPalette.isDay ? '#2B3142' : '#CDD5E4');
    plumbMat.uniforms.uColorA.value.set(nextPalette.blueHi);
    plumbMat.uniforms.uColorB.value.set(nextPalette.magenta);
    for (const w of wafers) {
      w.glassMat.uniforms.uTint.value.set(nextPalette.glassTint);
      w.glassMat.uniforms.uDayMix.value = nextPalette.isDay ? 1.0 : 0.0;
      w.rimMat.color.set(w.isBlue ? nextPalette.blueHi : nextPalette.magenta);
      w.rimMat.emissive.set(w.isBlue ? nextPalette.blue : nextPalette.magenta);
    }
  };

  return {
    id: 'search-intelligence',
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
