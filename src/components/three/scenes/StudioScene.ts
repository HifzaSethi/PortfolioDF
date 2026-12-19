import * as THREE from 'three';
import {
  createAmbientParticles,
  createBeveledPlateGeometry,
  createMachinedCollarGeometry,
  createOpticalGlassShaderMaterial,
  createProceduralSurfaceMaps,
  createVolumetricBeamMaterial,
  disposeObjectTree,
} from '../proceduralKit';
import type { SceneBuildContext, SceneModule, SceneThemePalette, SceneUpdateInput } from '../types';

/**
 * StudioScene — Creative Process
 * Demonstrates transformation from early wireframe concept → exploded precision assembly
 * → refined finished chrome/glass/magenta cinema artifact framed by an articulated
 * 10-blade optical camera iris and aspect-ratio framing gates.
 */
export function createStudioScene(ctx: SceneBuildContext): SceneModule {
  const { palette, isMobile, isSoftwareGl, maxAnisotropy } = ctx;
  const root = new THREE.Group();
  root.name = 'StudioCreativeProcessScene';

  const maps = createProceduralSurfaceMaps(maxAnisotropy);

  const matteObsidian = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.isDay ? '#161822' : '#0D0E14'),
    metalness: 0.45,
    roughness: 0.56,
    roughnessMap: maps.mineralRoughness,
    envMapIntensity: 1.25,
  });

  const finishedChrome = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#2B3142' : '#DCE2EF'),
    metalness: 0.96,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.12,
    envMapIntensity: 2.6,
  });

  const magentaEdgeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.magenta),
    emissive: new THREE.Color(palette.magenta),
    emissiveIntensity: 0.85,
    metalness: 0.4,
    roughness: 0.14,
  });

  const glassMat = createOpticalGlassShaderMaterial(palette, {
    opacity: palette.isDay ? 0.28 : 0.22,
    tintHex: palette.glassTint,
    edgeHex: palette.magentaSoft,
    accentHex: palette.blueHi,
  });

  const stageGroup = new THREE.Group();
  root.add(stageGroup);

  // --- 1. Central Morphing Object: Wireframe Concept -> Exploded -> Finished Sculpture ---
  const artifactGroup = new THREE.Group();
  stageGroup.add(artifactGroup);

  // Core sculpted faceted monolith (torus knot prism for intricate studio silhouette)
  const solidGeo = new THREE.TorusKnotGeometry(0.95, 0.26, isMobile ? 96 : 160, 24, 2, 3);
  const wireMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(palette.blueHi),
    transparent: true,
    opacity: 0.78,
  });
  const wireframeOverlay = new THREE.LineSegments(new THREE.WireframeGeometry(solidGeo), wireMat);
  artifactGroup.add(wireframeOverlay);

  const solidMesh = new THREE.Mesh(solidGeo, finishedChrome);
  artifactGroup.add(solidMesh);

  // Exploded precision shell quadrants that lock tightly around the sculpted core
  const shells: { mesh: THREE.Mesh; offset: THREE.Vector3 }[] = [];
  const shellGeo = createMachinedCollarGeometry(1.52, 1.38, 12, 0.09, 0.015);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const mesh = new THREE.Mesh(shellGeo, i % 2 === 0 ? matteObsidian : finishedChrome);
    const offset = new THREE.Vector3(Math.cos(a) * 0.9, Math.sin(a) * 0.9, (i - 1.5) * 0.85);
    mesh.position.copy(offset);
    artifactGroup.add(mesh);
    shells.push({ mesh, offset });
  }

  // Glowing magenta core spark
  const coreSpark = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), magentaEdgeMat);
  artifactGroup.add(coreSpark);

  // --- 2. Articulated 10-Blade Mechanical Cinema Iris Shutter ---
  const irisGroup = new THREE.Group();
  irisGroup.position.z = 1.65;
  stageGroup.add(irisGroup);

  const irisHousing = new THREE.Mesh(
    createMachinedCollarGeometry(2.95, 2.38, 36, 0.2, 0.025),
    matteObsidian
  );
  irisGroup.add(irisHousing);

  const irisRim = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.024, 12, 80), magentaEdgeMat);
  irisRim.position.z = 0.11;
  irisGroup.add(irisRim);

  const bladePivots: THREE.Group[] = [];
  const bladeGeo = createBeveledPlateGeometry(1.55, 0.88, 0.06, 0.035, 0.008);
  const bladeCount = 10;
  for (let i = 0; i < bladeCount; i++) {
    const a = (i / bladeCount) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(a) * 2.15, Math.sin(a) * 2.15, 0.02 + (i % 2) * 0.025);
    pivot.rotation.z = a + Math.PI * 0.5;
    const blade = new THREE.Mesh(bladeGeo, matteObsidian);
    blade.position.set(0.45, -0.35, 0);
    pivot.add(blade);
    irisGroup.add(pivot);
    bladePivots.push(pivot);
  }

  // --- 3. Cinema Aspect-Ratio Framing Gates (21:9, 16:9, 9:16 depth corridor) ---
  const gateSpecs: [number, number, number][] = [
    [5.2, 2.22, -1.8], // 21:9 CinemaScope
    [4.4, 2.48, -3.4], // 16:9 Commercial
    [2.1, 3.65, -4.8], // 9:16 Vertical Social
  ];
  const gates: THREE.Group[] = [];
  for (let g = 0; g < gateSpecs.length; g++) {
    const [gw, gh, gz] = gateSpecs[g];
    const gate = new THREE.Group();
    gate.position.z = gz;
    const border = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(gw, gh, 0.04)),
      new THREE.LineBasicMaterial({
        color: new THREE.Color(g === 0 ? palette.magentaSoft : palette.blueHi),
        transparent: true,
        opacity: 0.42,
      })
    );
    const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), glassMat);
    glassPane.renderOrder = 1;
    gate.add(border, glassPane);
    stageGroup.add(gate);
    gates.push(gate);
  }

  // Volumetric studio projector beam
  const beamMat = createVolumetricBeamMaterial(palette.magentaSoft, 0.16);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 3.4, 10.0, 32, 1, true), beamMat);
  beam.rotation.x = Math.PI / 2;
  beam.position.z = -1.8;
  stageGroup.add(beam);

  const particles = createAmbientParticles(
    isMobile ? 65 : isSoftwareGl ? 105 : 220,
    3.4,
    11.0,
    palette.magentaSoft,
    palette.blueHi,
    7717,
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
    const scale = isMobile ? 0.56 : THREE.MathUtils.clamp(aspect / 1.55, 0.78, 1.06);

    // Combine scroll progress with optional BriefToResult step hover
    const stepBias = events.studioStep >= 0 ? events.studioStep / 5 : scrollProgress;
    const t = THREE.MathUtils.clamp(scrollProgress * 0.7 + stepBias * 0.3, 0, 1);

    // Phase 1: Wireframe concept (0 -> 0.4)
    // Phase 2: Shells lock inward, material crystallizes into finished chrome (0.2 -> 0.75)
    // Phase 3: Iris opens wide exposing cinema gates (0.3 -> 1.0)
    const materialize = THREE.MathUtils.smoothstep(t, 0.15, 0.72);
    const assemble = THREE.MathUtils.smoothstep(t, 0.08, 0.65);
    const irisOpen = THREE.MathUtils.smoothstep(t, 0.0, 0.58);

    finishedChrome.opacity = THREE.MathUtils.lerp(0.14, 1.0, materialize);
    finishedChrome.transparent = materialize < 0.98;
    wireMat.opacity = THREE.MathUtils.lerp(0.82, 0.14, materialize);
    glassMat.uniforms.uTime.value = elapsed;

    artifactGroup.rotation.y = elapsed * 0.24 + pointerX * 0.32;
    artifactGroup.rotation.x = Math.sin(elapsed * 0.28) * 0.2 + pointerY * 0.22;

    for (let i = 0; i < shells.length; i++) {
      const sh = shells[i];
      const inv = 1 - assemble;
      sh.mesh.position.set(
        THREE.MathUtils.damp(sh.mesh.position.x, sh.offset.x * inv, 4.2, dt),
        THREE.MathUtils.damp(sh.mesh.position.y, sh.offset.y * inv, 4.2, dt),
        THREE.MathUtils.damp(sh.mesh.position.z, sh.offset.z * inv * 0.8 + (i - 1.5) * 0.06, 4.2, dt)
      );
      sh.mesh.rotation.z = elapsed * (i % 2 === 0 ? 0.18 : -0.14);
    }

    // Articulated iris blades rotate gracefully open
    for (let i = 0; i < bladePivots.length; i++) {
      const baseA = (i / bladeCount) * Math.PI * 2;
      bladePivots[i].rotation.z =
        baseA + Math.PI * 0.5 + THREE.MathUtils.lerp(-0.46, 0.24, irisOpen);
    }
    irisGroup.rotation.z = elapsed * 0.04;

    // Depth parallax across framing gates
    gates.forEach((g, idx) => {
      g.position.x = THREE.MathUtils.damp(g.position.x, pointerX * (idx + 1) * 0.22, 3.8, dt);
      g.position.y = THREE.MathUtils.damp(g.position.y, pointerY * (idx + 1) * 0.16, 3.8, dt);
    });

    stageGroup.position.x = THREE.MathUtils.damp(
      stageGroup.position.x,
      isMobile ? 0 : 1.55 * dir * scale * (1 - t * 0.45),
      3.8,
      dt
    );
    stageGroup.position.y = THREE.MathUtils.damp(
      stageGroup.position.y,
      isMobile ? 0.72 : 0.08,
      3.8,
      dt
    );
    stageGroup.scale.setScalar(scale * (0.94 + t * 0.08));

    coreSpark.rotation.y = elapsed * 0.85;
    beamMat.uniforms.uTime.value = elapsed;
    beamMat.uniforms.uOpacity.value = 0.06 + materialize * 0.14;
    dotAccentLight.position.set(stageGroup.position.x + 0.6 * dir, 0.3, 2.2);
    dotAccentLight.intensity = palette.isDay ? 2.4 : 5.4;

    particles.rotation.y = elapsed * 0.022;

    const camZ = (isMobile ? 11.8 : 9.0) - t * 2.15;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerX * 0.38, 3.6, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.1 + pointerY * 0.2, 3.6, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, camZ, 3.4, dt);
    camera.lookAt(stageGroup.position.x * 0.24, 0, -0.4);
  };

  const onThemeChange = (nextPalette: SceneThemePalette) => {
    finishedChrome.color.set(nextPalette.isDay ? '#2B3142' : '#DCE2EF');
    magentaEdgeMat.color.set(nextPalette.magenta);
    magentaEdgeMat.emissive.set(nextPalette.magenta);
    wireMat.color.set(nextPalette.blueHi);
    glassMat.uniforms.uTint.value.set(nextPalette.glassTint);
    glassMat.uniforms.uDayMix.value = nextPalette.isDay ? 1.0 : 0.0;
    beamMat.uniforms.uColor.value.set(nextPalette.magentaSoft);
  };

  return {
    id: 'studio',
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
