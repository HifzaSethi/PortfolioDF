import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { useMagnetic } from '../../hooks/useMagnetic';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useLanguage } from '../../i18n/useLanguage';

export type ButtonVariant = 'primary' | 'gradient' | 'secondary' | 'ghost' | 'on-dark';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  // Primary CTA: Hero Magenta (#E23389) fill with Near-black (#07070A) ink
  primary:
    'df-btn-primary bg-[var(--pink)] text-[#07070A] border border-[var(--pink)] hover:bg-[var(--pink-hi)] hover:border-[var(--pink-hi)]',
  gradient:
    'df-btn-primary bg-[var(--pink)] text-[#07070A] border border-[var(--pink)] hover:bg-[var(--pink-hi)] hover:border-[var(--pink-hi)]',
  secondary:
    'df-btn-secondary bg-transparent text-[var(--text-primary)] border border-[var(--border-strong)] hover:border-[var(--pink)] hover:text-[var(--text-primary)]',
  ghost:
    'df-btn-ghost bg-transparent text-current border border-transparent hover:text-[var(--link-accent)]',
  'on-dark':
    'df-btn-primary bg-[var(--pink)] text-[#07070A] border border-[var(--pink)] hover:bg-[var(--pink-hi)] hover:border-[var(--pink-hi)]',
};

const BASE_CLASSES =
  'group/btn df-interactive items-center justify-center min-h-[44px] rounded-[12px] px-5 sm:px-6 py-2.5 text-sm font-semibold tracking-tight max-sm:whitespace-normal max-sm:text-center sm:whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] focus-visible:outline-offset-3 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none';

const DISPLAY_OVERRIDE_RE = /(?:^|\s)(?:[a-z]+:)*(hidden|flex|inline-flex|block|inline-block|grid|inline-grid)(?=\s|$)/;

function resolveDisplayClass(className: string): string {
  return DISPLAY_OVERRIDE_RE.test(className) ? '' : 'inline-flex';
}

const MAX_BTN_TILT_DEG = 3.2;
const MAX_BTN_TILT_SECONDARY_DEG = 2.0;

/**
 * Tracks fine-pointer coordinates for subtle 3D perspective tilt + specular light sheen.
 * Cleans up inline CSS vars on leave/blur so resting buttons stay sharp and flat.
 */
