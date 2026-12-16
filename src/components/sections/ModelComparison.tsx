import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useLocalizedData } from '../../i18n/data.ar';
import { useT } from '../../i18n/useLanguage';

export function ModelComparison() {
  const [selectedModel, setSelectedModel] = useState<'both' | 'traditional' | 'df'>('both');
  const { modelComparison } = useLocalizedData();
  const t = useT();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h3 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
          {modelComparison.traditional.label} {t.diagrams.modelCompareLabel}{' '}
          {modelComparison.dfModel.label}
        </h3>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t.diagrams.modelFilterAria}>
          {(['both', 'traditional', 'df'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={selectedModel === mode}
              onClick={() => setSelectedModel(mode)}
              className={`min-h-[44px] rounded-[10px] px-3.5 py-2 text-xs font-bold border df-interactive cursor-pointer ${
                selectedModel === mode
                  ? 'bg-[var(--text-primary)] text-[var(--bg-page)] border-[var(--text-primary)]'
                  : 'border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--link-accent)]'
              }`}
            >
              <span>
                {mode === 'both'
                  ? t.diagrams.modelCompareBoth
                  : mode === 'traditional'
                    ? t.diagrams.modelTraditional
                    : t.diagrams.modelDf}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {selectedModel !== 'df' && (
          <div className="df-card-surface df-ambient p-4 sm:p-6">
            <p className="df-ambient-eyebrow text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)] mb-4">
              {modelComparison.traditional.label}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {modelComparison.traditional.steps.map((step, idx) => (
                <div key={step} className="flex items-center gap-3">
                  <span className="border border-[var(--border-strong)] bg-[var(--bg-page)] px-4 py-2 text-sm font-semibold text-[var(--text-muted)]">
                    {step}
                  </span>
                  {idx < modelComparison.traditional.steps.length - 1 && (
                    <ArrowRight aria-hidden="true" className="h-4 w-4 text-[var(--text-subtle)] rtl:rotate-180" />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {selectedModel !== 'traditional' && (
          <div className="df-card-surface df-ambient df-panel-hairline df-accent-top-rim p-4 sm:p-6">
            <p className="df-ambient-eyebrow relative z-10 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-primary)] mb-4">
              {modelComparison.dfModel.label}
            </p>
            <div className="relative z-10 flex flex-wrap items-center gap-2.5">
              {modelComparison.dfModel.steps.map((step, idx) => (
                <div key={step} className="flex items-center gap-2.5">
                  <span
                    className={`border px-3.5 py-2 text-sm font-bold ${
                      idx === 0
                        ? 'border-[var(--border-strong)] bg-[var(--bg-tint)] text-[var(--text-primary)]'
                        : idx === modelComparison.dfModel.steps.length - 1
                          ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-page)]'
                          : 'border-[var(--border-strong)] bg-[var(--bg-page)] text-[var(--text-primary)]'
                    }`}
                  >
                    {step}
                  </span>
                  {idx < modelComparison.dfModel.steps.length - 1 && (
                    <ArrowRight aria-hidden="true" className="h-4 w-4 text-[var(--text-muted)] rtl:rotate-180" />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
