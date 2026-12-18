import { ArrowUpRight } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../hooks/useTheme';
import { useLocalizedData } from '../../i18n/data.ar';
import { useLanguage, useT } from '../../i18n/useLanguage';
import { TridiMark } from '../brand/TridiMark';

interface MegaMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MegaMenu({ isOpen, onClose }: MegaMenuProps) {
  const { localePath } = useLanguage();
  const { theme } = useTheme();
  const { practices, studioSummary } = useLocalizedData();
  const t = useT();

  if (!isOpen) return null;

  const core = practices.find((p) => p.isCore);
  const actions = practices.filter((p) => !p.isCore);

  return (
    <div
      id="services-megamenu"
      role="region"
      aria-label={t.nav.servicesSubmenuAriaLabel}
      className="absolute top-full start-1/2 ltr:-translate-x-1/2 rtl:translate-x-1/2 z-[var(--z-megamenu)] w-[min(calc(100vw-2rem),1160px)] pt-3"
    >
      <div
        data-lenis-prevent
        className={`df-megamenu-panel max-h-[calc(100dvh-110px)] overflow-y-auto rounded-[var(--radius-panel)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] ${
          theme === 'night'
            ? 'shadow-[0_24px_56px_rgba(0,0,0,0.68)]'
            : 'shadow-[0_1px_2px_rgba(0,0,0,0.04),0_20px_48px_rgba(0,0,0,0.08)]'
        }`}
      >
        <div className="grid gap-8 px-6 py-7 lg:grid-cols-12 lg:px-8">
          {/* Core Practice */}
          {core && (
            <div
              style={{ '--mm-idx': 0 } as CSSProperties}
              className="df-megamenu-item lg:col-span-4 border-b lg:border-b-0 lg:border-e border-[var(--border-subtle)] pb-6 lg:pb-0 lg:pe-8 flex flex-col justify-between"
            >
              <div>
                <p className="df-eyebrow">
                  {core.roleLabel}
                </p>
                <Link
                  to={localePath(core.path)}
                  onClick={onClose}
                  className="mt-2 inline-flex min-h-[44px] items-center gap-2 text-2xl font-extrabold tracking-tight hover:text-[var(--link-accent)] transition-colors"
                >
                  <span>{core.name}</span>
                  <ArrowUpRight aria-hidden="true" className="h-5 w-5 rtl:-scale-x-100" />
                </Link>
                <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
                  {core.summary}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[var(--border-subtle)]">
                <Link
                  to={localePath('/services')}
                  onClick={onClose}
                  className="df-link-sweep inline-flex min-h-[44px] items-center text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-primary)] hover:text-[var(--link-accent)]"
                >
                  {t.nav.viewAllPractices}
                </Link>
              </div>
            </div>
          )}

          {/* Four Action Practices — Clean hairline editorial grid with subtle stagger */}
          <div className="lg:col-span-5 grid gap-x-6 gap-y-5 sm:grid-cols-2 content-start">
            {actions.map((practice, idx) => (
              <Link
                key={practice.id}
                to={localePath(practice.path)}
                onClick={onClose}
                style={{ '--mm-idx': idx + 1 } as CSSProperties}
                className="df-megamenu-item group block border-t border-[var(--border-strong)] pt-3.5 transition-colors hover:border-[var(--link-accent)]"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                  <span className="tabular-nums">0{idx + 2} · {practice.roleLabel}</span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 opacity-60 transition-transform group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--link-accent)] rtl:-scale-x-100"
                  />
                </div>
                <p className="mt-1.5 text-base font-extrabold text-[var(--text-primary)] group-hover:text-[var(--link-accent)]">
                  {practice.name}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {practice.tagline}
                </p>
              </Link>
            ))}
          </div>

          {/* DF. Studio Creative Arm — Structured Dark Anchor */}
          <div
            style={{ '--mm-idx': 5 } as CSSProperties}
            className="df-megamenu-item lg:col-span-3 relative overflow-hidden df-mesh rounded-[var(--radius-md)] border border-[var(--border-dark)] p-6 flex flex-col justify-between text-[var(--white)]"
          >
            <div className="relative z-10 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <p className="df-eyebrow df-eyebrow-dark">
                  {studioSummary.roleLabel}
                </p>
                <TridiMark size={20} tone="dark" className="opacity-75 shrink-0" />
              </div>
              <Link
                to={localePath(studioSummary.path)}
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center gap-2 text-xl font-extrabold text-[var(--white)] hover:text-[var(--pink)] transition-colors"
              >
                <span>{studioSummary.name}</span>
                <ArrowUpRight aria-hidden="true" className="h-4 w-4 rtl:-scale-x-100" />
              </Link>
              <p className="text-xs leading-relaxed text-[var(--on-dark-muted)]">
                {studioSummary.summary}
              </p>
            </div>
            <p className="relative z-10 mt-5 border-t border-[var(--border-dark)] pt-3 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--white)]">
              {studioSummary.tagline}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
