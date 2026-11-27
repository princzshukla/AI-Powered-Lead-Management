"use client";

import { formatDate } from "@/lib/format";
import type { ConversationSummary } from "@/lib/types";

interface Props {
  conversations: ConversationSummary[];
  activeId: string | null;
  loading: boolean;
  onSelect: (id: string) => void;
  onNew: () => void;
}

export function ConversationSidebar({ conversations, activeId, loading, onSelect, onNew }: Props) {
  return (
    <aside className="flex w-full flex-col border-b border-slate-200 bg-white sm:w-72 sm:border-b-0 sm:border-r">
      <div className="border-b border-slate-100 p-3">
        <button
          type="button"
          onClick={onNew}
          className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + New chat
        </button>
      </div>

      <div className="max-h-64 flex-1 overflow-y-auto p-2 sm:max-h-none">
        {loading ? (
          <p className="p-3 text-sm text-slate-500">Loading conversations…</p>
        ) : conversations.length === 0 ? (
          <p className="p-3 text-sm text-slate-500">No conversations yet. Start a new chat.</p>
        ) : (
          <ul className="space-y-1">
            {conversations.map((conversation) => (
              <li key={conversation.id}>
                <button
                  type="button"
                  onClick={() => onSelect(conversation.id)}
                  className={`w-full rounded-lg px-3 py-2 text-left ${
                    activeId === conversation.id
                      ? "bg-indigo-50 text-indigo-800"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <p className="truncate text-sm font-medium">{conversation.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatDate(conversation.createdAt)} · {conversation.messageCount} messages
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
