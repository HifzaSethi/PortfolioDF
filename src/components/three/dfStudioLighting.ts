import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { BRAND_DOT, getCssToken } from '../../config/brand';
import type { DfTheme } from '../../hooks/useTheme';

let rectAreaInitialized = false;

export interface DfStudioLightingRig {
  hemisphereLight: THREE.HemisphereLight;
  keyLight: THREE.DirectionalLight;
  fillLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  dotAccentLight: THREE.PointLight;
  leftSoftbox: THREE.RectAreaLight | null;
  rightSoftbox: THREE.RectAreaLight | null;
  envTarget: THREE.WebGLRenderTarget;
  updateTheme: (theme: DfTheme) => void;
  tweenTheme: (theme: DfTheme, alpha: number) => void;
  dispose: () => void;
}

export function getStudioBackdropHex(theme: DfTheme): string {
  if (theme === 'day') {
    return '#EAE7E0';
  }
  return getCssToken('--black', '#07070A');
}

export function createDfStudioLighting(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  theme: DfTheme,
  isSoftwareGl: boolean,
  dotPosition: THREE.Vector3
): DfStudioLightingRig {
  // Mandatory studio PMREM RoomEnvironment for crisp reflections on brushed metals & optical glass
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTarget = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envTarget.texture;
  roomEnv.dispose();
  pmrem.dispose();

  const isDay = theme === 'day';
  const backdropHex = getStudioBackdropHex(theme);
  scene.background = new THREE.Color(backdropHex);
  scene.fog = new THREE.Fog(backdropHex, 10.5, 22);

  // Warm/Cool studio hemisphere fill (never flat ambient alone)
  const hemisphereLight = new THREE.HemisphereLight(
    isDay ? 0xffffff : 0xc8d4ff,
    isDay ? 0xd4cdc0 : 0x090910,
    isDay ? 1.1 : 0.48
  );
  scene.add(hemisphereLight);

  // 1. Key Directional Light (Warm white studio key, tight shadow frustum on GPU)
  const keyLight = new THREE.DirectionalLight(0xfff9f0, isDay ? 2.35 : 2.1);
  keyLight.position.set(-4.2, 5.4, 5.8);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -3.6;
    keyLight.shadow.camera.right = 3.6;
    keyLight.shadow.camera.top = 3.6;
    keyLight.shadow.camera.bottom = -3.6;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.radius = 3;
  }
  scene.add(keyLight);

  // 2. Cool Fill Light
  const fillLight = new THREE.DirectionalLight(0xdce8ff, isDay ? 1.15 : 0.85);
  fillLight.position.set(4.6, 1.8, 4.4);
  scene.add(fillLight);

  // 3. Silver-Rose Rim Backlight carving crisp edge highlights
  const rimHex = isDay ? '#C8C5D0' : '#A9ADC4';
  const rimLight = new THREE.DirectionalLight(new THREE.Color(rimHex), isDay ? 1.35 : 1.9);
  rimLight.position.set(1.8, 3.2, -5.2);
  scene.add(rimLight);

  // 4. Magenta Focal Accent Light hugging the sculpted dot bevels
  const dotAccentLight = new THREE.PointLight(
    new THREE.Color(BRAND_DOT),
    isDay ? 2.4 : 4.8,
    7.5,
    1.6
  );
  dotAccentLight.position.set(dotPosition.x + 0.45, dotPosition.y - 0.1, dotPosition.z + 1.15);
  scene.add(dotAccentLight);

  // 5. Studio RectAreaLight Softboxes (GPU only — elongated reflections across beveled titanium & glass)
  let leftSoftbox: THREE.RectAreaLight | null = null;
  let rightSoftbox: THREE.RectAreaLight | null = null;

  if (!isSoftwareGl) {
    if (!rectAreaInitialized) {
      RectAreaLightUniformsLib.init();
      rectAreaInitialized = true;
    }

    leftSoftbox = new THREE.RectAreaLight(
      new THREE.Color(isDay ? '#FAF7F5' : '#E6D6E4'),
      isDay ? 2.9 : 3.8,
      3.4,
      5.2
    );
    leftSoftbox.position.set(-4.8, 1.8, 2.8);
    leftSoftbox.lookAt(0, 0, 0);
    scene.add(leftSoftbox);

    rightSoftbox = new THREE.RectAreaLight(
      new THREE.Color('#EAEFF8'),
      isDay ? 2.2 : 3.0,
      2.6,
      4.4
    );
    rightSoftbox.position.set(4.6, 2.2, 2.6);
    rightSoftbox.lookAt(0, 0, 0);
    scene.add(rightSoftbox);
  }

  const tmpBg = new THREE.Color();
  const tmpHemiSky = new THREE.Color();
  const tmpHemiGround = new THREE.Color();
  const tmpRim = new THREE.Color();
  const tmpSoftbox = new THREE.Color();

  const updateTheme = (nextTheme: DfTheme) => {
    const nextIsDay = nextTheme === 'day';
    const nextBg = getStudioBackdropHex(nextTheme);
    if (scene.background instanceof THREE.Color) {
      scene.background.set(nextBg);
    } else {
      scene.background = new THREE.Color(nextBg);
    }
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.set(nextBg);
    }

    hemisphereLight.color.setHex(nextIsDay ? 0xffffff : 0xc8d4ff);
    hemisphereLight.groundColor.setHex(nextIsDay ? 0xd4cdc0 : 0x090910);
    hemisphereLight.intensity = nextIsDay ? 1.05 : 0.48;

    keyLight.intensity = nextIsDay ? 2.45 : 2.1;
    fillLight.intensity = nextIsDay ? 1.1 : 0.85;

    const nextRimHex = nextIsDay ? '#C8C5D0' : '#A9ADC4';
    rimLight.color.set(nextRimHex);
    rimLight.intensity = nextIsDay ? 1.35 : 1.9;

    dotAccentLight.intensity = nextIsDay ? 2.4 : 4.8;

    if (leftSoftbox) {
      leftSoftbox.color.set(nextIsDay ? '#FAF7F5' : '#E6D6E4');
      leftSoftbox.intensity = nextIsDay ? 2.9 : 3.8;
    }
    if (rightSoftbox) {
      rightSoftbox.intensity = nextIsDay ? 2.2 : 3.0;
    }

    renderer.toneMappingExposure = nextIsDay ? 1.02 : 1.16;
  };

  const tweenTheme = (nextTheme: DfTheme, alpha: number) => {
    const a = THREE.MathUtils.clamp(alpha, 0, 1);
    const nextIsDay = nextTheme === 'day';
    tmpBg.set(getStudioBackdropHex(nextTheme));

    if (scene.background instanceof THREE.Color) {
      scene.background.lerp(tmpBg, a);
    } else {
      scene.background = tmpBg.clone();
    }
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.lerp(tmpBg, a);
    }

    tmpHemiSky.setHex(nextIsDay ? 0xffffff : 0xc8d4ff);
    tmpHemiGround.setHex(nextIsDay ? 0xd4cdc0 : 0x090910);
    hemisphereLight.color.lerp(tmpHemiSky, a);
    hemisphereLight.groundColor.lerp(tmpHemiGround, a);
    hemisphereLight.intensity = THREE.MathUtils.lerp(hemisphereLight.intensity, nextIsDay ? 1.05 : 0.48, a);

    keyLight.intensity = THREE.MathUtils.lerp(keyLight.intensity, nextIsDay ? 2.45 : 2.1, a);
    fillLight.intensity = THREE.MathUtils.lerp(fillLight.intensity, nextIsDay ? 1.1 : 0.85, a);

    tmpRim.set(nextIsDay ? '#C8C5D0' : '#A9ADC4');
    rimLight.color.lerp(tmpRim, a);
    rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, nextIsDay ? 1.35 : 1.9, a);

    dotAccentLight.intensity = THREE.MathUtils.lerp(dotAccentLight.intensity, nextIsDay ? 2.4 : 4.8, a);

    if (leftSoftbox) {
      tmpSoftbox.set(nextIsDay ? '#FAF7F5' : '#E6D6E4');
      leftSoftbox.color.lerp(tmpSoftbox, a);
      leftSoftbox.intensity = THREE.MathUtils.lerp(leftSoftbox.intensity, nextIsDay ? 2.9 : 3.8, a);
    }
    if (rightSoftbox) {
      rightSoftbox.intensity = THREE.MathUtils.lerp(rightSoftbox.intensity, nextIsDay ? 2.2 : 3.0, a);
    }

    renderer.toneMappingExposure = THREE.MathUtils.lerp(
      renderer.toneMappingExposure,
      nextIsDay ? 1.02 : 1.16,
      a
    );
  };

  const dispose = () => {
    envTarget.dispose();
    scene.remove(hemisphereLight, keyLight, fillLight, rimLight, dotAccentLight);
    if (leftSoftbox) scene.remove(leftSoftbox);
    if (rightSoftbox) scene.remove(rightSoftbox);
  };

  return {
    hemisphereLight,
    keyLight,
    fillLight,
    rimLight,
    dotAccentLight,
    leftSoftbox,
    rightSoftbox,
    envTarget,
    updateTheme,
    tweenTheme,
    dispose,
  };
}
