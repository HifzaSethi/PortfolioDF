import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { getSupabaseClient } from '../../lib/supabase';
import { ChatPanel } from './ChatPanel';
import { fetchPublicChatConfig, type PublicChatConfig } from './chatApi';
import { useChat } from './useChat';

const SEEN_STORAGE_KEY = 'df-chat-launcher-seen';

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
  const [isOpen, setIsOpen] = useState(false);
  const [hasSeen, setHasSeen] = useState(readSeenFlag);
  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  const loadConfig = useCallback(async (signal?: AbortSignal) => {
    const nextConfig = await fetchPublicChatConfig(signal);
    if (!signal?.aborted) {
      setConfig(nextConfig);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadConfig(controller.signal);

    const supabase = getSupabaseClient();
    const authSub = supabase?.auth.onAuthStateChange(() => {
      void loadConfig();
    });

    return () => {
      controller.abort();
      authSub?.data.subscription.unsubscribe();
    };
  }, [loadConfig]);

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
  } = useChat(config);

  const openPanel = useCallback(() => {
    setIsOpen(true);
    setHasSeen(true);
    try {
      window.sessionStorage.setItem(SEEN_STORAGE_KEY, '1');
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const closePanel = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    if (wasOpenRef.current && !isOpen) {
      launcherRef.current?.focus();
    }
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  if (!config || !config.visible) {
    return null;
  }

  return (
    <>
      {isOpen && (
        <ChatPanel
          config={config}
          messages={messages}
          isStreaming={isStreaming}
          error={error}
          statusAnnouncement={statusAnnouncement}
          canRetry={canRetry}
          onClose={closePanel}
          onSend={(text) => void sendMessage(text)}
          onStop={stopStreaming}
          onRetry={() => void retryLast()}
          onReset={resetChat}
        />
      )}

      <button
        ref={launcherRef}
        type="button"
        onClick={() => (isOpen ? closePanel() : openPanel())}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={isOpen ? `Close ${config.assistantName}` : `Open ${config.assistantName}`}
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] sm:bottom-[max(1.25rem,env(safe-area-inset-bottom))] sm:right-[max(1.25rem,env(safe-area-inset-right))] z-[60] inline-flex min-h-[44px] min-w-[44px] items-center gap-2 border border-[var(--border-strong)] df-gradient-accent px-3.5 py-2 text-xs font-extrabold uppercase tracking-[0.12em] text-[var(--near-black)] df-slant-block df-interactive shadow-[var(--shadow-subtle)] cursor-pointer"
      >
        <span className="df-unslant flex items-center gap-2">
          <MessageSquare aria-hidden="true" className="h-4 w-4 text-[var(--near-black)]" />
          {!hasSeen && !isOpen && <span>Ask DF.</span>}
        </span>
      </button>
    </>
  );
}

export default ChatWidget;
