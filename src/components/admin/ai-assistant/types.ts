import { getSupabaseAnonKey, getSupabaseFunctionUrl } from '../../../lib/supabase';

export type AvailabilityMode = 'off' | 'admin_preview' | 'public';
export type LoggingMode = 'off' | 'metadata' | 'full';
export type ProviderStatus = 'unconfigured' | 'configured' | 'ok' | 'needs_attention';

export interface ChatSettingsDto {
  mode: AvailabilityMode;
  active_provider: string;
  active_model: string;
  fallback_provider: string | null;
  fallback_model: string | null;
  temperature: number;
  max_output_tokens: number;
  max_history_messages: number;
  max_input_chars: number;
  assistant_name: string;
  welcome_message: string;
  suggested_questions: string[];
  disclaimer: string;
  tone_notes: string;
  handoff_path: string;
  rate_limit_per_10min: number;
  daily_ip_cap: number;
  global_daily_cap: number;
  logging_mode: LoggingMode;
  log_retention_days: number;
  updated_at: string;
  updated_by: string | null;
}

export interface ProviderDto {
  providerId: string;
  label: string;
  customLabel: string | null;
  kind: 'native' | 'openai_compatible';
  docsUrl: string;
  defaultBaseUrl: string | null;
  verified: boolean;
  allowsBaseUrlEdit: boolean;
  requiresBaseUrl: boolean;
  allowsCustomLabel: boolean;
  keyHint: string;
  supportsModelListing: boolean;
  notes: string;
  enabled: boolean;
  model: string;
  baseUrl: string;
  hasKey: boolean;
  keyLast4: string | null;
  keyVersion: number;
  status: ProviderStatus;
  consecutiveAuthErrors: number;
  lastTestAt: string | null;
  lastTestOk: boolean | null;
  lastTestMessage: string | null;
  lastTestLatencyMs: number | null;
  priceInputPerMtok: number | null;
  priceOutputPerMtok: number | null;
  updatedAt: string | null;
}

export interface KnowledgeRecordDto {
  id: string;
  status: 'draft' | 'published';
  title: string;
  content: string;
  version: number;
  updatedAt: string;
  updatedBy: string | null;
}

export interface KnowledgeBundleDto {
  draft: KnowledgeRecordDto | null;
  published: KnowledgeRecordDto | null;
  defaultTitle: string;
  defaultContent: string;
}

export interface UsageRowDto {
  day: string;
  provider: string;
  model: string;
  requests: number;
  errors: number;
  inputTokens: number;
  outputTokens: number;
}

export interface ProviderModelOption {
  id: string;
  displayName: string;
}

export interface ProviderTestResultDto {
  ok: boolean;
  latencyMs: number;
  model: string;
  errorCategory?: string;
  message: string;
}

export interface AdminChatConfigResponse {
  settings: ChatSettingsDto;
  coreSafetyRules: string;
  providers: ProviderDto[];
  knowledge: KnowledgeBundleDto;
  usageSummary: UsageRowDto[];
}

export const ADMIN_INPUT_CLASS =
  'w-full min-h-[44px] border border-[var(--border-strong)] bg-[var(--input-bg)] px-3.5 py-2.5 text-sm text-[var(--input-text)] placeholder:text-[var(--text-subtle)] df-input-focus focus-visible:outline-2 focus-visible:outline-[var(--electric-blue)] focus-visible:outline-offset-2';

export const HANDOFF_PATH_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '/contact', label: '/contact (Contact & Inquiries)' },
  { value: '/services', label: '/services (Consultancy Practices)' },
  { value: '/services/intelligence', label: '/services/intelligence (Intelligence)' },
  { value: '/services/performance-marketing', label: '/services/performance-marketing' },
  { value: '/services/search-intelligence', label: '/services/search-intelligence' },
  { value: '/services/growth-marketing', label: '/services/growth-marketing' },
  { value: '/services/digital-transformation', label: '/services/digital-transformation' },
  { value: '/studio', label: '/studio (DF. Studio)' },
  { value: '/industries', label: '/industries (Industries)' },
  { value: '/hospitality', label: '/hospitality (Hospitality)' },
  { value: '/about', label: '/about (About DF.)' },
];

export class ChatAdminApiError extends Error {
  readonly status: number;
  readonly isNotDeployed: boolean;

  constructor(message: string, status: number, isNotDeployed = false) {
    super(message);
    this.name = 'ChatAdminApiError';
    this.status = status;
    this.isNotDeployed = isNotDeployed;
  }
}

export async function callChatAdmin<T = AdminChatConfigResponse>(
  accessToken: string,
  payload: Record<string, unknown>
): Promise<T> {
  const endpoint = getSupabaseFunctionUrl('chat-admin');
  const anonKey = getSupabaseAnonKey();
  if (!endpoint || !anonKey) {
    throw new ChatAdminApiError('Supabase environment variables are missing.', 0, true);
  }

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ChatAdminApiError(
      'Unable to reach the chat-admin Edge Function. Confirm it is deployed and ALLOWED_ORIGINS includes this site origin.',
      0,
      true
    );
  }

  if (res.status === 404) {
    throw new ChatAdminApiError(
      'The chat-admin Edge Function was not found (404). Deploy both chat and chat-admin Edge Functions in Supabase.',
      404,
      true
    );
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    throw new ChatAdminApiError(
      `Unexpected response from chat-admin (HTTP ${res.status}).`,
      res.status
    );
  }

  if (!res.ok) {
    const errText =
      typeof data.error === 'string' && data.error
        ? data.error
        : `Request failed with HTTP ${res.status}.`;
    const isSetupMissing =
      errText.includes('CHAT_KEY_ENCRYPTION_SECRET') ||
      errText.includes('does not exist') ||
      res.status === 502;
    throw new ChatAdminApiError(errText, res.status, isSetupMissing);
  }

  return data as unknown as T;
}

export async function streamAdminPreviewChat(params: {
  accessToken: string;
  providerId: string;
  model: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  signal: AbortSignal;
  onMeta: (meta: { providerId: string; providerLabel: string; model: string }) => void;
  onDelta: (delta: string) => void;
}): Promise<void> {
  const endpoint = getSupabaseFunctionUrl('chat-admin');
  const anonKey = getSupabaseAnonKey();
  if (!endpoint || !anonKey) {
    throw new Error('Supabase configuration is missing.');
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    signal: params.signal,
    headers: {
      'Content-Type': 'application/json',
      apikey: anonKey,
      Authorization: `Bearer ${params.accessToken}`,
    },
    body: JSON.stringify({
      action: 'preview_chat',
      providerId: params.providerId,
      model: params.model,
      messages: params.messages,
    }),
  });

  if (!res.ok || !res.body) {
    let errMsg = `Preview request failed (HTTP ${res.status}).`;
    try {
      const payload = (await res.json()) as { error?: string };
      if (payload.error) errMsg = payload.error;
    } catch {
      // keep default
    }
    throw new Error(errMsg);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const jsonPart = line.slice(5).trim();
        if (!jsonPart || jsonPart === '[DONE]') continue;

        const parsed = JSON.parse(jsonPart) as {
          meta?: { providerId: string; providerLabel: string; model: string };
          delta?: string;
          done?: boolean;
          error?: string;
        };
        if (parsed.error) throw new Error(parsed.error);
        if (parsed.meta) params.onMeta(parsed.meta);
        if (parsed.delta) params.onDelta(parsed.delta);
      }
    }
  } finally {
    reader.releaseLock();
  }
}
