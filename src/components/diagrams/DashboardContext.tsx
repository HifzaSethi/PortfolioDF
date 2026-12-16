import { useState } from 'react';
import { HelpCircle, ArrowUpRight } from 'lucide-react';
import { useLocalizedData } from '../../i18n/data.ar';
import { useT } from '../../i18n/useLanguage';

interface DashboardContextProps {
  tone?: 'dark' | 'light';
}

export function DashboardContext({ tone = 'dark' }: DashboardContextProps) {
  const [revealed, setRevealed] = useState(false);
  const { dashboardContext } = useLocalizedData();
  const t = useT();
  const isDark = tone === 'dark';

  return (
    <div
      className={`border p-4 sm:p-10 ${
        isDark
          ? 'df-glass-dark df-panel-hairline border-[var(--border-dark)] text-[var(--white)]'
          : 'df-card-surface df-ambient df-panel-hairline text-[var(--text-primary)]'
      }`}
    >
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
        {/* Left: Illustrative Stat Tile */}
        <div className="lg:col-span-5 space-y-4">
          <p
            className={`text-xs font-semibold uppercase tracking-[0.16em] ${
              isDark ? 'text-[var(--gray)]' : 'text-[var(--text-muted)]'
            }`}
          >
            {dashboardContext.title}
          </p>

          <button
            type="button"
            data-spotlight=""
            onClick={() => setRevealed((r) => !r)}
            aria-expanded={revealed}
            className={`w-full text-start border p-4 sm:p-6 transition-[border-color,background-color,color,box-shadow] duration-[var(--dur-fast)] ease-[var(--ease-out)] cursor-pointer df-interactive ${
              isDark
                ? 'border-[var(--border-dark-strong)] bg-[var(--black)]/80 hover:border-[var(--gray)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-page)] hover:border-[var(--link-accent)]'
            }`}
          >
            <span
              className={`block text-xs font-semibold uppercase tracking-[0.14em] ${
                isDark ? 'text-[var(--on-dark-subtle)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {dashboardContext.illustrativeLabel}
            </span>

            <span className="mt-4 flex items-baseline gap-3 tabular-nums">
              <span className="text-4xl sm:text-5xl font-extrabold tracking-tight">
                {dashboardContext.metricLabel}
              </span>
              <span
                className={`inline-flex items-center gap-1 text-3xl sm:text-4xl font-extrabold ${
                  isDark ? 'text-[var(--blue-hi)]' : 'text-[var(--link-accent)]'
                }`}
              >
                <ArrowUpRight aria-hidden="true" className="h-7 w-7 rtl:-scale-x-100" />
                <span>12%</span>
              </span>
            </span>

            <span className="mt-3 block text-sm font-semibold">
              {dashboardContext.caption}
            </span>

            <span
              className={`mt-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] ${
                isDark ? 'text-[var(--gray)]' : 'text-[var(--link-accent)]'
              }`}
            >
              <HelpCircle aria-hidden="true" className="h-4 w-4" />
              <span>{revealed ? t.diagrams.dashboardHide : t.diagrams.dashboardInspect}</span>
            </span>
          </button>
        </div>

        {/* Right: Context Questions Reveal */}
        <div className="lg:col-span-7 space-y-5" aria-live="polite">
          <p
            className={`text-base leading-relaxed ${
              isDark ? 'text-[var(--on-dark-muted)]' : 'text-[var(--text-muted)]'
            }`}
          >
            {dashboardContext.supportingText}
          </p>

          <div
            className={`grid gap-2.5 sm:grid-cols-2 transition-opacity duration-[var(--dur-fast)] ease-[var(--ease-out)] ${
              revealed ? 'opacity-100' : 'opacity-65'
            }`}
          >
            {dashboardContext.questions.map((question) => (
              <div
                key={question}
                className={`border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                  revealed
                    ? isDark
                      ? 'border-[var(--gray)] bg-[rgba(244,241,234,0.08)] text-[var(--white)]'
                      : 'border-[var(--link-accent)] bg-[var(--bg-tint)] text-[var(--text-primary)]'
                    : isDark
                      ? 'border-[var(--border-dark)] text-[var(--on-dark-subtle)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                <span>{question}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
