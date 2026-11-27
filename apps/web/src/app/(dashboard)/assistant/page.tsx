"use client";

import { ChatWindow } from "@/components/chat/ChatWindow";
import { ConversationSidebar } from "@/components/chat/ConversationSidebar";
import { LoadingState } from "@/components/ui/States";
import { useChat } from "@/hooks/useChat";

export default function AssistantPage() {
  const {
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
  } = useChat();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Assistant</h1>
        <p className="mt-1 text-sm text-slate-500">
          Ask questions or make changes. Tool calls are shown inline so you can see every action.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {lastMutations.length > 0 && (
        <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          Leads updated ({lastMutations.join(", ")}). The leads list has been refreshed.
        </div>
      )}

      <div className="flex h-[calc(100vh-14rem)] min-h-[32rem] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white sm:flex-row">
        <ConversationSidebar
          conversations={conversations}
          activeId={activeId}
          loading={loadingList}
          onSelect={(id) => void selectConversation(id)}
          onNew={startNew}
        />
        <div className="flex min-h-0 flex-1 flex-col">
          {loadingMessages ? (
            <LoadingState label="Loading conversation…" />
          ) : (
            <ChatWindow messages={messages} sending={sending} onSend={send} />
          )}
        </div>
      </div>
    </div>
  );
}
