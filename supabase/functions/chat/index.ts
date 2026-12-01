import { isOptionalAdminRequest } from '../_shared/auth.ts';
import { jsonResponse, validateCorsOrigin } from '../_shared/cors.ts';
import { decryptApiKey, hashIdentifier, requireEncryptionSecret } from '../_shared/crypto.ts';
import { DEFAULT_KNOWLEDGE_SEED } from '../_shared/knowledgeSeed.ts';
import {
  enforceChatLimits,
  extractClientIp,
  normalizeChatSettings,
  validateChatMessages,
} from '../_shared/limits.ts';
import { composeSystemPrompt } from '../_shared/prompt.ts';
import {
  getProviderAdapter,
  normalizeThrownProviderError,
  resolveEffectiveBaseUrl,
  shouldTriggerFallback,
  type ProviderCallError,
  type StreamEvent,
} from '../_shared/providers/index.ts';
import { getServiceClient } from '../_shared/supabaseClient.ts';
import {
  recordChatUsage,
  recordProviderFailure,
  recordProviderSuccess,
  writeOptionalChatLog,
} from '../_shared/usage.ts';

const MAX_BODY_BYTES = 32 * 1024;
const UPSTREAM_TIMEOUT_MS = 28_000;
const VISITOR_UNAVAILABLE_MSG =
  'The assistant is temporarily unavailable. Please contact the team directly.';

interface ProviderRow {
  provider_id: string;
  custom_label: string | null;
  enabled: boolean;
  model: string;
  base_url: string | null;
  key_iv: string | null;
  key_ciphertext: string | null;
  key_version: number;
  status: string;
}

