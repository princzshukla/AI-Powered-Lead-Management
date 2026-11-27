import { AGENT } from "../config/constants";
import type { AuthUser } from "../modules/auth/types";
import { chatRepository } from "../modules/chat/repository";
import { AppError } from "../utils/AppError";
import { logger } from "../utils/logger";
import { createGroqProvider } from "./llm/groq";
import type { LLMMessage, LLMProvider } from "./llm/provider";
import { appendAssistantMessage, appendToolMessage, appendUserMessage, loadHistory } from "./memory";
import { SYSTEM_PROMPT } from "./prompt";
import { executeToolCall, getToolDefinitions } from "./tools/registry";

export interface AgentInput {
  user: AuthUser;
  conversationId?: string;
  message: string;
}

export interface AgentResult {
  conversationId: string;
  reply: string;
  /** Write tools that succeeded, so the UI can refresh the leads list. */
  mutations: string[];
}

const WRITE_TOOLS = new Set([
  "create_lead",
  "update_lead",
  "update_lead_status",
  "add_note",
  "delete_lead",
]);

const UNAVAILABLE_REPLY =
  "Sorry, the assistant is temporarily unavailable. Please try again in a moment.";
const LIMIT_REPLY =
  "I reached my action limit before finishing. Please narrow the request or continue in a new message.";

function titleFrom(message: string): string {
  const clean = message.trim().replace(/\s+/g, " ");
  return clean.length > 60 ? `${clean.slice(0, 60)}…` : clean;
}

export async function runAgent(input: AgentInput): Promise<AgentResult> {
  const conversation = input.conversationId
    ? await chatRepository.getConversation(input.user.id, input.conversationId)
    : await chatRepository.createConversation(input.user.id, titleFrom(input.message));

  if (!conversation) throw AppError.notFound("Conversation not found");

  await appendUserMessage(conversation.id, input.message);
  const mutations: string[] = [];

  let provider: LLMProvider;
  try {
    provider = createGroqProvider();
  } catch (error) {
    logger.error("Agent provider unavailable", {
      message: error instanceof Error ? error.message : String(error),
    });
    await appendAssistantMessage(conversation.id, UNAVAILABLE_REPLY);
    return { conversationId: conversation.id, reply: UNAVAILABLE_REPLY, mutations };
  }

  const messages: LLMMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...(await loadHistory(conversation.id)),
  ];
  const tools = getToolDefinitions();

  for (let iteration = 0; iteration < AGENT.MAX_ITERATIONS; iteration += 1) {
    let response;
    try {
      response = await provider.chat(messages, tools);
    } catch {
      await appendAssistantMessage(conversation.id, UNAVAILABLE_REPLY);
      return { conversationId: conversation.id, reply: UNAVAILABLE_REPLY, mutations };
    }

    if (response.toolCalls.length === 0) {
      const reply = response.content?.trim() || "I couldn't produce a response. Please try again.";
      await appendAssistantMessage(conversation.id, reply);
      return { conversationId: conversation.id, reply, mutations };
    }

    await appendAssistantMessage(conversation.id, response.content, response.toolCalls);
    messages.push({
      role: "assistant",
      content: response.content,
      tool_calls: response.toolCalls,
    });

    for (const call of response.toolCalls) {
      const result = await executeToolCall(call, { user: input.user });
      if (WRITE_TOOLS.has(call.name) && result.result.ok) mutations.push(call.name);
      const content = JSON.stringify(result);
      await appendToolMessage(conversation.id, call.id, content);
      messages.push({ role: "tool", tool_call_id: call.id, content });
    }
  }

  await appendAssistantMessage(conversation.id, LIMIT_REPLY);
  return { conversationId: conversation.id, reply: LIMIT_REPLY, mutations };
}
