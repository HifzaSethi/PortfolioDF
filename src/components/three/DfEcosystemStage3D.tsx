import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { BRAND_DOT, IDENTITY_PALETTE, getCssToken } from '../../config/brand';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme, type DfTheme } from '../../hooks/useTheme';
import { useLanguage } from '../../i18n/useLanguage';
import type { EcosystemNode } from '../../types/content';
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

export interface DfEcosystemStage3DProps {
  nodes: EcosystemNode[];
  activeId: string;
  onSelectNode: (id: string) => void;
  fallback?: ReactNode;
  className?: string;
}

interface NodeRig {
  id: string;
  order: number;
  basePos: THREE.Vector3;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
  haloMesh: THREE.Mesh | null;
  hitMesh: THREE.Mesh;
  lift: number;
  scale: number;
  glow: number;
}

function getNodeWorldPosition(index: number, total: number, isRtl: boolean): THREE.Vector3 {
  const t = total > 1 ? index / (total - 1) : 0;
  const dir = isRtl ? -1 : 1;
  // Sweeping terraced arc spanning 8.4 world units across X, ascending Y, curved Z depth
  const x = (t - 0.5) * 8.2 * dir;
  const y = -0.58 + t * 1.24 + Math.sin(t * Math.PI) * 0.22;
  const z = Math.sin(t * Math.PI * 1.55) * 1.05 - (t - 0.5) * 0.5;
  return new THREE.Vector3(x, y, z);
}

