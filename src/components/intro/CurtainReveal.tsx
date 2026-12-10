import { animate, type AnimationPlaybackControls } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';
import type { IntroPhase } from './IntroContext';

interface CurtainRevealProps {
  phase: IntroPhase;
  reducedMotion: boolean;
  onCurtainComplete: () => void;
  children: ReactNode;
}

const CURTAIN_EASE: [number, number, number, number] = [0.77, 0, 0.18, 1];

export function CurtainReveal({
  phase,
  reducedMotion,
  onCurtainComplete,
  children,
}: CurtainRevealProps) {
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
        className="absolute inset-0 bg-[#08090B]"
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
            backgroundImage: 'linear-gradient(90deg, #08090B, #17191D 52%, #08090B)',
          }}
        >
          {/* Pleat texture (oversized horizontally for GPU translate3d shift) */}
          <div
            ref={leftPleatRef}
            className="absolute inset-y-0 -left-14 -right-14"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(242,242,240,0.04) 0 1px, transparent 1px 22px, rgba(0,0,0,0.35) 22px 30px, transparent 30px 56px)',
            }}
          />
          {/* Subtle silver outer edge + top valance / bottom hem vignette */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(ellipse 75% 60% at 8% 82%, rgba(185,190,197,0.12), transparent 70%), linear-gradient(180deg, rgba(8,9,11,0.72) 0%, transparent 18%, transparent 82%, rgba(8,9,11,0.82) 100%)',
            }}
          />
          {/* Feathered leading inner edge glow (hidden at rest, swells strictly during opening) */}
          <div
            ref={leftRimRef}
            className="absolute top-0 bottom-0 right-0 w-7"
            style={{
              opacity: 0,
              backgroundImage:
                'linear-gradient(270deg, rgba(185,190,197,0.28) 0%, rgba(242,242,240,0.12) 36%, transparent 100%)',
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
            backgroundImage: 'linear-gradient(90deg, #08090B, #17191D 48%, #08090B)',
            boxShadow: '-12px 0 28px rgba(0, 0, 0, 0.55)',
          }}
        >
          <div
            ref={rightPleatRef}
            className="absolute inset-y-0 -left-14 -right-14"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(242,242,240,0.04) 0 1px, transparent 1px 22px, rgba(0,0,0,0.35) 22px 30px, transparent 30px 56px)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(ellipse 75% 60% at 92% 82%, rgba(185,190,197,0.10), transparent 70%), linear-gradient(180deg, rgba(8,9,11,0.72) 0%, transparent 18%, transparent 82%, rgba(8,9,11,0.82) 100%)',
            }}
          />
          {/* Feathered leading inner edge glow (hidden at rest, swells strictly during opening) */}
          <div
            ref={rightRimRef}
            className="absolute top-0 bottom-0 left-0 w-7"
            style={{
              opacity: 0,
              backgroundImage:
                'linear-gradient(90deg, rgba(185,190,197,0.28) 0%, rgba(242,242,240,0.12) 36%, transparent 100%)',
              filter: 'blur(4px)',
            }}
          />
        </div>

        {/* Ambient stage pools + subtle soft fabric overlap seam */}
        <div ref={atmosphereRef} className="absolute inset-0">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(ellipse 58% 52% at 18% 88%, rgba(185,190,197,0.10), transparent 68%), radial-gradient(ellipse 56% 52% at 84% 86%, rgba(242,242,240,0.06), transparent 68%)',
            }}
          />
          {/* Soft center drape fold shadow & hairline weave (fades out before parting via atmosphereRef) */}
          <div
            className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-12"
            style={{
              backgroundImage:
                'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.55) 50%, transparent 100%)',
            }}
          >
            <div
              className="absolute top-0 bottom-0 left-1/2 w-px"
              style={{ backgroundColor: 'rgba(185,190,197,0.08)' }}
            />
          </div>
        </div>
      </div>

      {/* Interactive Intro UI + 3D Scene above curtains */}
      <div className="pointer-events-auto relative z-10 h-full w-full">{children}</div>
    </div>
  );
}
