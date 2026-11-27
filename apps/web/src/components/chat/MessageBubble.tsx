"use client";

import type { ChatMessage } from "@/lib/types";
import { ToolCallCard, ToolResultCard } from "./ToolCallCard";

export function MessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === "tool") {
    return (
      <div className="pl-6 sm:pl-10">
        <ToolResultCard content={message.content} />
      </div>
    );
  }

  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] space-y-2 rounded-2xl px-4 py-2.5 text-sm ${
          isUser
            ? "bg-indigo-600 text-white"
            : "border border-slate-200 bg-white text-slate-800"
        }`}
      >
        {message.content && <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>}
        {message.toolCalls?.map((call) => (
          <ToolCallCard key={call.id} name={call.name} args={call.arguments} />
        ))}
      </div>
    </div>
  );
}
