import { useCallback, useEffect, useId, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  Sliders,
  Trash2,
  Zap,
} from 'lucide-react';
import { InlineStatus } from '../ui/InlineStatus';
import { AdminPreviewChat } from './ai-assistant/AdminPreviewChat';
import { KnowledgeEditorSection } from './ai-assistant/KnowledgeEditorSection';
import { ProviderCard } from './ai-assistant/ProviderCard';
import { UsageSection } from './ai-assistant/UsageSection';
import {
  ADMIN_INPUT_CLASS,
  ChatAdminApiError,
  HANDOFF_PATH_OPTIONS,
  callChatAdmin,
  type AdminChatConfigResponse,
  type AvailabilityMode,
  type ChatSettingsDto,
  type LoggingMode,
  type ProviderModelOption,
  type ProviderTestResultDto,
} from './ai-assistant/types';

interface AiAssistantManagerProps {
  accessToken: string;
  onDirtyChange?: (dirty: boolean) => void;
}

const MODE_DESCRIPTIONS: Record<AvailabilityMode, { label: string; detail: string }> = {
  off: {
    label: 'Off',
    detail: 'Hidden for everyone. Public and preview requests are rejected.',
  },
  admin_preview: {
    label: 'Admin Preview',
    detail: 'Visible and usable only when signed in as an administrator.',
  },
  public: {
    label: 'Public',
    detail: 'Live to all visitors across the public website.',
  },
};

