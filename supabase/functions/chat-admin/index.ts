import { checkAdminActionRateLimit, verifyAdminRequest } from '../_shared/auth.ts';
import { jsonResponse, validateCorsOrigin } from '../_shared/cors.ts';
import {
  decryptApiKey,
  encryptApiKey,
  requireEncryptionSecret,
  validateExternalHttpsUrl,
} from '../_shared/crypto.ts';
import {
  DEFAULT_KNOWLEDGE_SEED,
  DEFAULT_KNOWLEDGE_TITLE,
} from '../_shared/knowledgeSeed.ts';
import {
  ALLOWED_HANDOFF_PATHS,
  clampNumber,
  normalizeChatSettings,
  validateChatMessages,
} from '../_shared/limits.ts';
import { CORE_SAFETY_RULES, composeSystemPrompt } from '../_shared/prompt.ts';
import {
  PROVIDER_REGISTRY,
  getProviderAdapter,
  getProviderRegistryItem,
  isCircuitBreakerCategory,
  isValidProviderId,
  normalizeThrownProviderError,
  resolveEffectiveBaseUrl,
} from '../_shared/providers/index.ts';
import { getServiceClient } from '../_shared/supabaseClient.ts';

const MAX_BODY_BYTES = 160 * 1024;
const ADMIN_UPSTREAM_TIMEOUT_MS = 22_000;

interface ProviderDbRow {
  provider_id: string;
  custom_label: string | null;
  enabled: boolean;
  model: string;
  base_url: string | null;
  key_iv: string | null;
  key_ciphertext: string | null;
  key_version: number;
  key_last4: string | null;
  status: 'unconfigured' | 'configured' | 'ok' | 'needs_attention';
  consecutive_auth_errors: number;
  last_test_at: string | null;
  last_test_ok: boolean | null;
  last_test_message: string | null;
  last_test_latency_ms: number | null;
  price_input_per_mtok: number | null;
  price_output_per_mtok: number | null;
  updated_at: string;
}

function toSafeProviderDto(
  registryItem: (typeof PROVIDER_REGISTRY)[number],
  row: ProviderDbRow | undefined
) {
  const hasKey = Boolean(row?.key_iv && row?.key_ciphertext);
  const status = row?.status ?? (hasKey ? 'configured' : 'unconfigured');

  return {
    providerId: registryItem.id,
    label: registryItem.label,
    customLabel: row?.custom_label ?? null,
    kind: registryItem.kind,
    docsUrl: registryItem.docsUrl,
    defaultBaseUrl: registryItem.defaultBaseUrl,
    verified: registryItem.verified,
    allowsBaseUrlEdit: registryItem.allowsBaseUrlEdit,
    requiresBaseUrl: registryItem.requiresBaseUrl,
    allowsCustomLabel: Boolean(registryItem.allowsCustomLabel),
    keyHint: registryItem.keyHint,
    supportsModelListing: registryItem.supportsModelListing,
    notes: registryItem.notes,
    enabled: Boolean(row?.enabled && hasKey),
    model: row?.model ?? '',
    baseUrl: row?.base_url ?? registryItem.defaultBaseUrl ?? '',
    hasKey,
    keyLast4: hasKey ? (row?.key_last4 ?? null) : null,
    keyVersion: row?.key_version ?? 1,
    status,
    consecutiveAuthErrors: row?.consecutive_auth_errors ?? 0,
    lastTestAt: row?.last_test_at ?? null,
    lastTestOk: row?.last_test_ok ?? null,
    lastTestMessage: row?.last_test_message ?? null,
    lastTestLatencyMs: row?.last_test_latency_ms ?? null,
    priceInputPerMtok: row?.price_input_per_mtok ?? null,
    priceOutputPerMtok: row?.price_output_per_mtok ?? null,
    updatedAt: row?.updated_at ?? null,
  };
}

async function fetchUsageSummary(service: ReturnType<typeof getServiceClient>) {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const { data } = await service
    .from('chat_usage_daily')
    .select('day, provider, model, requests, errors, input_tokens, output_tokens')
    .gte('day', since)
    .order('day', { ascending: false })
    .order('requests', { ascending: false });

  return (data ?? []).map((row) => ({
    day: String(row.day),
    provider: String(row.provider),
    model: String(row.model),
    requests: Number(row.requests ?? 0),
    errors: Number(row.errors ?? 0),
    inputTokens: Number(row.input_tokens ?? 0),
    outputTokens: Number(row.output_tokens ?? 0),
  }));
}

