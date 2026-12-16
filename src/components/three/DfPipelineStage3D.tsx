import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { BRAND_DOT, IDENTITY_PALETTE, getCssToken } from '../../config/brand';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme, type DfTheme } from '../../hooks/useTheme';
import { useLanguage } from '../../i18n/useLanguage';
import type { IntelligenceStage } from '../../types/content';
import { detectSoftwareGl } from '../brand/dfMark3D';
import {
  computeClampedDpr,
  createBrushedNormalTexture,
  createBrushedRoughnessTexture,
  createContactShadowTexture,
  createMatteMineralRoughnessTexture,
  isLowPowerDevice,
} from './dfMaterials';
import { createDfStudioLighting } from './dfStudioLighting';

export interface DfPipelineStage3DProps {
  stages: IntelligenceStage[];
  activeIndex: number;
  onSelectStage: (index: number) => void;
  fallback?: ReactNode;
  className?: string;
}

interface StageStationRig {
  index: number;
  baseX: number;
  group: THREE.Group;
  heroObject: THREE.Object3D;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
  coreMat: THREE.MeshStandardMaterial;
  lift: number;
  scale: number;
  glow: number;
}

export function DfPipelineStage3D({
  stages,
  activeIndex,
  onSelectStage,
  fallback = null,
  className = '',
}: DfPipelineStage3DProps) {
  const { theme } = useTheme();
  const { isRtl } = useLanguage();
  const reducedMotion = useReducedMotion();

  const hostRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const themeRef = useRef<DfTheme>(theme);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const activeIdxRef = useRef<number>(activeIndex);
  const onSelectRef = useRef(onSelectStage);

  const updateThemeRef = useRef<((next: DfTheme) => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const hoveredIdxRef = useRef<number | null>(null);
  hoveredIdxRef.current = hoveredIdx;

  const [fallbackActive, setFallbackActive] = useState<boolean>(() => isLowPowerDevice());

  themeRef.current = theme;
  reducedMotionRef.current = reducedMotion;
  activeIdxRef.current = activeIndex;
  onSelectRef.current = onSelectStage;

  useEffect(() => {
    updateThemeRef.current?.(theme);
    requestRenderRef.current?.();
  }, [theme]);

  useEffect(() => {
    requestRenderRef.current?.();
  }, [activeIndex, reducedMotion]);

  useEffect(() => {
    if (fallbackActive) return;
    const host = hostRef.current;
    const mount = mountRef.current;
    if (!host || !mount || stages.length === 0) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    const gl = renderer.getContext();
    if (!gl) {
      renderer.dispose();
      setFallbackActive(true);
      return;
    }

    const isSoftwareGl = detectSoftwareGl(gl);
    const initialW = Math.max(host.clientWidth, 320);
    const initialH = Math.max(host.clientHeight, 260);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = themeRef.current === 'day' ? 1.06 : 1.18;
    renderer.setPixelRatio(computeClampedDpr(isSoftwareGl, initialW));
    renderer.setSize(initialW, initialH, false);
    if (!isSoftwareGl) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'pan-y';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const baseZ = 8.95;
    const camera = new THREE.PerspectiveCamera(31, initialW / initialH, 0.1, 60);
    camera.position.set(0, 1.45, baseZ);
    camera.lookAt(0, 0.05, 0);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const brushedRoughness = createBrushedRoughnessTexture(maxAnisotropy);
    const brushedNormal = createBrushedNormalTexture(maxAnisotropy);
    const matteRoughness = createMatteMineralRoughnessTexture(maxAnisotropy);
    const contactShadow = createContactShadowTexture();

    const disposables: Array<{ dispose: () => void }> = [
      brushedRoughness,
      brushedNormal,
      matteRoughness,
      contactShadow,
    ];

    const isDayInit = themeRef.current === 'day';
    const dir = isRtl ? -1 : 1;
    const xPositions = [-3.15 * dir, -1.05 * dir, 1.05 * dir, 3.15 * dir];

    // Base plinth platform
    const deckGeo = new THREE.BoxGeometry(9.2, 0.14, 2.8);
    const pedestalGeo = new THREE.CylinderGeometry(0.56, 0.64, 0.14, 32);
    const ringGeo = new THREE.TorusGeometry(0.54, 0.025, 14, 40);
    const shadowGeo = new THREE.CircleGeometry(0.84, 24);
    const hitGeo = new THREE.CylinderGeometry(0.84, 0.84, 1.85, 14);
    const beamGeo = new THREE.CylinderGeometry(0.032, 0.032, 2.1, 12);
    beamGeo.rotateZ(Math.PI * 0.5);
    const pulseBeadGeo = new THREE.SphereGeometry(0.09, 16, 16);

    // Stage 1: Raw Data shards
    const shardGeoA = new THREE.BoxGeometry(0.22, 0.72, 0.22);
    const shardGeoB = new THREE.BoxGeometry(0.18, 0.96, 0.18);
    const shardGeoC = new THREE.BoxGeometry(0.2, 0.54, 0.2);

    // Stage 2: Context calibration nested frame
    const frameOuterGeo = new THREE.BoxGeometry(0.76, 0.76, 0.16);
    const frameBarGeo = new THREE.TorusGeometry(0.46, 0.035, 12, 4);

    // Stage 3: Optical Intelligence Crystal Hexagon
    const prismGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.08, 6);
    const gyroGeo = new THREE.TorusGeometry(0.62, 0.022, 12, 48);

    // Stage 4: Action Forward-Leaning Wedge + Magenta Focal Core
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.34, -0.5);
    bladeShape.lineTo(0.26, -0.5);
    bladeShape.lineTo(0.46, 0.54);
    bladeShape.lineTo(-0.14, 0.54);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 3,
    });
    bladeGeo.center();
    const actionDotGeo = new THREE.SphereGeometry(0.15, 22, 22);

    disposables.push(
      deckGeo,
      pedestalGeo,
      ringGeo,
      shadowGeo,
      hitGeo,
      beamGeo,
      pulseBeadGeo,
      shardGeoA,
      shardGeoB,
      shardGeoC,
      frameOuterGeo,
      frameBarGeo,
      prismGeo,
      gyroGeo,
      bladeGeo,
      actionDotGeo
    );

    const deckMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isDayInit ? '#DDD6C8' : '#0B0C12'),
      metalness: 0.12,
      roughness: 0.86,
      roughnessMap: matteRoughness,
      envMapIntensity: isDayInit ? 0.65 : 0.85,
    });
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isDayInit ? '#CEC5B3' : '#131520'),
      metalness: 0.2,
      roughness: 0.78,
      roughnessMap: matteRoughness,
      envMapIntensity: isDayInit ? 0.8 : 1.0,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: contactShadow,
      transparent: true,
      opacity: isDayInit ? 0.28 : 0.55,
      depthWrite: false,
    });
    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const prismGlassMat = isSoftwareGl
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color(isDayInit ? '#C6B7E8' : '#967FE0'),
          metalness: 0.15,
          roughness: 0.1,
          transparent: true,
          opacity: isDayInit ? 0.68 : 0.56,
          envMapIntensity: 1.7,
        })
      : new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(isDayInit ? '#F4EFFF' : '#D5C7FF'),
          metalness: 0.0,
          roughness: 0.06,
          transmission: 0.9,
          ior: 1.52,
          thickness: 0.8,
          attenuationColor: new THREE.Color(IDENTITY_PALETTE.purple),
          attenuationDistance: 1.8,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          envMapIntensity: isDayInit ? 1.65 : 2.1,
        });
    const actionDotMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(BRAND_DOT),
      emissive: new THREE.Color(BRAND_DOT),
      emissiveIntensity: isDayInit ? 0.22 : 0.45,
      metalness: 0.35,
      roughness: 0.1,
      envMapIntensity: 1.8,
    });
    const pulseBeadMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(BRAND_DOT),
      emissive: new THREE.Color(BRAND_DOT),
      emissiveIntensity: isDayInit ? 0.5 : 0.95,
      metalness: 0.2,
      roughness: 0.12,
    });

    disposables.push(
      deckMat,
      pedestalMat,
      shadowMat,
      hitMat,
      prismGlassMat,
      actionDotMat,
      pulseBeadMat
    );

    const root = new THREE.Group();
    scene.add(root);

    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.set(0, -0.92, 0);
    if (!isSoftwareGl) deck.receiveShadow = true;
    root.add(deck);

    // Three conduit beams connecting Stage 0->1->2->3
    const beamMats: THREE.MeshStandardMaterial[] = [];
    for (let i = 0; i < 3; i++) {
      const bMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(isDayInit ? '#8F909D' : '#25293A'),
        emissive: new THREE.Color(IDENTITY_PALETTE.blue),
        emissiveIntensity: 0,
        metalness: 0.78,
        roughness: 0.24,
      });
      disposables.push(bMat);
      beamMats.push(bMat);
      const beam = new THREE.Mesh(beamGeo, bMat);
      beam.position.set((xPositions[i] + xPositions[i + 1]) * 0.5, -0.74, 0);
      root.add(beam);
    }

    const pulseBead = new THREE.Mesh(pulseBeadGeo, pulseBeadMat);
    pulseBead.position.set(xPositions[0], -0.74, 0.12);
    root.add(pulseBead);

    const rigs: StageStationRig[] = [];
    const pickables: THREE.Object3D[] = [];

    for (let i = 0; i < Math.min(4, stages.length); i++) {
      const x = xPositions[i];
      const group = new THREE.Group();
      group.position.set(x, -0.1, 0);

      const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
      pedestal.position.y = -0.74;
      if (!isSoftwareGl) {
        pedestal.castShadow = true;
        pedestal.receiveShadow = true;
      }
      group.add(pedestal);

      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.rotation.x = -Math.PI * 0.5;
      shadow.position.y = -0.665;
      group.add(shadow);

      const ringMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(isDayInit ? '#545668' : '#353A52'),
        metalness: 0.85,
        roughness: 0.22,
        roughnessMap: brushedRoughness,
        envMapIntensity: isDayInit ? 1.5 : 2.1,
      });
      const coreMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(isDayInit ? '#222432' : '#2C3146'),
        emissive: new THREE.Color('#000000'),
        emissiveIntensity: 0,
        metalness: 0.82,
        roughness: 0.18,
        roughnessMap: brushedRoughness,
        normalMap: brushedNormal,
        normalScale: new THREE.Vector2(0.16, 0.16),
        envMapIntensity: isDayInit ? 1.65 : 2.4,
      });
      disposables.push(ringMat, coreMat);

      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI * 0.5;
      ringMesh.position.y = -0.65;
      group.add(ringMesh);

      const heroObject = new THREE.Group();
      heroObject.position.y = 0.04;

      if (i === 0) {
        // DATA: Clustered raw basalt/titanium signal columns
        const offsets = [
          { gx: -0.22, gz: 0.12, ry: 0.25, geo: shardGeoA, py: -0.08 },
          { gx: 0.0, gz: -0.1, ry: -0.15, geo: shardGeoB, py: 0.04 },
          { gx: 0.24, gz: 0.16, ry: 0.45, geo: shardGeoC, py: -0.16 },
          { gx: -0.1, gz: -0.22, ry: -0.35, geo: shardGeoC, py: -0.15 },
          { gx: 0.14, gz: -0.18, ry: 0.12, geo: shardGeoA, py: -0.06 },
        ];
        offsets.forEach((cfg) => {
          const m = new THREE.Mesh(cfg.geo, coreMat);
          m.position.set(cfg.gx, cfg.py, cfg.gz);
          m.rotation.y = cfg.ry;
          if (!isSoftwareGl) m.castShadow = true;
          heroObject.add(m);
        });
      } else if (i === 1) {
        // CONTEXT: Precision framing aperture aligning signals into one structure
        const outer = new THREE.Mesh(frameOuterGeo, coreMat);
        outer.rotation.z = 0.22;
        if (!isSoftwareGl) outer.castShadow = true;
        heroObject.add(outer);
        const bezel = new THREE.Mesh(frameBarGeo, ringMat);
        bezel.rotation.z = Math.PI * 0.25 + 0.22;
        bezel.position.z = 0.14;
        heroObject.add(bezel);
      } else if (i === 2) {
        // INTELLIGENCE: Optical refractive crystal prism inside anodized bezel
        const prism = new THREE.Mesh(prismGeo, prismGlassMat);
        prism.rotation.z = -0.12;
        if (!isSoftwareGl) prism.castShadow = true;
        heroObject.add(prism);
        const gyro = new THREE.Mesh(gyroGeo, ringMat);
        gyro.rotation.x = 0.65;
        gyro.rotation.y = -0.3;
        heroObject.add(gyro);
      } else {
        // ACTION: Forward-leaning beveled DF monolith + sculpted magenta dot
        const blade = new THREE.Mesh(bladeGeo, coreMat);
        if (!isSoftwareGl) blade.castShadow = true;
        heroObject.add(blade);
        const dot = new THREE.Mesh(actionDotGeo, actionDotMat);
        dot.position.set(0.32 * dir, -0.34, 0.18);
        heroObject.add(dot);
      }

      group.add(heroObject);

      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.y = 0.02;
      hitMesh.userData.stageIndex = i;
      group.add(hitMesh);
      pickables.push(hitMesh);

      root.add(group);
      rigs.push({
        index: i,
        baseX: x,
        group,
        heroObject,
        ringMesh,
        ringMat,
        coreMat,
        lift: 0,
        scale: 1,
        glow: 0,
      });
    }

    const focusInitX = xPositions[Math.max(0, Math.min(3, activeIdxRef.current))] ?? 0;
    const lighting = createDfStudioLighting(
      scene,
      renderer,
      themeRef.current,
      isSoftwareGl,
      new THREE.Vector3(focusInitX, 0.2, 0.6)
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    updateThemeRef.current = (nextTheme: DfTheme) => {
      const isDay = nextTheme === 'day';
      lighting.updateTheme(nextTheme);
      deckMat.color.set(isDay ? '#DDD6C8' : '#0B0C12');
      pedestalMat.color.set(isDay ? '#CEC5B3' : '#131520');
      shadowMat.opacity = isDay ? 0.28 : 0.55;
      if (prismGlassMat instanceof THREE.MeshPhysicalMaterial && !isSoftwareGl) {
        prismGlassMat.color.set(isDay ? '#F4EFFF' : '#D5C7FF');
      } else {
        prismGlassMat.color.set(isDay ? '#C6B7E8' : '#967FE0');
      }
      actionDotMat.emissiveIntensity = isDay ? 0.22 : 0.45;
      pulseBeadMat.emissiveIntensity = isDay ? 0.5 : 0.95;
    };

    let disposed = false;
    let contextLost = false;
    let frameId = 0;
    let inViewport = true;
    let renderBusy = false;
    let renderDirty = false;

    const raycaster = new THREE.Raycaster();
    const ndcPointer = new THREE.Vector2();
    let lastRaycastMs = 0;

    const motion = {
      camX: 0,
      lookX: 0,
      pointerX: 0,
      pointerY: 0,
      pointerTargetX: 0,
      pointerTargetY: 0,
      pulseX: xPositions[Math.max(0, Math.min(3, activeIdxRef.current))] ?? xPositions[0],
      elapsed: 0,
      lastFrameMs: performance.now(),
    };

    const tempPink = new THREE.Color(BRAND_DOT);
    const tempPurple = new THREE.Color(IDENTITY_PALETTE.purple);
    const tempBlue = new THREE.Color(IDENTITY_PALETTE.blue);
    const tempBaseDark = new THREE.Color('#2C3146');
    const tempBaseLight = new THREE.Color('#222432');
    const tempRingDark = new THREE.Color('#353A52');
    const tempRingLight = new THREE.Color('#545668');
    const tempBeamOffDark = new THREE.Color('#25293A');
    const tempBeamOffLight = new THREE.Color('#9A9CA8');

    const applyVisualState = (dt: number, instant = false) => {
      const isDay = themeRef.current === 'day';
      const purpleHex = isDay
        ? getCssToken('--accent', '#7D2AE8')
        : getCssToken('--purple', IDENTITY_PALETTE.purple);
      tempPurple.set(purpleHex);

      const safeActive = Math.max(0, Math.min(rigs.length - 1, activeIdxRef.current));
      const hovered = hoveredIdxRef.current;

      const targetPulseX = xPositions[safeActive] ?? xPositions[0];
      motion.pulseX = instant
        ? targetPulseX
        : THREE.MathUtils.damp(motion.pulseX, targetPulseX, 6.2, dt);
      pulseBead.position.x = motion.pulseX;

      for (let i = 0; i < rigs.length; i++) {
        const rig = rigs[i];
        const isCurr = i === safeActive;
        const isHov = hovered === i;
        const isPast = i < safeActive;

        const targetLift = isCurr ? 0.22 : isHov ? 0.12 : 0;
        const targetScale = isCurr ? 1.16 : isHov ? 1.07 : 0.96;
        const targetGlow = isCurr ? 1.0 : isHov ? 0.6 : isPast ? 0.3 : 0.0;

        if (instant) {
          rig.lift = targetLift;
          rig.scale = targetScale;
          rig.glow = targetGlow;
        } else {
          rig.lift = THREE.MathUtils.damp(rig.lift, targetLift, 7.2, dt);
          rig.scale = THREE.MathUtils.damp(rig.scale, targetScale, 7.2, dt);
          rig.glow = THREE.MathUtils.damp(rig.glow, targetGlow, 6.5, dt);
        }

        const hoverBreath =
          reducedMotionRef.current || instant
            ? 0
            : Math.sin(motion.elapsed * 1.2 + i * 0.9) * (isCurr ? 0.035 : 0.014);
        rig.heroObject.position.y = 0.04 + rig.lift + hoverBreath;
        rig.heroObject.scale.setScalar(rig.scale);

        if (!reducedMotionRef.current && !instant) {
          rig.heroObject.rotation.y += dt * (isCurr ? 0.55 : 0.14);
        }

        const stageAccent = i === 3 ? tempPink : i === 2 ? tempPurple : tempBlue;
        const baseColor = isDay ? tempBaseLight : tempBaseDark;
        rig.coreMat.color.copy(baseColor).lerp(stageAccent, rig.glow * 0.72);
        rig.coreMat.emissive.copy(stageAccent);
        rig.coreMat.emissiveIntensity =
          rig.glow * (isCurr ? (isDay ? 0.2 : 0.36) : isDay ? 0.08 : 0.18);

        const baseRing = isDay ? tempRingLight : tempRingDark;
        rig.ringMat.color.copy(baseRing).lerp(stageAccent, rig.glow * 0.9);
      }

      for (let i = 0; i < beamMats.length; i++) {
        const lit = i < safeActive;
        const near = i === safeActive - 1;
        beamMats[i].color.copy(lit ? (near ? tempPurple : tempBlue) : isDay ? tempBeamOffLight : tempBeamOffDark);
        beamMats[i].emissive.copy(near ? tempPurple : tempBlue);
        beamMats[i].emissiveIntensity = lit ? (isDay ? 0.24 : 0.52) : 0;
      }

      const focusRig = rigs[hovered ?? safeActive] ?? rigs[0];
      const focusTargetX = focusRig ? focusRig.baseX * 0.42 : 0;
      const fx = focusRig ? focusRig.baseX : 0;

      if (instant) {
        motion.lookX = focusTargetX;
        motion.camX = focusTargetX * 0.65;
        lighting.dotAccentLight.position.set(fx, 0.85, 1.3);
      } else {
        motion.lookX = THREE.MathUtils.damp(motion.lookX, focusTargetX, 4.8, dt);
        motion.camX = THREE.MathUtils.damp(motion.camX, focusTargetX * 0.65 + motion.pointerX * 0.32, 4.5, dt);
        lighting.dotAccentLight.position.x = THREE.MathUtils.damp(
          lighting.dotAccentLight.position.x,
          fx,
          5.8,
          dt
        );
      }

      const camAspect = camera.aspect || 1;
      const distZ = baseZ * (camAspect < 1.35 ? 1.2 : 1.0);
      camera.position.set(motion.camX, 1.45 + motion.pointerY * 0.16, distZ);
      camera.lookAt(motion.lookX, 0.05, 0);
    };

    const drawScene = () => {
      if (!renderer || disposed || contextLost) return;
      renderer.render(scene, camera);
    };

    function afterDraw(cb: () => void) {
      if (!renderer || disposed) return;
      const webgl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof webgl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = webgl.fenceSync(webgl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      webgl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) webgl.deleteSync(sync);
          return;
        }
        const status = sync && webgl.getSyncParameter(sync, webgl.SYNC_STATUS);
        if (status === webgl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) webgl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const requestRender = () => {
      if (disposed || contextLost || !renderer) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame(() => {
        if (disposed || contextLost) {
          renderBusy = false;
          return;
        }
        renderDirty = false;
        applyVisualState(0.016, true);
        drawScene();
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };
    requestRenderRef.current = requestRender;

    const updateSize = () => {
      if (!renderer || disposed) return;
      const w = Math.max(host.clientWidth, 240);
      const h = Math.max(host.clientHeight, 220);
      renderer.setPixelRatio(computeClampedDpr(isSoftwareGl, w));
      renderer.setSize(w, h, false);
      camera.aspect = Math.max(0.5, w / h);
      camera.updateProjectionMatrix();
      if (reducedMotionRef.current) requestRender();
    };

    let resizeRaf = 0;
    const resizeObserver = new ResizeObserver(() => {
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        updateSize();
      });
    });
    resizeObserver.observe(host);

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        inViewport = visible;
        if (visible && !reducedMotionRef.current && !frameId && !disposed) {
          motion.lastFrameMs = performance.now();
          scheduleNext();
        }
      },
      { threshold: 0.02 }
    );
    io.observe(host);

    const domEl = renderer.domElement;

    const performRaycast = (clientX: number, clientY: number): number | null => {
      const rect = domEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      ndcPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndcPointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndcPointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      const hitIdx = hits[0]?.object?.userData?.stageIndex;
      return typeof hitIdx === 'number' ? hitIdx : null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = domEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && e.pointerType !== 'touch') {
        motion.pointerTargetX = THREE.MathUtils.clamp(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -1,
          1
        );
        motion.pointerTargetY = THREE.MathUtils.clamp(
          -(((e.clientY - rect.top) / rect.height) * 2 - 1),
          -1,
          1
        );
      }

      const now = performance.now();
      if (now - lastRaycastMs < 45) return;
      lastRaycastMs = now;

      const hit = performRaycast(e.clientX, e.clientY);
      if (hit !== hoveredIdxRef.current) {
        setHoveredIdx(hit);
        domEl.style.cursor = hit !== null ? 'pointer' : 'default';
        if (reducedMotionRef.current) requestRender();
      }
    };

    const onClick = (e: MouseEvent) => {
      const hit = performRaycast(e.clientX, e.clientY);
      if (hit !== null) {
        onSelectRef.current(hit);
        if (reducedMotionRef.current) requestRender();
      }
    };

    const onPointerLeave = () => {
      motion.pointerTargetX = 0;
      motion.pointerTargetY = 0;
      if (hoveredIdxRef.current !== null) {
        setHoveredIdx(null);
        domEl.style.cursor = 'default';
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      setFallbackActive(true);
    };

    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('click', onClick);
    domEl.addEventListener('pointerleave', onPointerLeave);
    domEl.addEventListener('webglcontextlost', onContextLost);

    const scheduleNext = () => {
      if (disposed || contextLost || reducedMotionRef.current) return;
      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    };

    const tick = () => {
      frameId = 0;
      if (disposed || contextLost) return;
      if (reducedMotionRef.current) {
        requestRender();
        return;
      }
      if (document.hidden || !inViewport) {
        motion.lastFrameMs = performance.now();
        return;
      }

      const now = performance.now();
      const dt = THREE.MathUtils.clamp((now - motion.lastFrameMs) / 1000, 0.008, 0.05);
      motion.lastFrameMs = now;
      motion.elapsed += dt;

      motion.pointerX = THREE.MathUtils.damp(motion.pointerX, motion.pointerTargetX, 4.5, dt);
      motion.pointerY = THREE.MathUtils.damp(motion.pointerY, motion.pointerTargetY, 4.5, dt);

      applyVisualState(dt, false);
      drawScene();
      scheduleNext();
    };

    const onVisibilityChange = () => {
      if (!document.hidden && inViewport && !reducedMotionRef.current && !frameId && !disposed) {
        motion.lastFrameMs = performance.now();
        scheduleNext();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Draw initial crisp 3D frame synchronously before scheduling loop
    updateSize();
    applyVisualState(0.016, true);
    drawScene();

    if (!reducedMotionRef.current) {
      scheduleNext();
    }

    return () => {
      disposed = true;
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        frameId = 0;
      }
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      resizeObserver.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('click', onClick);
      domEl.removeEventListener('pointerleave', onPointerLeave);
      domEl.removeEventListener('webglcontextlost', onContextLost);

      for (const d of disposables) {
        d.dispose();
      }
      lighting.dispose();
      scene.clear();

      if (domEl.parentNode === mount) {
        mount.removeChild(domEl);
      }
      renderer.dispose();
      updateThemeRef.current = null;
      requestRenderRef.current = null;
    };
  }, [fallbackActive, isRtl, stages]);

  if (fallbackActive) {
    return <>{fallback}</>;
  }

  const displayStage = stages[hoveredIdx ?? activeIndex] ?? stages[0];
  const isDay = theme === 'day';
  const stageBgClass = isDay ? 'bg-[#EAE5DA]' : 'bg-[#010102]';
  const overlayTextClass = isDay ? 'text-[#010102]' : 'text-[#F4F1EA]';
  const overlayMutedClass = isDay ? 'text-[rgba(1,1,2,0.62)]' : 'text-[rgba(244,241,234,0.64)]';

  return (
    <div
      ref={hostRef}
      data-df-three="intelligence-pipeline"
      className={`relative overflow-hidden rounded-[var(--radius-panel)] border border-[var(--border-dark-strong)] select-none ${stageBgClass} ${className}`}
      aria-label={
        isRtl
          ? 'نموذج إطار الذكاء التجاري ثلاثي الأبعاد: البيانات ← السياق ← الذكاء ← الإجراء'
          : 'Interactive 3D DF. Intelligence Framework: Data to Context to Intelligence to Action'
      }
    >
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {displayStage && (
        <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <p className={`text-[11px] font-bold uppercase tracking-[0.16em] tabular-nums ${overlayMutedClass}`}>
                0{(hoveredIdx ?? activeIndex) + 1} · {displayStage.label}
              </p>
              <p className={`text-sm sm:text-base font-extrabold tracking-tight ${overlayTextClass}`}>
                {displayStage.question}
              </p>
            </div>
          </div>

          <p className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${overlayMutedClass}`}>
            {reducedMotion
              ? isRtl
                ? 'منظور 3D · اختر أي مرحلة للتركيز'
                : '3D Pipeline · Select any stage to inspect'
              : isRtl
                ? 'مختبر 3D تفاعلي · مرّر أو اضغط على أي مرحلة لتغيير التركيز'
                : 'Interactive 3D Pipeline · Hover or click any stage to focus'}
          </p>
        </div>
      )}
    </div>
  );
}

export default DfPipelineStage3D;
