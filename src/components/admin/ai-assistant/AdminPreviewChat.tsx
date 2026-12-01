import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { MessageSquare, RotateCcw, Send, Square } from 'lucide-react';
import {
  ADMIN_INPUT_CLASS,
  streamAdminPreviewChat,
  type ChatSettingsDto,
  type ProviderDto,
} from './types';

interface AdminPreviewMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  answeredBy?: string;
}

interface AdminPreviewChatProps {
  accessToken: string;
  settings: ChatSettingsDto;
  providers: ProviderDto[];
}

export function AdminPreviewChat({
  accessToken,
  settings,
  providers,
}: AdminPreviewChatProps) {
  const uid = useId();
  const readyProviders = providers.filter((p) => p.hasKey && p.enabled && p.model.trim().length > 0);

  const [selectedProviderId, setSelectedProviderId] = useState(
    settings.active_provider || readyProviders[0]?.providerId || ''
  );
  const [messages, setMessages] = useState<AdminPreviewMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!selectedProviderId && (settings.active_provider || readyProviders[0]?.providerId)) {
      setSelectedProviderId(settings.active_provider || readyProviders[0]?.providerId || '');
    }
  }, [selectedProviderId, settings.active_provider, readyProviders]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const chosenProvider = readyProviders.find((p) => p.providerId === selectedProviderId);
  const chosenModel =
    selectedProviderId === settings.active_provider && settings.active_model
      ? settings.active_model
      : chosenProvider?.model ?? '';

  const handleSend = async () => {
    const trimmed = draft.trim();
    if (!trimmed || streaming || !chosenProvider || !chosenModel) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const userMsg: AdminPreviewMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    const assistantMsgId = `a-${Date.now()}`;
    const assistantMsg: AdminPreviewMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      answeredBy: `${chosenProvider.customLabel || chosenProvider.label} · ${chosenModel}`,
    };

    const nextHistory = [...messages, userMsg].slice(-settings.max_history_messages);
    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setDraft('');
    setStreaming(true);
    setError(null);

    try {
      let accumulated = '';
      await streamAdminPreviewChat({
        accessToken,
        providerId: chosenProvider.providerId,
        model: chosenModel,
        messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        signal: controller.signal,
        onMeta: (meta) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? { ...m, answeredBy: `${meta.providerLabel} · ${meta.model}` }
                : m
            )
          );
        },
        onDelta: (delta) => {
          accumulated += delta;
          const snapshot = accumulated;
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantMsgId ? { ...m, content: snapshot } : m))
          );
        },
      });
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setError(err instanceof Error ? err.message : 'Preview request failed.');
      }
      setMessages((prev) =>
        prev.filter((m) => m.id !== assistantMsgId || m.content.trim().length > 0)
      );
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setStreaming(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  return (
    <section className="df-card-surface p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <MessageSquare aria-hidden="true" className="h-4 w-4 text-[var(--eyebrow-magenta)]" />
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              8. Try It (Admin-Only Test Chat)
            </h2>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Tests your saved tone, settings, and draft/published knowledge directly via <code>chat-admin</code> without opening public access.
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              abortRef.current?.abort();
              setMessages([]);
              setError(null);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--link-accent)] cursor-pointer"
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Clear chat</span>
          </button>
        )}
      </div>

      {readyProviders.length === 0 ? (
        <p className="border border-[var(--border-subtle)] bg-[var(--bg-tint)] p-4 text-xs text-[var(--text-muted)]">
          Add a key, select or enter a model, and enable at least one provider above to run test conversations here.
        </p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label
                htmlFor={`${uid}-provider`}
                className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
              >
                Test Provider &amp; Model
              </label>
              <select
                id={`${uid}-provider`}
                value={selectedProviderId}
                onChange={(e) => setSelectedProviderId(e.target.value)}
                className={ADMIN_INPUT_CLASS}
              >
                {readyProviders.map((p) => {
                  const modelName =
                    p.providerId === settings.active_provider && settings.active_model
                      ? settings.active_model
                      : p.model;
                  return (
                    <option key={p.providerId} value={p.providerId}>
                      {p.customLabel || p.label} — {modelName}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div
            aria-live="polite"
            className="max-h-80 overflow-y-auto border border-[var(--border-strong)] bg-[var(--bg-page)] p-4 space-y-3"
          >
            {messages.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                Send a test question (e.g., &ldquo;What is Search Intelligence?&rdquo; or &ldquo;What is your pricing?&rdquo; to verify guardrails).
              </p>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`space-y-1 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}
                >
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)] justify-between">
                    <span>{msg.role === 'user' ? 'Admin prompt' : 'Assistant reply'}</span>
                    {msg.answeredBy && (
                      <span className="border border-[var(--border-strong)] bg-[var(--bg-tint)] px-1.5 py-0.5 font-mono text-[10px] normal-case text-[var(--text-primary)]">
                        Answered by: {msg.answeredBy}
                      </span>
                    )}
                  </div>
                  <div
                    className={`inline-block max-w-full border px-3.5 py-2.5 text-left text-xs leading-relaxed whitespace-pre-wrap break-words ${
                      msg.role === 'user'
                        ? 'border-[var(--violet)] bg-[var(--violet-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    }`}
                  >
                    {msg.content || 'Generating response...'}
                  </div>
                </div>
              ))
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="border border-[var(--magenta)] bg-[var(--magenta-soft)] p-3 text-xs font-semibold text-[var(--text-primary)]"
            >
              {error}
            </div>
          )}

          <div className="flex items-end gap-2">
            <div className="flex-1 min-w-0">
              <label htmlFor={`${uid}-prompt`} className="sr-only">
                Test chat message
              </label>
              <textarea
                id={`${uid}-prompt`}
                rows={2}
                maxLength={settings.max_input_chars}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a test question (Enter to send, Shift+Enter for newline)..."
                className={`${ADMIN_INPUT_CLASS} resize-none`}
              />
            </div>

            {streaming ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                aria-label="Stop test response"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[var(--magenta)] bg-[var(--magenta)] px-3 text-xs font-bold text-[var(--near-black)] cursor-pointer"
              >
                <Square aria-hidden="true" className="h-4 w-4 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSend()}
                disabled={!draft.trim()}
                aria-label="Send test message"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center df-gradient-accent px-4 text-xs font-bold text-[var(--near-black)] cursor-pointer disabled:opacity-40"
              >
                <Send aria-hidden="true" className="h-4 w-4" />
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
