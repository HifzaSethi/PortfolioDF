import { useEffect, useState } from 'react';
import { isWebGLSupported } from '../components/intro/introStorage';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface NavigatorWithCapabilities extends Navigator {
  connection?: {
    saveData?: boolean;
    addEventListener?: (type: 'change', listener: () => void) => void;
    removeEventListener?: (type: 'change', listener: () => void) => void;
  };
  deviceMemory?: number;
}

export function isSaveDataEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as NavigatorWithCapabilities).connection;
  return Boolean(conn?.saveData);
}

export function isLowMemoryDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const mem = (navigator as NavigatorWithCapabilities).deviceMemory;
  return typeof mem === 'number' && mem > 0 && mem < 4;
}

export function isViewportHeroEligible(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth >= 768;
}

export function isCoarsePointerDevice(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(pointer: coarse)').matches;
}

/**
 * Hero WebGL gating (Prompt v2 Part 2.7):
 * Never run WebGL on widths < 768px, coarse pointers, prefers-reduced-motion,
 * save-data connections, explicitly low-memory devices (< 4 GB), or when WebGL is unavailable/failed.
 */
export function useCanRunHeroWebGL() {
  const reducedMotion = useReducedMotion();
  const [webglSupported] = useState<boolean>(() => isWebGLSupported());
  const [webglFailed, setWebglFailed] = useState<boolean>(false);
  const [eligibleViewport, setEligibleViewport] = useState<boolean>(() => isViewportHeroEligible());
  const [coarsePointer, setCoarsePointer] = useState<boolean>(() => isCoarsePointerDevice());
  const [saveData, setSaveData] = useState<boolean>(() => isSaveDataEnabled());
  const [lowMemory] = useState<boolean>(() => isLowMemoryDevice());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mqWidth = window.matchMedia('(min-width: 768px)');
    const mqPointer = window.matchMedia('(pointer: coarse)');
    const conn = (navigator as NavigatorWithCapabilities).connection;

    const syncViewport = () => setEligibleViewport(mqWidth.matches);
    const syncPointer = () => setCoarsePointer(mqPointer.matches);
    const syncConn = () => setSaveData(Boolean(conn?.saveData));

    syncViewport();
    syncPointer();
    syncConn();

    mqWidth.addEventListener('change', syncViewport);
    mqPointer.addEventListener('change', syncPointer);
    conn?.addEventListener?.('change', syncConn);

    return () => {
      mqWidth.removeEventListener('change', syncViewport);
      mqPointer.removeEventListener('change', syncPointer);
      conn?.removeEventListener?.('change', syncConn);
    };
  }, []);

  const canRunWebGL =
    eligibleViewport &&
    !coarsePointer &&
    !reducedMotion &&
    !saveData &&
    !lowMemory &&
    webglSupported &&
    !webglFailed;

  return {
    canRunWebGL,
    reducedMotion,
    markWebglFailed: () => setWebglFailed(true),
  };
}
