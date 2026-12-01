import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.49.1';
import type { ChatMessageInput } from './providers/types.ts';

export type AvailabilityMode = 'off' | 'admin_preview' | 'public';
export type LoggingMode = 'off' | 'metadata' | 'full';

export interface ChatSettingsRow {
  id: number;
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

export const ALLOWED_HANDOFF_PATHS = new Set<string>([
  '/contact',
  '/services',
  '/services/intelligence',
  '/services/performance-marketing',
  '/services/search-intelligence',
  '/services/growth-marketing',
  '/services/digital-transformation',
  '/studio',
  '/industries',
  '/hospitality',
  '/about',
]);

export function normalizeChatSettings(row: Record<string, unknown> | null): ChatSettingsRow {
  const modeRaw = row?.mode;
  const mode: AvailabilityMode =
    modeRaw === 'public' || modeRaw === 'admin_preview' || modeRaw === 'off' ? modeRaw : 'off';

  const loggingRaw = row?.logging_mode;
  const logging_mode: LoggingMode =
    loggingRaw === 'metadata' || loggingRaw === 'full' || loggingRaw === 'off'
      ? loggingRaw
      : 'off';

  const suggestedRaw = Array.isArray(row?.suggested_questions) ? row?.suggested_questions : [];
  const suggested_questions = suggestedRaw
    .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
    .map((q) => q.trim().slice(0, 120))
    .slice(0, 6);

  const handoffRaw = typeof row?.handoff_path === 'string' ? row.handoff_path.trim() : '/contact';
  const handoff_path = ALLOWED_HANDOFF_PATHS.has(handoffRaw) ? handoffRaw : '/contact';

  return {
    id: 1,
    mode,
    active_provider: typeof row?.active_provider === 'string' ? row.active_provider.trim() : '',
    active_model: typeof row?.active_model === 'string' ? row.active_model.trim() : '',
    fallback_provider:
      typeof row?.fallback_provider === 'string' && row.fallback_provider.trim()
        ? row.fallback_provider.trim()
        : null,
    fallback_model:
      typeof row?.fallback_model === 'string' && row.fallback_model.trim()
        ? row.fallback_model.trim()
        : null,
    temperature: clampNumber(row?.temperature, 0, 1.5, 0.3),
    max_output_tokens: Math.round(clampNumber(row?.max_output_tokens, 64, 4096, 500)),
    max_history_messages: Math.round(clampNumber(row?.max_history_messages, 2, 30, 12)),
    max_input_chars: Math.round(clampNumber(row?.max_input_chars, 100, 2000, 600)),
    assistant_name:
      typeof row?.assistant_name === 'string' && row.assistant_name.trim()
        ? row.assistant_name.trim().slice(0, 60)
        : 'Digital Field. Assistant',
    welcome_message:
      typeof row?.welcome_message === 'string' && row.welcome_message.trim()
        ? row.welcome_message.trim().slice(0, 400)
        : "Ask about Digital Field.'s Intelligence Framework, five practices, DF. Studio, or hospitality capabilities.",
    suggested_questions,
    disclaimer:
      typeof row?.disclaimer === 'string' && row.disclaimer.trim()
        ? row.disclaimer.trim().slice(0, 300)
        : "AI assistant. Answers are based on Digital Field.'s published information. For proposals and pricing, contact the team.",
    tone_notes:
      typeof row?.tone_notes === 'string' ? row.tone_notes.trim().slice(0, 500) : '',
    handoff_path,
    rate_limit_per_10min: Math.round(clampNumber(row?.rate_limit_per_10min, 1, 200, 20)),
    daily_ip_cap: Math.round(clampNumber(row?.daily_ip_cap, 1, 2000, 100)),
    global_daily_cap: Math.round(clampNumber(row?.global_daily_cap, 1, 100000, 2000)),
    logging_mode,
    log_retention_days: Math.round(clampNumber(row?.log_retention_days, 1, 365, 30)),
    updated_at: typeof row?.updated_at === 'string' ? row.updated_at : new Date().toISOString(),
    updated_by: typeof row?.updated_by === 'string' ? row.updated_by : null,
  };
}

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function extractClientIp(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;
  const xff = req.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}

export function validateChatMessages(
  rawBody: unknown,
  maxHistoryMessages: number,
  maxInputChars: number
): ChatMessageInput[] | string {
  if (!rawBody || typeof rawBody !== 'object') {
    return 'Request body must be a JSON object.';
  }
  const obj = rawBody as Record<string, unknown>;
  if (!Array.isArray(obj.messages)) {
    return 'Messages must be an array.';
  }
  if (obj.messages.length === 0 || obj.messages.length > maxHistoryMessages) {
    return `Conversation must include between 1 and ${maxHistoryMessages} messages.`;
  }

  const normalized: ChatMessageInput[] = [];
  for (let i = 0; i < obj.messages.length; i += 1) {
    const entry = obj.messages[i];
    if (!entry || typeof entry !== 'object') {
      return `Message at index ${i} is invalid.`;
    }
    const item = entry as Record<string, unknown>;
    if (item.role !== 'user' && item.role !== 'assistant') {
      return `Message at index ${i} has an unsupported role.`;
    }
    if (typeof item.content !== 'string') {
      return `Message at index ${i} content must be text.`;
    }
    const content = item.content.trim();
    if (content.length === 0 || content.length > maxInputChars) {
      return `Messages must be between 1 and ${maxInputChars} characters.`;
    }
    normalized.push({ role: item.role, content });
  }

  if (normalized[normalized.length - 1].role !== 'user') {
    return 'The latest message must come from the visitor.';
  }

  return normalized;
}

export async function enforceChatLimits(
  service: SupabaseClient,
  ipHash: string,
  settings: ChatSettingsRow
): Promise<{ ok: true } | { ok: false; retryAfterSec: number; message: string }> {
  const now = Date.now();
  const tenMinAgoIso = new Date(now - 10 * 60 * 1000).toISOString();
  const utcDay = new Date(now).toISOString().slice(0, 10);
  const startOfDayIso = `${utcDay}T00:00:00.000Z`;

  const [windowRes, dailyIpRes, globalRes] = await Promise.all([
    service
      .from('chat_rate_events')
      .select('id', { count: 'exact', head: true })
      .eq('ip_hash', ipHash)
      .gte('created_at', tenMinAgoIso),
    service
      .from('chat_rate_events')
      .select('id', { count: 'exact', head: true })
      .eq('ip_hash', ipHash)
      .gte('created_at', startOfDayIso),
    service
      .from('chat_usage_daily')
      .select('requests')
      .eq('day', utcDay),
  ]);

  if ((windowRes.count ?? 0) >= settings.rate_limit_per_10min) {
    return {
      ok: false,
      retryAfterSec: 60,
      message: 'Please wait a moment before sending another question.',
    };
  }

  if ((dailyIpRes.count ?? 0) >= settings.daily_ip_cap) {
    return {
      ok: false,
      retryAfterSec: 3600,
      message: 'Daily message limit reached. Please contact the team directly.',
    };
  }

  const totalToday = (globalRes.data ?? []).reduce(
    (sum, r) => sum + Number((r as { requests?: number }).requests ?? 0),
    0
  );
  if (totalToday >= settings.global_daily_cap) {
    return {
      ok: false,
      retryAfterSec: 3600,
      message: 'The assistant is busy right now. Please try again shortly or contact the team.',
    };
  }

  await service.from('chat_rate_events').insert({ ip_hash: ipHash });

  // Opportunistic periodic housekeeping (~5% of requests)
  if (Math.random() < 0.05) {
    void service.rpc('cleanup_chat_housekeeping', {
      p_retention_days: settings.log_retention_days,
    });
  }

  return { ok: true };
}
