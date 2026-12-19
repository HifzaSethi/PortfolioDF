import * as THREE from 'three';
import {
  createAmbientParticles,
  createConduitPulseMaterial,
  createProceduralSurfaceMaps,
  disposeObjectTree,
} from '../proceduralKit';
import type { SceneBuildContext, SceneModule, SceneThemePalette, SceneUpdateInput } from '../types';

/**
 * ContactScene — Twin Meridian Horizon
 * Serene geodesic titanium horizon linking Dubai and Riyadh coordinate beacons
 * with a calm pulse traveling between both regional hubs.
 */
export function createContactScene(ctx: SceneBuildContext): SceneModule {
  const { palette, isMobile, isSoftwareGl, maxAnisotropy } = ctx;
  const root = new THREE.Group();
  root.name = 'ContactMeridianScene';

  const maps = createProceduralSurfaceMaps(maxAnisotropy);
  const rig = new THREE.Group();
  root.add(rig);

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.isDay ? '#2B3142' : '#CBD3E2'),
    metalness: 0.94,
    roughness: 0.14,
    clearcoat: 1.0,
    envMapIntensity: 2.25,
  });

  // Geodesic curved horizon globe slice
  const globeWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.SphereGeometry(5.6, 28, 16, 0, Math.PI * 2, 0.25, 0.95)),
    new THREE.LineBasicMaterial({
      color: new THREE.Color(palette.isDay ? '#2E3548' : '#58698F'),
      transparent: true,
      opacity: palette.isDay ? 0.16 : 0.22,
    })
  );
  globeWire.position.y = -5.65;
  rig.add(globeWire);

  // Dubai & Riyadh beacon pins connected by luminous arc
  const dubaiPos = new THREE.Vector3(-1.85, -0.35, 0.25);
  const riyadhPos = new THREE.Vector3(1.85, -0.15, -0.15);
  const arcMid = new THREE.Vector3(0, 1.45, 0.35);

  const arcCurve = new THREE.CatmullRomCurve3([dubaiPos, arcMid, riyadhPos]);
  const arcMat = createConduitPulseMaterial(palette.magenta, palette.blueHi, 0.34, 0.42);
  rig.add(new THREE.Mesh(new THREE.TubeGeometry(arcCurve, 64, 0.024, 8, false), arcMat));

  const ringBase = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.018, 12, 96, Math.PI * 1.1), chromeMat);
  ringBase.rotation.set(1.25, 0, -Math.PI * 0.55);
  ringBase.position.y = -1.25;
  rig.add(ringBase);

  const makeBeacon = (pos: THREE.Vector3, colorHex: string) => {
    const g = new THREE.Group();
    g.position.copy(pos);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 16), chromeMat);
    pin.position.y = -0.4;
    const headMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex),
      emissive: new THREE.Color(colorHex),
      emissiveIntensity: 0.9,
      metalness: 0.35,
      roughness: 0.12,
    });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 28, 28), headMat);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: maps.softGlowMap,
        color: new THREE.Color(colorHex),
        transparent: true,
        opacity: palette.isDay ? 0.2 : 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.set(1.85, 1.85, 1);
    g.add(pin, head, halo);
    return { g, headMat };
  };

  const dubai = makeBeacon(dubaiPos, palette.magenta);
  const riyadh = makeBeacon(riyadhPos, palette.blueHi);
  rig.add(dubai.g, riyadh.g);

  const particles = createAmbientParticles(
    isMobile ? 55 : isSoftwareGl ? 85 : 160,
    3.8,
    11.0,
    palette.blueHi,
    palette.magentaSoft,
    9013,
    0.028
  );
  root.add(particles);

  const update = (input: SceneUpdateInput) => {
    const { dt, elapsed, scrollProgress, pointerX, pointerY, isRtl, aspect, events, camera, dotAccentLight } = input;
    const dir = isRtl ? -1 : 1;
    const scale = isMobile ? 0.65 : THREE.MathUtils.clamp(aspect / 1.55, 0.82, 1.05);

    rig.scale.setScalar(scale);
    rig.position.x = THREE.MathUtils.damp(rig.position.x, isMobile ? 0 : 1.45 * dir, 3.2, dt);
    rig.position.y = THREE.MathUtils.damp(rig.position.y, (isMobile ? 0.45 : -0.35) + scrollProgress * 0.45, 3.2, dt);
    rig.rotation.y = THREE.MathUtils.damp(rig.rotation.y, pointerX * 0.14, 3.0, dt);

    const pulseBoost = events.contactPulseTime > 0 && elapsed - events.contactPulseTime < 2.0 ? 1.8 : 1.0;
    arcMat.uniforms.uTime.value = elapsed;
    arcMat.uniforms.uIntensity.value = THREE.MathUtils.damp(arcMat.uniforms.uIntensity.value, pulseBoost, 4.0, dt);
    dubai.headMat.emissiveIntensity = 0.72 + Math.sin(elapsed * 2.0) * 0.25 * pulseBoost;
    riyadh.headMat.emissiveIntensity = 0.72 + Math.cos(elapsed * 2.0) * 0.25 * pulseBoost;

    dotAccentLight.position.set(rig.position.x, 0.6, 1.8);
    dotAccentLight.intensity = palette.isDay ? 2.2 : 4.2;
    particles.rotation.y = elapsed * 0.012;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerX * 0.28, 3.0, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.4 + pointerY * 0.16, 3.0, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, isMobile ? 11.4 : 9.4, 3.0, dt);
    camera.lookAt(rig.position.x * 0.2, -0.1, 0);
  };

  const onThemeChange = (nextPalette: SceneThemePalette) => {
    chromeMat.color.set(nextPalette.isDay ? '#2B3142' : '#CBD3E2');
    arcMat.uniforms.uColorA.value.set(nextPalette.magenta);
    arcMat.uniforms.uColorB.value.set(nextPalette.blueHi);
    dubai.headMat.color.set(nextPalette.magenta);
    dubai.headMat.emissive.set(nextPalette.magenta);
    riyadh.headMat.color.set(nextPalette.blueHi);
    riyadh.headMat.emissive.set(nextPalette.blueHi);
  };

  return {
    id: 'contact',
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
