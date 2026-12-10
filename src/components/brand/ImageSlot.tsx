import { useEffect, useState, type ReactNode } from 'react';
import { SITE_CONFIG } from '../../config/site';
import type { DfImageKey } from '../../data/dfImages';
import { ResponsiveImage } from '../ui/ResponsiveImage';

export interface ImageSlotProps {
  imageKey?: DfImageKey;
  src?: string | null;
  srcSet?: string;
  sizes?: string;
  alt: string;
  shotDescription: string;
  aspectRatio?: '16/9' | '4/3' | '3/4' | '4/5' | '1/1' | '21/9' | 'cinema';
  tone?: 'dark' | 'light' | 'auto';
  badgeLabel?: string;
  overlayLabel?: string;
  gradientStyle?: string;
  artwork?: ReactNode;
  hideCaption?: boolean;
  className?: string;
}

const ASPECT_CLASS_MAP: Record<NonNullable<ImageSlotProps['aspectRatio']>, string> = {
  '16/9': 'aspect-video',
  '4/3': 'aspect-[4/3]',
  '3/4': 'aspect-[3/4]',
  '4/5': 'aspect-[4/5]',
  '1/1': 'aspect-square',
  '21/9': 'aspect-[21/9]',
  cinema: 'aspect-video lg:aspect-[21/9]',
};

export function ImageSlot({
  imageKey,
  src,
  srcSet,
  sizes,
  alt,
  shotDescription,
  aspectRatio = '4/3',
  tone = 'auto',
  badgeLabel = 'EDITORIAL SLOT',
  overlayLabel,
  gradientStyle,
  artwork,
  hideCaption = false,
  className = '',
}: ImageSlotProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const aspectClass = ASPECT_CLASS_MAP[aspectRatio];
  const isDarkMesh = tone === 'dark' || Boolean(gradientStyle);
  const showInternalLabels = SITE_CONFIG.showPlaceholderLabels;

  if (src && !hasError) {
    return (
      <div className={`relative df-media bg-[var(--deep-black)] ${aspectClass} ${className}`}>
        <img
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  if (imageKey) {
    return (
      <ResponsiveImage
        imageKey={imageKey}
        alt={alt}
        sizes={sizes}
        className={`df-media border border-[var(--border-strong)] ${aspectClass} ${className}`}
      />
    );
  }

  return (
    <figure
      className={`relative df-media border border-[var(--border-strong)] ${aspectClass} ${
        gradientStyle
          ? 'bg-[var(--deep-black)] text-[var(--soft-white)]'
          : isDarkMesh
            ? 'df-mesh-dark text-[var(--soft-white)]'
            : 'df-card-surface text-[var(--text-primary)]'
      } ${className}`}
      style={gradientStyle ? { backgroundImage: gradientStyle } : undefined}
      aria-label={alt}
    >
      {artwork && (
        <div className="df-media-target pointer-events-none absolute inset-0 z-[5]">
          {artwork}
        </div>
      )}

      <div className="relative z-10 flex h-full w-full flex-col justify-between p-3.5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          {showInternalLabels && badgeLabel ? (
            <span
              className={`inline-block px-2.5 py-0.5 text-[12px] font-bold tracking-[0.14em] uppercase border ${
                isDarkMesh
                  ? 'border-[var(--border-dark-strong)] bg-[var(--charcoal)] text-[var(--soft-white)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-tint)] text-[var(--text-muted)]'
              }`}
            >
              {badgeLabel}
            </span>
          ) : (
            <span aria-hidden="true" />
          )}
        </div>

        {showInternalLabels && !hideCaption ? (
          <figcaption
            className={`max-w-[38ch] text-xs sm:text-sm font-medium leading-relaxed ${
              isDarkMesh ? 'text-[var(--soft-white)]/92' : 'text-[var(--text-muted)]'
            }`}
          >
            {shotDescription}
          </figcaption>
        ) : overlayLabel ? (
          <figcaption
            className={`max-w-[34ch] text-xs sm:text-sm font-bold uppercase tracking-[0.12em] ${
              isDarkMesh ? 'text-[var(--soft-white)]/90' : 'text-[var(--text-primary)]'
            }`}
          >
            {overlayLabel}
          </figcaption>
        ) : null}
      </div>
    </figure>
  );
}