function useButtonSurface<T extends HTMLElement>(enabled: boolean, maxTiltDeg: number) {
  const ref = useRef<T | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reset = () => {
      el.removeAttribute('data-btn-hover');
      el.style.removeProperty('--btn-rx');
      el.style.removeProperty('--btn-ry');
      el.style.removeProperty('--btn-gx');
      el.style.removeProperty('--btn-gy');
    };

    if (
      !enabled ||
      reducedMotion ||
      typeof window === 'undefined' ||
      !window.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches
    ) {
      reset();
      return;
    }

    let rafId = 0;
    let lastX = 0;
    let lastY = 0;

    const apply = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const px = Math.max(0, Math.min(1, (lastX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (lastY - rect.top) / rect.height));
      const ry = (px - 0.5) * 2 * maxTiltDeg;
      const rx = (0.5 - py) * 2 * maxTiltDeg;
      el.dataset.btnHover = 'true';
      el.style.setProperty('--btn-rx', `${rx.toFixed(2)}deg`);
      el.style.setProperty('--btn-ry', `${ry.toFixed(2)}deg`);
      el.style.setProperty('--btn-gx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--btn-gy', `${(py * 100).toFixed(1)}%`);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      lastX = e.clientX;
      lastY = e.clientY;
      if (!rafId) rafId = window.requestAnimationFrame(apply);
    };

    const onLeave = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      reset();
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave, { passive: true });
    el.addEventListener('pointercancel', onLeave, { passive: true });
    el.addEventListener('blur', onLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('pointercancel', onLeave);
      el.removeEventListener('blur', onLeave);
      reset();
    };
  }, [enabled, maxTiltDeg, reducedMotion]);

  return ref;
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  skewed?: boolean;
  magnetic?: boolean;
  ctaLabel?: string;
  ctaLocation?: string;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  skewed = false,
  magnetic = false,
  ctaLabel,
  ctaLocation,
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  const isPrimaryVariant = variant === 'primary' || variant === 'gradient' || variant === 'on-dark';
  const hasSurfaceMotion = variant !== 'ghost' && !skewed;
  const maxTilt = isPrimaryVariant ? MAX_BTN_TILT_DEG : MAX_BTN_TILT_SECONDARY_DEG;
  const tiltRef = useButtonSurface<HTMLButtonElement>(hasSurfaceMotion, maxTilt);
  const magneticRef = useMagnetic<HTMLSpanElement>(magnetic);
  const displayClass = resolveDisplayClass(className);
  const isSlanted = skewed && isPrimaryVariant;

  const buttonEl = (
    <button
      ref={tiltRef}
      type={type}
      data-cta={ctaLabel ? ctaLabel : undefined}
      data-cta-location={ctaLocation ? ctaLocation : undefined}
      className={`${BASE_CLASSES} ${displayClass} ${VARIANT_CLASSES[variant]} ${isSlanted ? 'df-slant-block' : ''} ${className}`}
      {...props}
    >
      {hasSurfaceMotion && <span aria-hidden="true" className="df-btn-spotlight" />}
      <span
        className={`relative z-10 inline-flex items-center justify-center gap-2.5 ${isSlanted ? 'df-unslant' : ''}`}
      >
        {children}
      </span>
    </button>
  );

  if (!magnetic) return buttonEl;

  return (
    <span
      ref={magneticRef}
      className="inline-flex transition-[translate] duration-[var(--dur-fast)] ease-[var(--ease-out)]"
    >
      {buttonEl}
    </span>
  );
}

interface LinkButtonProps extends LinkProps {
  variant?: ButtonVariant;
  skewed?: boolean;
  magnetic?: boolean;
  ctaLabel?: string;
  ctaLocation?: string;
  children: ReactNode;
  className?: string;
}

export function LinkButton({
  variant = 'primary',
  skewed = false,
  magnetic = false,
  ctaLabel,
  ctaLocation,
  className = '',
  to,
  children,
  ...props
}: LinkButtonProps) {
  const { localePath } = useLanguage();
  const isPrimaryVariant = variant === 'primary' || variant === 'gradient' || variant === 'on-dark';
  const hasSurfaceMotion = variant !== 'ghost' && !skewed;
  const maxTilt = isPrimaryVariant ? MAX_BTN_TILT_DEG : MAX_BTN_TILT_SECONDARY_DEG;
  const tiltRef = useButtonSurface<HTMLAnchorElement>(hasSurfaceMotion, maxTilt);
  const magneticRef = useMagnetic<HTMLSpanElement>(magnetic);
  const displayClass = resolveDisplayClass(className);
  const isSlanted = skewed && isPrimaryVariant;
  const resolvedTo = typeof to === 'string' ? localePath(to) : to;

  const linkEl = (
    <Link
      ref={tiltRef}
      to={resolvedTo}
      data-cta={ctaLabel ? ctaLabel : undefined}
      data-cta-location={ctaLocation ? ctaLocation : undefined}
      className={`${BASE_CLASSES} ${displayClass} ${VARIANT_CLASSES[variant]} ${isSlanted ? 'df-slant-block' : ''} ${className}`}
      {...props}
    >
      {hasSurfaceMotion && <span aria-hidden="true" className="df-btn-spotlight" />}
      <span
        className={`relative z-10 inline-flex items-center justify-center gap-2.5 ${isSlanted ? 'df-unslant' : ''}`}
      >
        {children}
      </span>
    </Link>
  );

  if (!magnetic) return linkEl;

  return (
    <span
      ref={magneticRef}
      className="inline-flex transition-[translate] duration-[var(--dur-fast)] ease-[var(--ease-out)]"
    >
      {linkEl}
    </span>
  );
}