export function DfEcosystemStage3D({
  nodes,
  activeId,
  onSelectNode,
  fallback = null,
  className = '',
}: DfEcosystemStage3DProps) {
  const { theme } = useTheme();
  const { isRtl } = useLanguage();
  const reducedMotion = useReducedMotion();

  const hostRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const themeRef = useRef<DfTheme>(theme);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const activeIdRef = useRef<string>(activeId);
  const onSelectRef = useRef(onSelectNode);

  const updateThemeRef = useRef<((next: DfTheme) => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const hoveredIdRef = useRef<string | null>(null);
  hoveredIdRef.current = hoveredId;

  const [fallbackActive, setFallbackActive] = useState<boolean>(() => isLowPowerDevice());

  themeRef.current = theme;
  reducedMotionRef.current = reducedMotion;
  activeIdRef.current = activeId;
  onSelectRef.current = onSelectNode;

  useEffect(() => {
    updateThemeRef.current?.(theme);
    requestRenderRef.current?.();
  }, [theme]);

  useEffect(() => {
    requestRenderRef.current?.();
  }, [activeId, reducedMotion]);

  useEffect(() => {
    if (fallbackActive) return;
    const host = hostRef.current;
    const mount = mountRef.current;
    if (!host || !mount || nodes.length === 0) return;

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
    const baseZ = 10.6;
    const camera = new THREE.PerspectiveCamera(31, initialW / initialH, 0.1, 60);
    camera.position.set(0, 2.35, baseZ);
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

    // Shared geometries (memory-efficient)
    const plinthGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.16, 24);
    const anchorPlinthGeo = new THREE.CylinderGeometry(0.35, 0.41, 0.2, 24);
    const ringGeo = new THREE.CylinderGeometry(0.25, 0.27, 0.045, 24);
    const coreGeo = new THREE.OctahedronGeometry(0.22, 0);
    const searchGyroGeo = new THREE.TorusGeometry(0.36, 0.018, 12, 36);
    const capstoneGeo = new THREE.TorusGeometry(0.31, 0.024, 12, 32);
    const shadowGeo = new THREE.CircleGeometry(0.56, 24);
    const hitGeo = new THREE.SphereGeometry(0.52, 10, 8);
    const deckGeo = new THREE.BoxGeometry(10.6, 0.12, 4.1);
    const railBeadGeo = new THREE.SphereGeometry(0.085, 16, 16);
    disposables.push(
      plinthGeo,
      anchorPlinthGeo,
      ringGeo,
      coreGeo,
      searchGyroGeo,
      capstoneGeo,
      shadowGeo,
      hitGeo,
      deckGeo,
      railBeadGeo
    );

    const deckMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isDayInit ? '#DCD5C6' : '#0A0B11'),
      metalness: 0.14,
      roughness: 0.86,
      roughnessMap: matteRoughness,
      envMapIntensity: isDayInit ? 0.65 : 0.85,
    });
    const plinthMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isDayInit ? '#CFC6B4' : '#12141E'),
      metalness: 0.24,
      roughness: 0.78,
      roughnessMap: matteRoughness,
      envMapIntensity: isDayInit ? 0.8 : 1.0,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: contactShadow,
      transparent: true,
      opacity: isDayInit ? 0.26 : 0.52,
      depthWrite: false,
    });
    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const beadMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(BRAND_DOT),
      emissive: new THREE.Color(BRAND_DOT),
      emissiveIntensity: isDayInit ? 0.45 : 0.95,
      metalness: 0.2,
      roughness: 0.14,
    });
    const gridLineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(isDayInit ? '#8F887A' : '#262A3E'),
      transparent: true,
      opacity: isDayInit ? 0.34 : 0.55,
    });
    disposables.push(deckMat, plinthMat, shadowMat, hitMat, beadMat, gridLineMat);

    // Master tilted architectural stage group (-8deg signature lean)
    const stageGroup = new THREE.Group();
    stageGroup.rotation.z = -0.04;
    scene.add(stageGroup);

    // Architectural studio base slab with chamfered reference rails
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.position.set(0, -1.04, 0);
    if (!isSoftwareGl) deckMesh.receiveShadow = true;
    stageGroup.add(deckMesh);

    const gridPoints: THREE.Vector3[] = [];
    for (let x = -4.8; x <= 4.81; x += 1.2) {
      gridPoints.push(new THREE.Vector3(x, -0.975, -1.8), new THREE.Vector3(x, -0.975, 1.8));
    }
    for (let z = -1.6; z <= 1.61; z += 0.8) {
      gridPoints.push(new THREE.Vector3(-5.0, -0.975, z), new THREE.Vector3(5.0, -0.975, z));
    }
    const gridGeo = new THREE.BufferGeometry().setFromPoints(gridPoints);
    disposables.push(gridGeo);
    const gridLines = new THREE.LineSegments(gridGeo, gridLineMat);
    stageGroup.add(gridLines);

    // Build 10 multi-part Ecosystem nodes
    const nodePositions = nodes.map((_, i) => getNodeWorldPosition(i, nodes.length, isRtl));
    const nodeRigs: NodeRig[] = [];
    const pickables: THREE.Object3D[] = [];

    nodes.forEach((node, i) => {
      const pos = nodePositions[i];
      const isAnchor = i === 0;
      const isSearch = node.id === 'search-demand-and-discovery';
      const isCapstone = i === nodes.length - 1;

      const group = new THREE.Group();
      group.position.copy(pos);

      // Grounded plinth resting slightly below the core
      const plinth = new THREE.Mesh(isAnchor ? anchorPlinthGeo : plinthGeo, plinthMat);
      plinth.position.y = -0.26;
      if (!isSoftwareGl) {
        plinth.castShadow = true;
        plinth.receiveShadow = true;
      }
      group.add(plinth);

      // Contact shadow disc directly atop plinth deck
      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.rotation.x = -Math.PI * 0.5;
      shadow.position.y = -0.175;
      group.add(shadow);

      // Brushed alloy collar ring
      const ringMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(isDayInit ? '#4B4D5C' : '#32364A'),
        metalness: 0.82,
        roughness: 0.24,
        roughnessMap: brushedRoughness,
        envMapIntensity: isDayInit ? 1.4 : 2.0,
      });
      disposables.push(ringMat);

      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.y = -0.14;
      group.add(ringMesh);

      // Faceted sculpted core crystal / titanium monolith
      const coreMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(isDayInit ? '#242736' : '#2E3348'),
        emissive: new THREE.Color('#000000'),
        emissiveIntensity: 0,
        metalness: 0.78,
        roughness: 0.18,
        roughnessMap: brushedRoughness,
        normalMap: brushedNormal,
        normalScale: new THREE.Vector2(0.14, 0.14),
        envMapIntensity: isDayInit ? 1.55 : 2.25,
      });
      disposables.push(coreMat);

      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      coreMesh.position.y = 0.08;
      coreMesh.scale.setScalar(isAnchor || isCapstone ? 1.18 : 1.0);
      if (!isSoftwareGl) {
        coreMesh.castShadow = true;
        coreMesh.receiveShadow = true;
      }
      group.add(coreMesh);

      // Signature gyro/crown ring for Search Demand (SEO/AEO/AIO/GEO/GAIO/AXO) or Capstone
      let haloMesh: THREE.Mesh | null = null;
      if (isSearch || isCapstone) {
        haloMesh = new THREE.Mesh(isSearch ? searchGyroGeo : capstoneGeo, ringMat);
        haloMesh.position.y = 0.08;
        haloMesh.rotation.x = isSearch ? 0.52 : Math.PI * 0.5;
        haloMesh.rotation.z = isSearch ? -0.34 : 0;
        group.add(haloMesh);
      }

      // Raycast hit proxy (kept off visual shading, assigned userData.nodeId)
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.y = 0.04;
      hitMesh.userData.nodeId = node.id;
      group.add(hitMesh);
      pickables.push(hitMesh);

      stageGroup.add(group);
      nodeRigs.push({
        id: node.id,
        order: node.order,
        basePos: pos.clone(),
        group,
        coreMesh,
        coreMat,
        ringMesh,
        ringMat,
        haloMesh,
        hitMesh,
        lift: 0,
        scale: 1,
        glow: 0,
      });
    });

    // Connected Spline Conduit (9 individual TubeGeometry segments + master curve for tracer bead)
    const masterCurvePoints = nodePositions.map((p) => new THREE.Vector3(p.x, p.y - 0.14, p.z));
    const masterCurve = new THREE.CatmullRomCurve3(masterCurvePoints);
    const tubeSegments: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }[] = [];

    for (let i = 0; i < masterCurvePoints.length - 1; i++) {
      const p0 = masterCurvePoints[i];
      const p1 = masterCurvePoints[i + 1];
      const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5);
      mid.y += 0.05;
      const segCurve = new THREE.CatmullRomCurve3([p0, mid, p1]);
      const segGeo = new THREE.TubeGeometry(segCurve, 14, 0.028, 8, false);
      const segMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(isDayInit ? '#8F909D' : '#25293A'),
        emissive: new THREE.Color(IDENTITY_PALETTE.blue),
        emissiveIntensity: 0,
        metalness: 0.72,
        roughness: 0.28,
      });
      disposables.push(segGeo, segMat);
      const segMesh = new THREE.Mesh(segGeo, segMat);
      stageGroup.add(segMesh);
      tubeSegments.push({ mesh: segMesh, mat: segMat });
    }

    const tracerBead = new THREE.Mesh(railBeadGeo, beadMat);
    tracerBead.position.copy(masterCurvePoints[0]);
    stageGroup.add(tracerBead);

    // Lighting rig with RoomEnvironment PMREM + key, fill, rim, and magenta spotlight
    const initialActiveIdx = Math.max(
      0,
      nodes.findIndex((n) => n.id === activeIdRef.current)
    );
    const initialDotPos = nodePositions[initialActiveIdx] ?? new THREE.Vector3(0, 0, 0);
    const lighting = createDfStudioLighting(
      scene,
      renderer,
      themeRef.current,
      isSoftwareGl,
      initialDotPos
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    updateThemeRef.current = (nextTheme: DfTheme) => {
      const isDay = nextTheme === 'day';
      lighting.updateTheme(nextTheme);
      deckMat.color.set(isDay ? '#DCD5C6' : '#0A0B11');
      deckMat.envMapIntensity = isDay ? 0.65 : 0.85;
      plinthMat.color.set(isDay ? '#CFC6B4' : '#12141E');
      plinthMat.envMapIntensity = isDay ? 0.8 : 1.0;
      shadowMat.opacity = isDay ? 0.26 : 0.52;
      beadMat.emissiveIntensity = isDay ? 0.45 : 0.95;
      gridLineMat.color.set(isDay ? '#8F887A' : '#262A3E');
      gridLineMat.opacity = isDay ? 0.34 : 0.55;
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
      camPosX: 0,
      camPosY: 2.35,
      lookX: 0,
      lookY: 0.04,
      orbitYaw: 0,
      orbitPitch: 0,
      velYaw: 0,
      pointerX: 0,
      pointerY: 0,
      pointerTargetX: 0,
      pointerTargetY: 0,
      dragging: false,
      downX: 0,
      downY: 0,
      lastDragX: 0,
      dragMovedPx: 0,
      tracerT: nodes.length > 1 ? initialActiveIdx / (nodes.length - 1) : 0,
      elapsed: 0,
      lastFrameMs: performance.now(),
    };

    const tempPink = new THREE.Color(BRAND_DOT);
    const tempPurple = new THREE.Color(IDENTITY_PALETTE.purple);
    const tempBlue = new THREE.Color(IDENTITY_PALETTE.blue);
    const tempNeutralDark = new THREE.Color('#2E3348');
    const tempNeutralLight = new THREE.Color('#242736');
    const tempRingDark = new THREE.Color('#34394E');
    const tempRingLight = new THREE.Color('#535666');
    const tempSegInactiveDark = new THREE.Color('#25293A');
    const tempSegInactiveLight = new THREE.Color('#9A9CA8');
    const tempColor = new THREE.Color();
    const tempTracerPos = new THREE.Vector3();

    const applyVisualState = (dt: number, instant = false) => {
      const isDay = themeRef.current === 'day';
      const purpleHex = isDay
        ? getCssToken('--accent', '#7D2AE8')
        : getCssToken('--purple', IDENTITY_PALETTE.purple);
      tempPurple.set(purpleHex);

      const activeIdxRaw = nodeRigs.findIndex((r) => r.id === activeIdRef.current);
      const activeIdx = activeIdxRaw >= 0 ? activeIdxRaw : 0;
      const focusedRig = nodeRigs[activeIdx] ?? nodeRigs[0];
      const hoveredIdNow = hoveredIdRef.current;

      // Damped tracer bead along master curve toward selected node
      const targetTracerT = nodeRigs.length > 1 ? activeIdx / (nodeRigs.length - 1) : 0;
      motion.tracerT = instant
        ? targetTracerT
        : THREE.MathUtils.damp(motion.tracerT, targetTracerT, 6.2, dt);

      masterCurve.getPointAt(THREE.MathUtils.clamp(motion.tracerT, 0, 1), tempTracerPos);
      tracerBead.position.copy(tempTracerPos);

      // Update each node's elevation, scale, spin & physical materials
      for (let i = 0; i < nodeRigs.length; i++) {
        const rig = nodeRigs[i];
        const isActive = i === activeIdx;
        const isHovered = hoveredIdNow === rig.id;
        const isPast = i < activeIdx;

        const targetLift = isActive ? 0.24 : isHovered ? 0.14 : 0;
        const targetScale = isActive ? 1.28 : isHovered ? 1.14 : 1.0;
        const targetGlow = isActive ? 1.0 : isHovered ? 0.65 : isPast ? 0.28 : 0.0;

        if (instant) {
          rig.lift = targetLift;
          rig.scale = targetScale;
          rig.glow = targetGlow;
        } else {
          rig.lift = THREE.MathUtils.damp(rig.lift, targetLift, 7.5, dt);
          rig.scale = THREE.MathUtils.damp(rig.scale, targetScale, 7.5, dt);
          rig.glow = THREE.MathUtils.damp(rig.glow, targetGlow, 7.0, dt);
        }

        const idleBob =
          reducedMotionRef.current || instant
            ? 0
            : Math.sin(motion.elapsed * 1.1 + i * 0.55) * (isActive ? 0.032 : 0.015);
        rig.coreMesh.position.y = 0.08 + rig.lift + idleBob;
        rig.coreMesh.scale.setScalar(
          (i === 0 || i === nodeRigs.length - 1 ? 1.18 : 1.0) * rig.scale
        );

        if (!reducedMotionRef.current && !instant) {
          rig.coreMesh.rotation.y += dt * (isActive ? 0.85 : 0.18);
          if (rig.haloMesh) {
            rig.haloMesh.position.y = rig.coreMesh.position.y;
            rig.haloMesh.rotation.y -= dt * (isActive ? 0.95 : 0.24);
          }
        } else if (rig.haloMesh) {
          rig.haloMesh.position.y = rig.coreMesh.position.y;
        }

        // Physical material color shift (Magenta active focus -> Violet hover -> Blue upstream -> Slate baseline)
        const baseCore = isDay ? tempNeutralLight : tempNeutralDark;
        const targetCoreColor = isActive
          ? tempPink
          : isHovered
            ? tempPurple
            : isPast
              ? tempBlue
              : baseCore;
        tempColor.copy(baseCore).lerp(targetCoreColor, Math.min(1, rig.glow * 1.15));
        rig.coreMat.color.copy(tempColor);
        rig.coreMat.emissive.copy(isActive ? tempPink : isHovered ? tempPurple : tempBlue);
        rig.coreMat.emissiveIntensity =
          rig.glow * (isActive ? (isDay ? 0.22 : 0.42) : isDay ? 0.1 : 0.22);

        const baseRing = isDay ? tempRingLight : tempRingDark;
        rig.ringMat.color.copy(baseRing).lerp(isActive ? tempPink : tempPurple, rig.glow * 0.85);
      }

      // Illuminate spline segments up to active node
      for (let i = 0; i < tubeSegments.length; i++) {
        const seg = tubeSegments[i];
        const lit = i < activeIdx;
        const near = i === activeIdx - 1 || i === activeIdx;
        const segBase = isDay ? tempSegInactiveLight : tempSegInactiveDark;
        seg.mat.color.copy(lit ? (near ? tempPurple : tempBlue) : segBase);
        seg.mat.emissive.copy(near ? tempPurple : tempBlue);
        seg.mat.emissiveIntensity = lit ? (isDay ? 0.2 : 0.5) : 0;
      }

      // Move focal magenta point light softly above focused node
      if (focusedRig) {
        const fx = focusedRig.basePos.x;
        const fy = focusedRig.basePos.y + 0.95;
        const fz = focusedRig.basePos.z + 1.15;
        if (instant) {
          lighting.dotAccentLight.position.set(fx, fy, fz);
        } else {
          lighting.dotAccentLight.position.x = THREE.MathUtils.damp(
            lighting.dotAccentLight.position.x,
            fx,
            5.5,
            dt
          );
          lighting.dotAccentLight.position.y = THREE.MathUtils.damp(
            lighting.dotAccentLight.position.y,
            fy,
            5.5,
            dt
          );
          lighting.dotAccentLight.position.z = THREE.MathUtils.damp(
            lighting.dotAccentLight.position.z,
            fz,
            5.5,
            dt
          );
        }
      }

      // Camera damping toward selected node focus + subtle pointer parallax + orbit
      const focusNode = nodeRigs.find((r) => r.id === hoveredIdNow) ?? focusedRig;
      const targetLookX = focusNode ? focusNode.basePos.x * 0.44 : 0;
      const targetLookY = focusNode ? focusNode.basePos.y * 0.35 + 0.05 : 0.05;

      const camAspect = camera.aspect || 1;
      const distZ = baseZ * (camAspect < 1.35 ? 1.18 : 1.0);
      const targetCamX = targetLookX * 0.68 + motion.pointerX * 0.32 + Math.sin(motion.orbitYaw) * 1.4;
      const targetCamY = 2.35 + targetLookY * 0.4 + motion.pointerY * 0.18;

      if (instant) {
        motion.lookX = targetLookX;
        motion.lookY = targetLookY;
        motion.camPosX = targetCamX;
        motion.camPosY = targetCamY;
      } else {
        motion.lookX = THREE.MathUtils.damp(motion.lookX, targetLookX, 4.6, dt);
        motion.lookY = THREE.MathUtils.damp(motion.lookY, targetLookY, 4.6, dt);
        motion.camPosX = THREE.MathUtils.damp(motion.camPosX, targetCamX, 4.4, dt);
        motion.camPosY = THREE.MathUtils.damp(motion.camPosY, targetCamY, 4.4, dt);
      }

      camera.position.set(motion.camPosX, motion.camPosY, distZ);
      camera.lookAt(motion.lookX, motion.lookY, 0);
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

    const performRaycast = (clientX: number, clientY: number): string | null => {
      const rect = domEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      ndcPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndcPointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndcPointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      const hitNodeId = hits[0]?.object?.userData?.nodeId as string | undefined;
      return hitNodeId ?? null;
    };

    const onPointerDown = (e: PointerEvent) => {
      motion.dragging = true;
      motion.downX = e.clientX;
      motion.downY = e.clientY;
      motion.lastDragX = e.clientX;
      motion.dragMovedPx = 0;
      motion.velYaw = 0;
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

      if (motion.dragging) {
        const dx = e.clientX - motion.lastDragX;
        motion.dragMovedPx += Math.hypot(dx, e.clientY - motion.downY);
        motion.lastDragX = e.clientX;
        motion.orbitYaw = THREE.MathUtils.clamp(motion.orbitYaw - dx * 0.0045, -0.48, 0.48);
        motion.velYaw = -dx * 0.14;
        if (reducedMotionRef.current) requestRender();
        return;
      }

      // Throttled Raycaster picking (every >= 45ms)
      const now = performance.now();
      if (now - lastRaycastMs < 45) return;
      lastRaycastMs = now;

      const hitId = performRaycast(e.clientX, e.clientY);
      if (hitId !== hoveredIdRef.current) {
        setHoveredId(hitId);
        domEl.style.cursor = hitId ? 'pointer' : 'grab';
        if (reducedMotionRef.current) requestRender();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasClick = motion.dragging && motion.dragMovedPx < 8;
      motion.dragging = false;
      if (wasClick) {
        const clickedId = performRaycast(e.clientX, e.clientY);
        if (clickedId) {
          onSelectRef.current(clickedId);
          if (reducedMotionRef.current) requestRender();
        }
      }
    };

    const onPointerLeave = () => {
      motion.dragging = false;
      motion.pointerTargetX = 0;
      motion.pointerTargetY = 0;
      if (hoveredIdRef.current !== null) {
        setHoveredId(null);
        domEl.style.cursor = 'grab';
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      setFallbackActive(true);
    };

    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('pointercancel', onPointerUp);
    domEl.addEventListener('pointerleave', onPointerLeave);
    domEl.addEventListener('webglcontextlost', onContextLost);

    const scheduleNext = () => {
      if (disposed || contextLost || reducedMotionRef.current) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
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

      if (!motion.dragging) {
        motion.orbitYaw = THREE.MathUtils.clamp(motion.orbitYaw + motion.velYaw * dt, -0.48, 0.48);
        motion.velYaw *= Math.exp(-5.0 * dt);
        if (Math.abs(motion.velYaw) < 0.004) {
          motion.orbitYaw = THREE.MathUtils.damp(motion.orbitYaw, 0, 1.8, dt);
        }
      }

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

    // Draw initial crisp 3D frame synchronously before starting rAF loop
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
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('pointercancel', onPointerUp);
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
  }, [fallbackActive, isRtl, nodes]);

  if (fallbackActive) {
    return <>{fallback}</>;
  }

  const displayNode =
    nodes.find((n) => n.id === hoveredId) ??
    nodes.find((n) => n.id === activeId) ??
    nodes[0];

  const isDay = theme === 'day';
  const stageBgClass = isDay ? 'bg-[#EAE5DA]' : 'bg-[#010102]';
  const overlayTextClass = isDay ? 'text-[#010102]' : 'text-[#F4F1EA]';
  const overlayMutedClass = isDay ? 'text-[rgba(1,1,2,0.62)]' : 'text-[rgba(244,241,234,0.64)]';

  return (
    <div
      ref={hostRef}
      data-df-three="ecosystem"
      className={`relative overflow-hidden rounded-[var(--radius-panel)] border border-[var(--border-subtle)] select-none ${stageBgClass} ${className}`}
      aria-label={
        isRtl
          ? 'خريطة المنظومة الرقمية ثلاثية الأبعاد التفاعلية'
          : 'Interactive 3D Digital Ecosystem spatial map'
      }
    >
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Crisp spatial HUD readouts over corners (zero backdrop-blur over WebGL) */}
      {displayNode && (
        <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <p className={`text-[11px] font-bold uppercase tracking-[0.16em] tabular-nums ${overlayMutedClass}`}>
                {String(displayNode.order).padStart(2, '0')} / {String(nodes.length).padStart(2, '0')}
                {hoveredId && hoveredId !== activeId
                  ? isRtl
                    ? ' · معاينة'
                    : ' · Inspecting'
                  : ''}
              </p>
              <p className={`text-sm sm:text-base font-extrabold tracking-tight ${overlayTextClass}`}>
                {displayNode.title}
              </p>
            </div>
          </div>

          <p className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${overlayMutedClass}`}>
            {reducedMotion
              ? isRtl
                ? 'منظومة 3D · اضغط على أي عقدة للاستكشاف'
                : '3D Ecosystem · Click nodes to inspect'
              : isRtl
                ? 'بيئة 3D تفاعلية · مرّر أو اضغط على العقد أو اسحب للمنظور'
                : 'Interactive 3D · Hover or click nodes · Drag to orbit'}
          </p>
        </div>
      )}
    </div>
  );
}

export default DfEcosystemStage3D;
