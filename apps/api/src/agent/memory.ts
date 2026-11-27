import { MessageRole, Prisma } from "@prisma/client";
import { chatRepository } from "../modules/chat/repository";
import type { LLMToolCall, LLMMessage } from "./llm/provider";

function parseToolCalls(value: Prisma.JsonValue | null): LLMToolCall[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const calls = value.flatMap((item) => {
    if (typeof item !== "object" || item === null || Array.isArray(item)) return [];
    const candidate = item as Record<string, unknown>;
    if (
      typeof candidate.id !== "string" ||
      typeof candidate.name !== "string" ||
      typeof candidate.arguments !== "string"
    ) {
      return [];
    }
    return [{ id: candidate.id, name: candidate.name, arguments: candidate.arguments }];
  });
  return calls.length > 0 ? calls : undefined;
}

export async function loadHistory(conversationId: string): Promise<LLMMessage[]> {
  const messages = await chatRepository.listMessages(conversationId);
  return messages.map((message) => {
    if (message.role === MessageRole.tool) {
      return {
        role: "tool",
        content: message.content,
        tool_call_id: message.toolCallId ?? "",
      };
    }
    if (message.role === MessageRole.assistant) {
      const tool_calls = parseToolCalls(message.toolCalls);
      return { role: "assistant", content: message.content, ...(tool_calls ? { tool_calls } : {}) };
    }
    return { role: "user", content: message.content };
  });
}

export function appendUserMessage(conversationId: string, content: string): Promise<void> {
  return chatRepository.addMessages(conversationId, [
    { role: MessageRole.user, content },
  ]);
}

export function appendAssistantMessage(
  conversationId: string,
  content: string | null,
  toolCalls?: LLMToolCall[],
): Promise<void> {
  return chatRepository.addMessages(conversationId, [
    {
      role: MessageRole.assistant,
      content: content ?? "",
      toolCalls: toolCalls ? (toolCalls as unknown as Prisma.InputJsonValue) : undefined,
    },
  ]);
}

export function appendToolMessage(
  conversationId: string,
  toolCallId: string,
  content: string,
): Promise<void> {
  return chatRepository.addMessages(conversationId, [
    { role: MessageRole.tool, content, toolCallId },
  ]);
}
