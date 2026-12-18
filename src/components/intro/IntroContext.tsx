import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { markIntroSeen, shouldPlayIntro } from './introStorage';

export type IntroPhase = 'playing' | 'settling' | 'done';

interface IntroContextValue {
  phase: IntroPhase;
  /** True only while an intro transition timeline is actively running */
  isActive: boolean;
  /** True on homepage initial visit when the intro sequence is eligible to run */
  shouldPlayConvergence: boolean;
  introWebGLDisposed: boolean;
  contentRevealAllowed: boolean;
  setPhase: (phase: IntroPhase | ((prev: IntroPhase) => IntroPhase)) => void;
  markSettled: () => void;
  completeIntro: () => void;
}

const IntroContext = createContext<IntroContextValue | null>(null);

export function IntroProvider({ children }: { children: ReactNode }) {
  const [shouldPlayConvergence] = useState<boolean>(() => shouldPlayIntro());
  const [phase, setPhase] = useState<IntroPhase>(() =>
    shouldPlayIntro() ? 'playing' : 'done'
  );

  const markSettled = useCallback(() => {
    setPhase('settling');
  }, []);

  const completeIntro = useCallback(() => {
    markIntroSeen();
    setPhase('done');
  }, []);

  // Hard safety ceiling (< 1.5s) so slow JS/timers never block content
  useEffect(() => {
    if (phase === 'done') return;
    const safetyTimer = window.setTimeout(() => {
      markIntroSeen();
      setPhase('done');
    }, 1500);
    return () => window.clearTimeout(safetyTimer);
  }, [phase]);

  const value = useMemo<IntroContextValue>(() => {
    const isActive = phase === 'playing';
    return {
      phase,
      isActive,
      shouldPlayConvergence,
      introWebGLDisposed: phase === 'done',
      contentRevealAllowed: phase !== 'playing',
      setPhase,
      markSettled,
      completeIntro,
    };
  }, [phase, shouldPlayConvergence, markSettled, completeIntro]);

  return <IntroContext.Provider value={value}>{children}</IntroContext.Provider>;
}

export function useIntro(): IntroContextValue {
  const ctx = useContext(IntroContext);
  if (!ctx) {
    throw new Error('useIntro must be used within an IntroProvider');
  }
  return ctx;
}
