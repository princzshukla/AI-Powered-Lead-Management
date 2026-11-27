import { Role } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LLMMessage } from "../src/agent/llm/provider";
import { runAgent } from "../src/agent/agent";
import { chatRepository } from "../src/modules/chat/repository";
import type { AuthUser } from "../src/modules/auth/types";
import { leadService } from "../src/modules/leads/service";

const { fakeChat } = vi.hoisted(() => ({ fakeChat: vi.fn() }));

vi.mock("../src/agent/llm/groq", () => ({
  createGroqProvider: () => ({ chat: fakeChat }),
}));

vi.mock("../src/modules/chat/repository", () => ({
  chatRepository: {
    createConversation: vi.fn(),
    getConversation: vi.fn(),
    listMessages: vi.fn(),
    addMessages: vi.fn(),
    listConversations: vi.fn(),
  },
}));

vi.mock("../src/modules/leads/service", () => ({
  leadService: {
    listLeads: vi.fn(),
    getLead: vi.fn(),
    createLead: vi.fn(),
    updateLead: vi.fn(),
    addNote: vi.fn(),
    updateLeadStatus: vi.fn(),
    deleteLead: vi.fn(),
    getLeadStats: vi.fn(),
  },
}));

const user: AuthUser = { id: "user-1", name: "User", email: "user@test.dev", role: Role.ADMIN };
const conversation = {
  id: "conversation-1",
  userId: user.id,
  title: "Test",
  createdAt: new Date("2026-01-01T00:00:00Z"),
};

beforeEach(() => {
  fakeChat.mockReset();
  vi.clearAllMocks();
  vi.mocked(chatRepository.createConversation).mockResolvedValue(conversation);
  vi.mocked(chatRepository.getConversation).mockResolvedValue(conversation);
  vi.mocked(chatRepository.listMessages).mockResolvedValue([]);
  vi.mocked(chatRepository.addMessages).mockResolvedValue(undefined as never);
  vi.mocked(leadService.getLeadStats).mockResolvedValue({
    total: 1,
    byStatus: {
      NEW: 1,
      CONTACTED: 0,
      FOLLOW_UP: 0,
      SITE_VISIT: 0,
      NEGOTIATION: 0,
      WON: 0,
      LOST: 0,
    },
  });
});

describe("runAgent", () => {
  it("persists user and assistant messages for a plain-text reply", async () => {
    fakeChat.mockResolvedValue({ content: "Here you go", toolCalls: [] });

    const result = await runAgent({ user, message: "hello" });

    expect(result).toEqual({
      conversationId: "conversation-1",
      reply: "Here you go",
      mutations: [],
    });
    const saved = vi.mocked(chatRepository.addMessages).mock.calls.flatMap((call) => call[1] ?? []);
    expect(saved.map((message) => message.role)).toEqual(["user", "assistant"]);
  });

  it("replays tool results to the model on the next iteration", async () => {
    fakeChat
      .mockResolvedValueOnce({
        content: "",
        toolCalls: [{ id: "tc-1", name: "get_lead_stats", arguments: "{}" }],
      })
      .mockResolvedValueOnce({ content: "1 lead", toolCalls: [] });

    const result = await runAgent({ user, message: "how many leads?" });

    expect(result.reply).toBe("1 lead");
    const secondCallMessages = fakeChat.mock.calls[1]?.[0] as LLMMessage[];
    expect(
      secondCallMessages.some(
        (message) => message.role === "tool" && message.tool_call_id === "tc-1",
      ),
    ).toBe(true);
    const saved = vi.mocked(chatRepository.addMessages).mock.calls.flatMap((call) => call[1] ?? []);
    expect(saved.some((message) => message.role === "tool" && message.toolCallId === "tc-1")).toBe(
      true,
    );
  });

  it("stops after the maximum number of iterations", async () => {
    fakeChat.mockResolvedValue({
      content: "",
      toolCalls: [{ id: "tc-2", name: "get_lead_stats", arguments: "{}" }],
    });

    const result = await runAgent({ user, message: "loop forever" });

    expect(fakeChat).toHaveBeenCalledTimes(8);
    expect(result.reply).toContain("action limit");
  });

  it("returns a friendly message when the LLM call fails", async () => {
    fakeChat.mockRejectedValue(new Error("network down"));

    const result = await runAgent({ user, message: "hello" });

    expect(result.reply).toContain("temporarily unavailable");
  });
});
