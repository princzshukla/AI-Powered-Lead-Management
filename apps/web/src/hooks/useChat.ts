"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type {
  ChatMessage,
  ChatResponse,
  ConversationDetail,
  ConversationSummary,
} from "@/lib/types";

let leadsChannel: BroadcastChannel | null = null;

function notifyLeadsChanged(mutations: string[]): void {
  try {
    leadsChannel ??= new BroadcastChannel("lead-agent");
    leadsChannel.postMessage({ type: "leads:changed", mutations });
  } catch {
    // BroadcastChannel is optional; same-tab refresh still works.
  }
}

export function useChat() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastMutations, setLastMutations] = useState<string[]>([]);

  const loadConversations = useCallback(async () => {
    try {
      setConversations(await apiFetch<ConversationSummary[]>("/conversations"));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load conversations.");
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  const selectConversation = useCallback(async (id: string) => {
    setActiveId(id);
    setLoadingMessages(true);
    setError(null);
    try {
      const detail = await apiFetch<ConversationDetail>(`/conversations/${id}`);
      setMessages(detail.messages);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load this conversation.");
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  const startNew = useCallback(() => {
    setActiveId(null);
    setMessages([]);
    setError(null);
    setLastMutations([]);
  }, []);

  const send = useCallback(
    async (text: string) => {
      setSending(true);
      setError(null);
      setLastMutations([]);

      const optimisticId = `local-${Date.now()}`;
      setMessages((current) => [
        ...current,
        {
          id: optimisticId,
          role: "user",
          content: text,
          toolCalls: null,
          toolCallId: null,
          createdAt: new Date().toISOString(),
        },
      ]);

      try {
        const result = await apiFetch<ChatResponse>("/chat", {
          method: "POST",
          body: JSON.stringify({
            ...(activeId ? { conversationId: activeId } : {}),
            message: text,
          }),
        });

        setActiveId(result.conversationId);
        const detail = await apiFetch<ConversationDetail>(
          `/conversations/${result.conversationId}`,
        );
        setMessages(detail.messages);
        setLastMutations(result.mutations);
        await loadConversations();

        if (result.mutations.length > 0) {
          const payload = { type: "leads:changed", mutations: result.mutations };
          window.dispatchEvent(new CustomEvent("leads:changed", { detail: payload }));
          // Also notify other open tabs (e.g. a leads table in another tab).
          notifyLeadsChanged(result.mutations);
        }
      } catch (cause) {
        setMessages((current) => current.filter((message) => message.id !== optimisticId));
        setError(cause instanceof Error ? cause.message : "Could not send the message.");
      } finally {
        setSending(false);
      }
    },
    [activeId, loadConversations],
  );

  return {
    conversations,
    activeId,
    messages,
    loadingList,
    loadingMessages,
    sending,
    error,
    lastMutations,
    selectConversation,
    startNew,
    send,
  };
}
