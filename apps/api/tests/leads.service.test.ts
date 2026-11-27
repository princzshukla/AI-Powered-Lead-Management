import { ActivityType, LeadStatus, Role } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthUser } from "../src/modules/auth/types";
import { leadRepository } from "../src/modules/leads/repository";
import { leadService } from "../src/modules/leads/service";
import { AppError } from "../src/utils/AppError";

vi.mock("../src/modules/leads/repository", () => ({
  leadRepository: {
    findManyAndCount: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn(),
    userExists: vi.fn(),
    createWithActivity: vi.fn(),
    updateWithActivities: vi.fn(),
    updateManyWithActivities: vi.fn(),
    remove: vi.fn(),
    countByStatus: vi.fn(),
    listActivities: vi.fn(),
  },
}));

const admin: AuthUser = { id: "admin-1", name: "Admin", email: "admin@test.dev", role: Role.ADMIN };
const agent: AuthUser = { id: "agent-1", name: "Agent", email: "agent@test.dev", role: Role.AGENT };

function makeLead(overrides: Record<string, unknown> = {}) {
  return {
    id: "lead-1",
    name: "Test Lead",
    email: "lead@test.dev",
    phone: "9876543210",
    source: "Website",
    propertyType: "3 BHK",
    budget: BigInt(5_000_000),
    location: "Baner, Pune",
    status: LeadStatus.NEW,
    notes: null as string | null,
    assignedToId: "agent-1" as string | null,
    createdById: "admin-1",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}

const createInput = {
  name: "New Lead",
  email: "new@test.dev",
  phone: "9876543211",
  source: "Website",
  propertyType: "2 BHK",
  budget: 7_000_000,
  location: "Wakad, Pune",
  status: LeadStatus.NEW,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("leadService.listLeads", () => {
  it("scopes AGENT results to their own leads and serialises BigInt budgets", async () => {
    vi.mocked(leadRepository.findManyAndCount).mockResolvedValue({
      items: [makeLead()],
      total: 1,
    });

    const result = await leadService.listLeads(agent, { page: 1, limit: 10 });
    const where = vi.mocked(leadRepository.findManyAndCount).mock.calls[0]?.[0].where;

    expect(where?.assignedToId).toBe("agent-1");
    expect(result.data[0]?.budget).toBe(5_000_000);
    expect(result.meta).toEqual({ total: 1, page: 1, limit: 10, totalPages: 1 });
  });

  it("does not scope ADMIN results and composes filters", async () => {
    vi.mocked(leadRepository.findManyAndCount).mockResolvedValue({ items: [], total: 0 });

    await leadService.listLeads(admin, {
      page: 2,
      limit: 5,
      status: LeadStatus.NEW,
      propertyType: "3 BHK",
      budgetMin: 1_000_000,
      budgetMax: 9_000_000,
      search: "aarav",
    });
    const args = vi.mocked(leadRepository.findManyAndCount).mock.calls[0]?.[0];

    expect(args?.where.assignedToId).toBeUndefined();
    expect(args?.where.status).toBe(LeadStatus.NEW);
    expect(args?.where.budget).toEqual({ gte: BigInt(1_000_000), lte: BigInt(9_000_000) });
    expect(args?.where.AND).toHaveLength(1);
    expect(args?.skip).toBe(5);
    expect(args?.take).toBe(5);
  });
});

describe("leadService.createLead", () => {
  it("always assigns an AGENT's new lead to themselves and records actor", async () => {
    vi.mocked(leadRepository.createWithActivity).mockResolvedValue(makeLead());

    await leadService.createLead(agent, { ...createInput, assignedToId: "admin-1" }, {
      actor: "agent",
    });
    const [data, activity] = vi.mocked(leadRepository.createWithActivity).mock.calls[0] ?? [];

    expect(data?.assignedToId).toBe("agent-1");
    expect(data?.budget).toBe(BigInt(7_000_000));
    expect(activity?.metadata).toEqual({ action: "CREATE", actor: "agent" });
  });

  it("rejects an ADMIN assignment to a missing user", async () => {
    vi.mocked(leadRepository.userExists).mockResolvedValue(false);

    await expect(
      leadService.createLead(admin, { ...createInput, assignedToId: "missing" }),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(leadRepository.createWithActivity).not.toHaveBeenCalled();
  });
});

describe("leadService access control", () => {
  it("hides another user's lead from an AGENT", async () => {
    vi.mocked(leadRepository.findById).mockResolvedValue(
      makeLead({ assignedToId: "someone-else" }),
    );

    await expect(leadService.getLead(agent, "lead-1")).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it("blocks an AGENT from bulk-updating a lead they do not own", async () => {
    vi.mocked(leadRepository.findByIds).mockResolvedValue([
      makeLead({ id: "lead-1", assignedToId: "someone-else" }),
    ]);

    await expect(
      leadService.updateLeadStatus(agent, {
        leadIds: ["lead-1"],
        status: LeadStatus.WON,
      }),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(leadRepository.updateManyWithActivities).not.toHaveBeenCalled();
  });

  it("blocks an AGENT from deleting", async () => {
    await expect(leadService.deleteLead(agent, "lead-1")).rejects.toBeInstanceOf(AppError);
    expect(leadRepository.remove).not.toHaveBeenCalled();
  });

  it("lets an ADMIN delete", async () => {
    vi.mocked(leadRepository.remove).mockResolvedValue();

    await leadService.deleteLead(admin, "lead-1");
    expect(leadRepository.remove).toHaveBeenCalledWith("lead-1");
  });
});

describe("leadService activity logging", () => {
  it("appends notes with an agent actor", async () => {
    vi.mocked(leadRepository.findById).mockResolvedValue(makeLead({ notes: "Existing note" }));
    vi.mocked(leadRepository.updateWithActivities).mockResolvedValue(makeLead());

    await leadService.addNote(admin, "lead-1", "Called today", { actor: "agent" });
    const [id, data, activities] = vi.mocked(leadRepository.updateWithActivities).mock.calls[0] ?? [];

    expect(id).toBe("lead-1");
    expect(data?.notes).toBe("Existing note\nCalled today");
    expect(activities?.[0]).toMatchObject({
      type: ActivityType.NOTE,
      metadata: { note: "Called today", actor: "agent" },
    });
  });

  it("logs status changes with from/to and actor", async () => {
    vi.mocked(leadRepository.findById).mockResolvedValue(makeLead());
    vi.mocked(leadRepository.updateWithActivities).mockResolvedValue(
      makeLead({ status: LeadStatus.CONTACTED }),
    );

    await leadService.updateLead(
      admin,
      "lead-1",
      { status: LeadStatus.CONTACTED },
      { actor: "agent" },
    );
    const activities = vi.mocked(leadRepository.updateWithActivities).mock.calls[0]?.[2];

    expect(activities?.some((activity) => activity.type === ActivityType.STATUS_CHANGE)).toBe(true);
    expect(activities?.find((activity) => activity.type === ActivityType.STATUS_CHANGE)?.metadata).toEqual(
      { from: LeadStatus.NEW, to: LeadStatus.CONTACTED, actor: "agent" },
    );
  });
});
