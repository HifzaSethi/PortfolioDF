import { BarChart3, RefreshCw } from 'lucide-react';
import type { ProviderDto, UsageRowDto } from './types';

interface UsageSectionProps {
  rows: UsageRowDto[];
  providers: ProviderDto[];
  busy: boolean;
  onRefresh: () => Promise<void>;
}

export function UsageSection({ rows, providers, busy, onRefresh }: UsageSectionProps) {
  const providerMap = new Map(providers.map((p) => [p.providerId, p]));

  const totals = rows.reduce(
    (acc, r) => {
      acc.requests += r.requests;
      acc.errors += r.errors;
      acc.inputTokens += r.inputTokens;
      acc.outputTokens += r.outputTokens;
      const p = providerMap.get(r.provider);
      if (p && (p.priceInputPerMtok !== null || p.priceOutputPerMtok !== null)) {
        const inCost = ((p.priceInputPerMtok ?? 0) * r.inputTokens) / 1_000_000;
        const outCost = ((p.priceOutputPerMtok ?? 0) * r.outputTokens) / 1_000_000;
        acc.estimatedUsd += inCost + outCost;
        acc.hasAnyPricing = true;
      }
      return acc;
    },
    {
      requests: 0,
      errors: 0,
      inputTokens: 0,
      outputTokens: 0,
      estimatedUsd: 0,
      hasAnyPricing: false,
    }
  );

  return (
    <section className="df-card-surface p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BarChart3 aria-hidden="true" className="h-4 w-4 text-[var(--eyebrow-blue)]" />
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              7. Usage (Last 30 Days)
            </h2>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Aggregated daily counts per provider and model. Provider-reported token counts appear where returned by streaming endpoints.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onRefresh()}
          disabled={busy}
          className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--link-accent)] cursor-pointer disabled:opacity-50"
        >
          <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
          <span>{busy ? 'Refreshing...' : 'Refresh Usage'}</span>
        </button>
      </div>

      {/* KPI Totals */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-tint)] p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Requests
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
            {totals.requests.toLocaleString()}
          </p>
        </div>

        <div className="border border-[var(--border-subtle)] bg-[var(--bg-tint)] p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Errors
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
            {totals.errors.toLocaleString()}
          </p>
        </div>

        <div className="border border-[var(--border-subtle)] bg-[var(--bg-tint)] p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Input / Output Tokens
          </p>
          <p className="mt-1 text-lg font-extrabold tabular-nums text-[var(--text-primary)]">
            {totals.inputTokens.toLocaleString()} / {totals.outputTokens.toLocaleString()}
          </p>
        </div>

        {totals.hasAnyPricing && (
          <div className="border border-[var(--electric-blue)] bg-[var(--blue-soft)] p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--eyebrow-blue)]">
              Estimated Cost (estimate only)
            </p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
              ${totals.estimatedUsd.toFixed(4)}
            </p>
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="border border-[var(--border-subtle)] bg-[var(--bg-tint)] p-4 text-xs text-[var(--text-muted)]">
          No public visitor chat usage recorded in the last 30 days.
        </p>
      ) : (
        <div className="overflow-x-auto border border-[var(--border-strong)]">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-strong)] bg-[var(--bg-tint)] text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                <th className="px-3 py-2.5">Date (UTC)</th>
                <th className="px-3 py-2.5">Provider</th>
                <th className="px-3 py-2.5">Model</th>
                <th className="px-3 py-2.5 text-right">Requests</th>
                <th className="px-3 py-2.5 text-right">Errors</th>
                <th className="px-3 py-2.5 text-right">Input Tokens</th>
                <th className="px-3 py-2.5 text-right">Output Tokens</th>
                {totals.hasAnyPricing && (
                  <th className="px-3 py-2.5 text-right">Est. Cost (estimate only)</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {rows.map((row) => {
                const p = providerMap.get(row.provider);
                const hasPrice = Boolean(
                  p && (p.priceInputPerMtok !== null || p.priceOutputPerMtok !== null)
                );
                const estCost = hasPrice && p
                  ? ((p.priceInputPerMtok ?? 0) * row.inputTokens +
                      (p.priceOutputPerMtok ?? 0) * row.outputTokens) /
                    1_000_000
                  : null;

                return (
                  <tr key={`${row.day}-${row.provider}-${row.model}`} className="text-[var(--text-primary)]">
                    <td className="px-3 py-2 font-mono">{row.day}</td>
                    <td className="px-3 py-2 font-semibold">{p?.label ?? row.provider}</td>
                    <td className="px-3 py-2 font-mono">{row.model}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.requests.toLocaleString()}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.errors.toLocaleString()}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.inputTokens.toLocaleString()}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.outputTokens.toLocaleString()}</td>
                    {totals.hasAnyPricing && (
                      <td className="px-3 py-2 text-right tabular-nums text-[var(--text-muted)]">
                        {estCost !== null ? `$${estCost.toFixed(4)} (estimate)` : '—'}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
