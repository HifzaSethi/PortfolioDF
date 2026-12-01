import { normalizeHttpProviderError, normalizeThrownProviderError } from './registry.ts';
import { parseSseDataLines } from './sse.ts';
import {
  ProviderCallError,
  type ProviderAdapter,
  type ProviderCallContext,
  type ProviderModelInfo,
  type ProviderTestResult,
  type StreamChatParams,
  type StreamEvent,
} from './types.ts';

const OPENAI_BASE = 'https://api.openai.com/v1';
const LABEL = 'OpenAI';

const EXCLUDED_MODEL_SUBSTRINGS = [
  'whisper',
  'tts',
  'dall-e',
  'gpt-image',
  'embedding',
  'moderation',
  'sora',
  'realtime',
  'transcribe',
  'babbage',
  'davinci',
  'audio',
];

function isChatCapableOpenAiModel(id: string): boolean {
  const lower = id.toLowerCase();
  if (EXCLUDED_MODEL_SUBSTRINGS.some((token) => lower.includes(token))) {
    return false;
  }
  return lower.startsWith('gpt-') || lower.startsWith('o1') || lower.startsWith('o3') || lower.startsWith('o4') || lower.startsWith('chatgpt-');
}

export const openaiAdapter: ProviderAdapter = {
  id: 'openai',

  async listModels(ctx: ProviderCallContext, signal: AbortSignal): Promise<ProviderModelInfo[]> {
    const base = (ctx.baseUrl || OPENAI_BASE).replace(/\/+$/, '');
    let res: Response;
    try {
      res = await fetch(`${base}/models`, {
        method: 'GET',
        signal,
        headers: {
          Authorization: `Bearer ${ctx.apiKey}`,
        },
      });
    } catch (err) {
      throw normalizeThrownProviderError(err, LABEL);
    }

    if (!res.ok) {
      const raw = await res.text().catch(() => '');
      throw normalizeHttpProviderError(res.status, raw, LABEL);
    }

    const data = (await res.json()) as {
      data?: Array<{ id?: string }>;
    };

    return (data.data ?? [])
      .map((m) => (m.id ?? '').trim())
      .filter((id) => id.length > 0 && isChatCapableOpenAiModel(id))
      .sort()
      .map((id) => ({ id, displayName: id }));
  },

  async *streamChat(params: StreamChatParams): AsyncIterable<StreamEvent> {
    const base = (params.baseUrl || OPENAI_BASE).replace(/\/+$/, '');
    const url = `${base}/chat/completions`;

    const buildBody = (useMaxCompletionTokens: boolean) =>
      JSON.stringify({
        model: params.model,
        messages: [
          { role: 'system', content: params.system },
          ...params.messages.map((m) => ({ role: m.role, content: m.content })),
        ],
        temperature: params.temperature,
        ...(useMaxCompletionTokens
          ? { max_completion_tokens: params.maxTokens }
          : { max_tokens: params.maxTokens }),
        stream: true,
        stream_options: { include_usage: true },
      });

    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        signal: params.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${params.apiKey}`,
        },
        body: buildBody(true),
      });

      if (res.status === 400) {
        const errText = await res.text().catch(() => '');
        if (errText.toLowerCase().includes('max_completion_tokens')) {
          res = await fetch(url, {
            method: 'POST',
            signal: params.signal,
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${params.apiKey}`,
            },
            body: buildBody(false),
          });
        } else {
          throw normalizeHttpProviderError(400, errText, LABEL);
        }
      }
    } catch (err) {
      throw normalizeThrownProviderError(err, LABEL);
    }

    if (!res.ok || !res.body) {
      const raw = await res.text().catch(() => '');
      throw normalizeHttpProviderError(res.status || 502, raw, LABEL);
    }

    let inputTokens: number | undefined;
    let outputTokens: number | undefined;

    for await (const jsonStr of parseSseDataLines(res.body)) {
      if (jsonStr === '[DONE]') break;
      try {
        const payload = JSON.parse(jsonStr) as {
          choices?: Array<{ delta?: { content?: string | null } }>;
          usage?: { prompt_tokens?: number; completion_tokens?: number };
        };

        const deltaText = payload.choices?.[0]?.delta?.content;
        if (typeof deltaText === 'string' && deltaText.length > 0) {
          yield { type: 'delta', text: deltaText };
        }

        if (payload.usage) {
          if (typeof payload.usage.prompt_tokens === 'number') {
            inputTokens = payload.usage.prompt_tokens;
          }
          if (typeof payload.usage.completion_tokens === 'number') {
            outputTokens = payload.usage.completion_tokens;
          }
        }
      } catch {
        // Skip unparseable lines safely
      }
    }

    if (inputTokens !== undefined || outputTokens !== undefined) {
      yield { type: 'usage', inputTokens, outputTokens };
    }
  },

  async testConnection(
    ctx: ProviderCallContext & { model?: string },
    signal: AbortSignal
  ): Promise<ProviderTestResult> {
    const start = Date.now();
    try {
      let targetModel = (ctx.model ?? '').trim();
      if (!targetModel) {
        const models = await this.listModels(ctx, signal);
        targetModel = models[0]?.id ?? '';
        if (!targetModel) {
          throw new ProviderCallError({
            category: 'model_not_found',
            adminMessage: `${LABEL}: Key authenticated, but no chat models were listed. Enter a model ID manually.`,
          });
        }
      }

      let gotOutput = false;
      for await (const ev of this.streamChat({
        apiKey: ctx.apiKey,
        baseUrl: ctx.baseUrl,
        system: 'Reply with OK.',
        messages: [{ role: 'user', content: 'Say OK.' }],
        model: targetModel,
        temperature: 0,
        maxTokens: 16,
        signal,
      })) {
        if (ev.type === 'delta' && ev.text.length > 0) {
          gotOutput = true;
        }
      }

      return {
        ok: gotOutput,
        latencyMs: Date.now() - start,
        model: targetModel,
        message: gotOutput
          ? `Connected to ${LABEL} (${targetModel}).`
          : `Connected to ${LABEL} (${targetModel}), empty test reply.`,
      };
    } catch (err) {
      const normalized = normalizeThrownProviderError(err, LABEL);
      return {
        ok: false,
        latencyMs: Date.now() - start,
        model: (ctx.model ?? '').trim(),
        errorCategory: normalized.category,
        message: normalized.adminMessage,
      };
    }
  },
};
