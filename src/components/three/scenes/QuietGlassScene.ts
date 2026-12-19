import * as THREE from 'three';
import { createOpticalGlassShaderMaterial, disposeObjectTree } from '../proceduralKit';
import type { SceneBuildContext, SceneModule, SceneThemePalette, SceneUpdateInput } from '../types';

/**
 * QuietGlassScene — Minimal Architectural Calm for Legal & Policy Routes (/privacy, /cookies)
 */
export function createQuietGlassScene(ctx: SceneBuildContext): SceneModule {
  const { palette } = ctx;
  const root = new THREE.Group();
  root.name = 'QuietGlassLegalScene';

  const glassMat = createOpticalGlassShaderMaterial(palette, {
    opacity: palette.isDay ? 0.14 : 0.12,
    tintHex: palette.glassTint,
    edgeHex: palette.blueHi,
    accentHex: palette.magentaSoft,
  });

  const plane = new THREE.Mesh(new THREE.PlaneGeometry(14, 9, 1, 1), glassMat);
  plane.position.set(0, 0, -4.5);
  plane.rotation.set(0.08, -0.06, 0);
  root.add(plane);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(4.4, 0.012, 8, 96),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(palette.isDay ? '#2B3142' : '#7D8CB0'),
      transparent: true,
      opacity: palette.isDay ? 0.1 : 0.14,
      depthWrite: false,
    })
  );
  ring.position.set(2.4, -0.4, -5.2);
  root.add(ring);

  return {
    id: 'legal',
    root,
    update: (input: SceneUpdateInput) => {
      const { dt, elapsed, scrollProgress, camera } = input;
      glassMat.uniforms.uTime.value = elapsed * 0.45;
      plane.position.y = THREE.MathUtils.damp(plane.position.y, -scrollProgress * 0.35, 3.0, dt);
      ring.rotation.z = elapsed * 0.015;
      camera.position.set(0, 0, 9.8);
      camera.lookAt(0, 0, 0);
    },
    onThemeChange: (nextPalette: SceneThemePalette) => {
      glassMat.uniforms.uTint.value.set(nextPalette.glassTint);
      glassMat.uniforms.uDayMix.value = nextPalette.isDay ? 1.0 : 0.0;
    },
    onRtlChange: () => {},
    onResize: () => {},
    dispose: () => {
      disposeObjectTree(root);
    },
  };
}
