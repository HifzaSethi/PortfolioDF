import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import dfMark3dRaw from '../../../assets/brand/df-mark-3d.svg?raw';
import { flipExtrudedGeometryY } from '../../brand/dfMark3D';
import {
  createAmbientParticles,
  createBeveledPlateGeometry,
  createConduitPulseMaterial,
  createMachinedCollarGeometry,
  createOpticalGlassShaderMaterial,
  createProceduralSurfaceMaps,
  createVolumetricBeamMaterial,
  disposeObjectTree,
  SpringVec3,
} from '../proceduralKit';
import type { SceneBuildContext, SceneModule, SceneThemePalette, SceneUpdateInput } from '../types';

interface EcosystemAssembly {
  group: THREE.Group;
  coreDisc: THREE.Mesh;
  accentRing: THREE.Mesh;
  housing: THREE.Mesh;
  assembledPos: THREE.Vector3;
  explodedPos: THREE.Vector3;
  siloPos: THREE.Vector3;
  tunnelPos: THREE.Vector3;
  orbitAngle: number;
  baseRot: THREE.Euler;
  spring: SpringVec3;
  conduitMesh: THREE.Mesh;
  conduitMat: THREE.ShaderMaterial;
  accentMat: THREE.MeshStandardMaterial;
  isBlue: boolean;
}

const NODE_COUNT = 10;