export function AiAssistantManager({ accessToken, onDirtyChange }: AiAssistantManagerProps) {
  const uid = useId();
  const [loading, setLoading] = useState(true);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [config, setConfig] = useState<AdminChatConfigResponse | null>(null);

  // Editable form state synced from server config
  const [draftSettings, setDraftSettings] = useState<ChatSettingsDto | null>(null);
  const [knowledgeTitle, setKnowledgeTitle] = useState('');
  const [knowledgeContent, setKnowledgeContent] = useState('');

  const [pendingPublicConfirm, setPendingPublicConfirm] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingKnowledge, setSavingKnowledge] = useState(false);
  const [refreshingUsage, setRefreshingUsage] = useState(false);
  const [globalNotice, setGlobalNotice] = useState<{
    variant: 'success' | 'error' | 'info';
    title: string;
    message: string;
  } | null>(null);

  const [settingsDirty, setSettingsDirty] = useState(false);
  const [knowledgeDirty, setKnowledgeDirty] = useState(false);

  useEffect(() => {
    onDirtyChange?.(settingsDirty || knowledgeDirty);
  }, [settingsDirty, knowledgeDirty, onDirtyChange]);

  const applyConfigResponse = useCallback(
    (data: AdminChatConfigResponse, resetDrafts = true) => {
      setConfig(data);
      if (resetDrafts) {
        setDraftSettings(data.settings);
        setSettingsDirty(false);
        const preferred =
          data.knowledge.draft?.content ??
          data.knowledge.published?.content ??
          data.knowledge.defaultContent;
        const preferredTitle =
          data.knowledge.draft?.title ??
          data.knowledge.published?.title ??
          data.knowledge.defaultTitle;
        setKnowledgeTitle(preferredTitle);
        setKnowledgeContent(preferred);
        setKnowledgeDirty(false);
      }
    },
    []
  );

  const loadConfig = useCallback(async () => {
    setLoading(true);
    setSetupError(null);
    try {
      const data = await callChatAdmin<AdminChatConfigResponse>(accessToken, {
        action: 'get_config',
      });
      applyConfigResponse(data, true);
    } catch (err) {
      if (err instanceof ChatAdminApiError && err.isNotDeployed) {
        setSetupError(err.message);
      } else {
        setSetupError(
          err instanceof Error ? err.message : 'Unable to load AI Assistant configuration.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, [accessToken, applyConfigResponse]);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  const updateSetting = <K extends keyof ChatSettingsDto>(key: K, value: ChatSettingsDto[K]) => {
    setDraftSettings((prev) => (prev ? { ...prev, [key]: value } : prev));
    setSettingsDirty(true);
  };

  const handleModeSelect = (nextMode: AvailabilityMode) => {
    if (!draftSettings) return;
    if (nextMode === 'public' && draftSettings.mode !== 'public') {
      setPendingPublicConfirm(true);
      return;
    }
    setPendingPublicConfirm(false);
    updateSetting('mode', nextMode);
  };

  const handleSaveSettings = async (withActiveTest = false) => {
    if (!draftSettings) return;
    setSavingSettings(true);
    setGlobalNotice(null);

    try {
      if (withActiveTest && draftSettings.active_provider) {
        const testRes = await callChatAdmin<{ result: ProviderTestResultDto }>(accessToken, {
          action: 'test_connection',
          providerId: draftSettings.active_provider,
          model: draftSettings.active_model || undefined,
        });
        if (!testRes.result.ok) {
          throw new Error(
            `Connection test failed before saving: ${testRes.result.message}`
          );
        }
      }

      const data = await callChatAdmin<AdminChatConfigResponse>(accessToken, {
        action: 'save_settings',
        settings: draftSettings,
      });
      applyConfigResponse(data, false);
      setDraftSettings(data.settings);
      setSettingsDirty(false);
      setPendingPublicConfirm(false);
      setGlobalNotice({
        variant: 'success',
        title: withActiveTest ? 'Active provider tested & settings saved' : 'Settings saved',
        message: `Chatbot mode is set to ${MODE_DESCRIPTIONS[data.settings.mode].label}.`,
      });
    } catch (err) {
      setGlobalNotice({
        variant: 'error',
        title: 'Could not save settings',
        message: err instanceof Error ? err.message : 'Validation or server error.',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveKey = async (
    providerId: string,
    apiKey: string,
    baseUrl?: string,
    model?: string
  ) => {
    const data = await callChatAdmin<AdminChatConfigResponse>(accessToken, {
      action: 'save_provider_key',
      providerId,
      apiKey,
      baseUrl,
      model,
    });
    applyConfigResponse(data, false);
  };

  const handleDeleteKey = async (providerId: string) => {
    const data = await callChatAdmin<AdminChatConfigResponse>(accessToken, {
      action: 'delete_provider_key',
      providerId,
    });
    applyConfigResponse(data, false);
    if (draftSettings?.active_provider === providerId) {
      setDraftSettings(data.settings);
      setSettingsDirty(false);
    }
  };

  const handleSaveProvider = async (payload: {
    providerId: string;
    enabled: boolean;
    model: string;
    baseUrl?: string;
    customLabel?: string;
    priceInputPerMtok: number | null;
    priceOutputPerMtok: number | null;
  }) => {
    const data = await callChatAdmin<AdminChatConfigResponse>(accessToken, {
      action: 'save_provider',
      ...payload,
    });
    applyConfigResponse(data, false);
  };

  const handleTestConnection = async (
    providerId: string,
    opts?: { model?: string; baseUrl?: string }
  ): Promise<ProviderTestResultDto> => {
    const res = await callChatAdmin<
      AdminChatConfigResponse & { result: ProviderTestResultDto }
    >(accessToken, {
      action: 'test_connection',
      providerId,
      model: opts?.model,
      baseUrl: opts?.baseUrl,
    });
    applyConfigResponse(res, false);
    return res.result;
  };

  const handleListModels = async (
    providerId: string,
    opts?: { baseUrl?: string }
  ): Promise<{ models: ProviderModelOption[]; savedModelInList: boolean }> => {
    const res = await callChatAdmin<{
      models: ProviderModelOption[];
      savedModelInList: boolean;
    }>(accessToken, {
      action: 'list_models',
      providerId,
      baseUrl: opts?.baseUrl,
    });
    return { models: res.models ?? [], savedModelInList: Boolean(res.savedModelInList) };
  };

  const handleSaveKnowledgeDraft = async () => {
    setSavingKnowledge(true);
    setGlobalNotice(null);
    try {
      const data = await callChatAdmin<AdminChatConfigResponse>(accessToken, {
        action: 'save_knowledge_draft',
        title: knowledgeTitle,
        content: knowledgeContent,
      });
      applyConfigResponse(data, false);
      setKnowledgeDirty(false);
      setGlobalNotice({
        variant: 'success',
        title: 'Knowledge draft saved',
        message: 'Test your draft in Section 8 (Try It) before publishing live.',
      });
    } catch (err) {
      setGlobalNotice({
        variant: 'error',
        title: 'Could not save draft',
        message: err instanceof Error ? err.message : 'Unable to save knowledge draft.',
      });
    } finally {
      setSavingKnowledge(false);
    }
  };

  const handlePublishKnowledge = async () => {
    setSavingKnowledge(true);
    setGlobalNotice(null);
    try {
      const data = await callChatAdmin<AdminChatConfigResponse>(accessToken, {
        action: 'publish_knowledge',
        title: knowledgeTitle,
        content: knowledgeContent,
      });
      applyConfigResponse(data, false);
      setKnowledgeDirty(false);
      setGlobalNotice({
        variant: 'success',
        title: 'Knowledge published',
        message: 'Public assistant answers now use this published knowledge version.',
      });
    } catch (err) {
      setGlobalNotice({
        variant: 'error',
        title: 'Could not publish knowledge',
        message: err instanceof Error ? err.message : 'Unable to publish knowledge.',
      });
    } finally {
      setSavingKnowledge(false);
    }
  };

  const handleRestoreDefaultKnowledge = async () => {
    setSavingKnowledge(true);
    setGlobalNotice(null);
    try {
      const data = await callChatAdmin<AdminChatConfigResponse>(accessToken, {
        action: 'restore_default_knowledge',
      });
      applyConfigResponse(data, false);
      setKnowledgeTitle(data.knowledge.draft?.title ?? data.knowledge.defaultTitle);
      setKnowledgeContent(data.knowledge.draft?.content ?? data.knowledge.defaultContent);
      setKnowledgeDirty(false);
      setGlobalNotice({
        variant: 'info',
        title: 'Default site knowledge loaded into draft',
        message: 'Review the restored copy and click "Publish Knowledge" when ready.',
      });
    } catch (err) {
      setGlobalNotice({
        variant: 'error',
        title: 'Restore failed',
        message: err instanceof Error ? err.message : 'Unable to restore default knowledge.',
      });
    } finally {
      setSavingKnowledge(false);
    }
  };

  const handleRefreshUsage = async () => {
    setRefreshingUsage(true);
    try {
      const res = await callChatAdmin<{ usageSummary: AdminChatConfigResponse['usageSummary'] }>(
        accessToken,
        { action: 'usage_summary' }
      );
      setConfig((prev) =>
        prev ? { ...prev, usageSummary: res.usageSummary ?? [] } : prev
      );
    } finally {
      setRefreshingUsage(false);
    }
  };

  if (loading) {
    return (
      <div className="df-card-surface p-8 text-center text-sm text-[var(--text-muted)]">
        Loading AI Assistant configuration...
      </div>
    );
  }

  if (setupError || !config || !draftSettings) {
    return (
      <div className="df-card-surface df-frame-l p-5 sm:p-8 space-y-5">
        <div className="flex items-start gap-3">
          <ShieldAlert aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-[var(--eyebrow-magenta)]" />
          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
              AI Assistant Edge Functions Need Setup
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-muted)]">
              {setupError || 'The chat-admin Edge Function is not reachable yet.'}
            </p>
          </div>
        </div>

        <ol className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4 text-sm text-[var(--text-muted)]">
          <li>
            <strong className="text-[var(--text-primary)]">1. Database:</strong> Run the updated SQL in{' '}
            <code>supabase/schema.sql</code> inside the Supabase SQL Editor.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">2. Secrets:</strong> Set{' '}
            <code>CHAT_KEY_ENCRYPTION_SECRET</code> (32+ random characters) and{' '}
            <code>ALLOWED_ORIGINS</code> in Supabase Edge Function secrets.
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">3. Deploy Functions:</strong> Deploy{' '}
            <code>chat</code> (JWT verification OFF) and <code>chat-admin</code> (JWT verification ON).
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">4. Guide:</strong> Follow the full step-by-step guide in{' '}
            <code>docs/CHATBOT_SETUP.md</code>.
          </li>
        </ol>

        <div>
          <button
            type="button"
            onClick={() => void loadConfig()}
            className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)] hover:border-[var(--link-accent)] cursor-pointer"
          >
            <RefreshCw aria-hidden="true" className="h-4 w-4" />
            <span>Retry Connection</span>
          </button>
        </div>
      </div>
    );
  }

  const testedReadyProviders = config.providers.filter(
    (p) => p.hasKey && p.enabled && p.lastTestOk === true
  );
  const attentionProviders = config.providers.filter((p) => p.status === 'needs_attention');
  const activeProviderObj = config.providers.find(
    (p) => p.providerId === draftSettings.active_provider
  );
  const fallbackProviderObj = config.providers.find(
    (p) => p.providerId === draftSettings.fallback_provider
  );

  return (
    <div className="space-y-6">
      {globalNotice && (
        <InlineStatus variant={globalNotice.variant} title={globalNotice.title}>
          {globalNotice.message}
        </InlineStatus>
      )}

      {attentionProviders.length > 0 && (
        <div
          role="alert"
          className="border border-[var(--magenta)] bg-[var(--magenta-soft)] p-4 text-xs text-[var(--text-primary)] space-y-1.5"
        >
          <div className="flex items-center gap-2 font-extrabold uppercase tracking-[0.08em] text-[var(--eyebrow-magenta)]">
            <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>Provider Circuit Breaker Alert</span>
          </div>
          <p className="leading-relaxed">
            {attentionProviders.map((p) => p.customLabel || p.label).join(', ')} entered{' '}
            <strong>Needs attention</strong> after authentication/billing errors or a failed connection test. Public requests stop calling that provider automatically until you update the key or pass &ldquo;Test Connection&rdquo; again.
          </p>
        </div>
      )}

      {/* 1. STATUS AND MODE */}
      <section className="df-card-surface df-frame-l p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              1. Status &amp; Availability Mode
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Active:{' '}
              <strong className="text-[var(--text-primary)]">
                {activeProviderObj
                  ? `${activeProviderObj.customLabel || activeProviderObj.label} (${draftSettings.active_model || activeProviderObj.model || 'no model'})`
                  : 'None selected'}
              </strong>
              {activeProviderObj?.lastTestAt && (
                <>
                  {' '}
                  · Last test:{' '}
                  {activeProviderObj.lastTestOk ? 'OK' : 'Failed'} (
                  {new Date(activeProviderObj.lastTestAt).toLocaleString()})
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleSaveSettings(false)}
            disabled={savingSettings}
            className="inline-flex min-h-[44px] items-center gap-2 df-gradient-accent px-4 text-xs font-bold uppercase tracking-[0.08em] text-[var(--near-black)] cursor-pointer disabled:opacity-50"
          >
            <Save aria-hidden="true" className="h-4 w-4" />
            <span>{savingSettings ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]">
            Who can see and use the chatbot
          </legend>
          <div className="grid gap-3 md:grid-cols-3">
            {(['off', 'admin_preview', 'public'] as AvailabilityMode[]).map((modeKey) => {
              const info = MODE_DESCRIPTIONS[modeKey];
              const selected = draftSettings.mode === modeKey;
              return (
                <button
                  key={modeKey}
                  type="button"
                  onClick={() => handleModeSelect(modeKey)}
                  aria-pressed={selected}
                  className={`min-h-[44px] border p-3.5 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-[var(--electric-blue)] bg-[var(--bg-card-active)] text-[var(--text-on-card-active)]'
                      : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--link-accent)]'
                  }`}
                >
                  <p className="text-xs font-extrabold uppercase tracking-[0.1em]">{info.label}</p>
                  <p
                    className={`mt-1 text-xs leading-snug ${
                      selected ? 'opacity-90' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {info.detail}
                  </p>
                </button>
              );
            })}
          </div>
        </fieldset>

        {pendingPublicConfirm && (
          <div
            role="status"
            className="border border-[var(--magenta)] bg-[var(--magenta-soft)] p-4 space-y-3 text-xs"
          >
            <p className="font-bold text-[var(--text-primary)]">
              Confirm switching to Public mode? All website visitors will see the chatbot launcher and consume API quota on your active provider key.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  updateSetting('mode', 'public');
                  setPendingPublicConfirm(false);
                }}
                className="min-h-[40px] border border-[var(--magenta)] bg-[var(--magenta)] px-4 text-xs font-bold text-[var(--near-black)] cursor-pointer"
              >
                Confirm Public Mode (remember to click Save Settings)
              </button>
              <button
                type="button"
                onClick={() => setPendingPublicConfirm(false)}
                className="min-h-[40px] border border-[var(--border-strong)] bg-[var(--bg-page)] px-4 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 2. PROVIDERS */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
            2. AI Providers &amp; Encrypted Keys
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            All providers stay ready below as cards. API keys are encrypted server-side with AES-256-GCM and never returned to the browser.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {config.providers.map((provider) => (
            <ProviderCard
              key={provider.providerId}
              provider={provider}
              isActive={draftSettings.active_provider === provider.providerId}
              isFallback={draftSettings.fallback_provider === provider.providerId}
              onSaveKey={handleSaveKey}
              onDeleteKey={handleDeleteKey}
              onSaveProvider={handleSaveProvider}
              onTestConnection={handleTestConnection}
              onListModels={handleListModels}
            />
          ))}
        </div>
      </section>

      {/* 3. ACTIVE MODEL AND FALLBACK */}
      <section className="df-card-surface p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-[var(--eyebrow-blue)]" />
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              3. Active Model &amp; Fallback Routing
            </h2>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Only enabled providers with a passing &ldquo;Test Connection&rdquo; appear below. If the primary fails (rate limit, timeout, quota, 5xx), requests fail over transparently to the fallback provider.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor={`${uid}-active-prov`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Active Provider
            </label>
            <select
              id={`${uid}-active-prov`}
              value={draftSettings.active_provider}
              onChange={(e) => {
                const nextPid = e.target.value;
                const matched = testedReadyProviders.find((p) => p.providerId === nextPid);
                setDraftSettings((prev) =>
                  prev
                    ? {
                        ...prev,
                        active_provider: nextPid,
                        active_model: matched?.model ?? '',
                      }
                    : prev
                );
                setSettingsDirty(true);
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
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`${uid}-active-model`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Active Model ID
            </label>
            <input
              id={`${uid}-active-model`}
              type="text"
              maxLength={140}
              value={draftSettings.active_model}
              onChange={(e) => updateSetting('active_model', e.target.value)}
              placeholder={activeProviderObj?.model || 'Exact model ID from provider'}
              className={`${ADMIN_INPUT_CLASS} font-mono`}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`${uid}-fb-prov`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Optional Fallback Provider
            </label>
            <select
              id={`${uid}-fb-prov`}
              value={draftSettings.fallback_provider ?? ''}
              onChange={(e) => {
                const nextPid = e.target.value || null;
                const matched = testedReadyProviders.find((p) => p.providerId === nextPid);
                setDraftSettings((prev) =>
                  prev
                    ? {
                        ...prev,
                        fallback_provider: nextPid,
                        fallback_model: matched?.model ?? null,
                      }
                    : prev
                );
                setSettingsDirty(true);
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
              htmlFor={`${uid}-fb-model`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Fallback Model ID
            </label>
            <input
              id={`${uid}-fb-model`}
              type="text"
              maxLength={140}
              disabled={!draftSettings.fallback_provider}
              value={draftSettings.fallback_model ?? ''}
              onChange={(e) => updateSetting('fallback_model', e.target.value || null)}
              placeholder={fallbackProviderObj?.model || 'Fallback model ID'}
              className={`${ADMIN_INPUT_CLASS} font-mono disabled:opacity-45`}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void handleSaveSettings(true)}
            disabled={savingSettings || !draftSettings.active_provider}
            className="inline-flex min-h-[44px] items-center gap-2 df-gradient-accent px-5 text-xs font-bold uppercase tracking-[0.08em] text-[var(--near-black)] cursor-pointer disabled:opacity-40"
          >
            <Zap aria-hidden="true" className="h-4 w-4" />
            <span>{savingSettings ? 'Testing & Saving...' : 'Save and Test Active'}</span>
          </button>
        </div>
      </section>

      {/* 4. BEHAVIOR AND TEXTS */}
      <section className="df-card-surface p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sliders aria-hidden="true" className="h-4 w-4 text-[var(--eyebrow-magenta)]" />
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              4. Behavior &amp; Visitor Copy
            </h2>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Customize widget copy, suggested questions, tone notes, and generation parameters. Core safety guardrails remain fixed in server code.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor={`${uid}-name`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Assistant Name
            </label>
            <input
              id={`${uid}-name`}
              type="text"
              maxLength={60}
              value={draftSettings.assistant_name}
              onChange={(e) => updateSetting('assistant_name', e.target.value)}
              className={ADMIN_INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`${uid}-handoff`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Hand-off Route
            </label>
            <select
              id={`${uid}-handoff`}
              value={draftSettings.handoff_path}
              onChange={(e) => updateSetting('handoff_path', e.target.value)}
              className={ADMIN_INPUT_CLASS}
            >
              {HANDOFF_PATH_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label
              htmlFor={`${uid}-welcome`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Welcome Message
            </label>
            <textarea
              id={`${uid}-welcome`}
              rows={2}
              maxLength={400}
              value={draftSettings.welcome_message}
              onChange={(e) => updateSetting('welcome_message', e.target.value)}
              className={ADMIN_INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label
              htmlFor={`${uid}-disclaimer`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Footer Disclaimer
            </label>
            <input
              id={`${uid}-disclaimer`}
              type="text"
              maxLength={300}
              value={draftSettings.disclaimer}
              onChange={(e) => updateSetting('disclaimer', e.target.value)}
              className={ADMIN_INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor={`${uid}-tone`}
                className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
              >
                Optional Tone Notes (max 500 chars)
              </label>
              <span className="text-[11px] tabular-nums text-[var(--text-muted)]">
                {draftSettings.tone_notes.length}/500
              </span>
            </div>
            <textarea
              id={`${uid}-tone`}
              rows={2}
              maxLength={500}
              value={draftSettings.tone_notes}
              onChange={(e) => updateSetting('tone_notes', e.target.value)}
              placeholder="Optional voice adjustments appended to fixed rules (e.g., highlight Hospitality depth first when asked about sectors)."
              className={ADMIN_INPUT_CLASS}
            />
          </div>

          {/* Suggested questions (up to 6) */}
          <div className="space-y-2 sm:col-span-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]">
                Suggested Question Chips ({draftSettings.suggested_questions.length}/6)
              </span>
              {draftSettings.suggested_questions.length < 6 && (
                <button
                  type="button"
                  onClick={() =>
                    updateSetting('suggested_questions', [
                      ...draftSettings.suggested_questions,
                      '',
                    ])
                  }
                  className="inline-flex min-h-[36px] items-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--link-accent)] cursor-pointer"
                >
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Add question</span>
                </button>
              )}
            </div>
            <div className="space-y-2">
              {draftSettings.suggested_questions.map((q, idx) => (
                <div key={`sq-${idx}`} className="flex items-center gap-2">
                  <label htmlFor={`${uid}-sq-${idx}`} className="sr-only">
                    Suggested question {idx + 1}
                  </label>
                  <input
                    id={`${uid}-sq-${idx}`}
                    type="text"
                    maxLength={120}
                    value={q}
                    onChange={(e) => {
                      const next = [...draftSettings.suggested_questions];
                      next[idx] = e.target.value;
                      updateSetting('suggested_questions', next);
                    }}
                    className={`${ADMIN_INPUT_CLASS} flex-1`}
                  />
                  <button
                    type="button"
                    aria-label={`Remove question ${idx + 1}`}
                    onClick={() =>
                      updateSetting(
                        'suggested_questions',
                        draftSettings.suggested_questions.filter((_, i) => i !== idx)
                      )
                    }
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[var(--border-strong)] text-[var(--eyebrow-magenta)] hover:border-[var(--magenta)] cursor-pointer"
                  >
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`${uid}-temp`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Temperature (0 – 1.5)
            </label>
            <input
              id={`${uid}-temp`}
              type="number"
              min={0}
              max={1.5}
              step={0.1}
              value={draftSettings.temperature}
              onChange={(e) => updateSetting('temperature', Number(e.target.value))}
              className={ADMIN_INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`${uid}-max-out`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Max Output Tokens (64 – 4096)
            </label>
            <input
              id={`${uid}-max-out`}
              type="number"
              min={64}
              max={4096}
              step={32}
              value={draftSettings.max_output_tokens}
              onChange={(e) => updateSetting('max_output_tokens', Number(e.target.value))}
              className={ADMIN_INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`${uid}-hist`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Max History Messages (2 – 30)
            </label>
            <input
              id={`${uid}-hist`}
              type="number"
              min={2}
              max={30}
              value={draftSettings.max_history_messages}
              onChange={(e) => updateSetting('max_history_messages', Number(e.target.value))}
              className={ADMIN_INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`${uid}-input-chars`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Max Visitor Input Chars (100 – 2000)
            </label>
            <input
              id={`${uid}-input-chars`}
              type="number"
              min={100}
              max={2000}
              step={50}
              value={draftSettings.max_input_chars}
              onChange={(e) => updateSetting('max_input_chars', Number(e.target.value))}
              className={ADMIN_INPUT_CLASS}
            />
          </div>
        </div>

        {/* Read-only Core Safety Rules */}
        <div className="border border-[var(--border-strong)] bg-[var(--bg-tint)] p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--text-primary)]">
            <Lock aria-hidden="true" className="h-3.5 w-3.5 text-[var(--eyebrow-blue)]" />
            <span>Core Safety Rules (Fixed in Server Code · Read-Only)</span>
          </div>
          <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[var(--text-muted)]">
            {config.coreSafetyRules}
          </pre>
        </div>

        <div>
          <button
            type="button"
            onClick={() => void handleSaveSettings(false)}
            disabled={savingSettings}
            className="inline-flex min-h-[44px] items-center gap-2 df-gradient-accent px-5 text-xs font-bold uppercase tracking-[0.08em] text-[var(--near-black)] cursor-pointer disabled:opacity-50"
          >
            <Save aria-hidden="true" className="h-4 w-4" />
            <span>{savingSettings ? 'Saving...' : 'Save Behavior & Texts'}</span>
          </button>
        </div>
      </section>

      {/* 5. KNOWLEDGE EDITOR */}
      <KnowledgeEditorSection
        bundle={config.knowledge}
        title={knowledgeTitle}
        content={knowledgeContent}
        busy={savingKnowledge}
        onChangeTitle={(val) => {
          setKnowledgeTitle(val);
          setKnowledgeDirty(true);
        }}
        onChangeContent={(val) => {
          setKnowledgeContent(val);
          setKnowledgeDirty(true);
        }}
        onSaveDraft={handleSaveKnowledgeDraft}
        onPublish={handlePublishKnowledge}
        onRestoreDefault={handleRestoreDefaultKnowledge}
      />

      {/* 6. LIMITS & LOGGING */}
      <section className="df-card-surface p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
            6. Rate Limits, Quotas &amp; Privacy Logging
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Protect API spend with per-visitor and global daily ceilings. Visitor IPs are only ever hashed with SHA-256 and salt.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label
              htmlFor={`${uid}-rl10`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Per-Visitor / 10 min
            </label>
            <input
              id={`${uid}-rl10`}
              type="number"
              min={1}
              max={200}
              value={draftSettings.rate_limit_per_10min}
              onChange={(e) => updateSetting('rate_limit_per_10min', Number(e.target.value))}
              className={ADMIN_INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`${uid}-rlday`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Per-Visitor Daily Cap
            </label>
            <input
              id={`${uid}-rlday`}
              type="number"
              min={1}
              max={2000}
              value={draftSettings.daily_ip_cap}
              onChange={(e) => updateSetting('daily_ip_cap', Number(e.target.value))}
              className={ADMIN_INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`${uid}-rlglobal`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Global Daily Cap
            </label>
            <input
              id={`${uid}-rlglobal`}
              type="number"
              min={1}
              max={100000}
              value={draftSettings.global_daily_cap}
              onChange={(e) => updateSetting('global_daily_cap', Number(e.target.value))}
              className={ADMIN_INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label
              htmlFor={`${uid}-log-mode`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Conversation Logging
            </label>
            <select
              id={`${uid}-log-mode`}
              value={draftSettings.logging_mode}
              onChange={(e) => updateSetting('logging_mode', e.target.value as LoggingMode)}
              className={ADMIN_INPUT_CLASS}
            >
              <option value="off">Off (recommended default — no chat logs stored)</option>
              <option value="metadata">Metadata only (timestamp, provider, model, tokens — no text)</option>
              <option value="full">Full conversation logs (stores prompt &amp; answer up to retention)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`${uid}-log-days`}
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
            >
              Retention Days (1 – 365)
            </label>
            <input
              id={`${uid}-log-days`}
              type="number"
              min={1}
              max={365}
              disabled={draftSettings.logging_mode === 'off'}
              value={draftSettings.log_retention_days}
              onChange={(e) => updateSetting('log_retention_days', Number(e.target.value))}
              className={`${ADMIN_INPUT_CLASS} disabled:opacity-45`}
            />
          </div>
        </div>

        {draftSettings.logging_mode !== 'off' && (
          <InlineStatus variant="info" title="Privacy Notice">
            {draftSettings.logging_mode === 'full'
              ? `Full question and response text will be stored in Supabase (deny-all RLS) for ${draftSettings.log_retention_days} day(s) before automatic cleanup. Update your privacy notice if visitors share inquiries here.`
              : `Only non-text request metadata (timestamp, provider, model, status, latency, token counts) will be stored for ${draftSettings.log_retention_days} day(s).`}
          </InlineStatus>
        )}

        <div>
          <button
            type="button"
            onClick={() => void handleSaveSettings(false)}
            disabled={savingSettings}
            className="inline-flex min-h-[44px] items-center gap-2 df-gradient-accent px-5 text-xs font-bold uppercase tracking-[0.08em] text-[var(--near-black)] cursor-pointer disabled:opacity-50"
          >
            <Save aria-hidden="true" className="h-4 w-4" />
            <span>{savingSettings ? 'Saving...' : 'Save Limits & Logging'}</span>
          </button>
        </div>
      </section>

      {/* 7. USAGE */}
      <UsageSection
        rows={config.usageSummary}
        providers={config.providers}
        busy={refreshingUsage}
        onRefresh={handleRefreshUsage}
      />

      {/* 8. TRY IT */}
      <AdminPreviewChat
        accessToken={accessToken}
        settings={config.settings}
        providers={config.providers}
      />
    </div>
  );
}
