import { useMemo, useState } from 'react';
import { CheckCircle2, Search, Zap } from 'lucide-react';
import { ProviderCard } from './ProviderCard';
import {
  ADMIN_INPUT_CLASS,
  type ChatSettingsDto,
  type ProviderDto,
  type ProviderModelOption,
  type ProviderTestResultDto,
} from './types';

export type ProviderCategoryFilter = 'all' | 'configured' | 'native' | 'cloud' | 'routers';

interface ProviderWorkspaceProps {
  providers: ProviderDto[];
  draftSettings: ChatSettingsDto;
  savingSettings: boolean;
  onSelectActiveProvider: (providerId: string, model: string) => void;
  onChangeActiveModel: (model: string) => void;
  onSelectFallbackProvider: (providerId: string | null, model: string | null) => void;
  onChangeFallbackModel: (model: string | null) => void;
  onSaveAndTestActive: () => Promise<void>;
  onSaveKey: (providerId: string, apiKey: string, baseUrl?: string, model?: string) => Promise<void>;
  onDeleteKey: (providerId: string) => Promise<void>;
  onSaveProvider: (payload: {
    providerId: string;
    enabled: boolean;
    model: string;
    baseUrl?: string;
    customLabel?: string;
    priceInputPerMtok: number | null;
    priceOutputPerMtok: number | null;
  }) => Promise<void>;
  onTestConnection: (
    providerId: string,
    opts?: { model?: string; baseUrl?: string }
  ) => Promise<ProviderTestResultDto>;
  onListModels: (
    providerId: string,
    opts?: { baseUrl?: string }
  ) => Promise<{ models: ProviderModelOption[]; savedModelInList: boolean }>;
}

const NATIVE_IDS = new Set(['gemini', 'openai', 'anthropic']);
const ROUTER_IDS = new Set(['openrouter', 'together', 'custom']);

function getProviderCategory(p: ProviderDto): 'native' | 'cloud' | 'routers' {
  if (NATIVE_IDS.has(p.providerId) || p.kind === 'native') return 'native';
  if (ROUTER_IDS.has(p.providerId)) return 'routers';
  return 'cloud';
}

const CATEGORY_LABELS: Record<'native' | 'cloud' | 'routers', string> = {
  native: 'Native Official API',
  cloud: 'Inference Cloud',
  routers: 'Router & Custom',
};

const FILTER_OPTIONS: Array<{ id: ProviderCategoryFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'configured', label: 'Configured' },
  { id: 'native', label: 'Native APIs' },
  { id: 'cloud', label: 'Inference Clouds' },
  { id: 'routers', label: 'Routers & Custom' },
];

