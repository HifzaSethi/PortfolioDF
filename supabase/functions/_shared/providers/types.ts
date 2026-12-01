export type ProviderKind = 'native' | 'openai_compatible';

export type ProviderId =
  | 'gemini'
  | 'openai'
  | 'anthropic'
  | 'mistral'
  | 'deepseek'
  | 'xai'
  | 'groq'
  | 'perplexity'
  | 'openrouter'
  | 'together'
  | 'custom';

export type NormalizedErrorCategory =
  | 'invalid_key'
  | 'billing_or_quota'
  | 'rate_limited'
  | 'model_not_found'
  | 'bad_request'
  | 'network'
  | 'provider_down'
  | 'unknown';

export interface ProviderRegistryItem {
  id: ProviderId;
  label: string;
  kind: ProviderKind;
  docsUrl: string;
  defaultBaseUrl: string | null;
  verified: boolean;
  allowsBaseUrlEdit: boolean;
  requiresBaseUrl: boolean;
  allowsCustomLabel?: boolean;
  keyHint: string;
  supportsModelListing: boolean;
  notes: string;
}

export interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

export type StreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'usage'; inputTokens?: number; outputTokens?: number };

export interface ProviderModelInfo {
  id: string;
  displayName: string;
}

export interface ProviderCallContext {
  apiKey: string;
  baseUrl?: string | null;
}

export interface StreamChatParams extends ProviderCallContext {
  system: string;
  messages: ChatMessageInput[];
  model: string;
  temperature: number;
  maxTokens: number;
  signal: AbortSignal;
}

export interface ProviderTestResult {
  ok: boolean;
  latencyMs: number;
  model: string;
  errorCategory?: NormalizedErrorCategory;
  message: string;
}

export class ProviderCallError extends Error {
  readonly category: NormalizedErrorCategory;
  readonly adminMessage: string;
  readonly visitorMessage: string;
  readonly httpStatus?: number;

  constructor(params: {
    category: NormalizedErrorCategory;
    adminMessage: string;
    visitorMessage?: string;
    httpStatus?: number;
  }) {
    super(params.adminMessage);
    this.name = 'ProviderCallError';
    this.category = params.category;
    this.adminMessage = params.adminMessage;
    this.visitorMessage =
      params.visitorMessage ??
      'The assistant is temporarily unavailable. Please contact the team directly.';
    this.httpStatus = params.httpStatus;
  }
}

export interface ProviderAdapter {
  readonly id: ProviderId | 'openai_compatible';
  streamChat(params: StreamChatParams): AsyncIterable<StreamEvent>;
  listModels(ctx: ProviderCallContext, signal: AbortSignal): Promise<ProviderModelInfo[]>;
  testConnection(
    ctx: ProviderCallContext & { model?: string },
    signal: AbortSignal
  ): Promise<ProviderTestResult>;
}
