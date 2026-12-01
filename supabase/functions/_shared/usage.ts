import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.49.1';
import type { LoggingMode } from './limits.ts';
import { isCircuitBreakerCategory } from './providers/registry.ts';
import type { NormalizedErrorCategory } from './providers/types.ts';

export async function recordChatUsage(params: {
  service: SupabaseClient;
  provider: string;
  model: string;
  ok: boolean;
  inputTokens?: number;
  outputTokens?: number;
}): Promise<void> {
  const day = new Date().toISOString().slice(0, 10);
  try {
    await params.service.rpc('increment_chat_usage_daily', {
      p_day: day,
      p_provider: params.provider,
      p_model: params.model,
      p_requests: 1,
      p_errors: params.ok ? 0 : 1,
      p_input_tokens: Math.max(0, Math.round(params.inputTokens ?? 0)),
      p_output_tokens: Math.max(0, Math.round(params.outputTokens ?? 0)),
    });
  } catch {
    // Non-blocking: counters never crash chat delivery
  }
}

export async function writeOptionalChatLog(params: {
  service: SupabaseClient;
  loggingMode: LoggingMode;
  provider: string;
  model: string;
  status: string;
  latencyMs: number;
  inputTokens?: number;
  outputTokens?: number;
  ipHash?: string;
  question?: string;
  answer?: string;
}): Promise<void> {
  if (params.loggingMode === 'off') return;

  try {
    const row: Record<string, unknown> = {
      provider: params.provider,
      model: params.model,
      status: params.status,
      latency_ms: Math.max(0, Math.round(params.latencyMs)),
      input_tokens:
        typeof params.inputTokens === 'number' ? Math.max(0, Math.round(params.inputTokens)) : null,
      output_tokens:
        typeof params.outputTokens === 'number' ? Math.max(0, Math.round(params.outputTokens)) : null,
      ip_hash: null,
      question: null,
      answer: null,
    };

    if (params.loggingMode === 'full') {
      row.ip_hash = params.ipHash ?? null;
      row.question = (params.question ?? '').slice(0, 1000) || null;
      row.answer = (params.answer ?? '').slice(0, 4000) || null;
    }

    await params.service.from('chat_logs').insert(row);
  } catch {
    // Non-blocking: logging errors never break chat replies
  }
}

export async function recordProviderSuccess(
  service: SupabaseClient,
  providerId: string
): Promise<void> {
  try {
    await service
      .from('chat_provider_configs')
      .update({
        consecutive_auth_errors: 0,
        status: 'ok',
        updated_at: new Date().toISOString(),
      })
      .eq('provider_id', providerId);
  } catch {
    // ignore non-critical counter errors
  }
}

export async function recordProviderFailure(params: {
  service: SupabaseClient;
  providerId: string;
  category: NormalizedErrorCategory;
  adminMessage: string;
}): Promise<void> {
  if (!isCircuitBreakerCategory(params.category)) {
    return;
  }

  try {
    const { data } = await params.service
      .from('chat_provider_configs')
      .select('consecutive_auth_errors')
      .eq('provider_id', params.providerId)
      .maybeSingle();

    const currentCount = Number(
      (data as { consecutive_auth_errors?: number } | null)?.consecutive_auth_errors ?? 0
    );
    const nextCount = currentCount + 1;
    const tripped = nextCount >= 3;

    await params.service
      .from('chat_provider_configs')
      .update({
        consecutive_auth_errors: nextCount,
        ...(tripped
          ? {
              status: 'needs_attention',
              last_test_ok: false,
              last_test_message: `Circuit breaker tripped after ${nextCount} consecutive auth/billing errors: ${params.adminMessage.slice(0, 220)}`,
              last_test_at: new Date().toISOString(),
            }
          : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('provider_id', params.providerId);
  } catch {
    // ignore counter update errors
  }
}
