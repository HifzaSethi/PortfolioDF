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

const ANTHROPIC_BASE = 'https://api.anthropic.com';
const ANTHROPIC_VERSION = '2023-06-01';
const LABEL = 'Anthropic (Claude)';

export const anthropicAdapter: ProviderAdapter = {
  id: 'anthropic',

  async listModels(ctx: ProviderCallContext, signal: AbortSignal): Promise<ProviderModelInfo[]> {
    const base = (ctx.baseUrl || ANTHROPIC_BASE).replace(/\/+$/, '');
    let res: Response;
    try {
      res = await fetch(`${base}/v1/models?limit=100`, {
        method: 'GET',
        signal,
        headers: {
          'x-api-key': ctx.apiKey,
          'anthropic-version': ANTHROPIC_VERSION,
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
      data?: Array<{ id?: string; display_name?: string }>;
    };

    return (data.data ?? [])
      .map((m) => ({
        id: (m.id ?? '').trim(),
        displayName: m.display_name ? `${m.display_name} (${m.id})` : (m.id ?? '').trim(),
      }))
      .filter((m) => m.id.length > 0);
  },

  async *streamChat(params: StreamChatParams): AsyncIterable<StreamEvent> {
    const base = (params.baseUrl || ANTHROPIC_BASE).replace(/\/+$/, '');
    let res: Response;
    try {
      res = await fetch(`${base}/v1/messages`, {
        method: 'POST',
        signal: params.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': params.apiKey,
          'anthropic-version': ANTHROPIC_VERSION,
        },
        body: JSON.stringify({
          model: params.model,
          max_tokens: params.maxTokens,
          temperature: params.temperature,
          system: params.system,
          messages: params.messages.map((m) => ({ role: m.role, content: m.content })),
          stream: true,
        }),
      });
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
          type?: string;
          delta?: { type?: string; text?: string };
          message?: { usage?: { input_tokens?: number } };
          usage?: { output_tokens?: number };
        };

        if (payload.type === 'message_start' && typeof payload.message?.usage?.input_tokens === 'number') {
          inputTokens = payload.message.usage.input_tokens;
        } else if (
          payload.type === 'content_block_delta' &&
          payload.delta?.type === 'text_delta' &&
          typeof payload.delta.text === 'string' &&
          payload.delta.text.length > 0
        ) {
          yield { type: 'delta', text: payload.delta.text };
        } else if (payload.type === 'message_delta' && typeof payload.usage?.output_tokens === 'number') {
          outputTokens = payload.usage.output_tokens;
        }
      } catch {
        // Ignore unparseable metadata lines safely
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
            adminMessage: `${LABEL}: Key authenticated, but no Claude models were returned. Enter a model ID manually.`,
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
