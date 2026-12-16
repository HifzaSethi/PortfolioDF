import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquare, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { hasFunctionalConsentCookie } from '../../context/ConsentContext';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { track } from '../../lib/analytics';
import { getSupabaseClient } from '../../lib/supabase';
import { useT } from '../../i18n/useLanguage';
import { ChatPanel } from './ChatPanel';
import {
  DEFAULT_MAX_HISTORY_MESSAGES,
  DEFAULT_MAX_INPUT_CHARS,
  fetchPublicChatConfig,
  type PublicChatConfig,
} from './chatApi';
import { useChat } from './useChat';

const SEEN_STORAGE_KEY = 'df-chat-launcher-seen';
const PANEL_TRANSITION_MS = 520;
const REDUCED_TRANSITION_MS = 120;

const UNAVAILABLE_DISPLAY_CONFIG: PublicChatConfig = {
  visible: false,
  mode: 'off',
  assistantName: 'Digital Field. Assistant',
  welcomeMessage:
    "Ask about Digital Field.'s Intelligence Framework, five practices, DF. Studio, or hospitality capabilities.",
  suggestedQuestions: [],
  disclaimer:
    "AI assistant. Replies use Digital Field.'s published information only — no pricing, commitments, or client names.",
  handoffPath: '/contact',
  maxInputChars: DEFAULT_MAX_INPUT_CHARS,
  maxHistoryMessages: DEFAULT_MAX_HISTORY_MESSAGES,
};

