import OpenAI from "openai";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { logger } from "../../utils/logger";
import type { LLMMessage, LLMProvider, LLMResponse, LLMToolDefinition } from "./provider";

/** Groq exposes an OpenAI-compatible chat-completions API, including tool calling. */
export class GroqProvider implements LLMProvider {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor(apiKey: string, model: string) {
    this.client = new OpenAI({
      apiKey,
      baseURL: "https://api.groq.com/openai/v1",
      // Groq is called from the server only; never forward this client to the browser.
      timeout: 60_000,
      maxRetries: 1,
    });
    this.model = model;
  }

  async chat(messages: LLMMessage[], tools?: LLMToolDefinition[]): Promise<LLMResponse> {
    try {
      const completion = await this.client.chat.completions.create({
        model: this.model,
        messages: messages.map(
          (message): OpenAI.Chat.Completions.ChatCompletionMessageParam => {
            if (message.role === "tool") {
              return {
                role: "tool",
                content: message.content ?? "",
                tool_call_id: message.tool_call_id ?? "",
              };
            }
            if (message.role === "assistant" && message.tool_calls?.length) {
              return {
                role: "assistant",
                content: message.content,
                tool_calls: message.tool_calls.map((call) => ({
                  id: call.id,
                  type: "function" as const,
                  function: { name: call.name, arguments: call.arguments },
                })),
              };
            }
            return { role: message.role, content: message.content ?? "" };
          },
        ),
        ...(tools?.length
          ? {
              tools: tools.map(
                (tool): OpenAI.Chat.Completions.ChatCompletionTool => ({
                  type: "function",
                  function: {
                    name: tool.name,
                    description: tool.description,
                    parameters: tool.parameters,
                  },
                }),
              ),
              tool_choice: "auto" as const,
            }
          : {}),
        temperature: 0.2,
        max_completion_tokens: 1024,
      });

      const choice = completion.choices[0];
      const toolCalls = (choice?.message.tool_calls ?? []).flatMap((call) =>
        call.type === "function"
          ? [{ id: call.id, name: call.function.name, arguments: call.function.arguments }]
          : [],
      );

      return { content: choice?.message.content ?? null, toolCalls };
    } catch (error) {
      logger.error("Groq request failed", {
        message: error instanceof Error ? error.message : String(error),
        model: this.model,
      });
      throw new AppError(502, "INTERNAL", "The assistant is temporarily unavailable");
    }
  }
}

export function createGroqProvider(): LLMProvider {
  if (!env.GROQ_API_KEY || /replace|your-|here/i.test(env.GROQ_API_KEY)) {
    throw new AppError(500, "INTERNAL", "GROQ_API_KEY is not configured");
  }
  return new GroqProvider(env.GROQ_API_KEY, env.GROQ_MODEL);
}
