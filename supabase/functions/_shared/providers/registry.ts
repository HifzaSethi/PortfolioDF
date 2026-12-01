import {
  ProviderCallError,
  type NormalizedErrorCategory,
  type ProviderId,
  type ProviderRegistryItem,
} from './types.ts';

export const PROVIDER_REGISTRY: ProviderRegistryItem[] = [
  {
    id: 'gemini',
    label: 'Google Gemini',
    kind: 'native',
    docsUrl: 'https://ai.google.dev/gemini-api/docs',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com',
    verified: true,
    allowsBaseUrlEdit: false,
    requiresBaseUrl: false,
    keyHint: 'Starts with AIza... (Google AI Studio API key)',
    supportsModelListing: true,
    notes: 'Official Gemini API with free tier and paid billing in Google AI Studio.',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    kind: 'native',
    docsUrl: 'https://platform.openai.com/docs/api-reference',
    defaultBaseUrl: 'https://api.openai.com/v1',
    verified: true,
    allowsBaseUrlEdit: false,
    requiresBaseUrl: false,
    keyHint: 'Starts with sk-... or sk-proj-...',
    supportsModelListing: true,
    notes: 'Official OpenAI API.',
  },
  {
    id: 'anthropic',
    label: 'Anthropic (Claude)',
    kind: 'native',
    docsUrl: 'https://docs.anthropic.com/en/api/messages',
    defaultBaseUrl: 'https://api.anthropic.com',
    verified: true,
    allowsBaseUrlEdit: false,
    requiresBaseUrl: false,
    keyHint: 'Starts with sk-ant-...',
    supportsModelListing: true,
    notes: 'Official Anthropic Messages API.',
  },
  {
    id: 'mistral',
    label: 'Mistral',
    kind: 'openai_compatible',
    docsUrl: 'https://docs.mistral.ai/api/',
    defaultBaseUrl: 'https://api.mistral.ai/v1',
    verified: true,
    allowsBaseUrlEdit: true,
    requiresBaseUrl: true,
    keyHint: 'Mistral Console API key',
    supportsModelListing: true,
    notes: 'OpenAI-compatible endpoint.',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    kind: 'openai_compatible',
    docsUrl: 'https://api-docs.deepseek.com/',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    verified: true,
    allowsBaseUrlEdit: true,
    requiresBaseUrl: true,
    keyHint: 'Starts with sk-...',
    supportsModelListing: true,
    notes: 'OpenAI-compatible endpoint.',
  },
  {
    id: 'xai',
    label: 'xAI (Grok)',
    kind: 'openai_compatible',
    docsUrl: 'https://docs.x.ai/docs/api-reference',
    defaultBaseUrl: 'https://api.x.ai/v1',
    verified: true,
    allowsBaseUrlEdit: true,
    requiresBaseUrl: true,
    keyHint: 'Starts with xai-...',
    supportsModelListing: true,
    notes: 'OpenAI-compatible endpoint.',
  },
  {
    id: 'groq',
    label: 'Groq',
    kind: 'openai_compatible',
    docsUrl: 'https://console.groq.com/docs/openai',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    verified: true,
    allowsBaseUrlEdit: true,
    requiresBaseUrl: true,
    keyHint: 'Starts with gsk_...',
    supportsModelListing: true,
    notes: 'Fast inference via Groq OpenAI-compatible API.',
  },
  {
    id: 'perplexity',
    label: 'Perplexity',
    kind: 'openai_compatible',
    docsUrl: 'https://docs.perplexity.ai/',
    defaultBaseUrl: null,
    verified: false,
    allowsBaseUrlEdit: true,
    requiresBaseUrl: true,
    keyHint: 'Starts with pplx-...',
    supportsModelListing: false,
    notes:
      'Unverified base URL for OpenAI-compatible listing + completions. Enter the verified HTTPS base URL from Perplexity docs and enter your model ID manually.',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    kind: 'openai_compatible',
    docsUrl: 'https://openrouter.ai/docs/api-reference/overview',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    verified: true,
    allowsBaseUrlEdit: true,
    requiresBaseUrl: true,
    keyHint: 'Starts with sk-or-v1-...',
    supportsModelListing: true,
    notes: 'Multi-model OpenAI-compatible router.',
  },
  {
    id: 'together',
    label: 'Together AI',
    kind: 'openai_compatible',
    docsUrl: 'https://docs.together.ai/reference/completions',
    defaultBaseUrl: 'https://api.together.ai/v1',
    verified: true,
    allowsBaseUrlEdit: true,
    requiresBaseUrl: true,
    keyHint: 'Together AI API key',
    supportsModelListing: true,
    notes: 'OpenAI-compatible inference endpoint.',
  },
  {
    id: 'custom',
    label: 'Custom (OpenAI-compatible)',
    kind: 'openai_compatible',
    docsUrl: 'https://platform.openai.com/docs/api-reference/chat',
    defaultBaseUrl: null,
    verified: false,
    allowsBaseUrlEdit: true,
    requiresBaseUrl: true,
    allowsCustomLabel: true,
    keyHint: 'Provider API key (Bearer token)',
    supportsModelListing: true,
    notes: 'Connect any HTTPS OpenAI-compatible endpoint by supplying a label, base URL, and model ID.',
  },
];