function readSeenFlag(): boolean {
  if (typeof window === 'undefined' || !hasFunctionalConsentCookie()) return false;
  try {
    return window.sessionStorage.getItem(SEEN_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function ChatWidget() {
  const [config, setConfig] = useState<PublicChatConfig | null>(null);
  const [configStatus, setConfigStatus] = useState<'idle' | 'loading' | 'ready' | 'unavailable'>('idle');
  const [panelState, setPanelState] = useState<'closed' | 'open' | 'closing'>('closed');
  const [hasSeen, setHasSeen] = useState(readSeenFlag);
  const [isCtaInView, setIsCtaInView] = useState(false);
  const [originPx, setOriginPx] = useState<{ x: string; y: string }>({ x: '90%', y: '94%' });

  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const prevStateRef = useRef(panelState);

  const { pathname } = useLocation();
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const t = useT();

  const loadConfig = useCallback(async (signal?: AbortSignal) => {
    setConfigStatus('loading');
    const nextConfig = await fetchPublicChatConfig(signal);
    if (signal?.aborted) return;
    setConfig(nextConfig);
    setConfigStatus(nextConfig && nextConfig.visible ? 'ready' : 'unavailable');
  }, []);

  // Load config only when mounted (Layout ensures Functional consent is granted)
  useEffect(() => {
    const controller = new AbortController();
    void loadConfig(controller.signal);

    const supabase = getSupabaseClient();
    const authSub = supabase?.auth.onAuthStateChange((event) => {
      if (event === 'INITIAL_SESSION') return;
      void loadConfig();
    });

    return () => {
      controller.abort();
      authSub?.data.subscription.unsubscribe();
    };
  }, [loadConfig]);

  // Hide the closed launcher smoothly whenever the closing CTA band is visible
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      setIsCtaInView(false);
      return;
    }

    let observer: IntersectionObserver | null = null;
    const attach = () => {
      const targets = document.querySelectorAll('[data-cta-band="true"]');
      if (targets.length === 0) {
        setIsCtaInView(false);
        return;
      }
      observer = new IntersectionObserver(
        (entries) => {
          setIsCtaInView(entries.some((entry) => entry.isIntersecting));
        },
        { threshold: 0.08 }
      );
      targets.forEach((el) => observer?.observe(el));
    };

    const timer = window.setTimeout(attach, 180);
    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const effectiveConfig = config ?? UNAVAILABLE_DISPLAY_CONFIG;

  const {
    messages,
    isStreaming,
    error,
    statusAnnouncement,
    canRetry,
    sendMessage,
    stopStreaming,
    retryLast,
    resetChat,
  } = useChat(configStatus === 'ready' ? config : null);

  const computeLauncherOrigin = useCallback(() => {
    if (typeof window === 'undefined') {
      return { x: '90%', y: '94%' };
    }
    const isRtl = document.documentElement.dir === 'rtl';
    if (isRtl) {
      return window.innerWidth >= 640 ? { x: '10%', y: '95%' } : { x: '12%', y: '94%' };
    }
    return window.innerWidth >= 640 ? { x: '90%', y: '95%' } : { x: '88%', y: '94%' };
  }, []);

  const openPanel = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOriginPx(computeLauncherOrigin());
    setPanelState('open');
    setHasSeen(true);
    track('chat_open');
    if (hasFunctionalConsentCookie()) {
      try {
        window.sessionStorage.setItem(SEEN_STORAGE_KEY, '1');
      } catch {
        // Ignore storage access errors
      }
    }
  }, [computeLauncherOrigin]);

  const closePanel = useCallback(() => {
    if (panelState === 'closed' || panelState === 'closing') return;
    setOriginPx(computeLauncherOrigin());
    setPanelState('closing');

    const delay = reducedMotion ? REDUCED_TRANSITION_MS : PANEL_TRANSITION_MS;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setPanelState('closed');
    }, delay);
  }, [computeLauncherOrigin, panelState, reducedMotion]);

  useEffect(() => {
    if (prevStateRef.current !== 'closed' && panelState === 'closed') {
      launcherRef.current?.focus();
    }
    prevStateRef.current = panelState;
  }, [panelState]);

  // Do not render launcher or widget when admin mode is off / unavailable
  if (configStatus !== 'ready' || !config?.visible) {
    return null;
  }

  const isExpanded = panelState === 'open';
  const showPanel = panelState !== 'closed';
  const isNight = theme === 'night';
  const hideLauncher = isCtaInView && panelState === 'closed';

  return (
    <>
      {showPanel && (
        <ChatPanel
          config={effectiveConfig}
          isLoadingConfig={false}
          isUnavailable={false}
          messages={messages}
          isStreaming={isStreaming}
          error={error}
          statusAnnouncement={statusAnnouncement}
          canRetry={canRetry}
          isClosing={panelState === 'closing'}
          origin={originPx}
          onClose={closePanel}
          onMinimize={closePanel}
          onSend={(text) => void sendMessage(text)}
          onStop={stopStreaming}
          onRetry={() => void retryLast()}
          onReset={resetChat}
        />
      )}

      <div
        className={`fixed bottom-[max(0.875rem,env(safe-area-inset-bottom))] end-[max(0.875rem,env(safe-area-inset-right))] sm:bottom-[max(1.25rem,env(safe-area-inset-bottom))] sm:end-[max(1.25rem,env(safe-area-inset-right))] z-[60] flex items-center gap-2.5 pointer-events-none transition-[opacity,transform] duration-[var(--dur-base)] ease-[var(--ease-out)] ${
          hideLauncher ? 'opacity-0 translate-y-3' : 'opacity-100 translate-y-0'
        }`}
      >
        {!hasSeen && panelState === 'closed' && !hideLauncher && (
          <span
            aria-hidden="true"
            className={`relative z-10 pointer-events-none hidden sm:inline-flex items-center rounded-[10px] border px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] backdrop-blur-md transition-opacity duration-[var(--dur-base)] ease-[var(--ease-out)] ${
              isNight
                ? 'border-[var(--border-dark-strong)] bg-[var(--black)]/94 text-[var(--white)] shadow-[0_8px_24px_rgba(0,0,0,0.55)]'
                : 'border-[var(--border-strong)] bg-[var(--black)]/94 text-[var(--white)] shadow-[0_8px_20px_rgba(1,1,2,0.18)]'
            }`}
          >
            {t.chat.askDfBadge}
          </span>
        )}

        <button
          ref={launcherRef}
          type="button"
          data-testid="df-chat-launcher"
          tabIndex={hideLauncher ? -1 : 0}
          aria-hidden={hideLauncher}
          disabled={hideLauncher}
          onClick={() => (isExpanded ? closePanel() : openPanel())}
          aria-haspopup="dialog"
          aria-expanded={isExpanded}
          aria-label={isExpanded ? t.chat.closeAssistantAria : t.chat.openAssistantAria}
          className={`${
            hideLauncher ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'
          } relative z-10 inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-[12px] border backdrop-blur-md transition-[background-color,border-color,box-shadow,translate,opacity] duration-[var(--dur-base)] ease-[var(--ease-out)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] focus-visible:outline-offset-4 ${
            isNight
              ? 'border-[var(--border-dark-strong)] bg-[var(--bg-elevated)]/96 text-[var(--white)] shadow-[inset_0_1px_0_rgba(244,241,234,0.14),0_12px_32px_rgba(0,0,0,0.72)] hover:border-[var(--purple-soft)] hover:bg-[var(--black)]'
              : 'border-[var(--black)]/30 bg-[var(--black)]/96 text-[var(--white)] shadow-[inset_0_1px_0_rgba(244,241,234,0.14),0_10px_28px_rgba(1,1,2,0.22)] hover:border-[var(--blue)] hover:bg-[var(--black)]'
          }`}
        >
          {isExpanded ? (
            <X aria-hidden="true" className="h-5 w-5 shrink-0" />
          ) : (
            <MessageSquare aria-hidden="true" className="h-5 w-5 shrink-0" />
          )}
        </button>
      </div>
    </>
  );
}

export default ChatWidget;
