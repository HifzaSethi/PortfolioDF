import { validateExternalHttpsUrl } from '../crypto.ts';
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

function resolveValidatedBase(baseUrl: string | null | undefined, label: string): string {
  const checked = validateExternalHttpsUrl(baseUrl ?? '');
  if (!checked.ok) {
    throw new ProviderCallError({
      category: 'bad_request',
      adminMessage: `${label}: ${checked.error}`,
    });
  }
  return checked.normalizedUrl;
}

function isLikelyNonChatModel(id: string): boolean {
  const lower = id.toLowerCase();
  return (
    lower.includes('embed') ||
    lower.includes('whisper') ||
    lower.includes('tts') ||
    lower.includes('dall-e') ||
    lower.includes('flux') ||
    lower.includes('moderation') ||
    lower.includes('rerank') ||
    lower.includes('guard')
  );
}

export function createOpenAiCompatibleAdapter(label: string): ProviderAdapter {
  return {
    id: 'openai_compatible',

    async listModels(ctx: ProviderCallContext, signal: AbortSignal): Promise<ProviderModelInfo[]> {
      const base = resolveValidatedBase(ctx.baseUrl, label);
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
        throw normalizeThrownProviderError(err, label);
      }

      if (!res.ok) {
        const raw = await res.text().catch(() => '');
        throw normalizeHttpProviderError(res.status, raw, label);
      }

      const rawJson = (await res.json()) as
        | { data?: Array<{ id?: string; name?: string }> }
        | Array<{ id?: string; name?: string }>;

      const rows = Array.isArray(rawJson) ? rawJson : (rawJson.data ?? []);
      return rows
        .map((m) => ({
          id: (m.id ?? '').trim(),
          displayName: m.name ? `${m.name} (${m.id})` : (m.id ?? '').trim(),
        }))
        .filter((m) => m.id.length > 0 && !isLikelyNonChatModel(m.id))
        .sort((a, b) => a.id.localeCompare(b.id));
    },

    async *streamChat(params: StreamChatParams): AsyncIterable<StreamEvent> {
      const base = resolveValidatedBase(params.baseUrl, label);
      const url = `${base}/chat/completions`;

      let res: Response;
      try {
        res = await fetch(url, {
          method: 'POST',
          signal: params.signal,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${params.apiKey}`,
          },
          body: JSON.stringify({
            model: params.model,
            messages: [
              { role: 'system', content: params.system },
              ...params.messages.map((m) => ({ role: m.role, content: m.content })),
            ],
            temperature: params.temperature,
            max_tokens: params.maxTokens,
            stream: true,
          }),
        });
      } catch (err) {
        throw normalizeThrownProviderError(err, label);
      }

      if (!res.ok || !res.body) {
        const raw = await res.text().catch(() => '');
        throw normalizeHttpProviderError(res.status || 502, raw, label);
      }

      let inputTokens: number | undefined;
      let outputTokens: number | undefined;

      for await (const jsonStr of parseSseDataLines(res.body)) {
        if (jsonStr === '[DONE]') break;
        try {
          const payload = JSON.parse(jsonStr) as {
            choices?: Array<{ delta?: { content?: string | null }; message?: { content?: string | null } }>;
            usage?: { prompt_tokens?: number; completion_tokens?: number };
          };

          const deltaText = payload.choices?.[0]?.delta?.content ?? payload.choices?.[0]?.message?.content;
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
        resolveValidatedBase(ctx.baseUrl, label);
        let targetModel = (ctx.model ?? '').trim();

        if (!targetModel) {
          const models = await this.listModels(ctx, signal);
          targetModel = models[0]?.id ?? '';
          if (!targetModel) {
            throw new ProviderCallError({
              category: 'model_not_found',
              adminMessage: `${label}: No models returned from /models. Enter a model ID manually and re-test.`,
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
            ? `Connected to ${label} (${targetModel}).`
            : `Connected to ${label} (${targetModel}), empty test reply.`,
        };
      } catch (err) {
        const normalized = normalizeThrownProviderError(err, label);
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
}
