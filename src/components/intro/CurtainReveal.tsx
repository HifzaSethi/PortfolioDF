import { animate, type AnimationPlaybackControls } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';
import type { DfTheme } from '../../hooks/useTheme';
import type { IntroPhase } from './IntroContext';

interface CurtainRevealProps {
  theme: DfTheme;
  phase: IntroPhase;
  reducedMotion: boolean;
  onCurtainComplete: () => void;
  children: ReactNode;
}

const CURTAIN_EASE: [number, number, number, number] = [0.77, 0, 0.18, 1];

export function CurtainReveal({
  theme,
  phase,
  reducedMotion,
  onCurtainComplete,
  children,
}: CurtainRevealProps) {
  const isDay = theme === 'day';
  const veilRef = useRef<HTMLDivElement | null>(null);
  const leftPanelRef = useRef<HTMLDivElement | null>(null);
  const rightPanelRef = useRef<HTMLDivElement | null>(null);
  const leftPleatRef = useRef<HTMLDivElement | null>(null);
  const rightPleatRef = useRef<HTMLDivElement | null>(null);
  const leftRimRef = useRef<HTMLDivElement | null>(null);
  const rightRimRef = useRef<HTMLDivElement | null>(null);
  const atmosphereRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (phase !== 'opening' || reducedMotion) return;

    let cancelled = false;
    let safetyTimer = 0;
    const controls: AnimationPlaybackControls[] = [];
    const shell = document.getElementById('app-shell');

    const cleanupShellTransform = () => {
      if (shell) {
        shell.style.transform = '';
        shell.style.transformOrigin = '';
        shell.style.willChange = '';
      }
    };

    if (shell) {
      shell.style.transformOrigin = '50% 42%';
      shell.style.transform = 'scale(1.035)';
    }

    // Atmosphere glow fades out cleanly ahead of parting
    if (atmosphereRef.current) {
      controls.push(
        animate(
          atmosphereRef.current,
          { opacity: [1, 0] },
          { duration: 0.35, ease: [0.16, 1, 0.3, 1] }
        )
      );
    }

    // Veil eases from 0.42 to 0 as curtains open onto real page
    if (veilRef.current) {
      controls.push(
        animate(
          veilRef.current,
          { opacity: [0.42, 0] },
          { duration: 0.95, delay: 0.14, ease: CURTAIN_EASE }
        )
      );
    }

    // Left curtain parting (150ms -> 1100ms)
    if (leftPanelRef.current) {
      controls.push(
        animate(
          leftPanelRef.current,
          {
            transform: [
              'translate3d(0%, 0, 0) rotateY(0deg)',
              'translate3d(-14%, 0, 32px) rotateY(-5deg)',
              'translate3d(-105%, 0, 64px) rotateY(-9deg)',
            ],
          },
          {
            duration: 0.95,
            delay: 0.15,
            times: [0, 0.3, 1],
            ease: CURTAIN_EASE,
          }
        )
      );
    }

    // Right curtain parting (40ms natural stagger)
    if (rightPanelRef.current) {
      const rightAnim = animate(
        rightPanelRef.current,
        {
          transform: [
            'translate3d(0%, 0, 0) rotateY(0deg)',
            'translate3d(14%, 0, 32px) rotateY(5deg)',
            'translate3d(105%, 0, 64px) rotateY(9deg)',
          ],
        },
        {
          duration: 0.95,
          delay: 0.19,
          times: [0, 0.3, 1],
          ease: CURTAIN_EASE,
        }
      );
      controls.push(rightAnim);

      let completed = false;
      const finishOnce = () => {
        if (cancelled || completed) return;
        completed = true;
        controls.forEach((ctrl) => ctrl.stop());
        cleanupShellTransform();
        onCurtainComplete();
      };

      safetyTimer = window.setTimeout(finishOnce, 1250);

      void rightAnim.finished.then(() => {
        window.clearTimeout(safetyTimer);
        finishOnce();
      });
    }

    // Subtle pleat fabric shift
    if (leftPleatRef.current) {
      controls.push(
        animate(
          leftPleatRef.current,
          { transform: ['translate3d(0px, 0, 0)', 'translate3d(32px, 0, 0)'] },
          { duration: 0.95, delay: 0.15, ease: CURTAIN_EASE }
        )
      );
    }
    if (rightPleatRef.current) {
      controls.push(
        animate(
          rightPleatRef.current,
          { transform: ['translate3d(0px, 0, 0)', 'translate3d(-32px, 0, 0)'] },
          { duration: 0.95, delay: 0.19, ease: CURTAIN_EASE }
        )
      );
    }

    // Leading-edge hairline glow illuminates during curtain parting
    if (leftRimRef.current) {
      controls.push(
        animate(
          leftRimRef.current,
          { opacity: [0, 0.85, 0] },
          { duration: 0.85, delay: 0.14, times: [0, 0.25, 1], ease: CURTAIN_EASE }
        )
      );
    }
    if (rightRimRef.current) {
      controls.push(
        animate(
          rightRimRef.current,
          { opacity: [0, 0.85, 0] },
          { duration: 0.85, delay: 0.18, times: [0, 0.25, 1], ease: CURTAIN_EASE }
        )
      );
    }

    // Real homepage underneath gently settles 1.028 -> 1
    if (shell) {
      controls.push(
        animate(
          shell,
          { transform: ['scale(1.028)', 'scale(1)'] },
          { duration: 0.95, delay: 0.15, ease: CURTAIN_EASE }
        )
      );
    }

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimer);
      controls.forEach((ctrl) => ctrl.stop());
      cleanupShellTransform();
    };
  }, [phase, reducedMotion, onCurtainComplete]);

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden">
      {/* Bottom veil over real homepage */}
      <div
        ref={veilRef}
        aria-hidden="true"
        className={`absolute inset-0 ${isDay ? 'bg-[#F4F1EA]' : 'bg-[#050609]'}`}
        style={{ opacity: 0.55 }}
      />

      {/* 3D perspective stage holding left and right curtain panels */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          perspective: '1800px',
          perspectiveOrigin: '50% 40%',
        }}
      >
        {/* Left Curtain */}
        <div
          ref={leftPanelRef}
          className="absolute top-0 bottom-0 left-0 w-[50.6%] overflow-hidden"
          style={{
            transformOrigin: '0% 50%',
            backfaceVisibility: 'hidden',
            backgroundImage: isDay
              ? 'linear-gradient(90deg, #F4F1EA, #EAE6DE 52%, #F4F1EA)'
              : 'linear-gradient(90deg, #050609, #0C0E15 52%, #050609)',
          }}
        >
          {/* Pleat texture (oversized horizontally for GPU translate3d shift) */}
          <div
            ref={leftPleatRef}
            className="absolute inset-y-0 -left-14 -right-14"
            style={{
              backgroundImage: isDay
                ? 'repeating-linear-gradient(90deg, rgba(11,12,15,0.032) 0 1px, transparent 1px 22px, rgba(210,206,196,0.34) 22px 30px, transparent 30px 56px)'
                : 'repeating-linear-gradient(90deg, rgba(244,241,234,0.04) 0 1px, transparent 1px 22px, rgba(0,0,0,0.46) 22px 30px, transparent 30px 56px)',
            }}
          />
          {/* Lower atmospheric pool + center/edge vignette */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: isDay
                ? 'radial-gradient(ellipse 75% 58% at 14% 92%, rgba(179,79,255,0.09), transparent 68%), linear-gradient(180deg, rgba(244,241,234,0.75) 0%, transparent 22%, transparent 80%, rgba(234,230,222,0.82) 100%)'
                : 'radial-gradient(ellipse 75% 58% at 14% 92%, rgba(179,79,255,0.16), transparent 68%), linear-gradient(180deg, rgba(5,6,9,0.82) 0%, transparent 22%, transparent 80%, rgba(5,6,9,0.86) 100%)',
            }}
          />
          {/* Feathered leading inner edge glow (hidden at rest, swells strictly during opening) */}
          <div
            ref={leftRimRef}
            className="absolute top-0 bottom-0 right-0 w-7"
            style={{
              opacity: 0,
              backgroundImage: isDay
                ? 'linear-gradient(270deg, rgba(179,79,255,0.28) 0%, rgba(0,87,255,0.16) 42%, transparent 100%)'
                : 'linear-gradient(270deg, rgba(179,79,255,0.45) 0%, rgba(0,87,255,0.26) 38%, transparent 100%)',
              filter: 'blur(4px)',
            }}
          />
        </div>

        {/* Right Curtain (overlaps left by ~1.2% with natural drape cast shadow) */}
        <div
          ref={rightPanelRef}
          className="absolute top-0 bottom-0 right-0 w-[51.2%] overflow-hidden"
          style={{
            transformOrigin: '100% 50%',
            backfaceVisibility: 'hidden',
            backgroundImage: isDay
              ? 'linear-gradient(90deg, #F4F1EA, #EAE6DE 48%, #F4F1EA)'
              : 'linear-gradient(90deg, #050609, #0C0E15 48%, #050609)',
            boxShadow: isDay
              ? '-12px 0 28px rgba(11, 12, 15, 0.12)'
              : '-12px 0 28px rgba(0, 0, 0, 0.58)',
          }}
        >
          <div
            ref={rightPleatRef}
            className="absolute inset-y-0 -left-14 -right-14"
            style={{
              backgroundImage: isDay
                ? 'repeating-linear-gradient(90deg, rgba(11,12,15,0.032) 0 1px, transparent 1px 22px, rgba(210,206,196,0.34) 22px 30px, transparent 30px 56px)'
                : 'repeating-linear-gradient(90deg, rgba(244,241,234,0.04) 0 1px, transparent 1px 22px, rgba(0,0,0,0.46) 22px 30px, transparent 30px 56px)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: isDay
                ? 'radial-gradient(ellipse 75% 58% at 86% 92%, rgba(0,87,255,0.08), transparent 68%), linear-gradient(180deg, rgba(244,241,234,0.75) 0%, transparent 22%, transparent 80%, rgba(234,230,222,0.82) 100%)'
                : 'radial-gradient(ellipse 75% 58% at 86% 92%, rgba(0,87,255,0.16), transparent 68%), linear-gradient(180deg, rgba(5,6,9,0.82) 0%, transparent 22%, transparent 80%, rgba(5,6,9,0.86) 100%)',
            }}
          />
          {/* Feathered leading inner edge glow (hidden at rest, swells strictly during opening) */}
          <div
            ref={rightRimRef}
            className="absolute top-0 bottom-0 left-0 w-7"
            style={{
              opacity: 0,
              backgroundImage: isDay
                ? 'linear-gradient(90deg, rgba(0,87,255,0.28) 0%, rgba(179,79,255,0.16) 42%, transparent 100%)'
                : 'linear-gradient(90deg, rgba(0,87,255,0.45) 0%, rgba(179,79,255,0.26) 38%, transparent 100%)',
              filter: 'blur(4px)',
            }}
          />
        </div>

        {/* Lower stage atmospheric sheen + subtle center fold */}
        <div ref={atmosphereRef} className="absolute inset-0">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: isDay
                ? 'radial-gradient(ellipse 46% 36% at 50% 44%, rgba(244,241,234,0.72), transparent 72%), radial-gradient(ellipse 56% 48% at 18% 92%, rgba(179,79,255,0.09), transparent 68%), radial-gradient(ellipse 54% 48% at 82% 92%, rgba(0,87,255,0.08), transparent 68%)'
                : 'radial-gradient(ellipse 46% 36% at 50% 44%, rgba(5,6,9,0.72), transparent 72%), radial-gradient(ellipse 56% 48% at 18% 92%, rgba(179,79,255,0.14), transparent 68%), radial-gradient(ellipse 54% 48% at 82% 92%, rgba(0,87,255,0.14), transparent 68%)',
            }}
          />
          {/* Soft center drape fold shadow & hairline weave (fades out before parting via atmosphereRef) */}
          <div
            className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-12"
            style={{
              backgroundImage: isDay
                ? 'linear-gradient(90deg, transparent 0%, rgba(11,12,15,0.1) 50%, transparent 100%)'
                : 'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.6) 50%, transparent 100%)',
            }}
          >
            <div
              className="absolute top-0 bottom-0 left-1/2 w-px"
              style={{
                backgroundColor: isDay
                  ? 'rgba(137,44,224,0.18)'
                  : 'rgba(179,79,255,0.22)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Interactive Intro UI + 3D Scene above curtains */}
      <div className="pointer-events-auto relative z-10 h-full w-full">{children}</div>
    </div>
  );
}