export function ProviderWorkspace({
  providers,
  draftSettings,
  savingSettings,
  onSelectActiveProvider,
  onChangeActiveModel,
  onSelectFallbackProvider,
  onChangeFallbackModel,
  onSaveAndTestActive,
  onSaveKey,
  onDeleteKey,
  onSaveProvider,
  onTestConnection,
  onListModels,
}: ProviderWorkspaceProps) {
  const [categoryFilter, setCategoryFilter] = useState<ProviderCategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProviderId, setSelectedProviderId] = useState<string>(() => {
    if (
      draftSettings.active_provider &&
      providers.some((p) => p.providerId === draftSettings.active_provider)
    ) {
      return draftSettings.active_provider;
    }
    const configuredFirst = providers.find((p) => p.hasKey);
    return configuredFirst?.providerId ?? providers[0]?.providerId ?? 'gemini';
  });

  const testedReadyProviders = useMemo(
    () => providers.filter((p) => p.hasKey && p.enabled && p.lastTestOk === true),
    [providers]
  );

  const activeProviderObj = providers.find(
    (p) => p.providerId === draftSettings.active_provider
  );
  const fallbackProviderObj = providers.find(
    (p) => p.providerId === draftSettings.fallback_provider
  );

  const filteredProviders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return providers.filter((p) => {
      if (categoryFilter === 'configured' && !p.hasKey) return false;
      if (
        categoryFilter !== 'all' &&
        categoryFilter !== 'configured' &&
        getProviderCategory(p) !== categoryFilter
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = `${p.label} ${p.customLabel ?? ''} ${p.providerId}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [providers, categoryFilter, searchQuery]);

  const selectedProvider =
    providers.find((p) => p.providerId === selectedProviderId) ??
    filteredProviders[0] ??
    providers[0];

  return (
    <div className="space-y-6">
      {/* Active & Fallback Routing Summary */}
      <section className="df-card-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-[var(--text-primary)]" />
              <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                Active Model &amp; Failover Routing
              </h2>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Select which verified provider serves public chat responses, and optionally choose an
              automatic fallback if the primary hits rate limits or downtime.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void onSaveAndTestActive()}
            disabled={savingSettings || !draftSettings.active_provider}
            className="inline-flex min-h-[44px] items-center gap-2 df-gradient-accent px-5 text-xs font-bold uppercase tracking-[0.08em] text-[var(--near-black)] cursor-pointer disabled:opacity-40"
          >
            <Zap aria-hidden="true" className="h-4 w-4" />
            <span>{savingSettings ? 'Testing & Saving...' : 'Save & Test Active'}</span>
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="df-admin-active-provider"
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Active Provider
            </label>
            <select
              id="df-admin-active-provider"
              value={draftSettings.active_provider}
              onChange={(e) => {
                const nextPid = e.target.value;
                const matched = testedReadyProviders.find((p) => p.providerId === nextPid);
                onSelectActiveProvider(nextPid, matched?.model ?? '');
                if (nextPid) setSelectedProviderId(nextPid);
              }}
              className={ADMIN_INPUT_CLASS}
            >
              <option value="">None selected</option>
              {testedReadyProviders.map((p) => (
                <option key={p.providerId} value={p.providerId}>
                  {p.customLabel || p.label} ({p.model || 'no model saved'})
                </option>
              ))}
            </select>
            {testedReadyProviders.length === 0 && (
              <p className="text-xs text-[var(--text-muted)]">
                Configure a key below, select a model, and pass &ldquo;Test Connection&rdquo; to
                unlock a provider here.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="df-admin-active-model"
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Active Model ID
            </label>
            <input
              id="df-admin-active-model"
              type="text"
              maxLength={140}
              value={draftSettings.active_model}
              onChange={(e) => onChangeActiveModel(e.target.value)}
              placeholder={activeProviderObj?.model || 'Exact model ID from provider'}
              className={`${ADMIN_INPUT_CLASS} font-mono`}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="df-admin-fb-provider"
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Optional Fallback Provider
            </label>
            <select
              id="df-admin-fb-provider"
              value={draftSettings.fallback_provider ?? ''}
              onChange={(e) => {
                const nextPid = e.target.value || null;
                const matched = testedReadyProviders.find((p) => p.providerId === nextPid);
                onSelectFallbackProvider(nextPid, matched?.model ?? null);
              }}
              className={ADMIN_INPUT_CLASS}
            >
              <option value="">No fallback</option>
              {testedReadyProviders
                .filter((p) => p.providerId !== draftSettings.active_provider)
                .map((p) => (
                  <option key={p.providerId} value={p.providerId}>
                    {p.customLabel || p.label} ({p.model || 'no model saved'})
                  </option>
                ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="df-admin-fb-model"
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Fallback Model ID
            </label>
            <input
              id="df-admin-fb-model"
              type="text"
              maxLength={140}
              disabled={!draftSettings.fallback_provider}
              value={draftSettings.fallback_model ?? ''}
              onChange={(e) => onChangeFallbackModel(e.target.value || null)}
              placeholder={fallbackProviderObj?.model || 'Fallback model ID'}
              className={`${ADMIN_INPUT_CLASS} font-mono disabled:opacity-45`}
            />
          </div>
        </div>
      </section>

      {/* Master-Detail Provider Selection + Configuration Inspector */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
            Provider Registry &amp; Encrypted Credentials
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Select any provider to configure its API key, model list, or advanced endpoint pricing.
            Saved keys remain encrypted with AES-256-GCM when switching between providers.
          </p>
        </div>

        {/* Category Filter + Search Bar */}
        <div className="df-card-surface p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter providers by category">
            {FILTER_OPTIONS.map((opt) => {
              const active = categoryFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCategoryFilter(opt.id)}
                  aria-pressed={active}
                  className={`min-h-[44px] border px-3 text-xs font-bold tracking-[0.04em] cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--bg-card-active)] text-[var(--text-on-card-active)] border-[var(--text-primary)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] hover:border-[var(--link-accent)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <label htmlFor="df-provider-search" className="sr-only">
              Search AI providers
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              id="df-provider-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search providers..."
              className={`${ADMIN_INPUT_CLASS} pl-9`}
            />
          </div>
        </div>

        {/* Split Provider Browser & Inspector */}
        <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-4 space-y-2">
            {filteredProviders.length === 0 ? (
              <div className="df-card-surface p-5 text-xs text-[var(--text-muted)]">
                No providers match the current filter.
              </div>
            ) : (
              <ul className="space-y-2" aria-label="AI provider list">
                {filteredProviders.map((p) => {
                  const isSelected = selectedProvider?.providerId === p.providerId;
                  const isActive = draftSettings.active_provider === p.providerId;
                  const isFallback = draftSettings.fallback_provider === p.providerId;
                  const category = CATEGORY_LABELS[getProviderCategory(p)];
                  const name =
                    p.allowsCustomLabel && p.customLabel?.trim() ? p.customLabel : p.label;

                  return (
                    <li key={p.providerId}>
                      <button
                        type="button"
                        onClick={() => setSelectedProviderId(p.providerId)}
                        aria-current={isSelected ? 'true' : undefined}
                        className={`w-full min-h-[44px] border p-3.5 text-left cursor-pointer transition-colors ${
                          isSelected
                            ? 'border-[var(--text-primary)] bg-[var(--bg-card-active)] text-[var(--text-on-card-active)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--link-accent)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-extrabold truncate">{name}</span>
                          {isActive && (
                            <span
                              className={`shrink-0 border px-1.5 py-0.5 text-xs font-bold uppercase tracking-[0.06em] ${
                                isSelected
                                  ? 'border-current text-current'
                                  : 'border-[var(--text-primary)] bg-[var(--bg-card-active)] text-[var(--text-on-card-active)]'
                              }`}
                            >
                              Active
                            </span>
                          )}
                          {!isActive && isFallback && (
                            <span className="shrink-0 border border-current px-1.5 py-0.5 text-xs font-bold uppercase tracking-[0.06em]">
                              Fallback
                            </span>
                          )}
                        </div>
                        <div
                          className={`mt-1 flex flex-wrap items-center justify-between gap-2 text-xs ${
                            isSelected ? 'opacity-85' : 'text-[var(--text-muted)]'
                          }`}
                        >
                          <span>{category}</span>
                          <span>
                            {p.hasKey
                              ? `••••${p.keyLast4 || '****'}`
                              : p.status === 'needs_attention'
                                ? 'Needs attention'
                                : 'No key'}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="lg:col-span-8 min-w-0">
            {selectedProvider && (
              <ProviderCard
                key={selectedProvider.providerId}
                provider={selectedProvider}
                isActive={draftSettings.active_provider === selectedProvider.providerId}
                isFallback={draftSettings.fallback_provider === selectedProvider.providerId}
                onSaveKey={onSaveKey}
                onDeleteKey={onDeleteKey}
                onSaveProvider={onSaveProvider}
                onTestConnection={onTestConnection}
                onListModels={onListModels}
              />
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
