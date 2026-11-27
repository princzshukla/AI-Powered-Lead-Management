import { LeadStatus } from "@prisma/client";
import { z } from "zod";
import { leadService } from "../../modules/leads/service";
import { defineTool } from "./types";

const schema = z.object({
  name: z.string().trim().min(2).max(120).describe("Full name of the lead"),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().min(8).max(20),
  source: z.string().trim().min(1).max(80).describe("Where the lead came from, e.g. Website"),
  propertyType: z.string().trim().min(1).max(50).describe("e.g. 3 BHK"),
  budget: z.number().int().min(1).describe("Budget in INR"),
  location: z.string().trim().min(1).max(120),
  status: z.nativeEnum(LeadStatus).default(LeadStatus.NEW),
  notes: z.string().trim().max(2000).optional(),
  assignedToId: z.string().min(1).optional().describe("Admin only; agents always get their own leads"),
});

export const createLeadTool = defineTool({
  name: "create_lead",
  description:
    "Create a new lead. Ask the user for any missing required field instead of guessing. New leads are assigned to the signed-in user unless an admin specifies otherwise.",
  schema,
  execute: async (args, ctx) => {
    const lead = await leadService.createLead(ctx.user, args, { actor: "agent" });
    return { ok: true, data: lead };
  },
});
