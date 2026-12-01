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

const GEMINI_BASE = 'https://generativelanguage.googleapis.com';
const LABEL = 'Google Gemini';

export const geminiAdapter: ProviderAdapter = {
  id: 'gemini',

  async listModels(ctx: ProviderCallContext, signal: AbortSignal): Promise<ProviderModelInfo[]> {
    const base = (ctx.baseUrl || GEMINI_BASE).replace(/\/+$/, '');
    let res: Response;
    try {
      res = await fetch(`${base}/v1beta/models?pageSize=100`, {
        method: 'GET',
        signal,
        headers: {
          'x-goog-api-key': ctx.apiKey,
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
      models?: Array<{
        name?: string;
        displayName?: string;
        supportedGenerationMethods?: string[];
      }>;
    };

    const models = (data.models ?? [])
      .filter((m) => {
        const name = (m.name ?? '').toLowerCase();
        const methods = m.supportedGenerationMethods ?? [];
        if (!methods.includes('generateContent')) return false;
        if (name.includes('embedding') || name.includes('imagen') || name.includes('aqa')) {
          return false;
        }
        return name.includes('gemini');
      })
      .map((m) => {
        const cleanId = (m.name ?? '').replace(/^models\//, '');
        return {
          id: cleanId,
          displayName: m.displayName ? `${m.displayName} (${cleanId})` : cleanId,
        };
      })
      .filter((m) => m.id.length > 0);

    return models;
  },

  async *streamChat(params: StreamChatParams): AsyncIterable<StreamEvent> {
    const base = (params.baseUrl || GEMINI_BASE).replace(/\/+$/, '');
    const url = `${base}/v1beta/models/${encodeURIComponent(params.model)}:streamGenerateContent?alt=sse`;

    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        signal: params.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': params.apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: params.system }],
          },
          contents: params.messages.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
          generationConfig: {
            temperature: params.temperature,
            maxOutputTokens: params.maxTokens,
          },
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
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
        };

        const parts = payload.candidates?.[0]?.content?.parts ?? [];
        for (const part of parts) {
          if (typeof part.text === 'string' && part.text.length > 0) {
            yield { type: 'delta', text: part.text };
          }
        }

        if (payload.usageMetadata) {
          if (typeof payload.usageMetadata.promptTokenCount === 'number') {
            inputTokens = payload.usageMetadata.promptTokenCount;
          }
          if (typeof payload.usageMetadata.candidatesTokenCount === 'number') {
            outputTokens = payload.usageMetadata.candidatesTokenCount;
          }
        }
      } catch {
        // Ignore malformed metadata lines safely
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
            adminMessage: `${LABEL}: Key authenticated, but no chat-capable models were returned. Enter a model ID manually.`,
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
