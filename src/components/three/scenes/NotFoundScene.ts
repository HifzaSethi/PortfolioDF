import * as THREE from 'three';
import { createProceduralSurfaceMaps, disposeObjectTree } from '../proceduralKit';
import type { SceneBuildContext, SceneModule, SceneThemePalette, SceneUpdateInput } from '../types';

/**
 * NotFoundScene — The Unindexed Dot
 * Solitary high-gloss ruby-magenta DF. period drifting inside a fractured meridian ring,
 * playfully evading cursor proximity before easing gently back to center.
 */
export function createNotFoundScene(ctx: SceneBuildContext): SceneModule {
  const { palette, maxAnisotropy } = ctx;
  const root = new THREE.Group();
  root.name = 'NotFoundDotScene';

  const maps = createProceduralSurfaceMaps(maxAnisotropy);
  const dotMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.magenta),
    emissive: new THREE.Color(palette.magenta),
    emissiveIntensity: 0.55,
    metalness: 0.35,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.2,
  });

  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.68, 48, 36), dotMat);
  root.add(dot);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: maps.softGlowMap,
      color: new THREE.Color(palette.magentaSoft),
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glow.scale.set(4.5, 4.5, 1);
  dot.add(glow);

  const brokenRingMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.isDay ? '#2A3042' : '#9AA6C4'),
    metalness: 0.9,
    roughness: 0.22,
  });
  const arc1 = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.028, 12, 64, Math.PI * 0.72), brokenRingMat);
  const arc2 = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.028, 12, 64, Math.PI * 0.52), brokenRingMat);
  arc2.rotation.z = Math.PI * 1.15;
  const ringGroup = new THREE.Group();
  ringGroup.add(arc1, arc2);
  root.add(ringGroup);

  return {
    id: 'not-found',
    root,
    update: (input: SceneUpdateInput) => {
      const { dt, elapsed, pointerX, pointerY, camera, dotAccentLight } = input;
      const evadeX = -pointerX * 0.85;
      const evadeY = -pointerY * 0.65;
      dot.position.x = THREE.MathUtils.damp(dot.position.x, evadeX, 4.2, dt);
      dot.position.y = THREE.MathUtils.damp(dot.position.y, evadeY + Math.sin(elapsed * 1.4) * 0.14, 4.2, dt);
      ringGroup.rotation.z = elapsed * 0.18;
      ringGroup.rotation.y = Math.sin(elapsed * 0.3) * 0.25 + pointerX * 0.22;
      dotAccentLight.position.set(dot.position.x, dot.position.y, 2.0);
      dotAccentLight.intensity = 4.6;
      camera.position.set(0, 0, 9.2);
      camera.lookAt(0, 0, 0);
    },
    onThemeChange: (nextPalette: SceneThemePalette) => {
      dotMat.color.set(nextPalette.magenta);
      dotMat.emissive.set(nextPalette.magenta);
      brokenRingMat.color.set(nextPalette.isDay ? '#2A3042' : '#9AA6C4');
    },
    onRtlChange: () => {},
    onResize: () => {},
    dispose: () => {
      disposeObjectTree(root);
      maps.dispose();
    },
  };
}
