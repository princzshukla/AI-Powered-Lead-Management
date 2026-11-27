import { ActivityType, LeadStatus, Prisma, type Lead } from "@prisma/client";
import { LEAD_STATUSES, ROLES } from "../../config/constants";
import type { AuthUser } from "../auth/types";
import { AppError } from "../../utils/AppError";
import { logger } from "../../utils/logger";
import { leadRepository } from "./repository";
import type {
  BulkStatusInput,
  CreateLeadInput,
  ListLeadsQuery,
  UpdateLeadInput,
} from "./schema";

type NewActivity = Omit<Prisma.LeadActivityUncheckedCreateInput, "leadId">;
type Actor = "user" | "agent";

/** Agent tools pass `{ actor: "agent" }`; dashboard calls use the default. */
export interface WriteContext {
  actor?: Actor;
}

export interface LeadDTO {
  id: string;
  name: string;
  email: string;
  phone: string;
  source: string;
  propertyType: string;
  budget: number;
  location: string;
  status: LeadStatus;
  notes: string | null;
  assignedToId: string | null;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

function actorOf(ctx?: WriteContext): Actor {
  return ctx?.actor ?? "user";
}

function toLeadDTO(lead: Lead): LeadDTO {
  return { ...lead, budget: Number(lead.budget) };
}

async function requireLead(user: AuthUser, id: string): Promise<Lead> {
  const lead = await leadRepository.findById(id);
  if (!lead) throw AppError.notFound("Lead not found");
  if (user.role === ROLES.AGENT && lead.assignedToId !== user.id) {
    throw AppError.notFound("Lead not found");
  }
  return lead;
}

export const leadService = {
  async listLeads(
    user: AuthUser,
    query: ListLeadsQuery,
  ): Promise<{ data: LeadDTO[]; meta: { total: number; page: number; limit: number; totalPages: number } }> {
    const where: Prisma.LeadWhereInput = {};
    if (user.role === ROLES.AGENT) where.assignedToId = user.id;

    if (query.search) {
      where.AND = [
        {
          OR: [
            { name: { contains: query.search, mode: "insensitive" } },
            { email: { contains: query.search, mode: "insensitive" } },
            { phone: { contains: query.search } },
            { location: { contains: query.search, mode: "insensitive" } },
          ],
        },
      ];
    }
    if (query.status) where.status = query.status;
    if (query.propertyType) where.propertyType = { equals: query.propertyType, mode: "insensitive" };
    if (query.location) where.location = { contains: query.location, mode: "insensitive" };
    if (query.budgetMin !== undefined || query.budgetMax !== undefined) {
      where.budget = {
        ...(query.budgetMin !== undefined ? { gte: BigInt(query.budgetMin) } : {}),
        ...(query.budgetMax !== undefined ? { lte: BigInt(query.budgetMax) } : {}),
      };
    }

    const { items, total } = await leadRepository.findManyAndCount({
      where,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });

    return {
      data: items.map(toLeadDTO),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  },

  async getLead(user: AuthUser, id: string): Promise<LeadDTO> {
    return toLeadDTO(await requireLead(user, id));
  },

  async createLead(user: AuthUser, input: CreateLeadInput, ctx?: WriteContext): Promise<LeadDTO> {
    const { assignedToId, ...fields } = input;
    let assigneeId = user.id;

    if (user.role === ROLES.ADMIN && assignedToId) {
      if (!(await leadRepository.userExists(assignedToId))) {
        throw AppError.badRequest("Assigned user does not exist");
      }
      assigneeId = assignedToId;
    }

    const lead = await leadRepository.createWithActivity(
      {
        ...fields,
        budget: BigInt(fields.budget),
        assignedToId: assigneeId,
        createdById: user.id,
      },
      {
        userId: user.id,
        type: ActivityType.EDIT,
        metadata: { action: "CREATE", actor: actorOf(ctx) },
      },
    );
    return toLeadDTO(lead);
  },

  async updateLead(
    user: AuthUser,
    id: string,
    input: UpdateLeadInput,
    ctx?: WriteContext,
  ): Promise<LeadDTO> {
    const existing = await requireLead(user, id);
    const { assignedToId, ...fields } = input;
    const data: Prisma.LeadUncheckedUpdateInput = {};

    if (fields.name !== undefined) data.name = fields.name;
    if (fields.email !== undefined) data.email = fields.email;
    if (fields.phone !== undefined) data.phone = fields.phone;
    if (fields.source !== undefined) data.source = fields.source;
    if (fields.propertyType !== undefined) data.propertyType = fields.propertyType;
    if (fields.budget !== undefined) data.budget = BigInt(fields.budget);
    if (fields.location !== undefined) data.location = fields.location;
    if (fields.status !== undefined) data.status = fields.status;
    if (fields.notes !== undefined) data.notes = fields.notes;

    if (user.role === ROLES.ADMIN && assignedToId !== undefined) {
      if (!(await leadRepository.userExists(assignedToId))) {
        throw AppError.badRequest("Assigned user does not exist");
      }
      data.assignedToId = assignedToId;
    }

    if (Object.keys(data).length === 0) {
      throw AppError.badRequest("No updatable fields were provided");
    }

    const actor = actorOf(ctx);
    const activities: NewActivity[] = [
      {
        userId: user.id,
        type: ActivityType.EDIT,
        metadata: { action: "UPDATE", fields: Object.keys(data), actor },
      },
    ];
    if (data.status !== undefined && data.status !== existing.status) {
      activities.push({
        userId: user.id,
        type: ActivityType.STATUS_CHANGE,
        metadata: { from: existing.status, to: data.status, actor },
      });
    }

    return toLeadDTO(await leadRepository.updateWithActivities(id, data, activities));
  },

  async addNote(
    user: AuthUser,
    id: string,
    note: string,
    ctx?: WriteContext,
  ): Promise<LeadDTO> {
    const existing = await requireLead(user, id);
    const trimmed = note.trim();
    const notes = existing.notes ? `${existing.notes}\n${trimmed}` : trimmed;

    const lead = await leadRepository.updateWithActivities(
      id,
      { notes },
      [
        {
          userId: user.id,
          type: ActivityType.NOTE,
          metadata: { note: trimmed, actor: actorOf(ctx) },
        },
      ],
    );
    return toLeadDTO(lead);
  },

  async updateLeadStatus(
    user: AuthUser,
    input: BulkStatusInput,
    ctx?: WriteContext,
  ): Promise<{ updated: number }> {
    const ids = [...new Set(input.leadIds)];
    const leads = await leadRepository.findByIds(ids);
    if (leads.length !== ids.length) {
      throw AppError.notFound("One or more leads were not found");
    }
    if (user.role === ROLES.AGENT && leads.some((lead) => lead.assignedToId !== user.id)) {
      throw AppError.forbidden("You can only change the status of leads assigned to you");
    }

    const actor = actorOf(ctx);
    const activities = leads
      .filter((lead) => lead.status !== input.status)
      .map<Prisma.LeadActivityUncheckedCreateInput>((lead) => ({
        leadId: lead.id,
        userId: user.id,
        type: ActivityType.STATUS_CHANGE,
        metadata: { from: lead.status, to: input.status, actor },
      }));

    const updated = await leadRepository.updateManyWithActivities(
      ids,
      { status: input.status },
      activities,
    );
    return { updated };
  },

  async deleteLead(user: AuthUser, id: string): Promise<void> {
    if (user.role !== ROLES.ADMIN) {
      throw AppError.forbidden("Only admins can delete leads");
    }
    await leadRepository.remove(id);
    logger.info("Lead deleted", { leadId: id, userId: user.id });
  },

  async getLeadStats(
    user: AuthUser,
  ): Promise<{ total: number; byStatus: Record<LeadStatus, number> }> {
    const where: Prisma.LeadWhereInput =
      user.role === ROLES.AGENT ? { assignedToId: user.id } : {};
    const groups = await leadRepository.countByStatus(where);
    const byStatus = Object.fromEntries(
      LEAD_STATUSES.map((status) => [status, 0]),
    ) as Record<LeadStatus, number>;
    for (const group of groups) byStatus[group.status] = group.count;
    return { total: Object.values(byStatus).reduce((sum, count) => sum + count, 0), byStatus };
  },

  async listActivities(user: AuthUser, leadId: string) {
    await requireLead(user, leadId);
    return leadRepository.listActivities(leadId);
  },
};