async function buildFullAdminConfig(service: ReturnType<typeof getServiceClient>) {
  const [settingsRes, providersRes, draftRes, publishedRes, usageRows] = await Promise.all([
    service.from('chat_settings').select('*').eq('id', 1).maybeSingle(),
    service
      .from('chat_provider_configs')
      .select(
        'provider_id, custom_label, enabled, model, base_url, key_iv, key_ciphertext, key_version, key_last4, status, consecutive_auth_errors, last_test_at, last_test_ok, last_test_message, last_test_latency_ms, price_input_per_mtok, price_output_per_mtok, updated_at'
      ),
    service
      .from('chat_knowledge')
      .select('id, status, title, content, version, updated_at, updated_by')
      .eq('status', 'draft')
      .order('version', { ascending: false })
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    service
      .from('chat_knowledge')
      .select('id, status, title, content, version, updated_at, updated_by')
      .eq('status', 'published')
      .order('version', { ascending: false })
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    fetchUsageSummary(service),
  ]);

  const settings = normalizeChatSettings(
    (settingsRes.data as Record<string, unknown> | null) ?? null
  );

  const rowMap = new Map<string, ProviderDbRow>();
  for (const row of (providersRes.data ?? []) as ProviderDbRow[]) {
    rowMap.set(row.provider_id, row);
  }

  const providers = PROVIDER_REGISTRY.map((item) => toSafeProviderDto(item, rowMap.get(item.id)));

  return {
    settings,
    coreSafetyRules: CORE_SAFETY_RULES,
    providers,
    knowledge: {
      draft: draftRes.data
        ? {
            id: String(draftRes.data.id),
            status: 'draft' as const,
            title: String(draftRes.data.title),
            content: String(draftRes.data.content),
            version: Number(draftRes.data.version ?? 1),
            updatedAt: String(draftRes.data.updated_at),
            updatedBy: draftRes.data.updated_by ? String(draftRes.data.updated_by) : null,
          }
        : null,
      published: publishedRes.data
        ? {
            id: String(publishedRes.data.id),
            status: 'published' as const,
            title: String(publishedRes.data.title),
            content: String(publishedRes.data.content),
            version: Number(publishedRes.data.version ?? 1),
            updatedAt: String(publishedRes.data.updated_at),
            updatedBy: publishedRes.data.updated_by ? String(publishedRes.data.updated_by) : null,
          }
        : null,
      defaultTitle: DEFAULT_KNOWLEDGE_TITLE,
      defaultContent: DEFAULT_KNOWLEDGE_SEED,
    },
    usageSummary: usageRows,
  };
}

function parseOptionalPrice(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0 || num > 10000) return null;
  return Number(num.toFixed(4));
}

