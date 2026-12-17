import { useState } from 'react';
import { Play } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import { useT } from '../../i18n/useLanguage';

interface ShowreelBlockProps {
  vimeoId?: string;
}

export function ShowreelBlock({ vimeoId = SITE_CONFIG.showreelVimeoId }: ShowreelBlockProps) {
  const [playing, setPlaying] = useState(false);
  const t = useT();
  const cleanId = vimeoId.trim();

  // Hidden unless SITE_CONFIG.showreelVimeoId is configured
  if (!cleanId) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
          {t.diagrams.showreelEyebrow}
        </p>
      </div>

      <div className="relative overflow-hidden rounded-[14px] border border-[var(--border-dark-strong)] bg-[var(--black)] aspect-video">
        {playing ? (
          <iframe
            src={`https://player.vimeo.com/video/${encodeURIComponent(cleanId)}?autoplay=1&dnt=1`}
            title={t.diagrams.showreelEyebrow}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : (
          <div className="df-mesh relative flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center">
            <img
              src="/images/hero-mesh-desktop.webp"
              alt={t.diagrams.showreelEyebrow}
              loading="lazy"
              decoding="async"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
            />
            <button
              type="button"
              onClick={() => setPlaying(true)}
              aria-label={t.diagrams.showreelPlayAria}
              className="relative z-10 inline-flex min-h-[52px] items-center gap-3 rounded-[11px] bg-[var(--pink)] px-6 py-3 text-sm font-extrabold uppercase tracking-[0.1em] text-[var(--black)] shadow-[var(--shadow-subtle)] transition-[background-color,box-shadow,transform] duration-[var(--dur-fast)] hover:-translate-y-0.5 hover:bg-[var(--pink-hi)] hover:shadow-[var(--shadow-lift)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] focus-visible:outline-offset-2"
            >
              <Play aria-hidden="true" className="h-4 w-4 fill-current" />
              <span>{t.diagrams.showreelPlayButton}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
