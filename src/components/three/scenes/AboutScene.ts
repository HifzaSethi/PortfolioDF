import * as THREE from 'three';
import {
  createAmbientParticles,
  createBeveledPlateGeometry,
  createConduitPulseMaterial,
  createMachinedCollarGeometry,
  createOpticalGlassShaderMaterial,
  createProceduralSurfaceMaps,
  createVolumetricBeamMaterial,
  disposeObjectTree,
} from '../proceduralKit';
import type { SceneBuildContext, SceneModule, SceneThemePalette, SceneUpdateInput } from '../types';

interface OpticalLayer {
  group: THREE.Group;
  glassMat: THREE.ShaderMaterial;
  frameMesh: THREE.Mesh;
  offsetStart: THREE.Vector3;
  rotStart: THREE.Euler;
  targetZ: number;
  index: number;
}

const LAYER_COUNT = 6;

/**
 * AboutScene — Strategic Perspective
 * Layered optical quartz planes & machined alignment frames suspended across Z-depth
 * that progressively converge along one laser focal axis into the iconic DF. ruby dot.
 */
export function createAboutScene(ctx: SceneBuildContext): SceneModule {
  const { palette, isMobile, isSoftwareGl, maxAnisotropy } = ctx;
  const root = new THREE.Group();
  root.name = 'AboutPerspectiveScene';

  const maps = createProceduralSurfaceMaps(maxAnisotropy);

  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#1A1E2A' : '#252B3C'),
    metalness: 0.9,
    roughness: 0.24,
    roughnessMap: maps.brushedRoughness,
    normalMap: maps.brushedNormal,
    normalScale: new THREE.Vector2(0.16, 0.16),
    clearcoat: 0.55,
    envMapIntensity: palette.isDay ? 1.55 : 2.25,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#2F364A' : '#CFD6E4'),
    metalness: 0.96,
    roughness: 0.1,
    clearcoat: 1.0,
    envMapIntensity: palette.isDay ? 1.65 : 2.45,
  });

  const dotMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.magenta),
    emissive: new THREE.Color(palette.magenta),
    emissiveIntensity: palette.isDay ? 0.25 : 0.62,
    metalness: 0.35,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.2,
  });

  const stageGroup = new THREE.Group();
  root.add(stageGroup);

  // Focal Core: Iconic DF. Period Sphere cradled inside a precision optical bezel
  const focalGroup = new THREE.Group();
  const dotSphere = new THREE.Mesh(new THREE.SphereGeometry(0.46, 48, 36), dotMat);
  focalGroup.add(dotSphere);

  const dotBezel = new THREE.Mesh(
    createMachinedCollarGeometry(0.84, 0.68, 24, 0.08, 0.016),
    chromeMat
  );
  focalGroup.add(dotBezel);

  const dotGlowMat = new THREE.SpriteMaterial({
    map: maps.softGlowMap,
    color: new THREE.Color(palette.magentaSoft),
    transparent: true,
    opacity: palette.isDay ? 0.22 : 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const dotGlow = new THREE.Sprite(dotGlowMat);
  dotGlow.scale.set(4.2, 4.2, 1);
  focalGroup.add(dotGlow);
  stageGroup.add(focalGroup);

  // Central laser optical axis threading all layers cleanly into the focal dot
  const axisCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 5.2),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -5.2),
  ]);
  const axisMat = createConduitPulseMaterial(palette.blueHi, palette.magenta, 0.48, 0.28);
  const axisBeam = new THREE.Mesh(new THREE.TubeGeometry(axisCurve, 40, 0.018, 8, false), axisMat);
  stageGroup.add(axisBeam);

  const coneMat = createVolumetricBeamMaterial(palette.blueHi, 0.14);
  const coneMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 2.8, 9.4, 32, 1, true), coneMat);
  coneMesh.rotation.x = Math.PI / 2;
  coneMesh.position.z = -1.6;
  stageGroup.add(coneMesh);

  // 6 Layered Optical Glass & Titanium Perspective Planes
  const layers: OpticalLayer[] = [];
  const pinGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.22, 12);

  for (let i = 0; i < LAYER_COUNT; i++) {
    const t = i / (LAYER_COUNT - 1);
    const group = new THREE.Group();
    const w = 3.2 - t * 1.15;
    const h = 2.05 - t * 0.65;

    const glassMat = createOpticalGlassShaderMaterial(palette, {
      opacity: palette.isDay ? 0.28 : 0.22,
      tintHex: palette.glassTint,
      edgeHex: i % 2 === 0 ? palette.blueHi : palette.magentaSoft,
      accentHex: i % 2 === 0 ? palette.magentaSoft : palette.blueHi,
    });

    const glassGeo = createBeveledPlateGeometry(w, h, 0.16, 0.045, 0.012);
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    glassMesh.renderOrder = 2 + i;
    group.add(glassMesh);

    // Outer perimeter machined corner frame
    const frameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.06));
    const frameMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(i % 2 === 0 ? palette.blueHi : palette.magentaSoft),
      transparent: true,
      opacity: palette.isDay ? 0.42 : 0.56,
    });
    const frameLine = new THREE.LineSegments(frameGeo, frameMat);
    group.add(frameLine);

    // Titanium calibration bracket at top/bottom edge
    const barGeo = createBeveledPlateGeometry(w * 0.42, 0.08, 0.02, 0.09, 0.01);
    const frameMesh = new THREE.Mesh(barGeo, i % 2 === 0 ? titaniumMat : chromeMat);
    frameMesh.position.y = h * 0.5 + 0.05;
    group.add(frameMesh);

    // Etched reticle center aperture on alternating layers
    if (i % 2 === 1) {
      const rt = new THREE.Mesh(
        new THREE.PlaneGeometry(h * 0.85, h * 0.85),
        new THREE.MeshBasicMaterial({
          map: maps.reticleMap,
          color: new THREE.Color(palette.isDay ? '#222838' : '#E0E6F6'),
          transparent: true,
          opacity: palette.isDay ? 0.25 : 0.35,
          depthWrite: false,
        })
      );
      rt.position.z = 0.036;
      group.add(rt);
    }

    // Precision mounting pins on corners
    const corners: [number, number][] = [
      [-w * 0.48, -h * 0.48],
      [w * 0.48, -h * 0.48],
      [-w * 0.48, h * 0.48],
      [w * 0.48, h * 0.48],
    ];
    for (const [cx, cy] of corners) {
      const pin = new THREE.Mesh(pinGeo, chromeMat);
      pin.rotation.x = Math.PI / 2;
      pin.position.set(cx, cy, 0);
      group.add(pin);
    }

    const spreadAngle = i * 1.15;
    const offsetStart = new THREE.Vector3(
      Math.cos(spreadAngle) * (1.2 + i * 0.32),
      Math.sin(spreadAngle) * (0.78 + (i % 2) * 0.35),
      2.6 - i * 1.05
    );
    const rotStart = new THREE.Euler(
      Math.sin(i * 1.4) * 0.26,
      Math.cos(i * 1.1) * 0.34,
      (i - 2.5) * 0.14
    );

    group.position.copy(offsetStart);
    group.rotation.copy(rotStart);
    stageGroup.add(group);

    layers.push({
      group,
      glassMat,
      frameMesh,
      offsetStart,
      rotStart,
      targetZ: 1.45 - i * 0.52,
      index: i,
    });
  }

  // Faint floating horizon particle field
  const particles = createAmbientParticles(
    isMobile ? 70 : isSoftwareGl ? 110 : 210,
    3.0,
    10.5,
    palette.blueHi,
    palette.magentaSoft,
    3191,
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
      camera,
      dotAccentLight,
      reducedMotion,
    } = input;

    const dir = isRtl ? -1 : 1;
    const scale = isMobile ? 0.6 : THREE.MathUtils.clamp(aspect / 1.55, 0.78, 1.06);

    // Alignment curve: wide separated perspective layers -> razor-sharp unified focal alignment
    const align = THREE.MathUtils.smoothstep(scrollProgress, 0.08, 0.68);
    const macroFocus = THREE.MathUtils.smoothstep(scrollProgress, 0.55, 0.88);

    const anchorX = isMobile ? 0 : (1 - align * 0.45) * 1.85 * dir * scale;
    stageGroup.position.x = THREE.MathUtils.damp(stageGroup.position.x, anchorX, 4.0, dt);
    stageGroup.position.y = THREE.MathUtils.damp(
      stageGroup.position.y,
      (isMobile ? 0.65 : 0.08) + (reducedMotion ? 0 : Math.sin(elapsed * 0.55) * 0.05),
      4.0,
      dt
    );
    stageGroup.scale.setScalar(scale * (0.94 + macroFocus * 0.1));

    stageGroup.rotation.y = THREE.MathUtils.damp(
      stageGroup.rotation.y,
      -0.38 * dir * (1 - align * 0.6) + pointerX * 0.24,
      3.8,
      dt
    );
    stageGroup.rotation.x = THREE.MathUtils.damp(
      stageGroup.rotation.x,
      0.14 * (1 - align * 0.5) + pointerY * 0.16,
      3.8,
      dt
    );

    for (const layer of layers) {
      layer.glassMat.uniforms.uTime.value = elapsed;
      const layerLag = THREE.MathUtils.clamp(align * 1.25 - layer.index * 0.06, 0, 1);
      const tx = THREE.MathUtils.lerp(layer.offsetStart.x * dir, 0, layerLag);
      const ty = THREE.MathUtils.lerp(layer.offsetStart.y, 0, layerLag);
      const tz = THREE.MathUtils.lerp(layer.offsetStart.z, layer.targetZ, layerLag);
      const driftY = reducedMotion ? 0 : Math.sin(elapsed * 0.7 + layer.index) * 0.055 * (1 - layerLag * 0.7);

      layer.group.position.set(
        THREE.MathUtils.damp(layer.group.position.x, tx, 4.2, dt),
        THREE.MathUtils.damp(layer.group.position.y, ty + driftY, 4.2, dt),
        THREE.MathUtils.damp(layer.group.position.z, tz, 4.2, dt)
      );
      layer.group.rotation.set(
        THREE.MathUtils.damp(layer.group.rotation.x, THREE.MathUtils.lerp(layer.rotStart.x, 0, layerLag), 4.0, dt),
        THREE.MathUtils.damp(layer.group.rotation.y, THREE.MathUtils.lerp(layer.rotStart.y * dir, 0, layerLag), 4.0, dt),
        THREE.MathUtils.damp(layer.group.rotation.z, THREE.MathUtils.lerp(layer.rotStart.z * dir, 0, layerLag) + elapsed * 0.025 * (layer.index % 2 === 0 ? 1 : -1), 4.0, dt)
      );
    }

    // Focal dot intensifies as perspective locks in
    dotBezel.rotation.z = elapsed * 0.18;
    dotMat.emissiveIntensity = THREE.MathUtils.damp(
      dotMat.emissiveIntensity,
      (palette.isDay ? 0.2 : 0.45) + align * 0.65,
      4.5,
      dt
    );
    dotGlowMat.opacity = (palette.isDay ? 0.16 : 0.34) * (0.65 + align * 0.75);
    axisMat.uniforms.uTime.value = elapsed;
    axisMat.uniforms.uIntensity.value = 0.3 + align * 0.9;
    coneMat.uniforms.uTime.value = elapsed;
    coneMat.uniforms.uOpacity.value = (palette.isDay ? 0.06 : 0.14) * (0.35 + align * 0.85);

    dotAccentLight.position.set(stageGroup.position.x, stageGroup.position.y, 1.5);
    dotAccentLight.intensity = (palette.isDay ? 2.4 : 5.0) * (0.7 + align * 0.6);

    particles.rotation.y = elapsed * 0.02;

    const camZ = (isMobile ? 12.2 : 9.4) - macroFocus * 1.4;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerX * 0.36, 3.6, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.12 + pointerY * 0.22, 3.6, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, camZ, 3.4, dt);
    camera.lookAt(stageGroup.position.x * 0.22, 0, 0);
  };

  const onThemeChange = (nextPalette: SceneThemePalette) => {
    titaniumMat.color.set(nextPalette.isDay ? '#1A1E2A' : '#252B3C');
    chromeMat.color.set(nextPalette.isDay ? '#2F364A' : '#CFD6E4');
    dotMat.color.set(nextPalette.magenta);
    dotMat.emissive.set(nextPalette.magenta);
    dotGlowMat.color.set(nextPalette.magentaSoft);
    axisMat.uniforms.uColorA.value.set(nextPalette.blueHi);
    axisMat.uniforms.uColorB.value.set(nextPalette.magenta);
    coneMat.uniforms.uColor.value.set(nextPalette.blueHi);
    for (const l of layers) {
      l.glassMat.uniforms.uTint.value.set(nextPalette.glassTint);
      l.glassMat.uniforms.uDayMix.value = nextPalette.isDay ? 1.0 : 0.0;
    }
  };

  return {
    id: 'about',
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
