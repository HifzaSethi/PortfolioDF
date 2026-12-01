import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUpRight, RotateCcw, Send, Square, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { PublicChatConfig } from './chatApi';
import { SafeMessageContent } from './SafeMessageContent';
import type { ChatMessage } from './useChat';

interface ChatPanelProps {
  config: PublicChatConfig;
  messages: ChatMessage[];
  isStreaming: boolean;
  error: string | null;
  statusAnnouncement: string;
  canRetry: boolean;
  onClose: () => void;
  onSend: (text: string) => void;
  onStop: () => void;
  onRetry: () => void;
  onReset: () => void;
}

export function ChatPanel({
  config,
  messages,
  isStreaming,
  error,
  statusAnnouncement,
  canRetry,
  onClose,
  onSend,
  onStop,
  onRetry,
  onReset,
}: ChatPanelProps) {
  const [draft, setDraft] = useState('');
  const reducedMotion = useReducedMotion();
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const stickToBottomRef = useRef(true);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleContainerScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    stickToBottomRef.current = distanceFromBottom < 48;
  };

  useEffect(() => {
    if (!stickToBottomRef.current) return;
    scrollEndRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'end',
    });
  }, [messages, error, reducedMotion]);

  const handleSubmit = () => {
    const trimmed = draft.trim();
    if (!trimmed || isStreaming) return;
    setDraft('');
    onSend(trimmed);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const remaining = config.maxInputChars - draft.length;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="df-chat-title"
      className={`fixed inset-0 sm:inset-auto sm:bottom-20 sm:right-5 z-[65] flex h-[100dvh] sm:h-[560px] sm:max-h-[calc(100dvh-6.5rem)] w-full sm:w-[380px] sm:max-w-[calc(100vw-2.5rem)] flex-col border border-[var(--border-strong)] bg-[var(--bg-page)] text-[var(--text-primary)] shadow-[var(--shadow-subtle)] ${
        reducedMotion ? '' : 'animate-[df-route-enter_180ms_cubic-bezier(0.16,1,0.3,1)_forwards]'
      }`}
    >
      {/* Top gradient accent hairline */}
      <div aria-hidden="true" className="h-[3px] w-full df-gradient-accent shrink-0" />

      {/* Header */}
      <header className="flex items-center justify-between gap-2 border-b border-[var(--border-strong)] bg-[var(--bg-tint)] px-4 py-3 shrink-0">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="df-chat-title"
              className="truncate text-sm font-extrabold tracking-tight text-[var(--text-primary)]"
            >
              {config.assistantName}
            </h2>
            <span className="shrink-0 border border-[var(--border-strong)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--eyebrow-magenta)]">
              AI assistant
            </span>
            {config.mode === 'admin_preview' && (
              <span className="shrink-0 border border-[var(--electric-blue)] bg-[var(--blue-soft)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--eyebrow-blue)]">
                Admin preview
              </span>
            )}
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            Grounded in Digital Field&apos;s published methodology
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-[40px] items-center gap-1 border border-[var(--border-strong)] px-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--text-primary)] hover:border-[var(--link-accent)] hover:text-[var(--link-accent)] cursor-pointer"
            >
              <RotateCcw aria-hidden="true" className="h-3 w-3" />
              <span>New chat</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assistant panel"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-transparent text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:text-[var(--link-accent)] cursor-pointer"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Screen reader polite status region */}
      <p className="sr-only" aria-live="polite">
        {statusAnnouncement}
      </p>

      {/* Scrollable Conversation Area */}
      <div
        ref={scrollContainerRef}
        onScroll={handleContainerScroll}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
      >
        {messages.length === 0 ? (
          <div className="space-y-4">
            <div className="df-card-surface df-frame-l p-3.5 text-sm leading-relaxed text-[var(--text-primary)]">
              {config.welcomeMessage}
            </div>

            {config.suggestedQuestions.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  Suggested Questions
                </p>
                <div className="flex flex-wrap gap-2">
                  {config.suggestedQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={isStreaming}
                      onClick={() => {
                        stickToBottomRef.current = true;
                        onSend(q);
                      }}
                      className="min-h-[44px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-left text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--link-accent)] hover:text-[var(--link-accent)] cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3.5">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <span className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-subtle)]">
                    {isUser ? 'You' : 'DF. AI'}
                  </span>
                  <div
                    className={`max-w-[90%] px-3.5 py-2.5 border ${
                      isUser
                        ? 'border-[var(--violet)] bg-[var(--violet-soft)] text-[var(--text-primary)] text-[13.5px] leading-relaxed'
                        : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                    ) : msg.content ? (
                      <SafeMessageContent content={msg.content} onNavigate={onClose} />
                    ) : (
                      <p className="text-xs font-medium text-[var(--text-muted)]">Thinking...</p>
                    )}
                  </div>
                </div>
              );
            })}

            {error && (
              <div
                role="alert"
                className="border border-[var(--magenta)] bg-[var(--magenta-soft)] p-3 text-xs text-[var(--text-primary)] space-y-2.5"
              >
                <p className="font-semibold">{error}</p>
                <div className="flex flex-wrap items-center gap-2">
                  {canRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="inline-flex min-h-[36px] items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-page)] px-3 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--link-accent)] cursor-pointer"
                    >
                      <RotateCcw aria-hidden="true" className="h-3 w-3" />
                      <span>Retry</span>
                    </button>
                  )}
                  <Link
                    to={config.handoffPath}
                    onClick={onClose}
                    className="inline-flex min-h-[36px] items-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-page)] px-3 text-xs font-bold text-[var(--link-accent)] hover:text-[var(--eyebrow-magenta)]"
                  >
                    <span>Contact the team</span>
                    <ArrowUpRight aria-hidden="true" className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={scrollEndRef} />
      </div>

      {/* Composer Footer */}
      <footer className="border-t border-[var(--border-strong)] bg-[var(--bg-tint)] p-3 space-y-2.5 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-end gap-2">
          <div className="flex-1 min-w-0">
            <label htmlFor="df-chat-input" className="sr-only">
              Ask {config.assistantName}
            </label>
            <textarea
              ref={inputRef}
              id="df-chat-input"
              rows={2}
              disabled={isStreaming}
              maxLength={config.maxInputChars}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about services, Search Intelligence, Hospitality..."
              className="w-full resize-none border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--input-text)] placeholder:text-[var(--text-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--electric-blue)] focus-visible:outline-offset-2 disabled:opacity-60"
            />
          </div>

          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generating response"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center border border-[var(--magenta)] bg-[var(--magenta)] px-3 text-xs font-bold uppercase tracking-[0.08em] text-[var(--near-black)] cursor-pointer"
            >
              <Square aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!draft.trim()}
              aria-label="Send message"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center df-gradient-accent px-3 text-xs font-bold text-[var(--near-black)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <Send aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <p className="leading-snug">{config.disclaimer}</p>
          <span
            className="shrink-0 tabular-nums text-[var(--text-subtle)]"
            aria-label={`${remaining} characters remaining`}
          >
            {draft.length}/{config.maxInputChars}
          </span>
        </div>

        <div className="flex justify-end">
          <Link
            to={config.handoffPath}
            onClick={onClose}
            className="inline-flex min-h-[36px] items-center gap-1 text-xs font-bold text-[var(--link-accent)] hover:text-[var(--eyebrow-magenta)]"
          >
            <span>Talk to the team</span>
            <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>
      </footer>
    </div>
  );
}