async function loadSettingsAndKnowledge() {
  const service = getServiceClient();
  const [settingsRes, knowledgeRes] = await Promise.all([
    service.from('chat_settings').select('*').eq('id', 1).maybeSingle(),
    service
      .from('chat_knowledge')
      .select('content')
      .eq('status', 'published')
      .order('version', { ascending: false })
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const settings = normalizeChatSettings(
    (settingsRes.data as Record<string, unknown> | null) ?? null
  );
  const knowledgeText =
    typeof (knowledgeRes.data as { content?: string } | null)?.content === 'string' &&
    (knowledgeRes.data as { content: string }).content.trim().length > 0
      ? (knowledgeRes.data as { content: string }).content
      : DEFAULT_KNOWLEDGE_SEED;

  return { service, settings, knowledgeText };
}

async function handleGetConfig(
  req: Request,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    const { settings } = await loadSettingsAndKnowledge();

    let visible = false;
    if (settings.mode === 'public') {
      visible = true;
    } else if (settings.mode === 'admin_preview') {
      visible = await isOptionalAdminRequest(req);
    }

    const cacheControl =
      settings.mode === 'public' ? 'public, max-age=60' : 'no-store';

    if (!visible) {
      return jsonResponse(
        {
          visible: false,
          mode: settings.mode,
          handoffPath: settings.handoff_path,
        },
        200,
        {
          ...corsHeaders,
          'Cache-Control': cacheControl,
        }
      );
    }

    return jsonResponse(
      {
        visible: true,
        mode: settings.mode,
        assistantName: settings.assistant_name,
        welcomeMessage: settings.welcome_message,
        suggestedQuestions: settings.suggested_questions,
        disclaimer: settings.disclaimer,
        handoffPath: settings.handoff_path,
        maxInputChars: settings.max_input_chars,
        maxHistoryMessages: settings.max_history_messages,
      },
      200,
      {
        ...corsHeaders,
        'Cache-Control': cacheControl,
      }
    );
  } catch {
    return jsonResponse(
      {
        visible: false,
        mode: 'off',
        handoffPath: '/contact',
      },
      200,
      {
        ...corsHeaders,
        'Cache-Control': 'no-store',
      }
    );
  }
}

async function attemptProviderStream(params: {
  candidate: ProviderRow;
  targetModel: string;
  systemPrompt: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  temperature: number;
  maxTokens: number;
  signal: AbortSignal;
}) {
  const apiKey = await decryptApiKey(
    params.candidate.key_iv ?? '',
    params.candidate.key_ciphertext ?? '',
    params.candidate.key_version || 1
  );
  const effectiveBase = resolveEffectiveBaseUrl(
    params.candidate.provider_id,
    params.candidate.base_url
  );
  const adapter = getProviderAdapter(
    params.candidate.provider_id,
    params.candidate.custom_label
  );

  const iterable = adapter.streamChat({
    apiKey,
    baseUrl: effectiveBase,
    system: params.systemPrompt,
    messages: params.messages,
    model: params.targetModel,
    temperature: params.temperature,
    maxTokens: params.maxTokens,
    signal: params.signal,
  });

  const iterator = iterable[Symbol.asyncIterator]();
  const firstResult = await iterator.next();
  return { iterator, firstResult };
}

Deno.serve(async (req: Request) => {
  const cors = validateCorsOrigin(req, 'GET, POST, OPTIONS');
  if (!cors.ok) {
    return jsonResponse({ error: 'Origin not permitted.' }, 403);
  }

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors.headers });
  }

  const url = new URL(req.url);
  if (req.method === 'GET' && url.searchParams.get('action') === 'config') {
    return handleGetConfig(req, cors.headers);
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, cors.headers);
  }

  try {
    requireEncryptionSecret();
  } catch {
    return jsonResponse({ error: VISITOR_UNAVAILABLE_MSG }, 503, cors.headers);
  }

  const contentLength = Number(req.headers.get('content-length') ?? '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Request is too large.' }, 413, cors.headers);
  }

  let rawText = '';
  try {
    rawText = await req.text();
  } catch {
    return jsonResponse({ error: 'Unable to read request body.' }, 400, cors.headers);
  }

  if (new TextEncoder().encode(rawText).length > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Request is too large.' }, 413, cors.headers);
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawText);
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400, cors.headers);
  }

  let loaded;
  try {
    loaded = await loadSettingsAndKnowledge();
  } catch {
    return jsonResponse({ error: VISITOR_UNAVAILABLE_MSG }, 503, cors.headers);
  }

  const { service, settings, knowledgeText } = loaded;

  if (settings.mode === 'off') {
    return jsonResponse(
      { error: 'The assistant is currently turned off. Please contact the team directly.' },
      403,
      cors.headers
    );
  }

  if (settings.mode === 'admin_preview') {
    const isAdmin = await isOptionalAdminRequest(req);
    if (!isAdmin) {
      return jsonResponse(
        { error: 'The assistant is currently in private preview mode.' },
        403,
        cors.headers
      );
    }
  }

  const validatedMessages = validateChatMessages(
    parsedBody,
    settings.max_history_messages,
    settings.max_input_chars
  );
  if (typeof validatedMessages === 'string') {
    return jsonResponse({ error: validatedMessages }, 400, cors.headers);
  }

  const ipHash = await hashIdentifier(extractClientIp(req));
  const rateCheck = await enforceChatLimits(service, ipHash, settings);
  if (!rateCheck.ok) {
    return jsonResponse(
      { error: rateCheck.message },
      429,
      { ...cors.headers, 'Retry-After': String(rateCheck.retryAfterSec) }
    );
  }

  const candidateSpecs: Array<{ providerId: string; model: string }> = [];
  if (settings.active_provider && settings.active_model) {
    candidateSpecs.push({
      providerId: settings.active_provider,
      model: settings.active_model,
    });
  }
  if (
    settings.fallback_provider &&
    settings.fallback_model &&
    (settings.fallback_provider !== settings.active_provider ||
      settings.fallback_model !== settings.active_model)
  ) {
    candidateSpecs.push({
      providerId: settings.fallback_provider,
      model: settings.fallback_model,
    });
  }

  if (candidateSpecs.length === 0) {
    return jsonResponse({ error: VISITOR_UNAVAILABLE_MSG }, 503, cors.headers);
  }

  const providerIds = Array.from(new Set(candidateSpecs.map((c) => c.providerId)));
  const { data: providerRowsData } = await service
    .from('chat_provider_configs')
    .select(
      'provider_id, custom_label, enabled, model, base_url, key_iv, key_ciphertext, key_version, status'
    )
    .in('provider_id', providerIds);

  const rowMap = new Map<string, ProviderRow>();
  for (const r of (providerRowsData ?? []) as ProviderRow[]) {
    rowMap.set(r.provider_id, r);
  }

  const usableCandidates = candidateSpecs
    .map((spec) => {
      const row = rowMap.get(spec.providerId);
      if (!row) return null;
      if (!row.enabled || !row.key_iv || !row.key_ciphertext) return null;
      if (row.status === 'needs_attention') return null;
      return { row, model: spec.model || row.model };
    })
    .filter((item): item is { row: ProviderRow; model: string } => Boolean(item && item.model));

  if (usableCandidates.length === 0) {
    return jsonResponse({ error: VISITOR_UNAVAILABLE_MSG }, 503, cors.headers);
  }

  const systemPrompt = composeSystemPrompt({
    toneNotes: settings.tone_notes,
    knowledgeText,
    handoffPath: settings.handoff_path,
  });

  const timeoutController = new AbortController();
  const timeoutTimer = setTimeout(() => timeoutController.abort(), UPSTREAM_TIMEOUT_MS);
  const startedAt = Date.now();
  const latestQuestion = validatedMessages[validatedMessages.length - 1].content;

  let activeRun: {
    providerId: string;
    model: string;
    iterator: AsyncIterator<StreamEvent>;
    firstResult: IteratorResult<StreamEvent>;
  } | null = null;

  for (let i = 0; i < usableCandidates.length; i += 1) {
    const candidate = usableCandidates[i];
    try {
      const attempt = await attemptProviderStream({
        candidate: candidate.row,
        targetModel: candidate.model,
        systemPrompt,
        messages: validatedMessages,
        temperature: settings.temperature,
        maxTokens: settings.max_output_tokens,
        signal: timeoutController.signal,
      });
      activeRun = {
        providerId: candidate.row.provider_id,
        model: candidate.model,
        iterator: attempt.iterator,
        firstResult: attempt.firstResult,
      };
      break;
    } catch (err) {
      const normalized: ProviderCallError = normalizeThrownProviderError(
        err,
        candidate.row.custom_label || candidate.row.provider_id
      );

      await Promise.all([
        recordChatUsage({
          service,
          provider: candidate.row.provider_id,
          model: candidate.model,
          ok: false,
        }),
        recordProviderFailure({
          service,
          providerId: candidate.row.provider_id,
          category: normalized.category,
          adminMessage: normalized.adminMessage,
        }),
        writeOptionalChatLog({
          service,
          loggingMode: settings.logging_mode,
          provider: candidate.row.provider_id,
          model: candidate.model,
          status: `error:${normalized.category}`,
          latencyMs: Date.now() - startedAt,
          ipHash,
          question: latestQuestion,
        }),
      ]);

      const canTryNext = i + 1 < usableCandidates.length && shouldTriggerFallback(normalized.category);
      if (!canTryNext) {
        clearTimeout(timeoutTimer);
        return jsonResponse({ error: VISITOR_UNAVAILABLE_MSG }, 502, cors.headers);
      }
    }
  }

  if (!activeRun) {
    clearTimeout(timeoutTimer);
    return jsonResponse({ error: VISITOR_UNAVAILABLE_MSG }, 503, cors.headers);
  }

  const encoder = new TextEncoder();
  const run = activeRun;
  let fullAnswer = '';
  let inputTokens: number | undefined;
  let outputTokens: number | undefined;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const handleEvent = (ev: StreamEvent) => {
        if (ev.type === 'delta' && ev.text) {
          fullAnswer += ev.text;
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta: ev.text })}\n\n`));
        } else if (ev.type === 'usage') {
          if (typeof ev.inputTokens === 'number') inputTokens = ev.inputTokens;
          if (typeof ev.outputTokens === 'number') outputTokens = ev.outputTokens;
        }
      };

      try {
        if (!run.firstResult.done) {
          handleEvent(run.firstResult.value);
          while (true) {
            const next = await run.iterator.next();
            if (next.done) break;
            handleEvent(next.value);
          }
        }

        controller.enqueue(encoder.encode('event: done\ndata: {"done":true}\n\n'));
        controller.close();

        await Promise.all([
          recordChatUsage({
            service,
            provider: run.providerId,
            model: run.model,
            ok: true,
            inputTokens,
            outputTokens,
          }),
          recordProviderSuccess(service, run.providerId),
          writeOptionalChatLog({
            service,
            loggingMode: settings.logging_mode,
            provider: run.providerId,
            model: run.model,
            status: 'ok',
            latencyMs: Date.now() - startedAt,
            inputTokens,
            outputTokens,
            ipHash,
            question: latestQuestion,
            answer: fullAnswer,
          }),
        ]);
      } catch (err) {
        const normalized = normalizeThrownProviderError(err, run.providerId);
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ error: VISITOR_UNAVAILABLE_MSG })}\n\n`
          )
        );
        controller.close();

        await Promise.all([
          recordChatUsage({
            service,
            provider: run.providerId,
            model: run.model,
            ok: false,
            inputTokens,
            outputTokens,
          }),
          recordProviderFailure({
            service,
            providerId: run.providerId,
            category: normalized.category,
            adminMessage: normalized.adminMessage,
          }),
          writeOptionalChatLog({
            service,
            loggingMode: settings.logging_mode,
            provider: run.providerId,
            model: run.model,
            status: `interrupted:${normalized.category}`,
            latencyMs: Date.now() - startedAt,
            inputTokens,
            outputTokens,
            ipHash,
            question: latestQuestion,
            answer: fullAnswer,
          }),
        ]);
      } finally {
        clearTimeout(timeoutTimer);
      }
    },
    cancel() {
      clearTimeout(timeoutTimer);
      timeoutController.abort();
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
});
