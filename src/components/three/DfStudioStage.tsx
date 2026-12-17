import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme, type DfTheme } from '../../hooks/useTheme';
import { useLanguage } from '../../i18n/useLanguage';
import { detectSoftwareGl } from '../brand/dfMark3D';
import { Logo } from '../brand/Logo';
import { TridiMark } from '../brand/TridiMark';
import { applyThemeToMaterials, createDfStudioMaterials } from './dfMaterials';
import { buildDfSculpture, type DfSculptureVariant } from './dfSculpture';
import { createDfStudioLighting } from './dfStudioLighting';

export interface DfStudioStageProps {
  variant?: DfSculptureVariant;
  className?: string;
  label?: string;
}

function computeClampedDpr(isSoftwareGl: boolean, width: number): number {
  if (isSoftwareGl) return 1;
  const raw = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const cap = width < 768 ? 1.5 : 2;
  return Math.min(raw, cap);
}

export function DfStudioStage({
  variant = 'emblem',
  className = '',
  label,
}: DfStudioStageProps) {
  const { theme } = useTheme();
  const { isRtl } = useLanguage();
  const reducedMotion = useReducedMotion();

  const hostRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const themeRef = useRef<DfTheme>(theme);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const updateThemeRef = useRef<((next: DfTheme) => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  const [fallbackActive, setFallbackActive] = useState(false);

  themeRef.current = theme;
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    updateThemeRef.current?.(theme);
    requestRenderRef.current?.();
  }, [theme]);

  useEffect(() => {
    requestRenderRef.current?.();
  }, [reducedMotion]);

  useEffect(() => {
    const host = hostRef.current;
    const mount = mountRef.current;
    if (!host || !mount) return;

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
    const initialH = Math.max(host.clientHeight, 240);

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
    const baseZ = variant === 'prism-node' ? 6.75 : 8.15;
    const camera = new THREE.PerspectiveCamera(32, initialW / initialH, 0.1, 60);
    camera.position.set(0, 0.16, baseZ);
    camera.lookAt(0, -0.08, 0);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const materials = createDfStudioMaterials(themeRef.current, isSoftwareGl, maxAnisotropy);
    const sculpture = buildDfSculpture(materials, variant);
    scene.add(sculpture.root);

    const lighting = createDfStudioLighting(
      scene,
      renderer,
      themeRef.current,
      isSoftwareGl,
      sculpture.dotCenterLocal
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    updateThemeRef.current = (nextTheme: DfTheme) => {
      lighting.updateTheme(nextTheme);
      applyThemeToMaterials(materials, nextTheme, isSoftwareGl);
    };

    let disposed = false;
    let contextLost = false;
    let frameId = 0;
    let inViewport = true;
    let renderBusy = false;
    let renderDirty = false;

    const motionState = {
      pointerTargetX: 0,
      pointerTargetY: 0,
      pointerX: 0,
      pointerY: 0,
      scrollProgress: 0,
      scrollDamped: 0,
      yaw: -0.24,
      pitch: 0.08,
      velYaw: 0,
      velPitch: 0,
      dragging: false,
      lastDragX: 0,
      lastDragY: 0,
      lastInteractMs: 0,
      elapsed: 0,
      lastFrameMs: performance.now(),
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

    // Coalesced on-demand renderer (used for reduced-motion & static draws)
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
        sculpture.emblemGroup.rotation.set(motionState.pitch, motionState.yaw, 0);
        camera.position.set(0, 0.16, baseZ);
        camera.lookAt(0, -0.08, 0);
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
      const aspect = Math.max(0.5, w / h);

      renderer.setPixelRatio(computeClampedDpr(isSoftwareGl, w));
      renderer.setSize(w, h, false);

      camera.aspect = aspect;
      const aspectBoost = aspect < 0.85 ? 1.24 : aspect < 1.15 ? 1.18 : 1.0;
      camera.position.z = baseZ * aspectBoost;
      camera.updateProjectionMatrix();

      if (reducedMotionRef.current) {
        requestRender();
      }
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
          motionState.lastFrameMs = performance.now();
          scheduleNext();
        }
      },
      { threshold: 0.02 }
    );
    io.observe(host);

    const onPointerMoveWindow = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || reducedMotionRef.current) return;
      motionState.pointerTargetX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      motionState.pointerTargetY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    };

    const onScrollWindow = () => {
      if (reducedMotionRef.current) return;
      const rect = host.getBoundingClientRect();
      const viewH = Math.max(1, window.innerHeight);
      const centered = 0.5 - (rect.top + rect.height * 0.5) / viewH;
      motionState.scrollProgress = THREE.MathUtils.clamp(centered, -1, 1);
    };
    onScrollWindow();

    const domEl = renderer.domElement;
    const onCanvasPointerDown = (e: PointerEvent) => {
      domEl.setPointerCapture(e.pointerId);
      motionState.dragging = true;
      motionState.lastDragX = e.clientX;
      motionState.lastDragY = e.clientY;
      motionState.velYaw = 0;
      motionState.velPitch = 0;
      motionState.lastInteractMs = performance.now();
    };

    const onCanvasPointerMove = (e: PointerEvent) => {
      if (!motionState.dragging) return;
      const dx = e.clientX - motionState.lastDragX;
      const dy = e.clientY - motionState.lastDragY;
      motionState.lastDragX = e.clientX;
      motionState.lastDragY = e.clientY;

      const dYaw = dx * 0.011;
      const dPitch = dy * 0.0065;
      motionState.yaw += dYaw;
      motionState.pitch = THREE.MathUtils.clamp(motionState.pitch + dPitch, -0.55, 0.55);
      motionState.velYaw = dYaw * 36;
      motionState.velPitch = dPitch * 36;
      motionState.lastInteractMs = performance.now();

      if (reducedMotionRef.current) {
        requestRender();
      }
    };

    const onCanvasPointerUp = (e: PointerEvent) => {
      if (!motionState.dragging) return;
      motionState.dragging = false;
      if (domEl.hasPointerCapture(e.pointerId)) {
        domEl.releasePointerCapture(e.pointerId);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      setFallbackActive(true);
    };

    window.addEventListener('pointermove', onPointerMoveWindow, { passive: true });
    window.addEventListener('scroll', onScrollWindow, { passive: true });
    domEl.addEventListener('pointerdown', onCanvasPointerDown);
    domEl.addEventListener('pointermove', onCanvasPointerMove);
    domEl.addEventListener('pointerup', onCanvasPointerUp);
    domEl.addEventListener('pointercancel', onCanvasPointerUp);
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
        motionState.lastFrameMs = performance.now();
        if (!document.hidden && inViewport) {
          scheduleNext();
        }
        return;
      }

      const now = performance.now();
      const dt = THREE.MathUtils.clamp((now - motionState.lastFrameMs) / 1000, 0.008, 0.05);
      motionState.lastFrameMs = now;
      motionState.elapsed += dt;

      // Damped pointer & scroll parallax
      motionState.pointerX = THREE.MathUtils.damp(
        motionState.pointerX,
        motionState.pointerTargetX,
        5.0,
        dt
      );
      motionState.pointerY = THREE.MathUtils.damp(
        motionState.pointerY,
        motionState.pointerTargetY,
        5.0,
        dt
      );
      motionState.scrollDamped = THREE.MathUtils.damp(
        motionState.scrollDamped,
        motionState.scrollProgress,
        4.5,
        dt
      );

      // Drag inertia + soft return to natural showcase pose
      if (!motionState.dragging) {
        motionState.yaw += motionState.velYaw * dt;
        motionState.pitch = THREE.MathUtils.clamp(
          motionState.pitch + motionState.velPitch * dt,
          -0.55,
          0.55
        );
        const inertiaDamp = Math.exp(-5.5 * dt);
        motionState.velYaw *= inertiaDamp;
        motionState.velPitch *= inertiaDamp;

        const idleElapsed = now - motionState.lastInteractMs;
        if (motionState.lastInteractMs === 0 || idleElapsed > 1600) {
          const idleYaw =
            -0.24 + Math.sin(motionState.elapsed * 0.42) * 0.16 + motionState.pointerX * 0.14;
          const idlePitch = 0.08 + motionState.pointerY * 0.07;
          motionState.yaw = THREE.MathUtils.damp(motionState.yaw, idleYaw, 2.2, dt);
          motionState.pitch = THREE.MathUtils.damp(motionState.pitch, idlePitch, 2.2, dt);
        }
      }

      // Subtle vertical breathing & orbital calibration node
      const breathY = Math.sin(motionState.elapsed * 1.15) * 0.045;
      sculpture.emblemGroup.position.y = (variant === 'prism-node' ? 0.14 : 0.24) + breathY;
      sculpture.emblemGroup.rotation.set(motionState.pitch, motionState.yaw, 0);

      sculpture.violetRingMesh.rotation.z = 0.14 + motionState.elapsed * 0.08;
      sculpture.glassRingMesh.rotation.y = -0.14 + Math.sin(motionState.elapsed * 0.35) * 0.12;

      const orbitAngle = motionState.elapsed * 0.55;
      const orbitRadius = variant === 'prism-node' ? 1.24 : 1.72;
      sculpture.blueNodeMesh.position.set(
        Math.cos(orbitAngle) * orbitRadius,
        Math.sin(orbitAngle) * orbitRadius * 0.24,
        Math.sin(orbitAngle) * 0.42 - 0.1
      );
      sculpture.blueNodeMesh.rotation.y = orbitAngle * 1.5;

      // Subtle camera parallax tied to pointer and scroll (typography outside never moves)
      const camAspect = camera.aspect || 1;
      const distZ = baseZ * (camAspect < 1.15 ? 1.18 : 1.0);
      camera.position.x = motionState.pointerX * 0.24;
      camera.position.y = 0.16 + motionState.pointerY * 0.14 - motionState.scrollDamped * 0.26;
      camera.position.z = distZ;
      camera.lookAt(0, -0.08, 0);

      drawScene();
      scheduleNext();
    };

    const onVisibilityChange = () => {
      if (!document.hidden && inViewport && !reducedMotionRef.current && !frameId && !disposed) {
        motionState.lastFrameMs = performance.now();
        scheduleNext();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Draw initial studio frame immediately so first paint shows the sculpted emblem without delay
    sculpture.emblemGroup.rotation.set(motionState.pitch, motionState.yaw, 0);
    updateSize();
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
      if (resizeRaf) {
        window.cancelAnimationFrame(resizeRaf);
      }
      resizeObserver.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pointermove', onPointerMoveWindow);
      window.removeEventListener('scroll', onScrollWindow);
      domEl.removeEventListener('pointerdown', onCanvasPointerDown);
      domEl.removeEventListener('pointermove', onCanvasPointerMove);
      domEl.removeEventListener('pointerup', onCanvasPointerUp);
      domEl.removeEventListener('pointercancel', onCanvasPointerUp);
      domEl.removeEventListener('webglcontextlost', onContextLost);

      sculpture.dispose();
      lighting.dispose();
      materials.dispose();
      scene.clear();

      if (domEl.parentNode === mount) {
        mount.removeChild(domEl);
      }
      renderer.dispose();
      updateThemeRef.current = null;
      requestRenderRef.current = null;
    };
  }, [variant]);

  const stageBgClass = theme === 'day' ? 'bg-[#EAE5DA]' : 'bg-[#010102]';
  const hintColorClass =
    theme === 'day' ? 'text-[rgba(1,1,2,0.56)]' : 'text-[rgba(244,241,234,0.56)]';
  const interactionHint =
    label ??
    (reducedMotion
      ? isRtl
        ? 'مشهد ثلاثي الأبعاد · اسحب للاستكشاف'
        : '3D Sculpture · Drag to inspect'
      : isRtl
        ? 'محرك 3D تفاعلي · اسحب للتدوير'
        : 'Interactive 3D · Drag to orbit');

  if (fallbackActive) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden border-b border-[var(--border-subtle)] ${stageBgClass} ${className}`}
      >
        <div className="flex items-center gap-5 py-12">
          <Logo variant="icon" theme={theme === 'day' ? 'light' : 'dark'} size="lg" />
          <TridiMark size={36} tone={theme === 'day' ? 'light' : 'dark'} className="opacity-80" />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      className={`relative overflow-hidden select-none cursor-grab active:cursor-grabbing ${stageBgClass} ${className}`}
      aria-label={
        isRtl ? 'مجسم Digital Field ثلاثي الأبعاد التفاعلي' : 'Interactive 3D Digital Field sculpture'
      }
    >
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />
      <p
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-3 start-4 text-[11px] font-semibold uppercase tracking-[0.14em] ${hintColorClass}`}
      >
        {interactionHint}
      </p>
    </div>
  );
}

export default DfStudioStage;
