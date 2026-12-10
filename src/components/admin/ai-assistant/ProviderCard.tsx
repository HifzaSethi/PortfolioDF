import { useEffect, useId, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  KeyRound,
  RefreshCw,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  ADMIN_INPUT_CLASS,
  type ProviderDto,
  type ProviderModelOption,
  type ProviderStatus,
  type ProviderTestResultDto,
} from './types';

interface ProviderCardProps {
  provider: ProviderDto;
  isActive: boolean;
  isFallback: boolean;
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

const STATUS_BADGE: Record<
  ProviderStatus,
  { label: string; className: string }
> = {
  unconfigured: {
    label: 'Not configured',
    className: 'border-[var(--border-strong)] text-[var(--text-muted)] bg-[var(--bg-page)]',
  },
  configured: {
    label: 'Configured',
    className: 'border-[var(--border-strong)] text-[var(--text-primary)] bg-[var(--bg-tint)]',
  },
  ok: {
    label: 'Connected',
    className: 'border-[var(--text-primary)] text-[var(--text-primary)] bg-[var(--bg-elevated)]',
  },
  needs_attention: {
    label: 'Needs attention',
    className: 'border-[var(--status-error)] text-[var(--status-error)] bg-[var(--bg-tint)]',
  },
};

export function ProviderCard({
  provider,
  isActive,
  isFallback,
  onSaveKey,
  onDeleteKey,
  onSaveProvider,
  onTestConnection,
  onListModels,
}: ProviderCardProps) {
  const uid = useId();
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [baseUrlInput, setBaseUrlInput] = useState(provider.baseUrl || provider.defaultBaseUrl || '');
  const [customLabelInput, setCustomLabelInput] = useState(provider.customLabel ?? '');
  const [modelInput, setModelInput] = useState(provider.model);
  const [manualModelMode, setManualModelMode] = useState(!provider.supportsModelListing);
  const [enabled, setEnabled] = useState(provider.enabled);
  const [priceInInput, setPriceInInput] = useState(
    provider.priceInputPerMtok !== null ? String(provider.priceInputPerMtok) : ''
  );
  const [priceOutInput, setPriceOutInput] = useState(
    provider.priceOutputPerMtok !== null ? String(provider.priceOutputPerMtok) : ''
  );

  const [models, setModels] = useState<ProviderModelOption[]>([]);
  const [savedModelMissing, setSavedModelMissing] = useState(false);
  const [confirmRemoveKey, setConfirmRemoveKey] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(
    () =>
      (provider.requiresBaseUrl && !provider.baseUrl && !provider.defaultBaseUrl) ||
      (provider.allowsCustomLabel && !provider.customLabel)
  );

  const [busyAction, setBusyAction] = useState<
    null | 'key' | 'delete' | 'save' | 'test' | 'models'
  >(null);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    setBaseUrlInput(provider.baseUrl || provider.defaultBaseUrl || '');
    setCustomLabelInput(provider.customLabel ?? '');
    setModelInput(provider.model);
    setEnabled(provider.enabled);
    setPriceInInput(provider.priceInputPerMtok !== null ? String(provider.priceInputPerMtok) : '');
    setPriceOutInput(
      provider.priceOutputPerMtok !== null ? String(provider.priceOutputPerMtok) : ''
    );
  }, [provider]);

  const badge = STATUS_BADGE[provider.status];

  const handleSaveKeyClick = async () => {
    const trimmedKey = apiKeyInput.trim();
    if (!trimmedKey) {
      setFeedback({ kind: 'error', text: 'Paste an API key before saving.' });
      return;
    }
    setBusyAction('key');
    setFeedback(null);
    try {
      await onSaveKey(
        provider.providerId,
        trimmedKey,
        provider.allowsBaseUrlEdit ? baseUrlInput.trim() : undefined,
        modelInput.trim() || undefined
      );
      setApiKeyInput('');
      setConfirmRemoveKey(false);
      setFeedback({
        kind: 'success',
        text: 'Key encrypted and stored. Click "Refresh models" or "Test connection" next.',
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to save key.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRemoveKeyClick = async () => {
    setBusyAction('delete');
    setFeedback(null);
    try {
      await onDeleteKey(provider.providerId);
      setModels([]);
      setSavedModelMissing(false);
      setConfirmRemoveKey(false);
      setFeedback({ kind: 'success', text: 'API key deleted and provider disabled.' });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete key.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRefreshModels = async () => {
    setBusyAction('models');
    setFeedback(null);
    try {
      const res = await onListModels(provider.providerId, {
        baseUrl: provider.allowsBaseUrlEdit ? baseUrlInput.trim() : undefined,
      });
      setModels(res.models);
      setSavedModelMissing(Boolean(modelInput.trim()) && !res.savedModelInList);
      if (res.models.length > 0 && !modelInput.trim()) {
        setModelInput(res.models[0].id);
        setManualModelMode(false);
      }
      setFeedback({
        kind: 'success',
        text:
          res.models.length > 0
            ? `Loaded ${res.models.length} chat-capable model(s).`
            : 'No models returned by /models endpoint — use manual model ID entry.',
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to list models.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveDetails = async () => {
    setBusyAction('save');
    setFeedback(null);
    try {
      await onSaveProvider({
        providerId: provider.providerId,
        enabled,
        model: modelInput.trim(),
        baseUrl: provider.allowsBaseUrlEdit ? baseUrlInput.trim() : undefined,
        customLabel: provider.allowsCustomLabel ? customLabelInput.trim() : undefined,
        priceInputPerMtok: priceInInput.trim() === '' ? null : Number(priceInInput),
        priceOutputPerMtok: priceOutInput.trim() === '' ? null : Number(priceOutInput),
      });
      setFeedback({ kind: 'success', text: 'Provider settings saved.' });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to save provider details.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleTest = async () => {
    setBusyAction('test');
    setFeedback(null);
    try {
      const result = await onTestConnection(provider.providerId, {
        model: modelInput.trim() || undefined,
        baseUrl: provider.allowsBaseUrlEdit ? baseUrlInput.trim() : undefined,
      });
      if (result.model && !modelInput.trim()) {
        setModelInput(result.model);
      }
      setFeedback({
        kind: result.ok ? 'success' : 'error',
        text: `${result.message} (${result.latencyMs} ms)`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Connection test failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const displayTitle =
    provider.allowsCustomLabel && customLabelInput.trim()
      ? `${customLabelInput.trim()} (Custom)`
      : provider.label;

  return (
    <article className="df-card-surface p-4 sm:p-5 space-y-4">
      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-extrabold text-[var(--text-primary)]">{displayTitle}</h3>
            <span className={`border px-2 py-0.5 text-xs font-bold uppercase tracking-[0.08em] ${badge.className}`}>
              {badge.label}
            </span>
            {!provider.verified && (
              <span className="border border-[var(--border-strong)] bg-[var(--bg-tint)] px-2 py-0.5 text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Unverified
              </span>
            )}
            {isActive && (
              <span className="border border-[var(--text-primary)] bg-[var(--bg-card-active)] px-2 py-0.5 text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-on-card-active)]">
                Active
              </span>
            )}
            {isFallback && (
              <span className="border border-[var(--border-strong)] bg-[var(--bg-tint)] px-2 py-0.5 text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]">
                Fallback
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-muted)]">
            {provider.notes}{' '}
            <a
              href={provider.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[var(--link-accent)] underline underline-offset-2"
            >
              <span>API docs</span>
              <ExternalLink aria-hidden="true" className="h-3 w-3" />
            </a>
          </p>
        </div>

        {provider.hasKey && (
          <label className="inline-flex min-h-[44px] items-center gap-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-4 w-4 accent-[var(--text-primary)]"
            />
            <span>Enabled</span>
          </label>
        )}
      </div>

      {/* Masked key status & Add/Replace form */}
      <div className="border border-[var(--border-subtle)] bg-[var(--bg-tint)] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <KeyRound aria-hidden="true" className="h-4 w-4 text-[var(--text-muted)]" />
            {provider.hasKey ? (
              <span className="font-semibold text-[var(--text-primary)]">
                Stored key: <code className="font-mono">••••{provider.keyLast4 || '****'}</code>{' '}
                <span className="text-[var(--text-muted)]">(v{provider.keyVersion})</span>
              </span>
            ) : (
              <span className="text-[var(--text-muted)]">No API key saved yet.</span>
            )}
          </div>

          {provider.hasKey && !confirmRemoveKey && (
            <button
              type="button"
              onClick={() => setConfirmRemoveKey(true)}
              disabled={busyAction !== null}
              className="inline-flex min-h-[44px] items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-page)] px-3 text-xs font-bold text-[var(--text-muted)] hover:border-[var(--status-error)] hover:text-[var(--status-error)] cursor-pointer"
            >
              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Remove key</span>
            </button>
          )}
        </div>

        {confirmRemoveKey && (
          <div className="flex flex-wrap items-center justify-between gap-2 border border-[var(--status-error)] bg-[var(--bg-tint)] p-3 text-xs">
            <span className="font-semibold text-[var(--text-primary)]">
              Remove this encrypted key and disable {displayTitle}?
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleRemoveKeyClick()}
                disabled={busyAction === 'delete'}
                className="min-h-[44px] border border-[var(--status-error)] bg-[var(--status-error)] px-3.5 text-xs font-bold text-white cursor-pointer"
              >
                {busyAction === 'delete' ? 'Removing...' : 'Confirm Remove'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmRemoveKey(false)}
                className="min-h-[44px] border border-[var(--border-strong)] bg-[var(--bg-page)] px-3.5 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor={`${uid}-key`}
            className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
          >
            {provider.hasKey ? 'Replace API Key' : 'Add API Key'}
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id={`${uid}-key`}
              type="password"
              autoComplete="new-password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder={provider.keyHint}
              aria-describedby={`${uid}-key-help`}
              className={`${ADMIN_INPUT_CLASS} flex-1 font-mono`}
            />
            <button
              type="button"
              onClick={() => void handleSaveKeyClick()}
              disabled={busyAction !== null}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center border border-[var(--text-primary)] bg-[var(--text-primary)] px-4 text-xs font-bold uppercase tracking-[0.08em] text-[var(--bg-page)] cursor-pointer disabled:opacity-50"
            >
              {busyAction === 'key' ? 'Encrypting...' : provider.hasKey ? 'Replace Key' : 'Save Key'}
            </button>
          </div>
          <p id={`${uid}-key-help`} className="text-xs leading-snug text-[var(--text-muted)]">
            Create the key in the provider&apos;s dashboard and set a spending limit there. Paid usage is billed by the provider.
          </p>
        </div>
      </div>

      {/* Model selection */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={`${uid}-model`}
            className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
          >
            Model ID
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {provider.hasKey && (
              <button
                type="button"
                onClick={() => void handleRefreshModels()}
                disabled={busyAction !== null}
                className="inline-flex min-h-[44px] items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--link-accent)] cursor-pointer"
              >
                <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{busyAction === 'models' ? 'Loading...' : 'Refresh models'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setManualModelMode((prev) => !prev)}
              className="inline-flex min-h-[44px] items-center border border-[var(--border-strong)] bg-[var(--bg-page)] px-3 text-xs font-semibold text-[var(--link-accent)] cursor-pointer"
            >
              {manualModelMode && models.length > 0
                ? 'Choose from fetched list'
                : 'Enter model ID manually'}
            </button>
          </div>
        </div>

        {!manualModelMode && models.length > 0 ? (
          <select
            id={`${uid}-model`}
            value={models.some((m) => m.id === modelInput) ? modelInput : '__custom__'}
            onChange={(e) => {
              if (e.target.value === '__custom__') {
                setManualModelMode(true);
              } else {
                setModelInput(e.target.value);
                setSavedModelMissing(false);
              }
            }}
            className={ADMIN_INPUT_CLASS}
          >
            <option value="">Select a model...</option>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.displayName}
              </option>
            ))}
            <option value="__custom__">Enter model ID manually...</option>
          </select>
        ) : (
          <input
            id={`${uid}-model`}
            type="text"
            maxLength={140}
            value={modelInput}
            onChange={(e) => {
              setModelInput(e.target.value);
              setSavedModelMissing(false);
            }}
            placeholder={
              provider.hasKey
                ? 'Click "Refresh models" above or type exact model ID'
                : 'Save key, then load or enter model ID'
            }
            className={`${ADMIN_INPUT_CLASS} font-mono`}
          />
        )}

        {savedModelMissing && (
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--status-error)]">
            <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span>
              Saved model &ldquo;{modelInput}&rdquo; did not appear in the live model list. Choose a listed model or confirm it manually.
            </span>
          </p>
        )}
      </div>

      {/* Expandable Advanced Configuration (Base URL, Custom Label & Token Pricing) */}
      <div className="border border-[var(--border-subtle)] bg-[var(--bg-page)]">
        <button
          type="button"
          onClick={() => setAdvancedOpen((prev) => !prev)}
          aria-expanded={advancedOpen}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)] hover:bg-[var(--bg-tint)] cursor-pointer"
        >
          <span>
            Advanced Configuration
            {provider.allowsBaseUrlEdit || provider.allowsCustomLabel
              ? ' (Endpoint URL, Label & Pricing)'
              : ' (Optional Token Cost Estimates)'}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`h-4 w-4 shrink-0 transition-transform duration-[var(--dur-fast)] ${
              advancedOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {advancedOpen && (
          <div className="grid gap-3.5 border-t border-[var(--border-subtle)] p-3.5 sm:grid-cols-2">
            {provider.allowsCustomLabel && (
              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor={`${uid}-label`}
                  className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
                >
                  Custom Provider Label
                </label>
                <input
                  id={`${uid}-label`}
                  type="text"
                  maxLength={60}
                  value={customLabelInput}
                  onChange={(e) => setCustomLabelInput(e.target.value)}
                  placeholder="e.g. Fireworks AI or Self-hosted vLLM"
                  className={ADMIN_INPUT_CLASS}
                />
              </div>
            )}

            {provider.allowsBaseUrlEdit && (
              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor={`${uid}-base`}
                  className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
                >
                  API Base URL (HTTPS required)
                </label>
                <input
                  id={`${uid}-base`}
                  type="url"
                  value={baseUrlInput}
                  onChange={(e) => setBaseUrlInput(e.target.value)}
                  placeholder="https://api.example.com/v1"
                  className={`${ADMIN_INPUT_CLASS} font-mono`}
                />
              </div>
            )}

            <div className="space-y-1">
              <label
                htmlFor={`${uid}-price-in`}
                className="block text-xs font-bold uppercase tracking-[0.06em] text-[var(--text-muted)]"
              >
                Optional Input $/1M tokens
              </label>
              <input
                id={`${uid}-price-in`}
                type="number"
                min="0"
                step="0.01"
                value={priceInInput}
                onChange={(e) => setPriceInInput(e.target.value)}
                placeholder="Optional"
                className={ADMIN_INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor={`${uid}-price-out`}
                className="block text-xs font-bold uppercase tracking-[0.06em] text-[var(--text-muted)]"
              >
                Optional Output $/1M tokens
              </label>
              <input
                id={`${uid}-price-out`}
                type="number"
                min="0"
                step="0.01"
                value={priceOutInput}
                onChange={(e) => setPriceOutInput(e.target.value)}
                placeholder="Optional"
                className={ADMIN_INPUT_CLASS}
              />
            </div>
          </div>
        )}
      </div>

      {/* Action buttons + last test readout */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => void handleSaveDetails()}
          disabled={busyAction !== null}
          className="inline-flex min-h-[44px] items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)] hover:border-[var(--link-accent)] cursor-pointer disabled:opacity-50"
        >
          {busyAction === 'save' ? 'Saving...' : 'Save Settings'}
        </button>

        <button
          type="button"
          onClick={() => void handleTest()}
          disabled={!provider.hasKey || busyAction !== null}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 df-gradient-accent px-4 text-xs font-bold uppercase tracking-[0.08em] text-[var(--deep-black)] cursor-pointer disabled:opacity-40"
        >
          <Zap aria-hidden="true" className="h-3.5 w-3.5" />
          <span>{busyAction === 'test' ? 'Testing...' : 'Test Connection'}</span>
        </button>
      </div>

      {/* Live region for test / action feedback */}
      <div aria-live="polite" className="space-y-2">
        {feedback && (
          <div
            className={`flex items-start gap-2 border p-3 text-xs ${
              feedback.kind === 'success'
                ? 'border-[var(--text-primary)] bg-[var(--bg-tint)] text-[var(--text-primary)]'
                : 'border-[var(--status-error)] bg-[var(--bg-tint)] text-[var(--status-error)]'
            }`}
          >
            {feedback.kind === 'success' ? (
              <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {!feedback && provider.lastTestAt && (
          <p className="text-xs text-[var(--text-muted)]">
            Last test ({new Date(provider.lastTestAt).toLocaleString()}):{' '}
            <strong className="text-[var(--text-primary)]">
              {provider.lastTestOk ? 'OK' : 'Failed'}
            </strong>
            {provider.lastTestLatencyMs !== null ? ` · ${provider.lastTestLatencyMs} ms` : ''}
            {provider.lastTestMessage ? ` — ${provider.lastTestMessage}` : ''}
          </p>
        )}
      </div>
    </article>
  );
}
