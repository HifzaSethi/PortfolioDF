import { useLocalizedData } from '../../i18n/data.ar';

export function ReportingVsIntelligence() {
  const { reportingVsIntelligence } = useLocalizedData();
  const { lead, metricsNote, reporting, intelligence } = reportingVsIntelligence;

  return (
    <div className="space-y-8">
      <div className="max-w-[66ch] space-y-3">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
          {lead}
        </h2>
        <p className="text-base leading-relaxed text-[var(--text-muted)]">{metricsNote}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Reporting Column */}
        <div className="df-card-surface df-ambient p-4 sm:p-8 space-y-5">
          <div>
            <p className="df-ambient-eyebrow text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {reporting.subtitle}
            </p>
            <h3 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{reporting.title}</h3>
          </div>
          <ul className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
            {reporting.points.map((point) => (
              <li key={point} className="flex items-start gap-3 text-sm text-[var(--text-muted)]">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 bg-[var(--text-subtle)] shrink-0"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Intelligence Column */}
        <div className="df-card-surface df-ambient df-panel-hairline df-accent-top-rim p-4 sm:p-8 space-y-5">
          <div className="relative z-10">
            <p className="df-ambient-eyebrow text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-primary)]">
              {intelligence.subtitle}
            </p>
            <h3 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
              {intelligence.title}
            </h3>
          </div>
          <ul className="relative z-10 space-y-3 border-t border-[var(--border-subtle)] pt-5">
            {intelligence.points.map((point) => (
              <li
                key={point}
                className="flex items-start gap-3 text-sm font-medium text-[var(--text-primary)]"
              >
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 bg-[var(--text-primary)] shrink-0"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