const REGISTRY_MAP = new Map<string, ProviderRegistryItem>(
  PROVIDER_REGISTRY.map((item) => [item.id, item])
);

export function getProviderRegistryItem(id: string): ProviderRegistryItem | null {
  return REGISTRY_MAP.get(id) ?? null;
}

export function isValidProviderId(id: string): id is ProviderId {
  return REGISTRY_MAP.has(id);
}

const VISITOR_GENERIC_MESSAGE =
  'The assistant is temporarily unavailable. Please contact the team directly.';

export function sanitizeProviderErrorMessage(raw: string): string {
  // Strip anything looking like API keys or bearer tokens before returning admin-facing text
  return raw
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [redacted]')
    .replace(/\b(?:AIza|sk-|sk-proj-|sk-ant-|gsk_|xai-|pplx-|sk-or-)[A-Za-z0-9_-]{8,}/g, '[redacted]')
    .slice(0, 260)
    .trim();
}

export function normalizeHttpProviderError(
  status: number,
  rawBody: string,
  providerLabel: string
): ProviderCallError {
  let detail = '';
  try {
    const parsed = JSON.parse(rawBody) as {
      error?: { message?: string; status?: string; code?: string | number } | string;
      message?: string;
    };
    if (typeof parsed.error === 'string') {
      detail = parsed.error;
    } else if (parsed.error && typeof parsed.error.message === 'string') {
      detail = parsed.error.message;
    } else if (typeof parsed.message === 'string') {
      detail = parsed.message;
    }
  } catch {
    detail = rawBody.slice(0, 180);
  }

  const lower = detail.toLowerCase();
  const cleaned = sanitizeProviderErrorMessage(detail || `HTTP ${status}`);

  let category: NormalizedErrorCategory = 'unknown';
  if (status === 401 || status === 403 || lower.includes('api key') || lower.includes('invalid authentication')) {
    category = 'invalid_key';
  } else if (
    status === 402 ||
    lower.includes('insufficient_quota') ||
    lower.includes('billing') ||
    lower.includes('credit') ||
    lower.includes('balance') ||
    lower.includes('exceeded your current quota')
  ) {
    category = 'billing_or_quota';
  } else if (status === 429 || lower.includes('rate limit') || lower.includes('too many requests')) {
    category = 'rate_limited';
  } else if (
    status === 404 ||
    lower.includes('model_not_found') ||
    lower.includes('not found for api version') ||
    lower.includes('does not exist')
  ) {
    category = 'model_not_found';
  } else if (status === 400 || status === 422) {
    category = 'bad_request';
  } else if (status >= 500) {
    category = 'provider_down';
  }

  return new ProviderCallError({
    category,
    httpStatus: status,
    adminMessage: `${providerLabel}: ${cleaned}`,
    visitorMessage: VISITOR_GENERIC_MESSAGE,
  });
}

export function normalizeThrownProviderError(
  err: unknown,
  providerLabel: string
): ProviderCallError {
  if (err instanceof ProviderCallError) return err;
  if (err instanceof DOMException && err.name === 'AbortError') {
    return new ProviderCallError({
      category: 'network',
      adminMessage: `${providerLabel}: Request timed out or aborted.`,
      visitorMessage: VISITOR_GENERIC_MESSAGE,
    });
  }
  const msg = err instanceof Error ? sanitizeProviderErrorMessage(err.message) : 'Network failure.';
  return new ProviderCallError({
    category: 'network',
    adminMessage: `${providerLabel}: ${msg}`,
    visitorMessage: VISITOR_GENERIC_MESSAGE,
  });
}

export function isCircuitBreakerCategory(category: NormalizedErrorCategory): boolean {
  return category === 'invalid_key' || category === 'billing_or_quota';
}

export function shouldTriggerFallback(category: NormalizedErrorCategory): boolean {
  return (
    category === 'rate_limited' ||
    category === 'provider_down' ||
    category === 'network' ||
    category === 'billing_or_quota' ||
    category === 'invalid_key'
  );
}
