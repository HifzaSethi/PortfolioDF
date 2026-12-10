import type { CSSProperties, ReactNode } from 'react';
import { DF_IMAGES, type DfImageKey } from '../../data/dfImages';
import { useInView } from '../../hooks/useInView';
import { useProjectPlate } from '../../hooks/useProjectPlate';

export interface ResponsiveImageProps {
  imageKey: DfImageKey;
  alt?: string;
  sizes?: string;
  priority?: boolean;
  focalDesktop?: string;
  focalMobile?: string;
  className?: string;
  imgClassName?: string;
  overlayScrim?: 'none' | 'left' | 'bottom' | 'radial-edge' | 'subtle';
  /** Enables borderless project-plate hover zoom & mouse-tracking motion on desktop. */
  interactive?: boolean;
  /** Reveals via crisp clip-path mask when scrolled into view. */
  revealClip?: boolean;
}

const SCRIM_CLASSES: Record<NonNullable<ResponsiveImageProps['overlayScrim']>, string> = {
  none: '',
  left: 'bg-gradient-to-r from-[#08090B]/92 via-[#08090B]/55 to-transparent',
  bottom: 'bg-gradient-to-t from-[#08090B]/88 via-[#08090B]/30 to-transparent',
  'radial-edge':
    'bg-[radial-gradient(circle_at_center,transparent_52%,rgba(8,9,11,0.55)_86%,#08090B_100%)]',
  subtle: 'bg-[#08090B]/28',
};

export function ResponsiveImage({
  imageKey,
  alt,
  sizes = '(min-width: 1024px) 50vw, 100vw',
  priority = false,
  focalDesktop,
  focalMobile,
  className = '',
  imgClassName = '',
  overlayScrim = 'none',
  interactive = true,
  revealClip = false,
}: ResponsiveImageProps) {
  const meta = DF_IMAGES[imageKey];
  const [smallW, fullW] = meta.widths;
  const webpSrcSet = `${meta.base}-${smallW}.webp ${smallW}w, ${meta.base}.webp ${fullW}w`;
  const focalStyle = {
    '--focal-desktop': focalDesktop ?? meta.focalDesktop,
    '--focal-mobile': focalMobile ?? meta.focalMobile,
  } as CSSProperties;

  const { ref: plateRef, canTrack, plateStyle, handlers } = useProjectPlate<HTMLDivElement>({
    enabled: interactive,
  });
  const { ref: revealRef, isInView } = useInView<HTMLDivElement>({
    threshold: 0.12,
    once: true,
  });

  const setRefs = (node: HTMLDivElement | null) => {
    plateRef.current = node;
    if (revealClip) {
      revealRef.current = node;
    }
  };

  return (
    <div
      ref={setRefs}
      data-reveal={revealClip ? 'clip' : undefined}
      style={plateStyle}
      {...(canTrack ? handlers : {})}
      className={`relative overflow-hidden bg-[#17191D] ${
        interactive ? 'df-project-plate' : ''
      } ${revealClip && isInView ? 'is-visible' : ''} ${className}`}
    >
      <div className={interactive ? 'df-project-plate-inner h-full w-full' : 'h-full w-full'}>
        <picture className="block h-full w-full">
          <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} />
          <img
            src={`${meta.base}.jpg`}
            alt={alt ?? meta.alt}
            width={meta.width}
            height={meta.height}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            style={focalStyle}
            className={`block h-full w-full object-cover object-[var(--focal-mobile)] md:object-[var(--focal-desktop)] ${
              interactive ? 'df-project-plate-img' : ''
            } ${imgClassName}`}
          />
        </picture>
        {overlayScrim !== 'none' && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 ${SCRIM_CLASSES[overlayScrim]}`}
          />
        )}
        {interactive && <div aria-hidden="true" className="df-project-plate-sheen" />}
      </div>
    </div>
  );
}

export function ProjectPlate({
  className = '',
  interactive = true,
  children,
}: {
  className?: string;
  interactive?: boolean;
  children: ReactNode;
}) {
  const { ref, canTrack, plateStyle, handlers } = useProjectPlate<HTMLDivElement>({
    enabled: interactive,
  });

  return (
    <div
      ref={ref}
      style={plateStyle}
      {...(canTrack ? handlers : {})}
      className={`relative overflow-hidden bg-[#17191D] ${
        interactive ? 'df-project-plate' : ''
      } ${className}`}
    >
      <div className={interactive ? 'df-project-plate-inner h-full w-full' : 'h-full w-full'}>
        {children}
        {interactive && <div aria-hidden="true" className="df-project-plate-sheen" />}
      </div>
    </div>
  );
}
