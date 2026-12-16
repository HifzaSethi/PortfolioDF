import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { markIntroSeen } from './introStorage';

export type IntroPhase = 'playing' | 'settling' | 'done';

interface IntroContextValue {
  phase: IntroPhase;
  /** True only while the homepage HeroStage convergence timeline is still running */
  isActive: boolean;
  /** True on homepage initial visit when the convergence sequence was eligible to run */
  shouldPlayConvergence: boolean;
  introWebGLDisposed: boolean;
  contentRevealAllowed: boolean;
  setPhase: (phase: IntroPhase | ((prev: IntroPhase) => IntroPhase)) => void;
  markSettled: () => void;
  completeIntro: () => void;
}

const IntroContext = createContext<IntroContextValue | null>(null);

export function IntroProvider({ children }: { children: ReactNode }) {
  const [shouldPlayConvergence] = useState<boolean>(false);
  const [phase, setPhase] = useState<IntroPhase>('done');

  const markSettled = useCallback(() => {
    setPhase('done');
  }, []);

  const completeIntro = useCallback(() => {
    markIntroSeen();
    setPhase('done');
  }, []);

  const value = useMemo<IntroContextValue>(() => {
    const isActive = phase !== 'done';
    return {
      phase,
      isActive,
      shouldPlayConvergence,
      introWebGLDisposed: true,
      contentRevealAllowed: true,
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
