import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquare, X } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { getSupabaseClient } from '../../lib/supabase';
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
    "AI assistant. Answers are based on Digital Field.'s published information. For proposals and pricing, contact the team.",
  handoffPath: '/contact',
  maxInputChars: DEFAULT_MAX_INPUT_CHARS,
  maxHistoryMessages: DEFAULT_MAX_HISTORY_MESSAGES,
};

function readSeenFlag(): boolean {
  if (typeof window === 'undefined') return false;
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
  const [originPx, setOriginPx] = useState<{ x: string; y: string }>({ x: '90%', y: '94%' });

  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const prevStateRef = useRef(panelState);
  const configRequestedRef = useRef(false);

  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();

  const loadConfig = useCallback(async (signal?: AbortSignal) => {
    setConfigStatus('loading');
    const nextConfig = await fetchPublicChatConfig(signal);
    if (signal?.aborted) return;
    setConfig(nextConfig);
    setConfigStatus(nextConfig && nextConfig.visible ? 'ready' : 'unavailable');
  }, []);

  const ensureConfigLoaded = useCallback(() => {
    if (configRequestedRef.current) return;
    configRequestedRef.current = true;
    void loadConfig();
  }, [loadConfig]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    const authSub = supabase?.auth.onAuthStateChange((event) => {
      if (event === 'INITIAL_SESSION' || !configRequestedRef.current) return;
      void loadConfig();
    });

    return () => {
      authSub?.data.subscription.unsubscribe();
    };
  }, [loadConfig]);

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
    return window.innerWidth >= 640 ? { x: '90%', y: '95%' } : { x: '88%', y: '94%' };
  }, []);

  const openPanel = useCallback(() => {
    ensureConfigLoaded();
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOriginPx(computeLauncherOrigin());
    setPanelState('open');
    setHasSeen(true);
    try {
      window.sessionStorage.setItem(SEEN_STORAGE_KEY, '1');
    } catch {
      // Ignore storage access errors
    }
  }, [computeLauncherOrigin, ensureConfigLoaded]);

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

  const isExpanded = panelState === 'open';
  const showPanel = panelState !== 'closed';
  const isNight = theme === 'night';

  return (
    <>
      {showPanel && (
        <ChatPanel
          config={effectiveConfig}
          isLoadingConfig={configStatus === 'idle' || configStatus === 'loading'}
          isUnavailable={configStatus === 'unavailable'}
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

      <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] sm:bottom-[max(1.25rem,env(safe-area-inset-bottom))] sm:right-[max(1.25rem,env(safe-area-inset-right))] z-[60] flex items-center gap-2.5 pointer-events-none">
        {!hasSeen && panelState === 'closed' && (
          <span
            aria-hidden="true"
            className={`relative z-10 pointer-events-none hidden sm:inline-flex items-center rounded-[10px] border px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] backdrop-blur-md transition-opacity duration-[var(--dur-base)] ease-[var(--ease-out)] ${
              isNight
                ? 'border-[var(--border-dark-strong)] bg-[#050609]/94 text-[var(--off-white)] shadow-[0_8px_24px_rgba(0,0,0,0.55)]'
                : 'border-[var(--border-strong)] bg-[#0B0C0F]/94 text-[var(--off-white)] shadow-[0_8px_20px_rgba(11,12,15,0.18)]'
            }`}
          >
            Ask DF.
          </span>
        )}

        <button
          ref={launcherRef}
          type="button"
          data-testid="df-chat-launcher"
          onClick={() => (isExpanded ? closePanel() : openPanel())}
          aria-haspopup="dialog"
          aria-expanded={isExpanded}
          aria-label={
            isExpanded
              ? `Close ${effectiveConfig.assistantName}`
              : `Open ${effectiveConfig.assistantName}`
          }
          className={`pointer-events-auto relative z-10 inline-flex h-12 w-12 sm:h-13 sm:w-13 items-center justify-center rounded-[12px] border backdrop-blur-md cursor-pointer transition-[background-color,border-color,box-shadow,translate,opacity] duration-[var(--dur-base)] ease-[var(--ease-out)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] focus-visible:outline-offset-4 ${
            isNight
              ? 'border-[var(--border-dark-strong)] bg-[#11141E]/96 text-[var(--off-white)] shadow-[inset_0_1px_0_rgba(244,241,234,0.16),0_12px_32px_rgba(0,0,0,0.72),0_0_22px_rgba(179,79,255,0.20)] hover:border-[var(--violet)] hover:bg-[#050609]'
              : 'border-[var(--near-black)]/30 bg-[#0B0C0F]/96 text-[var(--off-white)] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_10px_28px_rgba(11,12,15,0.22)] hover:border-[var(--electric-blue)] hover:bg-[#050609]'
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
