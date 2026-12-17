import { useCallback, useEffect, useRef, useState } from 'react';
import { hasFunctionalConsentCookie } from '../../context/ConsentContext';
import { useT } from '../../i18n/useLanguage';
import {
  ChatApiError,
  DEFAULT_MAX_HISTORY_MESSAGES,
  DEFAULT_MAX_INPUT_CHARS,
  MAX_STORAGE_TURNS,
  streamPublicChat,
  type PublicChatConfig,
} from './chatApi';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

const HISTORY_STORAGE_KEY = 'df-chat-history';

function readStoredHistory(): ChatMessage[] {
  if (typeof window === 'undefined' || !hasFunctionalConsentCookie()) return [];
  try {
    const raw = window.sessionStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is ChatMessage =>
          Boolean(m) &&
          typeof m === 'object' &&
          typeof m.id === 'string' &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.length > 0
      )
      .slice(-MAX_STORAGE_TURNS);
  } catch {
    return [];
  }
}

function writeStoredHistory(messages: ChatMessage[]) {
  if (typeof window === 'undefined' || !hasFunctionalConsentCookie()) return;
  try {
    window.sessionStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(messages.slice(-MAX_STORAGE_TURNS))
    );
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function useChat(config: PublicChatConfig | null) {
  const maxInputChars = config?.maxInputChars ?? DEFAULT_MAX_INPUT_CHARS;
  const maxRequestMessages = config?.maxHistoryMessages ?? DEFAULT_MAX_HISTORY_MESSAGES;
  const t = useT();

  const [messages, setMessages] = useState<ChatMessage[]>(readStoredHistory);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusAnnouncement, setStatusAnnouncement] = useState<string>('');
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    writeStoredHistory(messages);
  }, [messages]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setStatusAnnouncement(t.chat.statusStopped);
  }, [t.chat.statusStopped]);

  const dispatchConversation = useCallback(
    async (conversationForApi: ChatMessage[], assistantMsgId: string, promptForRetry: string) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsStreaming(true);
      setError(null);
      setFailedPrompt(null);
      setStatusAnnouncement(t.chat.statusResponding);

      try {
        let accumulated = '';
        await streamPublicChat({
          messages: conversationForApi.slice(-maxRequestMessages).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          signal: controller.signal,
          onDelta: (chunk) => {
            accumulated += chunk;
            const snapshot = accumulated;
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantMsgId ? { ...m, content: snapshot } : m))
            );
          },
        });

        if (!accumulated.trim()) {
          throw new ChatApiError('unavailable', t.chat.errorUnavailable);
        }

        setStatusAnnouncement(t.chat.statusComplete);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setMessages((prev) =>
            prev.filter((m) => m.id !== assistantMsgId || m.content.trim().length > 0)
          );
          return;
        }
        let message = t.chat.errorUnavailable;
        if (err instanceof ChatApiError) {
          message =
            err.code === 'rate_limit'
              ? t.chat.errorRateLimit
              : err.code === 'bad_request'
                ? t.chat.errorBadRequest
                : t.chat.errorUnavailable;
        }
        setError(message);
        setFailedPrompt(promptForRetry);
        setStatusAnnouncement(`${t.chat.statusErrorPrefix} ${message}`);
        setMessages((prev) =>
          prev.filter((m) => m.id !== assistantMsgId || m.content.trim().length > 0)
        );
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    [
      maxRequestMessages,
      t.chat.errorBadRequest,
      t.chat.errorRateLimit,
      t.chat.errorUnavailable,
      t.chat.statusComplete,
      t.chat.statusErrorPrefix,
      t.chat.statusResponding,
    ]
  );

  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isStreaming) return;
      if (trimmed.length > maxInputChars) {
        setError(
          `${t.chat.errorTooLongPrefix} ${maxInputChars} ${t.chat.errorCharactersSuffix}`
        );
        return;
      }

      const userMsg: ChatMessage = {
        id: createId('user'),
        role: 'user',
        content: trimmed,
      };
      const assistantMsg: ChatMessage = {
        id: createId('assistant'),
        role: 'assistant',
        content: '',
      };

      const nextForApi = [...messages, userMsg].slice(-maxRequestMessages);
      setMessages((prev) => [...prev, userMsg, assistantMsg].slice(-MAX_STORAGE_TURNS));

      await dispatchConversation(nextForApi, assistantMsg.id, trimmed);
    },
    [
      dispatchConversation,
      isStreaming,
      maxInputChars,
      maxRequestMessages,
      messages,
      t.chat.errorCharactersSuffix,
      t.chat.errorTooLongPrefix,
    ]
  );

  const retryLast = useCallback(async () => {
    if (!failedPrompt || isStreaming) return;
    const assistantMsg: ChatMessage = {
      id: createId('assistant'),
      role: 'assistant',
      content: '',
    };

    const existingForApi = messages.filter((m) => m.content.trim().length > 0);
    const hasTrailingUser =
      existingForApi.length > 0 && existingForApi[existingForApi.length - 1].role === 'user';

    const conversationForApi = hasTrailingUser
      ? existingForApi
      : [...existingForApi, { id: createId('user'), role: 'user' as const, content: failedPrompt }];

    setMessages((prev) => {
      const base = hasTrailingUser
        ? prev
        : [...prev, conversationForApi[conversationForApi.length - 1]];
      return [...base, assistantMsg].slice(-MAX_STORAGE_TURNS);
    });

    await dispatchConversation(conversationForApi, assistantMsg.id, failedPrompt);
  }, [dispatchConversation, failedPrompt, isStreaming, messages]);

  const resetChat = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setError(null);
    setFailedPrompt(null);
    setMessages([]);
    setStatusAnnouncement(t.chat.statusNewChat);
  }, [t.chat.statusNewChat]);

  return {
    messages,
    isStreaming,
    error,
    statusAnnouncement,
    canRetry: Boolean(failedPrompt && !isStreaming),
    sendMessage,
    stopStreaming,
    retryLast,
    resetChat,
  };
}
