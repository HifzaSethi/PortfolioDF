import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import {
  ArrowDown,
  ArrowUpRight,
  Info,
  Minus,
  RotateCcw,
  Send,
  Square,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getWhatsAppUrl } from '../../config/site';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { useLanguage, useT } from '../../i18n/useLanguage';
import { track } from '../../lib/analytics';
import type { PublicChatConfig } from './chatApi';
import { SafeMessageContent } from './SafeMessageContent';
import type { ChatMessage } from './useChat';

interface ChatPanelProps {
  config: PublicChatConfig;
  isLoadingConfig?: boolean;
  isUnavailable?: boolean;
  messages: ChatMessage[];
  isStreaming: boolean;
  error: string | null;
  statusAnnouncement: string;
  canRetry: boolean;
  isClosing?: boolean;
  origin?: { x: string; y: string };
  onClose: () => void;
  onMinimize: () => void;
  onSend: (text: string) => void;
  onStop: () => void;
  onRetry: () => void;
  onReset: () => void;
}

export function ChatPanel({
  config,
  isLoadingConfig = false,
  isUnavailable = false,
  messages,
  isStreaming,
  error,
  statusAnnouncement,
  canRetry,
  isClosing = false,
  origin = { x: '92%', y: '92%' },
  onClose,
  onMinimize,
  onSend,
  onStop,
  onRetry,
  onReset,
}: ChatPanelProps) {
  const [draft, setDraft] = useState('');
  const [isScrolledUp, setIsScrolledUp] = useState(false);
  const [disclaimerOpen, setDisclaimerOpen] = useState(false);
  const [mobileViewportHeight, setMobileViewportHeight] = useState<number | null>(null);

  const reducedMotion = useReducedMotion();
  const { theme } = useTheme();
  const { lang, localePath } = useLanguage();
  const t = useT();
  const isNight = theme === 'night';
  const isAr = lang === 'ar';

  const assistantSurfaceVars = useMemo<CSSProperties>(
    () =>
      (isNight
        ? {
            '--text-primary': '#F4F4F6',
            '--text-muted': 'rgba(244, 244, 246, 0.70)',
            '--link-accent': 'var(--pink-hi)',
            '--eyebrow-accent': 'var(--on-dark-subtle)',
          }
        : {
            '--text-primary': '#0B0B0F',
            '--text-muted': 'rgba(11, 11, 15, 0.68)',
            '--link-accent': 'var(--link-accent)',
            '--eyebrow-accent': 'var(--text-subtle)',
          }) as CSSProperties,
    [isNight]
  );

  const assistantCardClass = isNight
    ? 'max-w-[88%] rounded-[12px] border border-[var(--border-dark)] bg-[#1B1B24] px-4 py-3 text-[#F4F4F6]'
    : 'max-w-[88%] rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-[#0B0B0F] shadow-[var(--shadow-subtle)]';

  const displayName =
    isAr && (!config.assistantName || config.assistantName === 'Digital Field. Assistant')
      ? t.chat.defaultAssistantName
      : config.assistantName;
  const displayWelcome =
    isAr &&
    (!config.welcomeMessage ||
      config.welcomeMessage.startsWith("Ask about Digital Field.'s Intelligence Framework"))
      ? t.chat.defaultWelcome
      : config.welcomeMessage;
  const displayDisclaimer =
    isAr &&
    (!config.disclaimer || config.disclaimer.startsWith("AI assistant. Replies use Digital Field."))
      ? t.chat.defaultDisclaimer
      : config.disclaimer;

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const suggestedBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const stickToBottomRef = useRef(true);

  const visibleSuggestions = useMemo(() => {
    const source =
      config.suggestedQuestions.length > 0 ? config.suggestedQuestions : t.chat.fallbackSuggestions;
    return source.slice(0, 4);
  }, [config.suggestedQuestions, t.chat.fallbackSuggestions]);

  // Focus composer (when active) or panel container on open
  useEffect(() => {
    if (isUnavailable || isLoadingConfig) {
      panelRef.current?.focus();
    } else {
      inputRef.current?.focus();
    }
  }, [isUnavailable, isLoadingConfig]);

  // Close & return focus via Escape
  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (disclaimerOpen) {
          setDisclaimerOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disclaimerOpen, onClose]);

  // Adjust mobile height via visualViewport so virtual keyboard never obscures composer
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const updateViewport = () => {
      if (window.innerWidth >= 640) {
        setMobileViewportHeight(null);
      } else {
        setMobileViewportHeight(Math.round(vv.height * 0.88));
      }
    };
    updateViewport();
    vv.addEventListener('resize', updateViewport);
    window.addEventListener('resize', updateViewport);
    return () => {
      vv.removeEventListener('resize', updateViewport);
      window.removeEventListener('resize', updateViewport);
    };
  }, []);

  // Auto-grow composer textarea between 1 and 4 lines (~44px to ~116px)
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(116, Math.max(44, el.scrollHeight));
    el.style.height = `${nextHeight}px`;
  }, [draft]);

  const handleContainerScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const atBottom = distanceFromBottom < 48;
    stickToBottomRef.current = atBottom;
    setIsScrolledUp(distanceFromBottom > 64);
  };

  useEffect(() => {
    if (messages.length === 0 || !stickToBottomRef.current) return;
    scrollEndRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'end',
    });
  }, [messages, error, reducedMotion]);

  const jumpToLatest = () => {
    stickToBottomRef.current = true;
    setIsScrolledUp(false);
    scrollEndRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'end',
    });
  };

  const handleSubmit = () => {
    const trimmed = draft.trim();
    if (!trimmed || isStreaming || isUnavailable) return;
    stickToBottomRef.current = true;
    setIsScrolledUp(false);
    setDraft('');
    onSend(trimmed);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSuggestionKeyDown = (index: number, e: KeyboardEvent<HTMLButtonElement>) => {
    if (visibleSuggestions.length <= 1) return;
    const nextKey = isAr ? 'ArrowLeft' : 'ArrowRight';
    const prevKey = isAr ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === 'ArrowDown' || e.key === nextKey) {
      e.preventDefault();
      const next = (index + 1) % visibleSuggestions.length;
      suggestedBtnRefs.current[next]?.focus();
    } else if (e.key === 'ArrowUp' || e.key === prevKey) {
      e.preventDefault();
      const prev = (index - 1 + visibleSuggestions.length) % visibleSuggestions.length;
      suggestedBtnRefs.current[prev]?.focus();
    }
  };

  const remaining = config.maxInputChars - draft.length;
  const nearLimit = draft.length >= Math.floor(config.maxInputChars * 0.75);

  const panelStyle: CSSProperties = {
    '--chat-origin-x': origin.x,
    '--chat-origin-y': origin.y,
    ...(mobileViewportHeight ? { maxHeight: `${mobileViewportHeight}px` } : {}),
  } as CSSProperties;

  return (
    <>
      {/* Subtle scrim on mobile bottom sheet */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-[64] bg-[var(--black)]/65 sm:hidden transition-opacity duration-[var(--dur-base)] ${
          isClosing ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      />

      <div
        id="df-chat-panel"
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="false"
        aria-labelledby="df-chat-title"
        data-lenis-prevent
        style={panelStyle}
        className={`fixed inset-x-0 bottom-0 sm:inset-auto sm:bottom-20 sm:end-6 z-[65] flex h-[min(86dvh,600px)] sm:h-[536px] sm:max-h-[calc(100dvh-6.75rem)] w-full sm:w-[392px] sm:max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-t-[20px] sm:rounded-[20px] border outline-none transition-colors duration-[var(--dur-base)] ${
          isNight
            ? 'border-[var(--border-dark-strong)] bg-[#14141B] text-[#F4F4F6] shadow-[0_20px_50px_rgba(0,0,0,0.72)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-primary)] shadow-[var(--shadow-card)]'
        } ${isClosing ? 'df-chat-panel-exit' : 'df-chat-panel-enter'}`}
      >
        {/* Single Accent Top Hairline */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full shrink-0 bg-[var(--pink)]"
        />

        {/* Header */}
        <header
          className={`flex items-center justify-between gap-2 border-b px-4 py-3 shrink-0 ${
            isNight
              ? 'border-[var(--border-dark)] bg-[#0E0E13]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-tint)]'
          }`}
        >
          <div className="min-w-0 space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
              {t.chat.assistantEyebrow}
              {config.mode === 'admin_preview' ? ` · ${t.chat.previewBadge}` : ''}
            </p>
            <h2
              id="df-chat-title"
              className="truncate text-sm font-extrabold tracking-tight text-[var(--text-primary)]"
            >
              {displayName}
            </h2>
            <p className="truncate text-[11.5px] text-[var(--text-muted)]">
              {t.chat.headerSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && !isUnavailable && (
              <button
                type="button"
                onClick={onReset}
                aria-label={t.chat.startNewChatAria}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[12px] border px-2.5 text-xs font-semibold tracking-tight cursor-pointer transition-colors duration-[var(--dur-fast)] ${
                  isNight
                    ? 'border-[var(--border-dark)] text-[#F4F4F6] hover:border-[var(--pink)] hover:bg-white/5'
                    : 'border-[var(--border-strong)] text-[#0B0B0F] hover:border-[var(--pink)] hover:bg-black/5'
                }`}
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.chat.newChat}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onMinimize}
              aria-label={t.chat.minimizeAssistantAria}
              title={t.chat.minimizeTitle}
              className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[12px] border border-transparent text-[var(--text-primary)] cursor-pointer transition-colors duration-[var(--dur-fast)] ${
                isNight
                  ? 'hover:bg-white/6 hover:border-[var(--border-dark)]'
                  : 'hover:bg-black/5 hover:border-[var(--border-subtle)]'
              }`}
            >
              <Minus aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.chat.closeAssistantAria}
              title={t.chat.closeTitle}
              className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[12px] border border-transparent text-[var(--text-primary)] cursor-pointer transition-colors duration-[var(--dur-fast)] ${
                isNight
                  ? 'hover:bg-white/6 hover:border-[var(--border-dark)]'
                  : 'hover:bg-black/5 hover:border-[var(--border-subtle)]'
              }`}
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Screen reader polite status region */}
        <p className="sr-only" aria-live="polite">
          {statusAnnouncement}
        </p>

        {/* Scrollable Conversation / Status Area */}
        <div className="relative flex-1 min-h-0 flex flex-col">
          <div
            ref={scrollContainerRef}
            onScroll={handleContainerScroll}
            className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
          >
            {isLoadingConfig ? (
              <div className="space-y-3">
                <div style={assistantSurfaceVars} className={assistantCardClass}>
                  <p className="text-sm leading-relaxed">{t.chat.checkingAvailability}</p>
                </div>
              </div>
            ) : isUnavailable ? (
              <div className="space-y-4">
                <div
                  style={assistantSurfaceVars}
                  className={`rounded-[12px] border p-4 space-y-2 ${
                    isNight
                      ? 'border-[var(--border-dark)] bg-[#1B1B24] text-[#F4F4F6]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[#0B0B0F]'
                  }`}
                >
                  <p className="df-eyebrow">
                    {t.chat.offlineEyebrow}
                  </p>
                  <h3 className="text-base font-extrabold tracking-tight text-[var(--text-primary)]">
                    {t.chat.offlineHeading}
                  </h3>
                  <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--text-muted)]">
                    {t.chat.offlineBody}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    {t.chat.exploreCapabilities}
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
                    <Link
                      to={localePath('/services/intelligence')}
                      onClick={onClose}
                      className="flex min-h-[44px] items-center justify-between rounded-[12px] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] hover:border-[var(--pink)] transition-colors"
                    >
                      <span>{t.nav.intelligence}</span>
                      <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 rtl:-scale-x-100" />
                    </Link>
                    <Link
                      to={localePath('/services')}
                      onClick={onClose}
                      className="flex min-h-[44px] items-center justify-between rounded-[12px] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] hover:border-[var(--pink)] transition-colors"
                    >
                      <span>{t.chat.allPracticesLink}</span>
                      <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 rtl:-scale-x-100" />
                    </Link>
                    <Link
                      to={localePath('/studio')}
                      onClick={onClose}
                      className="flex min-h-[44px] items-center justify-between rounded-[12px] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] hover:border-[var(--pink)] transition-colors"
                    >
                      <span>{t.nav.studio}</span>
                      <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 rtl:-scale-x-100" />
                    </Link>
                    <Link
                      to={localePath('/hospitality')}
                      onClick={onClose}
                      className="flex min-h-[44px] items-center justify-between rounded-[12px] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] hover:border-[var(--pink)] transition-colors"
                    >
                      <span>{t.nav.hospitality}</span>
                      <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 rtl:-scale-x-100" />
                    </Link>
                  </div>
                </div>

                <Link
                  to={localePath(config.handoffPath)}
                  onClick={onClose}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--pink)] px-5 py-2.5 text-sm font-semibold tracking-tight text-[#07070A] hover:bg-[var(--pink-hi)] transition-colors"
                >
                  <span>{t.chat.contactFullSquad}</span>
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4 rtl:-scale-x-100" />
                </Link>
              </div>
            ) : messages.length === 0 ? (
              <div className="space-y-4">
                <p
                  className="border-s-2 border-[var(--pink)] ps-3 py-0.5 text-xs leading-relaxed text-[var(--text-muted)]"
                >
                  {t.chat.inlineDisclaimer}
                </p>

                <div style={assistantSurfaceVars} className={assistantCardClass}>
                  <p className="text-[14.5px] leading-[1.65] text-[var(--text-primary)]">
                    {displayWelcome}
                  </p>
                </div>

                {visibleSuggestions.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                      {t.chat.suggestedQuestions}
                    </p>
                    <div className="flex flex-col gap-2" role="list">
                      {visibleSuggestions.map((q, idx) => (
                        <button
                          key={q}
                          ref={(el) => {
                            suggestedBtnRefs.current[idx] = el;
                          }}
                          type="button"
                          disabled={isStreaming}
                          onClick={() => {
                            stickToBottomRef.current = true;
                            setIsScrolledUp(false);
                            onSend(q);
                          }}
                          onKeyDown={(e) => handleSuggestionKeyDown(idx, e)}
                          className={`group flex min-h-[44px] items-center justify-between gap-2 rounded-[12px] border px-3.5 py-2.5 text-start text-[13.5px] font-semibold cursor-pointer transition-colors duration-[var(--dur-fast)] ${
                            isNight
                              ? 'border-[var(--border-dark)] bg-[#1B1B24] text-[#F4F4F6] hover:border-[var(--pink)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[#0B0B0F] hover:border-[var(--pink)]'
                          }`}
                        >
                          <span>{q}</span>
                          <ArrowUpRight
                            aria-hidden="true"
                            className="h-3.5 w-3.5 shrink-0 opacity-50 transition-opacity group-hover:opacity-100 rtl:-scale-x-100"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg, idx) => {
                  const isUser = msg.role === 'user';
                  const isLastAssistantStreaming =
                    !isUser && isStreaming && idx === messages.length - 1;

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                    >
                      <span className="mb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-subtle)]">
                        {isUser ? t.chat.userSpeaker : t.chat.assistantSpeaker}
                      </span>

                      {isUser ? (
                        <div
                          className={`max-w-[88%] rounded-[12px] border px-4 py-2.5 text-[14.5px] leading-[1.6] ${
                            isNight
                              ? 'border-[var(--pink)]/40 bg-[rgba(226,51,137,0.12)] text-[#F4F4F6]'
                              : 'border-[#0B0B0F] bg-[#0B0B0F] text-[#F4F4F6]'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words font-medium">
                            {msg.content}
                          </p>
                        </div>
                      ) : (
                        <div style={assistantSurfaceVars} className={assistantCardClass}>
                          {msg.content ? (
                            <div>
                              <SafeMessageContent content={msg.content} onNavigate={onClose} />
                              {isLastAssistantStreaming && (
                                <span aria-hidden="true" className="df-chat-caret" />
                              )}
                            </div>
                          ) : (
                            <div
                              role="status"
                              aria-label={t.chat.thinkingAria}
                              className="space-y-2 py-0.5 min-w-[180px]"
                            >
                              <div className="h-[2px] w-full overflow-hidden bg-[var(--border-subtle)]">
                                <div className="df-chat-progress h-full w-full" />
                              </div>
                              <p className="text-xs font-medium text-[var(--text-muted)]">
                                {t.chat.thinkingAria}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {error && (
                  <div
                    role="alert"
                    className="rounded-[12px] border border-[var(--status-error)] bg-[var(--bg-tint)] p-3.5 text-xs text-[var(--text-primary)] space-y-2.5"
                  >
                    <p className="font-semibold text-[var(--status-error)]">{error}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      {canRetry && (
                        <button
                          type="button"
                          onClick={onRetry}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-page)] px-3.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--pink)] cursor-pointer"
                        >
                          <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>{t.chat.retry}</span>
                        </button>
                      )}
                      <Link
                        to={localePath(config.handoffPath)}
                        onClick={() => {
                          track('chat_handoff', { destination: 'contact_form' });
                          onClose();
                        }}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-page)] px-3.5 text-xs font-bold text-[var(--link-accent)] hover:opacity-80"
                      >
                        <span>{t.chat.contactSquad}</span>
                        <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 rtl:-scale-x-100" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Jump to latest button when scrolled up */}
          {isScrolledUp && messages.length > 0 && !isUnavailable && (
            <div className="pointer-events-none absolute bottom-3 inset-x-0 flex justify-center z-20">
              <button
                type="button"
                onClick={jumpToLatest}
                className="pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[var(--border-dark-strong)] bg-[#14141B] px-4 py-1 text-xs font-bold text-[#F4F4F6] shadow-[0_8px_20px_rgba(0,0,0,0.42)] hover:border-[var(--pink)] cursor-pointer transition-colors duration-[var(--dur-fast)]"
              >
                <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{t.chat.jumpToLatest}</span>
              </button>
            </div>
          )}
        </div>

        {/* Persistent Composer Footer — always visible and clearly anchored */}
        <footer
          data-testid="df-chat-composer"
          className={`relative border-t px-3.5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2 shrink-0 ${
            isNight
              ? 'border-[var(--border-dark)] bg-[#0E0E13]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-tint)]'
          }`}
        >
          <div className="flex items-end gap-2">
            <div className="flex-1 min-w-0">
              <label htmlFor="df-chat-input" className="sr-only">
                {t.chat.askLabelPrefix} {displayName}
              </label>
              <textarea
                ref={inputRef}
                id="df-chat-input"
                rows={1}
                disabled={isStreaming || isUnavailable || isLoadingConfig}
                maxLength={config.maxInputChars}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  isUnavailable
                    ? t.chat.placeholderOffline
                    : isLoadingConfig
                      ? t.chat.placeholderLoading
                      : t.chat.placeholderActive
                }
                aria-disabled={isStreaming || isUnavailable || isLoadingConfig}
                className={`w-full min-h-[44px] max-h-[116px] resize-none rounded-[12px] border px-3.5 py-2.5 text-[14.5px] leading-snug focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] focus-visible:outline-offset-2 ${
                  isUnavailable || isLoadingConfig
                    ? 'border-[var(--border-strong)] bg-[var(--bg-tint)] text-[var(--text-muted)] placeholder:text-[var(--text-muted)] cursor-not-allowed'
                    : 'border-[var(--border-strong)] bg-[var(--input-bg)] text-[var(--input-text)] placeholder:text-[var(--text-subtle)] disabled:opacity-60'
                }`}
              />
            </div>

            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                aria-label={t.chat.stopGeneratingAria}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-[var(--border-dark-strong)] bg-[#14141B] text-[#F4F4F6] cursor-pointer hover:border-[var(--pink)]"
              >
                <Square aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isUnavailable || isLoadingConfig || !draft.trim()}
                aria-label={t.chat.sendMessageAria}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-[var(--pink)] bg-[var(--pink)] text-[#07070A] hover:bg-[var(--pink-hi)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors duration-[var(--dur-fast)]"
              >
                <Send aria-hidden="true" className="h-4 w-4 rtl:-scale-x-100" />
              </button>
            )}
          </div>

          {/* Single collapsed disclaimer line + popover trigger + near-limit counter + team handoff */}
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => setDisclaimerOpen((v) => !v)}
                aria-expanded={disclaimerOpen}
                aria-label={t.chat.toggleDisclaimerAria}
                className="inline-flex min-h-[44px] items-center gap-1.5 min-w-0 text-start text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <Info aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {isUnavailable
                    ? t.chat.disclaimerOfflineShort
                    : displayDisclaimer}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {nearLimit && (
                <span
                  className="tabular-nums text-[var(--text-subtle)]"
                  aria-label={`${remaining} ${t.chat.charactersRemainingSuffix}`}
                >
                  {draft.length}/{config.maxInputChars}
                </span>
              )}
              {(() => {
                const whatsappUrl = getWhatsAppUrl();
                return whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => track('chat_handoff', { destination: 'whatsapp' })}
                    className="inline-flex min-h-[44px] items-center gap-1 text-xs font-bold text-[var(--link-accent)] hover:opacity-80"
                  >
                    <span>{t.contact.whatsapp}</span>
                    <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 rtl:-scale-x-100" />
                  </a>
                ) : null;
              })()}
              <Link
                to={localePath(config.handoffPath)}
                onClick={() => {
                  track('chat_handoff', { destination: 'contact_form' });
                  onClose();
                }}
                className="inline-flex min-h-[44px] items-center gap-1 text-xs font-bold text-[var(--link-accent)] hover:opacity-80"
              >
                <span>{t.chat.talkToSquad}</span>
                <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 rtl:-scale-x-100" />
              </Link>
            </div>
          </div>

          {disclaimerOpen && (
            <div
              role="note"
              className={`absolute bottom-full inset-x-3.5 mb-2 rounded-[12px] border p-3 text-xs leading-relaxed shadow-[0_12px_28px_rgba(0,0,0,0.28)] z-30 ${
                isNight
                  ? 'border-[var(--border-dark-strong)] bg-[#14141B] text-[#F4F4F6]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[#0B0B0F]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p>
                  {isUnavailable
                    ? t.chat.disclaimerOfflineLong
                    : displayDisclaimer}
                </p>
                <button
                  type="button"
                  onClick={() => setDisclaimerOpen(false)}
                  aria-label={t.chat.dismissDisclaimerAria}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </footer>
      </div>
    </>
  );
}
