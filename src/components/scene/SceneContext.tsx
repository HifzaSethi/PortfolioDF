import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { isWebGLSupported } from '../intro/introStorage';

interface SceneContextValue {
  webglSupported: boolean;
  webglFailed: boolean;
  sceneReady: boolean;
  useStaticFallback: boolean;
  markSceneReady: (ready: boolean) => void;
  markWebglFailed: () => void;
}

const SceneContext = createContext<SceneContextValue | null>(null);

export function SceneProvider({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const [webglSupported] = useState<boolean>(() => isWebGLSupported());
  const [webglFailed, setWebglFailed] = useState<boolean>(false);
  const [sceneReady, setSceneReady] = useState<boolean>(false);

  const markSceneReady = useCallback((ready: boolean) => {
    setSceneReady(ready);
  }, []);

  const markWebglFailed = useCallback(() => {
    setWebglFailed(true);
    setSceneReady(false);
  }, []);

  const value = useMemo<SceneContextValue>(() => {
    const useStaticFallback = reducedMotion || !webglSupported || webglFailed;
    return {
      webglSupported,
      webglFailed,
      sceneReady,
      useStaticFallback,
      markSceneReady,
      markWebglFailed,
    };
  }, [reducedMotion, webglSupported, webglFailed, sceneReady, markSceneReady, markWebglFailed]);

  return <SceneContext.Provider value={value}>{children}</SceneContext.Provider>;
}

export function useSceneStatus(): SceneContextValue {
  const ctx = useContext(SceneContext);
  if (!ctx) {
    return {
      webglSupported: false,
      webglFailed: false,
      sceneReady: false,
      useStaticFallback: true,
      markSceneReady: () => {},
      markWebglFailed: () => {},
    };
  }
  return ctx;
}
