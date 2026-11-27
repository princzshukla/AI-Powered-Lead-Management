import { LeadStatus, Role } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthUser } from "../src/modules/auth/types";
import { leadService } from "../src/modules/leads/service";
import { executeToolCall, getToolDefinitions } from "../src/agent/tools/registry";
import type { LLMToolCall } from "../src/agent/llm/provider";
import { AppError } from "../src/utils/AppError";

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
const call = (name: string, args: unknown): LLMToolCall => ({
  id: "call-1",
  name,
  arguments: JSON.stringify(args),
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe("tool definitions", () => {
  it("exposes every tool with Groq-compatible JSON Schema", () => {
    const definitions = getToolDefinitions();

    expect(definitions.map((tool) => tool.name).sort()).toEqual([
      "add_note",
      "create_lead",
      "delete_lead",
      "get_lead",
      "get_lead_stats",
      "search_leads",
      "update_lead",
      "update_lead_status",
    ]);
    expect(definitions.every((tool) => tool.parameters.type === "object")).toBe(true);
    // Groq rejects boolean exclusiveMinimum (draft-04 style).
    expect(JSON.stringify(definitions)).not.toContain('"exclusiveMinimum":true');
  });
});

describe("executeToolCall", () => {
  it("returns a structured error for invalid arguments", async () => {
    const result = await executeToolCall(call("get_lead", {}), { user });

    expect(result.result.ok).toBe(false);
    expect(result.result.error).toContain("Invalid arguments");
    expect(leadService.getLead).not.toHaveBeenCalled();
  });

  it("returns a structured error for an unknown tool", async () => {
    const result = await executeToolCall(call("drop_database", {}), { user });

    expect(result.result).toEqual({ ok: false, error: "Unknown tool: drop_database" });
  });

  it("passes the signed-in user through to the service", async () => {
    vi.mocked(leadService.getLead).mockResolvedValue({ id: "lead-1" } as never);

    const result = await executeToolCall(call("get_lead", { id: "lead-1" }), { user });

    expect(result.result.ok).toBe(true);
    expect(leadService.getLead).toHaveBeenCalledWith(user, "lead-1");
  });

  it("converts service AppErrors into structured results", async () => {
    vi.mocked(leadService.getLead).mockRejectedValue(AppError.forbidden("Not yours"));

    const result = await executeToolCall(call("get_lead", { id: "lead-1" }), { user });

    expect(result.result).toEqual({ ok: false, error: "Not yours" });
  });

  it("requires confirmation above the bulk threshold", async () => {
    const ids = Array.from({ length: 6 }, (_, index) => `lead-${index}`);

    const before = await executeToolCall(
      call("update_lead_status", { leadIds: ids, status: LeadStatus.WON }),
      { user },
    );
    expect(before.result.ok).toBe(false);
    expect(before.result.error).toContain("CONFIRMATION_REQUIRED");
    expect(leadService.updateLeadStatus).not.toHaveBeenCalled();

    vi.mocked(leadService.updateLeadStatus).mockResolvedValue({ updated: 6 });
    const after = await executeToolCall(
      call("update_lead_status", { leadIds: ids, status: LeadStatus.WON, confirm: true }),
      { user },
    );
    expect(after.result.ok).toBe(true);
    expect(leadService.updateLeadStatus).toHaveBeenCalledWith(
      user,
      { leadIds: ids, status: LeadStatus.WON },
      { actor: "agent" },
    );
  });

  it("requires explicit confirmation for deletion", async () => {
    const before = await executeToolCall(call("delete_lead", { id: "lead-1" }), { user });
    expect(before.result.error).toContain("CONFIRMATION_REQUIRED");
    expect(leadService.deleteLead).not.toHaveBeenCalled();

    vi.mocked(leadService.deleteLead).mockResolvedValue();
    const after = await executeToolCall(
      call("delete_lead", { id: "lead-1", confirm: true }),
      { user },
    );
    expect(after.result.ok).toBe(true);
    expect(leadService.deleteLead).toHaveBeenCalledWith(user, "lead-1");
  });

  it("marks writes with actor: agent", async () => {
    vi.mocked(leadService.updateLead).mockResolvedValue({ id: "lead-1" } as never);

    await executeToolCall(call("update_lead", { id: "lead-1", status: "CONTACTED" }), { user });

    expect(leadService.updateLead).toHaveBeenCalledWith(
      user,
      "lead-1",
      { status: "CONTACTED" },
      { actor: "agent" },
    );
  });
});
