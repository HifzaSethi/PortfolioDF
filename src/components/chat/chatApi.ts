import {
  getSupabaseAnonKey,
  getSupabaseClient,
  getSupabaseFunctionUrl,
  isSupabaseConfigured,
} from '../../lib/supabase';

export const MAX_STORAGE_TURNS = 20;
export const DEFAULT_MAX_INPUT_CHARS = 600;
export const DEFAULT_MAX_HISTORY_MESSAGES = 12;

export const ALLOWED_INTERNAL_ROUTES: ReadonlyMap<string, string> = new Map([
  ['/', 'Home'],
  ['/about', 'About DF.'],
  ['/services', 'Services'],
  ['/services/intelligence', 'Intelligence Practice'],
  ['/services/performance-marketing', 'Performance Marketing'],
  ['/services/search-intelligence', 'Search Intelligence'],
  ['/services/growth-marketing', 'Growth Marketing'],
  ['/services/digital-transformation', 'Digital Transformation'],
  ['/studio', 'DF. Studio'],
  ['/industries', 'Industries'],
  ['/hospitality', 'Hospitality'],
  ['/contact', 'Contact'],
]);

export interface PublicChatConfig {
  visible: boolean;
  mode: 'off' | 'admin_preview' | 'public';
  assistantName: string;
  welcomeMessage: string;
  suggestedQuestions: string[];
  disclaimer: string;
  handoffPath: string;
  maxInputChars: number;
  maxHistoryMessages: number;
}

const DEFAULT_PUBLIC_CONFIG: PublicChatConfig = {
  visible: false,
  mode: 'off',
  assistantName: 'Digital Field. Assistant',
  welcomeMessage:
    "Ask about Digital Field.'s Intelligence Framework, five practices, DF. Studio, or hospitality capabilities.",
  suggestedQuestions: [],
  disclaimer:
    "AI assistant. Answers are based on Digital Field.'s published information. For proposals and pricing, contact the Squad.",
  handoffPath: '/contact',
  maxInputChars: DEFAULT_MAX_INPUT_CHARS,
  maxHistoryMessages: DEFAULT_MAX_HISTORY_MESSAGES,
};

async function getBearerAuthToken(): Promise<string> {
  const anonKey = getSupabaseAnonKey();
  const client = getSupabaseClient();
  if (!client) return anonKey;
  try {
    const { data } = await client.auth.getSession();
    return data.session?.access_token || anonKey;
  } catch {
    return anonKey;
  }
}

export async function fetchPublicChatConfig(signal?: AbortSignal): Promise<PublicChatConfig | null> {
  if (!isSupabaseConfigured()) return null;
  const endpoint = getSupabaseFunctionUrl('chat');
  const anonKey = getSupabaseAnonKey();
  if (!endpoint || !anonKey) return null;

  const bearer = await getBearerAuthToken();

  try {
    const res = await fetch(`${endpoint}?action=config`, {
      method: 'GET',
      signal,
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${bearer}`,
      },
    });
    if (!res.ok) return null;

    const data = (await res.json()) as Partial<PublicChatConfig>;
    if (!data || data.visible !== true) {
      return { ...DEFAULT_PUBLIC_CONFIG, visible: false, mode: data?.mode ?? 'off' };
    }

    const safeHandoff =
      typeof data.handoffPath === 'string' && ALLOWED_INTERNAL_ROUTES.has(data.handoffPath)
        ? data.handoffPath
        : '/contact';

    return {
      visible: true,
      mode: data.mode === 'admin_preview' ? 'admin_preview' : 'public',
      assistantName:
        typeof data.assistantName === 'string' && data.assistantName.trim()
          ? data.assistantName.trim()
          : DEFAULT_PUBLIC_CONFIG.assistantName,
      welcomeMessage:
        typeof data.welcomeMessage === 'string' && data.welcomeMessage.trim()
          ? data.welcomeMessage.trim()
          : DEFAULT_PUBLIC_CONFIG.welcomeMessage,
      suggestedQuestions: Array.isArray(data.suggestedQuestions)
        ? data.suggestedQuestions.filter((q): q is string => typeof q === 'string' && q.trim().length > 0).slice(0, 6)
        : [],
      disclaimer:
        typeof data.disclaimer === 'string' && data.disclaimer.trim()
          ? data.disclaimer.trim()
          : DEFAULT_PUBLIC_CONFIG.disclaimer,
      handoffPath: safeHandoff,
      maxInputChars:
        typeof data.maxInputChars === 'number' && data.maxInputChars >= 100
          ? data.maxInputChars
          : DEFAULT_MAX_INPUT_CHARS,
      maxHistoryMessages:
        typeof data.maxHistoryMessages === 'number' && data.maxHistoryMessages >= 2
          ? data.maxHistoryMessages
          : DEFAULT_MAX_HISTORY_MESSAGES,
    };
  } catch {
    return null;
  }
}

export type ChatApiErrorCode = 'unavailable' | 'rate_limit' | 'bad_request';

export class ChatApiError extends Error {
  readonly code: ChatApiErrorCode;

  constructor(code: ChatApiErrorCode, message: string) {
    super(message);
    this.name = 'ChatApiError';
    this.code = code;
  }
}

export async function streamPublicChat(params: {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  signal: AbortSignal;
  onDelta: (chunk: string) => void;
}): Promise<void> {
  const endpoint = getSupabaseFunctionUrl('chat');
  const anonKey = getSupabaseAnonKey();
  if (!endpoint || !anonKey) {
    throw new ChatApiError(
      'unavailable',
      'The assistant is temporarily unavailable. Please contact the Squad directly.'
    );
  }

  const bearer = await getBearerAuthToken();
  const res = await fetch(endpoint, {
    method: 'POST',
    signal: params.signal,
    headers: {
      'Content-Type': 'application/json',
      apikey: anonKey,
      Authorization: `Bearer ${bearer}`,
    },
    body: JSON.stringify({ messages: params.messages }),
  });

  if (!res.ok) {
    if (res.status === 429) {
      throw new ChatApiError(
        'rate_limit',
        'Too many messages right now. Please try again shortly.'
      );
    }
    if (res.status === 400) {
      throw new ChatApiError(
        'bad_request',
        'Please check your message length and try again.'
      );
    }
    throw new ChatApiError(
      'unavailable',
      'The assistant is temporarily unavailable. Please contact the Squad directly.'
    );
  }

  if (!res.body) {
    throw new ChatApiError(
      'unavailable',
      'The assistant is temporarily unavailable. Please contact the Squad directly.'
    );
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

        let parsed: { delta?: string; done?: boolean; error?: string };
        try {
          parsed = JSON.parse(jsonPart) as { delta?: string; done?: boolean; error?: string };
        } catch {
          continue;
        }

        if (parsed.error) {
          throw new ChatApiError(
            'unavailable',
            'The assistant is temporarily unavailable. Please contact the Squad directly.'
          );
        }
        if (typeof parsed.delta === 'string' && parsed.delta.length > 0) {
          params.onDelta(parsed.delta);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