Deno.serve(async (req: Request) => {
  const cors = validateCorsOrigin(req, 'POST, OPTIONS');
  if (!cors.ok) {
    return jsonResponse({ error: 'Origin not permitted.' }, 403);
  }

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors.headers });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, cors.headers);
  }

  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return jsonResponse({ error: auth.error }, auth.status, cors.headers);
  }

  try {
    requireEncryptionSecret();
  } catch (err) {
    return jsonResponse(
      {
        error:
          err instanceof Error
            ? err.message
            : 'CHAT_KEY_ENCRYPTION_SECRET is missing or shorter than 32 characters.',
      },
      500,
      cors.headers
    );
  }

  const contentLength = Number(req.headers.get('content-length') ?? '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Request payload is too large.' }, 413, cors.headers);
  }

  let body: Record<string, unknown>;
  try {
    const text = await req.text();
    if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
      return jsonResponse({ error: 'Request payload is too large.' }, 413, cors.headers);
    }
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') {
      return jsonResponse({ error: 'Body must be a JSON object.' }, 400, cors.headers);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400, cors.headers);
  }

  const action = typeof body.action === 'string' ? body.action.trim() : '';
  const service = getServiceClient();

  try {
    // 1. GET CONFIG
    if (action === 'get_config') {
      const config = await buildFullAdminConfig(service);
      return jsonResponse(config, 200, cors.headers);
    }

    // 2. SAVE SETTINGS
    if (action === 'save_settings') {
      const rawSettings = (body.settings ?? body) as Record<string, unknown>;
      const mode = rawSettings.mode;
      if (mode !== 'off' && mode !== 'admin_preview' && mode !== 'public') {
        return jsonResponse({ error: 'Invalid availability mode.' }, 400, cors.headers);
      }

      const activeProvider =
        typeof rawSettings.active_provider === 'string'
          ? rawSettings.active_provider.trim()
          : '';
      const activeModel =
        typeof rawSettings.active_model === 'string' ? rawSettings.active_model.trim() : '';
      const fallbackProvider =
        typeof rawSettings.fallback_provider === 'string' && rawSettings.fallback_provider.trim()
          ? rawSettings.fallback_provider.trim()
          : null;
      const fallbackModel =
        typeof rawSettings.fallback_model === 'string' && rawSettings.fallback_model.trim()
          ? rawSettings.fallback_model.trim()
          : null;

      if (activeProvider) {
        if (!isValidProviderId(activeProvider)) {
          return jsonResponse({ error: 'Unknown active provider.' }, 400, cors.headers);
        }
        const { data: activeRow } = await service
          .from('chat_provider_configs')
          .select('enabled, key_ciphertext, last_test_ok')
          .eq('provider_id', activeProvider)
          .maybeSingle();

        if (!activeRow || !activeRow.enabled || !activeRow.key_ciphertext) {
          return jsonResponse(
            { error: 'Active provider must be enabled and have a saved API key.' },
            400,
            cors.headers
          );
        }
        if (activeRow.last_test_ok !== true) {
          return jsonResponse(
            { error: 'Please run and pass "Test connection" for the active provider first.' },
            400,
            cors.headers
          );
        }
        if (!activeModel) {
          return jsonResponse(
            { error: 'Select or enter an active model for the active provider.' },
            400,
            cors.headers
          );
        }
      } else if (mode !== 'off') {
        return jsonResponse(
          { error: 'Select and test an active provider/model before enabling Admin Preview or Public mode.' },
          400,
          cors.headers
        );
      }

      if (fallbackProvider) {
        if (!isValidProviderId(fallbackProvider)) {
          return jsonResponse({ error: 'Unknown fallback provider.' }, 400, cors.headers);
        }
        const { data: fbRow } = await service
          .from('chat_provider_configs')
          .select('enabled, key_ciphertext, last_test_ok')
          .eq('provider_id', fallbackProvider)
          .maybeSingle();

        if (!fbRow || !fbRow.enabled || !fbRow.key_ciphertext || fbRow.last_test_ok !== true) {
          return jsonResponse(
            { error: 'Fallback provider must be enabled, keyed, and have passed connection testing.' },
            400,
            cors.headers
          );
        }
        if (!fallbackModel) {
          return jsonResponse(
            { error: 'Select or enter a model for the fallback provider.' },
            400,
            cors.headers
          );
        }
      }

      const handoffRaw =
        typeof rawSettings.handoff_path === 'string'
          ? rawSettings.handoff_path.trim()
          : '/contact';
      if (!ALLOWED_HANDOFF_PATHS.has(handoffRaw)) {
        return jsonResponse(
          { error: 'Hand-off path must match an allowed internal route.' },
          400,
          cors.headers
        );
      }

      const suggested = Array.isArray(rawSettings.suggested_questions)
        ? rawSettings.suggested_questions
            .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
            .map((q) => q.trim().slice(0, 120))
            .slice(0, 6)
        : [];

      const loggingRaw = rawSettings.logging_mode;
      if (loggingRaw !== 'off' && loggingRaw !== 'metadata' && loggingRaw !== 'full') {
        return jsonResponse({ error: 'Invalid logging mode.' }, 400, cors.headers);
      }

      const toneNotes =
        typeof rawSettings.tone_notes === 'string' ? rawSettings.tone_notes.trim() : '';
      if (toneNotes.length > 500) {
        return jsonResponse(
          { error: 'Tone notes must be 500 characters or fewer.' },
          400,
          cors.headers
        );
      }

      const updatePayload = {
        id: 1,
        mode,
        active_provider: activeProvider,
        active_model: activeModel.slice(0, 140),
        fallback_provider: fallbackProvider,
        fallback_model: fallbackModel ? fallbackModel.slice(0, 140) : null,
        temperature: Number(clampNumber(rawSettings.temperature, 0, 1.5, 0.3).toFixed(2)),
        max_output_tokens: Math.round(
          clampNumber(rawSettings.max_output_tokens, 64, 4096, 500)
        ),
        max_history_messages: Math.round(
          clampNumber(rawSettings.max_history_messages, 2, 30, 12)
        ),
        max_input_chars: Math.round(
          clampNumber(rawSettings.max_input_chars, 100, 2000, 600)
        ),
        assistant_name: (
          typeof rawSettings.assistant_name === 'string' && rawSettings.assistant_name.trim()
            ? rawSettings.assistant_name.trim()
            : 'Digital Field. Assistant'
        ).slice(0, 60),
        welcome_message: (
          typeof rawSettings.welcome_message === 'string' && rawSettings.welcome_message.trim()
            ? rawSettings.welcome_message.trim()
            : "Ask about Digital Field.'s Intelligence Framework, five practices, DF. Studio, or hospitality capabilities."
        ).slice(0, 400),
        suggested_questions: suggested,
        disclaimer: (
          typeof rawSettings.disclaimer === 'string' && rawSettings.disclaimer.trim()
            ? rawSettings.disclaimer.trim()
            : "AI assistant. Answers are based on Digital Field.'s published information. For proposals and pricing, contact the team."
        ).slice(0, 300),
        tone_notes: toneNotes,
        handoff_path: handoffRaw,
        rate_limit_per_10min: Math.round(
          clampNumber(rawSettings.rate_limit_per_10min, 1, 200, 20)
        ),
        daily_ip_cap: Math.round(clampNumber(rawSettings.daily_ip_cap, 1, 2000, 100)),
        global_daily_cap: Math.round(
          clampNumber(rawSettings.global_daily_cap, 1, 100000, 2000)
        ),
        logging_mode: loggingRaw,
        log_retention_days: Math.round(
          clampNumber(rawSettings.log_retention_days, 1, 365, 30)
        ),
        updated_at: new Date().toISOString(),
        updated_by: auth.email,
      };

      const { error } = await service
        .from('chat_settings')
        .upsert(updatePayload, { onConflict: 'id' });
      if (error) throw error;

      const config = await buildFullAdminConfig(service);
      return jsonResponse({ ok: true, ...config }, 200, cors.headers);
    }

    // 3. SAVE PROVIDER CONFIGURATION (WITHOUT KEY)
    if (action === 'save_provider') {
      const providerId = typeof body.providerId === 'string' ? body.providerId.trim() : '';
      const registryItem = getProviderRegistryItem(providerId);
      if (!registryItem) {
        return jsonResponse({ error: 'Invalid provider ID.' }, 400, cors.headers);
      }

      const { data: existingRow } = await service
        .from('chat_provider_configs')
        .select('*')
        .eq('provider_id', providerId)
        .maybeSingle();

      const enabled = Boolean(body.enabled);
      const model = typeof body.model === 'string' ? body.model.trim().slice(0, 140) : '';
      const customLabel = registryItem.allowsCustomLabel
        ? typeof body.customLabel === 'string' && body.customLabel.trim()
          ? body.customLabel.trim().slice(0, 60)
          : null
        : null;

      let baseUrlToStore: string | null = existingRow?.base_url ?? registryItem.defaultBaseUrl ?? null;
      if (registryItem.allowsBaseUrlEdit) {
        const rawBase = typeof body.baseUrl === 'string' ? body.baseUrl.trim() : '';
        if (rawBase) {
          const checked = validateExternalHttpsUrl(rawBase);
          if (!checked.ok) {
            return jsonResponse({ error: checked.error }, 400, cors.headers);
          }
          baseUrlToStore = checked.normalizedUrl;
        } else {
          baseUrlToStore = registryItem.defaultBaseUrl;
        }
      }

      const hasKey = Boolean(existingRow?.key_iv && existingRow?.key_ciphertext);
      if (enabled && !hasKey) {
        return jsonResponse(
          { error: 'Save an API key before enabling this provider.' },
          400,
          cors.headers
        );
      }
      if (enabled && registryItem.requiresBaseUrl && !baseUrlToStore) {
        return jsonResponse(
          { error: `A valid HTTPS base URL is required for ${registryItem.label}.` },
          400,
          cors.headers
        );
      }

      const priceIn = parseOptionalPrice(body.priceInputPerMtok);
      const priceOut = parseOptionalPrice(body.priceOutputPerMtok);

      const upsertPayload = {
        provider_id: providerId,
        custom_label: customLabel,
        enabled: hasKey ? enabled : false,
        model,
        base_url: baseUrlToStore,
        status: hasKey
          ? (existingRow?.status && existingRow.status !== 'unconfigured'
              ? existingRow.status
              : 'configured')
          : 'unconfigured',
        price_input_per_mtok: priceIn,
        price_output_per_mtok: priceOut,
        updated_at: new Date().toISOString(),
        updated_by: auth.email,
      };

      const { error } = await service
        .from('chat_provider_configs')
        .upsert(upsertPayload, { onConflict: 'provider_id' });
      if (error) throw error;

      const config = await buildFullAdminConfig(service);
      return jsonResponse({ ok: true, ...config }, 200, cors.headers);
    }

    // 4. SAVE PROVIDER KEY (ENCRYPTED AES-256-GCM; NEVER ECHOED OR LOGGED)
    if (action === 'save_provider_key') {
      const providerId = typeof body.providerId === 'string' ? body.providerId.trim() : '';
      const registryItem = getProviderRegistryItem(providerId);
      if (!registryItem) {
        return jsonResponse({ error: 'Invalid provider ID.' }, 400, cors.headers);
      }

      const apiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
      if (!apiKey || apiKey.length > 500) {
        return jsonResponse(
          { error: 'Provide a valid API key (1 to 500 characters).' },
          400,
          cors.headers
        );
      }

      let baseUrlToStore: string | null = registryItem.defaultBaseUrl;
      if (registryItem.allowsBaseUrlEdit && typeof body.baseUrl === 'string' && body.baseUrl.trim()) {
        const checked = validateExternalHttpsUrl(body.baseUrl);
        if (!checked.ok) {
          return jsonResponse({ error: checked.error }, 400, cors.headers);
        }
        baseUrlToStore = checked.normalizedUrl;
      }

      const encrypted = await encryptApiKey(apiKey);
      const { data: existingRow } = await service
        .from('chat_provider_configs')
        .select('model, base_url, custom_label')
        .eq('provider_id', providerId)
        .maybeSingle();

      const resolvedBaseUrl =
        registryItem.allowsBaseUrlEdit
          ? (typeof body.baseUrl === 'string' && body.baseUrl.trim()
              ? baseUrlToStore
              : existingRow?.base_url ?? registryItem.defaultBaseUrl)
          : registryItem.defaultBaseUrl;

      const { error } = await service.from('chat_provider_configs').upsert(
        {
          provider_id: providerId,
          enabled: true,
          model:
            typeof body.model === 'string' && body.model.trim()
              ? body.model.trim().slice(0, 140)
              : (existingRow?.model ?? ''),
          base_url: resolvedBaseUrl,
          custom_label: existingRow?.custom_label ?? null,
          key_iv: encrypted.iv,
          key_ciphertext: encrypted.ciphertext,
          key_version: encrypted.keyVersion,
          key_last4: encrypted.last4,
          status: 'configured',
          consecutive_auth_errors: 0,
          last_test_ok: null,
          last_test_at: null,
          last_test_message: null,
          last_test_latency_ms: null,
          updated_at: new Date().toISOString(),
          updated_by: auth.email,
        },
        { onConflict: 'provider_id' }
      );
      if (error) throw error;

      const config = await buildFullAdminConfig(service);
      return jsonResponse(
        {
          ok: true,
          providerId,
          status: 'configured',
          hasKey: true,
          keyLast4: encrypted.last4,
          ...config,
        },
        200,
        cors.headers
      );
    }

    // 5. DELETE PROVIDER KEY
    if (action === 'delete_provider_key') {
      const providerId = typeof body.providerId === 'string' ? body.providerId.trim() : '';
      if (!isValidProviderId(providerId)) {
        return jsonResponse({ error: 'Invalid provider ID.' }, 400, cors.headers);
      }

      const { error } = await service
        .from('chat_provider_configs')
        .update({
          enabled: false,
          key_iv: null,
          key_ciphertext: null,
          key_last4: null,
          status: 'unconfigured',
          consecutive_auth_errors: 0,
          last_test_ok: null,
          last_test_at: null,
          last_test_message: null,
          last_test_latency_ms: null,
          updated_at: new Date().toISOString(),
          updated_by: auth.email,
        })
        .eq('provider_id', providerId);
      if (error) throw error;

      const { data: settingsRow } = await service
        .from('chat_settings')
        .select('active_provider, fallback_provider')
        .eq('id', 1)
        .maybeSingle();

      if (settingsRow) {
        const patches: Record<string, unknown> = {};
        if (settingsRow.active_provider === providerId) {
          patches.active_provider = '';
          patches.active_model = '';
          patches.mode = 'off';
        }
        if (settingsRow.fallback_provider === providerId) {
          patches.fallback_provider = null;
          patches.fallback_model = null;
        }
        if (Object.keys(patches).length > 0) {
          patches.updated_at = new Date().toISOString();
          patches.updated_by = auth.email;
          await service.from('chat_settings').update(patches).eq('id', 1);
        }
      }

      const config = await buildFullAdminConfig(service);
      return jsonResponse({ ok: true, ...config }, 200, cors.headers);
    }

    // 6. TEST CONNECTION (RATE LIMITED)
    if (action === 'test_connection') {
      const allowed = await checkAdminActionRateLimit(auth.userId, 'test_connection', 10);
      if (!allowed) {
        return jsonResponse(
          { error: 'Too many connection tests. Wait 60 seconds and try again.' },
          429,
          cors.headers
        );
      }

      const providerId = typeof body.providerId === 'string' ? body.providerId.trim() : '';
      const registryItem = getProviderRegistryItem(providerId);
      if (!registryItem) {
        return jsonResponse({ error: 'Invalid provider ID.' }, 400, cors.headers);
      }

      const { data: row } = await service
        .from('chat_provider_configs')
        .select('*')
        .eq('provider_id', providerId)
        .maybeSingle();

      const typedRow = row as ProviderDbRow | null;
      if (!typedRow?.key_iv || !typedRow?.key_ciphertext) {
        return jsonResponse(
          { error: 'Save an API key before testing this connection.' },
          400,
          cors.headers
        );
      }

      const apiKey = await decryptApiKey(
        typedRow.key_iv,
        typedRow.key_ciphertext,
        typedRow.key_version || 1
      );
      const effectiveBase = resolveEffectiveBaseUrl(
        providerId,
        typeof body.baseUrl === 'string' && body.baseUrl.trim()
          ? body.baseUrl.trim()
          : typedRow.base_url
      );

      if (registryItem.requiresBaseUrl && !effectiveBase) {
        return jsonResponse(
          { error: `Enter and save a valid HTTPS base URL for ${registryItem.label} first.` },
          400,
          cors.headers
        );
      }

      const targetModel =
        typeof body.model === 'string' && body.model.trim()
          ? body.model.trim()
          : typedRow.model;

      const adapter = getProviderAdapter(providerId, typedRow.custom_label);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), ADMIN_UPSTREAM_TIMEOUT_MS);

      let result;
      try {
        result = await adapter.testConnection(
          { apiKey, baseUrl: effectiveBase, model: targetModel },
          controller.signal
        );
      } finally {
        clearTimeout(timer);
      }

      const nextStatus = result.ok
        ? 'ok'
        : result.errorCategory && isCircuitBreakerCategory(result.errorCategory)
          ? 'needs_attention'
          : 'configured';

      await service
        .from('chat_provider_configs')
        .update({
          status: nextStatus,
          consecutive_auth_errors: result.ok ? 0 : typedRow.consecutive_auth_errors,
          model: typedRow.model || result.model,
          last_test_at: new Date().toISOString(),
          last_test_ok: result.ok,
          last_test_message: result.message.slice(0, 260),
          last_test_latency_ms: result.latencyMs,
          updated_at: new Date().toISOString(),
          updated_by: auth.email,
        })
        .eq('provider_id', providerId);

      const config = await buildFullAdminConfig(service);
      return jsonResponse({ result, ...config }, 200, cors.headers);
    }

    // 7. LIST MODELS
    if (action === 'list_models') {
      const allowed = await checkAdminActionRateLimit(auth.userId, 'list_models', 20);
      if (!allowed) {
        return jsonResponse(
          { error: 'Too many model refresh requests. Wait a moment and retry.' },
          429,
          cors.headers
        );
      }

      const providerId = typeof body.providerId === 'string' ? body.providerId.trim() : '';
      const registryItem = getProviderRegistryItem(providerId);
      if (!registryItem) {
        return jsonResponse({ error: 'Invalid provider ID.' }, 400, cors.headers);
      }

      const { data: row } = await service
        .from('chat_provider_configs')
        .select('*')
        .eq('provider_id', providerId)
        .maybeSingle();

      const typedRow = row as ProviderDbRow | null;
      if (!typedRow?.key_iv || !typedRow?.key_ciphertext) {
        return jsonResponse(
          { error: 'Save an API key before fetching available models.' },
          400,
          cors.headers
        );
      }

      const apiKey = await decryptApiKey(
        typedRow.key_iv,
        typedRow.key_ciphertext,
        typedRow.key_version || 1
      );
      const effectiveBase = resolveEffectiveBaseUrl(
        providerId,
        typeof body.baseUrl === 'string' && body.baseUrl.trim()
          ? body.baseUrl.trim()
          : typedRow.base_url
      );

      if (registryItem.requiresBaseUrl && !effectiveBase) {
        return jsonResponse(
          { error: `Enter a valid HTTPS base URL for ${registryItem.label} first.` },
          400,
          cors.headers
        );
      }

      const adapter = getProviderAdapter(providerId, typedRow.custom_label);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), ADMIN_UPSTREAM_TIMEOUT_MS);

      try {
        const models = await adapter.listModels(
          { apiKey, baseUrl: effectiveBase },
          controller.signal
        );
        const savedModel = typedRow.model.trim();
        const savedModelInList = savedModel
          ? models.some((m) => m.id === savedModel)
          : true;

        return jsonResponse(
          { ok: true, providerId, models, savedModelInList },
          200,
          cors.headers
        );
      } catch (err) {
        const normalized = normalizeThrownProviderError(err, registryItem.label);
        return jsonResponse(
          {
            error: normalized.adminMessage,
            errorCategory: normalized.category,
          },
          502,
          cors.headers
        );
      } finally {
        clearTimeout(timer);
      }
    }

    // 8. SAVE KNOWLEDGE DRAFT
    if (action === 'save_knowledge_draft') {
      const title =
        typeof body.title === 'string' && body.title.trim()
          ? body.title.trim().slice(0, 160)
          : DEFAULT_KNOWLEDGE_TITLE;
      const content = typeof body.content === 'string' ? body.content.trim() : '';
      if (!content || content.length > 100_000) {
        return jsonResponse(
          { error: 'Knowledge content must be between 1 and 100,000 characters.' },
          400,
          cors.headers
        );
      }

      const { data: existingDraft } = await service
        .from('chat_knowledge')
        .select('id, version')
        .eq('status', 'draft')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingDraft?.id) {
        const { error } = await service
          .from('chat_knowledge')
          .update({
            title,
            content,
            updated_at: new Date().toISOString(),
            updated_by: auth.email,
          })
          .eq('id', existingDraft.id);
        if (error) throw error;
      } else {
        const { data: pubRow } = await service
          .from('chat_knowledge')
          .select('version')
          .eq('status', 'published')
          .order('version', { ascending: false })
          .limit(1)
          .maybeSingle();
        const nextVersion = Number(pubRow?.version ?? 0) + 1;
        const { error } = await service.from('chat_knowledge').insert({
          status: 'draft',
          title,
          content,
          version: nextVersion,
          updated_by: auth.email,
        });
        if (error) throw error;
      }

      const config = await buildFullAdminConfig(service);
      return jsonResponse({ ok: true, ...config }, 200, cors.headers);
    }

    // 9. PUBLISH KNOWLEDGE
    if (action === 'publish_knowledge') {
      const providedContent =
        typeof body.content === 'string' && body.content.trim()
          ? body.content.trim()
          : null;
      const providedTitle =
        typeof body.title === 'string' && body.title.trim()
          ? body.title.trim().slice(0, 160)
          : null;

      if (providedContent && providedContent.length > 100_000) {
        return jsonResponse(
          { error: 'Knowledge content must be 100,000 characters or fewer.' },
          400,
          cors.headers
        );
      }

      const [draftRes, pubRes] = await Promise.all([
        service
          .from('chat_knowledge')
          .select('id, title, content')
          .eq('status', 'draft')
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        service
          .from('chat_knowledge')
          .select('version')
          .eq('status', 'published')
          .order('version', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      const finalContent =
        providedContent ||
        (typeof draftRes.data?.content === 'string' ? draftRes.data.content : '') ||
        DEFAULT_KNOWLEDGE_SEED;
      const finalTitle =
        providedTitle ||
        (typeof draftRes.data?.title === 'string' ? draftRes.data.title : '') ||
        DEFAULT_KNOWLEDGE_TITLE;
      const nextVersion = Number(pubRes.data?.version ?? 0) + 1;

      const { error: insertErr } = await service.from('chat_knowledge').insert({
        status: 'published',
        title: finalTitle,
        content: finalContent,
        version: nextVersion,
        updated_by: auth.email,
      });
      if (insertErr) throw insertErr;

      // Clear draft rows once published so Draft/Published badge stays clean
      await service.from('chat_knowledge').delete().eq('status', 'draft');

      const config = await buildFullAdminConfig(service);
      return jsonResponse({ ok: true, ...config }, 200, cors.headers);
    }

    // 10. RESTORE DEFAULT KNOWLEDGE (INTO DRAFT)
    if (action === 'restore_default_knowledge') {
      const [draftRes, pubRes] = await Promise.all([
        service
          .from('chat_knowledge')
          .select('id')
          .eq('status', 'draft')
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        service
          .from('chat_knowledge')
          .select('version')
          .eq('status', 'published')
          .order('version', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      if (draftRes.data?.id) {
        const { error } = await service
          .from('chat_knowledge')
          .update({
            title: DEFAULT_KNOWLEDGE_TITLE,
            content: DEFAULT_KNOWLEDGE_SEED,
            updated_at: new Date().toISOString(),
            updated_by: auth.email,
          })
          .eq('id', draftRes.data.id);
        if (error) throw error;
      } else {
        const nextVersion = Number(pubRes.data?.version ?? 0) + 1;
        const { error } = await service.from('chat_knowledge').insert({
          status: 'draft',
          title: DEFAULT_KNOWLEDGE_TITLE,
          content: DEFAULT_KNOWLEDGE_SEED,
          version: nextVersion,
          updated_by: auth.email,
        });
        if (error) throw error;
      }

      const config = await buildFullAdminConfig(service);
      return jsonResponse({ ok: true, ...config }, 200, cors.headers);
    }

    // 11. USAGE SUMMARY (30 DAYS)
    if (action === 'usage_summary') {
      const usageSummary = await fetchUsageSummary(service);
      return jsonResponse({ ok: true, usageSummary }, 200, cors.headers);
    }

    // 12. ADMIN PREVIEW CHAT (STREAMING SSE)
    if (action === 'preview_chat') {
      const allowed = await checkAdminActionRateLimit(auth.userId, 'preview_chat', 20);
      if (!allowed) {
        return jsonResponse(
          { error: 'Too many preview requests. Wait a moment and try again.' },
          429,
          cors.headers
        );
      }

      const config = await buildFullAdminConfig(service);
      const settings = config.settings;

      const requestedProvider =
        typeof body.providerId === 'string' && body.providerId.trim()
          ? body.providerId.trim()
          : settings.active_provider;
      const requestedModel =
        typeof body.model === 'string' && body.model.trim()
          ? body.model.trim()
          : settings.active_model;

      if (!requestedProvider || !requestedModel) {
        return jsonResponse(
          { error: 'Choose a provider and model before running the admin test chat.' },
          400,
          cors.headers
        );
      }

      const validatedMessages = validateChatMessages(
        body,
        settings.max_history_messages,
        settings.max_input_chars
      );
      if (typeof validatedMessages === 'string') {
        return jsonResponse({ error: validatedMessages }, 400, cors.headers);
      }

      const { data: row } = await service
        .from('chat_provider_configs')
        .select('*')
        .eq('provider_id', requestedProvider)
        .maybeSingle();

      const typedRow = row as ProviderDbRow | null;
      if (!typedRow?.key_iv || !typedRow?.key_ciphertext) {
        return jsonResponse(
          { error: 'Save an API key for the selected provider first.' },
          400,
          cors.headers
        );
      }

      const apiKey = await decryptApiKey(
        typedRow.key_iv,
        typedRow.key_ciphertext,
        typedRow.key_version || 1
      );
      const effectiveBase = resolveEffectiveBaseUrl(requestedProvider, typedRow.base_url);
      const adapter = getProviderAdapter(requestedProvider, typedRow.custom_label);
      const registryItem = getProviderRegistryItem(requestedProvider);
      const providerLabel = typedRow.custom_label || registryItem?.label || requestedProvider;

      // Admin preview uses draft knowledge if present, otherwise published, otherwise seed
      const previewKnowledge =
        config.knowledge.draft?.content ||
        config.knowledge.published?.content ||
        DEFAULT_KNOWLEDGE_SEED;

      const systemPrompt = composeSystemPrompt({
        toneNotes: settings.tone_notes,
        knowledgeText: previewKnowledge,
        handoffPath: settings.handoff_path,
      });

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), ADMIN_UPSTREAM_TIMEOUT_MS);
      const encoder = new TextEncoder();

      const stream = new ReadableStream<Uint8Array>({
        async start(streamCtrl) {
          streamCtrl.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                meta: {
                  providerId: requestedProvider,
                  providerLabel,
                  model: requestedModel,
                },
              })}\n\n`
            )
          );

          try {
            for await (const ev of adapter.streamChat({
              apiKey,
              baseUrl: effectiveBase,
              system: systemPrompt,
              messages: validatedMessages,
              model: requestedModel,
              temperature: settings.temperature,
              maxTokens: settings.max_output_tokens,
              signal: controller.signal,
            })) {
              if (ev.type === 'delta' && ev.text) {
                streamCtrl.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ delta: ev.text })}\n\n`)
                );
              }
            }
            streamCtrl.enqueue(encoder.encode('event: done\ndata: {"done":true}\n\n'));
            streamCtrl.close();
          } catch (err) {
            const normalized = normalizeThrownProviderError(err, providerLabel);
            streamCtrl.enqueue(
              encoder.encode(`data: ${JSON.stringify({ error: normalized.adminMessage })}\n\n`)
            );
            streamCtrl.close();
          } finally {
            clearTimeout(timer);
          }
        },
        cancel() {
          clearTimeout(timer);
          controller.abort();
        },
      });

      return new Response(stream, {
        status: 200,
        headers: {
          ...cors.headers,
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
        },
      });
    }

    return jsonResponse({ error: `Unsupported action "${action}".` }, 400, cors.headers);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to complete administrator request.';
    return jsonResponse({ error: message }, 500, cors.headers);
  }
});