export function createHomeScene(ctx: SceneBuildContext): SceneModule {
  const { palette, isMobile, isSoftwareGl, maxAnisotropy } = ctx;
  const root = new THREE.Group();
  root.name = 'HomeEcosystemScene';

  const maps = createProceduralSurfaceMaps(maxAnisotropy);
  const particleCount = isMobile ? 95 : isSoftwareGl ? 140 : 280;

  // --- Shared physically based materials ---
  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#161A26' : '#262B3C'),
    metalness: 0.92,
    roughness: 0.22,
    roughnessMap: maps.brushedRoughness,
    normalMap: maps.brushedNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    clearcoat: 0.55,
    clearcoatRoughness: 0.12,
    anisotropy: isSoftwareGl ? 0 : 0.72,
    envMapIntensity: palette.isDay ? 1.55 : 2.35,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#2B3142' : '#CDD4E2'),
    metalness: 0.96,
    roughness: 0.11,
    roughnessMap: maps.brushedRoughness,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: palette.isDay ? 1.65 : 2.45,
  });

  const darkSlateMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.isDay ? '#D1CCC2' : '#11141D'),
    metalness: 0.25,
    roughness: 0.72,
    roughnessMap: maps.mineralRoughness,
    bumpMap: maps.mineralBump,
    bumpScale: 0.02,
    envMapIntensity: palette.isDay ? 0.75 : 1.15,
  });

  const magentaDotMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.magenta),
    emissive: new THREE.Color(palette.magenta),
    emissiveIntensity: palette.isDay ? 0.18 : 0.42,
    metalness: 0.36,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.0,
  });

  const blueCoreMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.blueHi),
    emissive: new THREE.Color(palette.blue),
    emissiveIntensity: palette.isDay ? 0.22 : 0.55,
    metalness: 0.55,
    roughness: 0.16,
    envMapIntensity: 1.85,
  });

  const opticalGlassMat = createOpticalGlassShaderMaterial(palette, {
    opacity: palette.isDay ? 0.36 : 0.26,
    tintHex: palette.glassTint,
    edgeHex: palette.blueHi,
    accentHex: palette.magentaSoft,
  });

  // --- 1. Central Core Assembly: Extruded DF. Monolith + Precision Double Gimbal ---
  const coreGroup = new THREE.Group();
  root.add(coreGroup);

  const markPivot = new THREE.Group();
  const svgData = new SVGLoader().parse(dfMark3dRaw);
  const scale = 3.0 / 419;
  let dotMesh: THREE.Mesh | null = null;
  const dotHome = new THREE.Vector3();

  for (const path of svgData.paths) {
    const node = (path.userData as { node?: Element } | undefined)?.node;
    const isDot = node?.getAttribute?.('id') === 'df-dot';
    const shapes = path.toShapes();
    if (!shapes.length) continue;

    const geom = new THREE.ExtrudeGeometry(shapes, {
      depth: isDot ? 62 : 52,
      bevelEnabled: true,
      bevelThickness: 5.5,
      bevelSize: 3.4,
      bevelSegments: 5,
      curveSegments: 22,
    });
    flipExtrudedGeometryY(geom, scale);
    const mesh = new THREE.Mesh(geom, isDot ? magentaDotMat : titaniumMat);
    mesh.castShadow = !isSoftwareGl && !isMobile;
    mesh.receiveShadow = !isSoftwareGl && !isMobile;
    if (isDot) {
      mesh.position.z += 0.05;
      dotMesh = mesh;
      dotHome.copy(mesh.position);
    }
    markPivot.add(mesh);
  }
  const box = new THREE.Box3().setFromObject(markPivot);
  const center = new THREE.Vector3();
  box.getCenter(center);
  markPivot.position.sub(center);
  coreGroup.add(markPivot);

  // Inner machined stator ring with 24 instanced alignment fins
  const statorGeo = createMachinedCollarGeometry(1.98, 1.72, 32, 0.08, 0.015);
  const statorMesh = new THREE.Mesh(statorGeo, chromeMat);
  statorMesh.position.z = -0.28;
  coreGroup.add(statorMesh);

  const finGeo = createBeveledPlateGeometry(0.055, 0.22, 0.015, 0.09, 0.01);
  const finCount = 24;
  const fins = new THREE.InstancedMesh(finGeo, titaniumMat, finCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < finCount; i++) {
    const a = (i / finCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 1.98, Math.sin(a) * 1.98, -0.28);
    dummy.rotation.set(0, 0, a + Math.PI / 2);
    dummy.scale.setScalar(i % 3 === 0 ? 1.25 : 0.85);
    dummy.updateMatrix();
    fins.setMatrixAt(i, dummy.matrix);
  }
  fins.instanceMatrix.needsUpdate = true;
  fins.computeBoundingSphere();
  coreGroup.add(fins);

  // Outer optical glass halo disc + etched reticle overlay
  const lensDiscGeo = new THREE.CylinderGeometry(2.38, 2.38, 0.045, 64);
  const lensDisc = new THREE.Mesh(lensDiscGeo, opticalGlassMat);
  lensDisc.rotation.x = Math.PI / 2;
  lensDisc.position.z = -0.44;
  lensDisc.renderOrder = 3;
  coreGroup.add(lensDisc);

  const reticleGeo = new THREE.PlaneGeometry(5.6, 5.6);
  const reticleMat = new THREE.MeshBasicMaterial({
    map: maps.reticleMap,
    color: new THREE.Color(palette.isDay ? '#2B3142' : '#DCE4F6'),
    transparent: true,
    opacity: palette.isDay ? 0.34 : 0.42,
    depthWrite: false,
  });
  const reticlePlane = new THREE.Mesh(reticleGeo, reticleMat);
  reticlePlane.position.z = -0.68;
  coreGroup.add(reticlePlane);

  // Counter-rotating precision meridian rings
  const outerRingGeo = new THREE.TorusGeometry(2.62, 0.022, 16, 112);
  const outerRing = new THREE.Mesh(outerRingGeo, chromeMat);
  outerRing.rotation.set(0.32, -0.24, 0.14);
  coreGroup.add(outerRing);

  const tiltRingGeo = new THREE.TorusGeometry(3.15, 0.014, 12, 128);
  const tiltRingMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.blueHi),
    emissive: new THREE.Color(palette.blue),
    emissiveIntensity: palette.isDay ? 0.25 : 0.55,
    metalness: 0.72,
    roughness: 0.18,
  });
  const tiltRing = new THREE.Mesh(tiltRingGeo, tiltRingMat);
  tiltRing.rotation.set(-0.48, 0.36, -0.18);
  coreGroup.add(tiltRing);

  // Soft volumetric core illumination behind mark
  const glowSpriteMat = new THREE.SpriteMaterial({
    map: maps.softGlowMap,
    color: new THREE.Color(palette.magentaSoft),
    transparent: true,
    opacity: palette.isDay ? 0.16 : 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowSprite = new THREE.Sprite(glowSpriteMat);
  glowSprite.scale.set(6.8, 6.8, 1);
  glowSprite.position.z = -0.95;
  coreGroup.add(glowSprite);

  const blueGlowMat = new THREE.SpriteMaterial({
    map: maps.softGlowMap,
    color: new THREE.Color(palette.blueHi),
    transparent: true,
    opacity: palette.isDay ? 0.1 : 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const blueGlowSprite = new THREE.Sprite(blueGlowMat);
  blueGlowSprite.scale.set(7.6, 5.2, 1);
  blueGlowSprite.position.set(-0.8, 0.4, -1.25);
  coreGroup.add(blueGlowSprite);

  // Volumetric alignment light shaft (emerges during Intelligence & locked phases)
  const beamGeo = new THREE.CylinderGeometry(0.18, 2.65, 11.5, 32, 1, true);
  const beamMat = createVolumetricBeamMaterial(palette.magentaSoft, 0.0);
  const beamCone = new THREE.Mesh(beamGeo, beamMat);
  beamCone.rotation.x = Math.PI / 2;
  beamCone.position.z = -2.2;
  coreGroup.add(beamCone);

  // --- 2. 10 Multi-Part Machined Ecosystem Sub-Assemblies ---
  const assemblies: EcosystemAssembly[] = [];
  const housingGeo = createMachinedCollarGeometry(0.46, 0.24, 8, 0.18, 0.03);
  const flangeGeo = createBeveledPlateGeometry(0.66, 0.12, 0.04, 0.24, 0.015);
  const coreDiscGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.14, 24);
  const accentRingGeo = new THREE.TorusGeometry(0.35, 0.022, 12, 40);

  for (let i = 0; i < NODE_COUNT; i++) {
    const angle = (i / NODE_COUNT) * Math.PI * 2 - Math.PI * 0.5;
    const isBlue = i % 2 === 1;
    const group = new THREE.Group();

    // Primary beveled octagonal chassis
    const housing = new THREE.Mesh(housingGeo, i % 3 === 0 ? chromeMat : titaniumMat);
    group.add(housing);

    // Secondary machined cross-flange bracket
    const flange = new THREE.Mesh(flangeGeo, darkSlateMat);
    flange.rotation.z = (i * Math.PI) / 5;
    flange.position.z = -0.06;
    group.add(flange);

    // Recessed smoked glass lens core
    const coreDisc = new THREE.Mesh(coreDiscGeo, opticalGlassMat);
    coreDisc.rotation.x = Math.PI / 2;
    coreDisc.position.z = 0.02;
    group.add(coreDisc);

    // Tertiary accent light ring (alternating magenta & electric blue)
    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isBlue ? palette.blueHi : palette.magenta),
      emissive: new THREE.Color(isBlue ? palette.blue : palette.magenta),
      emissiveIntensity: palette.isDay ? 0.22 : 0.65,
      metalness: 0.45,
      roughness: 0.16,
    });
    const accentRing = new THREE.Mesh(accentRingGeo, accentMat);
    accentRing.position.z = 0.095;
    group.add(accentRing);

    // Compute 4 storytelling choreography coordinates
    const rAssembled = 3.25 + (i % 2) * 0.34;
    const assembledPos = new THREE.Vector3(
      Math.cos(angle) * rAssembled,
      Math.sin(angle) * (rAssembled * 0.72),
      Math.sin(angle * 2) * 0.45 - 0.15
    );

    const rExploded = 4.9 + (i % 3) * 0.78;
    const explodedPos = new THREE.Vector3(
      Math.cos(angle) * rExploded * 1.18,
      Math.sin(angle) * (rExploded * 0.76),
      (i % 2 === 0 ? 1.15 : -1.55) + Math.cos(i * 1.9) * 0.55
    );

    const rSilo = 6.2 + (i % 2) * 0.8;
    const siloPos = new THREE.Vector3(
      Math.cos(angle) * rSilo,
      Math.sin(angle) * 3.85 + (i % 2 === 0 ? 0.75 : -0.75),
      -1.2 + (i % 3) * 0.8
    );

    const tunnelPos = new THREE.Vector3(
      Math.cos(angle) * 2.55,
      Math.sin(angle) * 1.95,
      -0.3 - (i / NODE_COUNT) * 3.6
    );

    // Glowing optical fiber conduit connecting each sub-assembly directly into the DF. core
    const mid = assembledPos.clone().multiplyScalar(0.55);
    mid.z += (i % 2 === 0 ? 0.65 : -0.65);
    const curve = new THREE.CatmullRomCurve3([
      assembledPos.clone(),
      mid,
      new THREE.Vector3(Math.cos(angle) * 0.8, Math.sin(angle) * 0.6, -0.15),
    ]);
    const conduitGeo = new THREE.TubeGeometry(curve, 36, 0.017, 6, false);
    const conduitMat = createConduitPulseMaterial(
      isBlue ? palette.blueHi : palette.magenta,
      isBlue ? palette.magentaSoft : palette.blueHi,
      0.42 + (i % 3) * 0.14,
      palette.isDay ? 0.24 : 0.18
    );
    const conduitMesh = new THREE.Mesh(conduitGeo, conduitMat);
    root.add(conduitMesh);

    const spring = new SpringVec3(95, 16);
    spring.snap(explodedPos.x, explodedPos.y, explodedPos.z);
    group.position.copy(spring.pos);

    root.add(group);
    assemblies.push({
      group,
      coreDisc,
      accentRing,
      housing,
      assembledPos,
      explodedPos,
      siloPos,
      tunnelPos,
      orbitAngle: angle,
      baseRot: new THREE.Euler(Math.sin(i) * 0.25, Math.cos(i) * 0.35, angle + Math.PI * 0.5),
      spring,
      conduitMesh,
      conduitMat,
      accentMat,
      isBlue,
    });
  }

  // --- 3. Full-Bleed Architectural Horizon Arcs ---
  const horizonGroup = new THREE.Group();
  const arcGeo1 = new THREE.TorusGeometry(6.8, 0.012, 8, 128, Math.PI * 1.4);
  const arcMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(palette.isDay ? '#303647' : '#8DA2CE'),
    transparent: true,
    opacity: palette.isDay ? 0.18 : 0.22,
    depthWrite: false,
  });
  const arc1 = new THREE.Mesh(arcGeo1, arcMat);
  arc1.rotation.set(1.22, 0.22, -0.4);
  arc1.position.set(0, -1.65, -2.5);
  horizonGroup.add(arc1);
  root.add(horizonGroup);

  // --- 4. Subtle Micro-Signal Ambient Field ---
  const particles = createAmbientParticles(
    particleCount,
    3.6,
    11.5,
    palette.blueHi,
    palette.magentaSoft,
    2025,
    isMobile ? 0.048 : 0.036
  );
  root.add(particles);

  // Pre-allocated scratch helpers (zero GC inside update loop)
  const _targetPos = new THREE.Vector3();
  const _lookTarget = new THREE.Vector3();
  const _tmpCol = new THREE.Color();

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
    const s = scrollProgress; // 0 (Hero) -> 1 (CTA)
    const responsiveScale = isMobile
      ? 0.56
      : THREE.MathUtils.clamp(aspect / 1.55, 0.76, 1.08);

    // Narrative phase weights across the real HomePage vertical story
    // 0.00 - 0.14 : Hero (semi-exploded ecosystem beside headline, inviting depth)
    // 0.14 - 0.28 : Silo Gap (dramatic outward fracture, dot separates)
    // 0.28 - 0.50 : Ecosystem (all 10 assemblies swing inward, lock, conduits ignite)
    // 0.50 - 0.68 : Intelligence (coaxial optical tunnel + volumetric core light shaft)
    // 0.68 - 1.00 : Services / Industries / CTA (unified glowing system calmly recedes to horizon)
    const siloWeight =
      THREE.MathUtils.smoothstep(s, 0.06, 0.2) *
      (1 - THREE.MathUtils.smoothstep(s, 0.24, 0.36));
    const assembleWeight = THREE.MathUtils.smoothstep(s, 0.24, 0.42);
    const tunnelWeight =
      THREE.MathUtils.smoothstep(s, 0.46, 0.62) *
      (1 - THREE.MathUtils.smoothstep(s, 0.68, 0.84));
    const heroLockShift = 1 - THREE.MathUtils.smoothstep(s, 0.0, 0.16);
    const closingSettle = THREE.MathUtils.smoothstep(s, 0.76, 0.98);

    // Position the entire ecosystem seamlessly off-center in Hero so headline stays 100% legible
    const heroShiftX = isMobile ? 0 : 2.35 * dir * responsiveScale;
    const ecoShiftX = isMobile ? 0 : -1.9 * dir * responsiveScale * THREE.MathUtils.smoothstep(s, 0.26, 0.44) * (1 - tunnelWeight);
    const intelShiftX = isMobile ? 0 : 1.75 * dir * responsiveScale * tunnelWeight;
    const baseX = heroShiftX * heroLockShift + ecoShiftX + intelShiftX + closingSettle * 1.45 * dir;
    const baseY =
      (isMobile ? 0.85 : 0.12) * heroLockShift +
      closingSettle * -0.25 +
      (reducedMotion ? 0 : Math.sin(elapsed * 0.65) * 0.06);

    coreGroup.position.x = THREE.MathUtils.damp(coreGroup.position.x, baseX, 4.2, dt);
    coreGroup.position.y = THREE.MathUtils.damp(coreGroup.position.y, baseY, 4.2, dt);
    coreGroup.position.z = THREE.MathUtils.damp(
      coreGroup.position.z,
      -0.25 - tunnelWeight * 0.65 - closingSettle * 0.85,
      4.0,
      dt
    );
    const coreScale = (0.86 + assembleWeight * 0.08 - closingSettle * 0.14) * responsiveScale;
    coreGroup.scale.setScalar(coreScale);

    // Pose shift driven by hero Intelligence stage hover / auto cycle
    const poseBias =
      events.poseIndex !== null ? ((events.poseIndex - 1.5) * 0.14) * dir : 0;

    coreGroup.rotation.y = THREE.MathUtils.damp(
      coreGroup.rotation.y,
      -0.22 * dir + poseBias + pointerX * 0.18 + Math.sin(elapsed * 0.28) * 0.08,
      4.0,
      dt
    );
    coreGroup.rotation.x = THREE.MathUtils.damp(
      coreGroup.rotation.x,
      0.08 + pointerY * 0.12 + tunnelWeight * -0.14,
      4.0,
      dt
    );

    // Separate DF. magenta dot during Silo Gap, snap crisply back as Ecosystem unites
    if (dotMesh) {
      const drift = siloWeight * 1.38;
      dotMesh.position.set(
        dotHome.x + -dir * drift * 0.9,
        dotHome.y + drift * 0.48,
        dotHome.z + drift * 0.65
      );
      dotMesh.rotation.set(drift * 0.3, -drift * 0.35, drift * 0.15);
    }

    // Rotate precision mechanical rings & reticle
    statorMesh.rotation.z = elapsed * 0.08 + s * Math.PI * 0.5;
    fins.rotation.z = statorMesh.rotation.z;
    reticlePlane.rotation.z = -elapsed * 0.035;
    outerRing.rotation.z = 0.14 + elapsed * 0.14;
    tiltRing.rotation.y = 0.36 - elapsed * 0.11;
    opticalGlassMat.uniforms.uTime.value = elapsed;

    // Illumination surges as components align into a unified working system
    const unifiedGlow = THREE.MathUtils.clamp(
      0.32 + assembleWeight * 0.58 + tunnelWeight * 0.42 + closingSettle * 0.25 - siloWeight * 0.35,
      0.12,
      1.35
    );
    glowSpriteMat.opacity = (palette.isDay ? 0.14 : 0.28) * unifiedGlow;
    blueGlowMat.opacity = (palette.isDay ? 0.09 : 0.2) * unifiedGlow;
    beamMat.uniforms.uTime.value = elapsed;
    beamMat.uniforms.uOpacity.value = (palette.isDay ? 0.1 : 0.22) * (tunnelWeight * 0.95 + assembleWeight * 0.3);

    dotAccentLight.position.set(
      coreGroup.position.x + 0.9 * dir,
      coreGroup.position.y - 0.15,
      coreGroup.position.z + 1.9
    );
    dotAccentLight.intensity = (palette.isDay ? 2.4 : 4.8) * (0.75 + unifiedGlow * 0.5);

    // Update all 10 multi-part Ecosystem assemblies & glowing conduits
    const activeNode = events.ecosystemNodeIndex % NODE_COUNT;

    for (let i = 0; i < NODE_COUNT; i++) {
      const a = assemblies[i];
      const isActiveNode = i === activeNode;

      // Blend coordinates smoothly: Exploded Hero -> Fractured Silos -> Locked Ecosystem -> Coaxial Tunnel
      _targetPos.copy(a.explodedPos);
      if (siloWeight > 0.001) {
        _targetPos.lerp(a.siloPos, siloWeight);
      }
      if (assembleWeight > 0.001) {
        _targetPos.lerp(a.assembledPos, assembleWeight);
      }
      if (tunnelWeight > 0.001) {
        _targetPos.lerp(a.tunnelPos, tunnelWeight);
      }

      // Apply subtle living orbital breath + active node pull-forward
      const breath = reducedMotion ? 0 : Math.sin(elapsed * 0.9 + i * 0.85) * 0.12;
      _targetPos.multiplyScalar(responsiveScale);
      _targetPos.x += baseX * (0.55 + assembleWeight * 0.45);
      _targetPos.y += baseY + breath;

      if (isActiveNode && assembleWeight > 0.2) {
        _targetPos.z += 0.95;
        _targetPos.x += Math.cos(a.orbitAngle) * 0.25;
      }

      // Mirror cleanly in Arabic / RTL mode
      if (isRtl) {
        _targetPos.x = -_targetPos.x + baseX * 2 * (0.55 + assembleWeight * 0.45);
      }

      a.spring.target.copy(_targetPos);
      if (reducedMotion) {
        a.spring.pos.copy(_targetPos);
      } else {
        a.spring.step(dt);
      }
      a.group.position.copy(a.spring.pos);

      const nodeScale =
        (isActiveNode && assembleWeight > 0.25 ? 1.24 : 0.88 + assembleWeight * 0.12) *
        responsiveScale;
      a.group.scale.setScalar(
        THREE.MathUtils.damp(a.group.scale.x, nodeScale, 6.0, dt)
      );

      a.group.rotation.set(
        a.baseRot.x + elapsed * (0.14 + (i % 3) * 0.04) * (1 - assembleWeight * 0.72) + pointerY * 0.12,
        a.baseRot.y + elapsed * (0.18 + (i % 2) * 0.05) * (1 - assembleWeight * 0.78) + pointerX * 0.18,
        a.baseRot.z + s * Math.PI * 0.45
      );

      a.accentMat.emissiveIntensity = THREE.MathUtils.damp(
        a.accentMat.emissiveIntensity,
        isActiveNode
          ? 1.65
          : (palette.isDay ? 0.22 : 0.58) * (0.45 + unifiedGlow * 0.85),
        6.0,
        dt
      );

      // Update conduit light pulse intensity & subtle position sync
      a.conduitMesh.position.set(coreGroup.position.x, coreGroup.position.y, coreGroup.position.z);
      a.conduitMesh.scale.setScalar(coreScale / 0.86);
      a.conduitMat.uniforms.uTime.value = elapsed;
      const conduitVisibility =
        THREE.MathUtils.clamp(
          0.16 + assembleWeight * 0.88 + tunnelWeight * 0.5 - siloWeight * 0.16 + (isActiveNode ? 0.55 : 0),
          0.0,
          1.35
        );
      a.conduitMat.uniforms.uIntensity.value = THREE.MathUtils.damp(
        a.conduitMat.uniforms.uIntensity.value,
        conduitVisibility,
        4.5,
        dt
      );
    }

    // Horizon & particle atmosphere
    horizonGroup.rotation.z = elapsed * 0.025 * dir;
    horizonGroup.position.y = -1.6 + closingSettle * 0.85;
    particles.rotation.y = elapsed * 0.022 + s * 0.35;
    particles.rotation.x = pointerY * 0.06;

    // Cinematic camera breathing + gentle dolly through narrative chapters
    const targetCamZ =
      (isMobile ? 12.6 : 9.8) - tunnelWeight * 1.45 + siloWeight * 0.9 - closingSettle * 0.45;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerX * 0.42, 3.6, dt);
    camera.position.y = THREE.MathUtils.damp(
      camera.position.y,
      0.16 + pointerY * 0.24 - s * 0.35,
      3.6,
      dt
    );
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 3.4, dt);

    _lookTarget.set(
      THREE.MathUtils.damp(0, coreGroup.position.x * 0.18, 1, 1),
      0,
      -0.25
    );
    camera.lookAt(_lookTarget);
  };

  const onThemeChange = (nextPalette: SceneThemePalette) => {
    titaniumMat.color.set(nextPalette.isDay ? '#161A26' : '#262B3C');
    titaniumMat.envMapIntensity = nextPalette.isDay ? 1.55 : 2.35;
    chromeMat.color.set(nextPalette.isDay ? '#2B3142' : '#CDD4E2');
    chromeMat.envMapIntensity = nextPalette.isDay ? 1.65 : 2.45;
    darkSlateMat.color.set(nextPalette.isDay ? '#D1CCC2' : '#11141D');
    darkSlateMat.envMapIntensity = nextPalette.isDay ? 0.75 : 1.15;
    magentaDotMat.color.set(nextPalette.magenta);
    magentaDotMat.emissive.set(nextPalette.magenta);
    magentaDotMat.emissiveIntensity = nextPalette.isDay ? 0.18 : 0.42;
    blueCoreMat.color.set(nextPalette.blueHi);
    blueCoreMat.emissive.set(nextPalette.blue);
    opticalGlassMat.uniforms.uTint.value.set(nextPalette.glassTint);
    opticalGlassMat.uniforms.uEdge.value.set(nextPalette.blueHi);
    opticalGlassMat.uniforms.uAccent.value.set(nextPalette.magentaSoft);
    opticalGlassMat.uniforms.uDayMix.value = nextPalette.isDay ? 1.0 : 0.0;
    reticleMat.color.set(nextPalette.isDay ? '#2B3142' : '#DCE4F6');
    reticleMat.opacity = nextPalette.isDay ? 0.34 : 0.42;
    arcMat.color.set(nextPalette.isDay ? '#303647' : '#8DA2CE');
    arcMat.opacity = nextPalette.isDay ? 0.18 : 0.22;
    glowSpriteMat.color.set(nextPalette.magentaSoft);
    blueGlowMat.color.set(nextPalette.blueHi);
    beamMat.uniforms.uColor.value.set(nextPalette.magentaSoft);
    tiltRingMat.color.set(nextPalette.blueHi);
    tiltRingMat.emissive.set(nextPalette.blue);

    for (const a of assemblies) {
      _tmpCol.set(a.isBlue ? nextPalette.blueHi : nextPalette.magenta);
      a.accentMat.color.copy(_tmpCol);
      a.accentMat.emissive.set(a.isBlue ? nextPalette.blue : nextPalette.magenta);
      a.conduitMat.uniforms.uColorA.value.set(a.isBlue ? nextPalette.blueHi : nextPalette.magenta);
      a.conduitMat.uniforms.uColorB.value.set(a.isBlue ? nextPalette.magentaSoft : nextPalette.blueHi);
      a.conduitMat.uniforms.uBaseOpacity.value = nextPalette.isDay ? 0.24 : 0.18;
    }
  };

  return {
    id: 'home',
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
