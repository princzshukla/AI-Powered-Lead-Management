import { LeadStatus } from "@prisma/client";
import { z } from "zod";
import { leadService } from "../../modules/leads/service";
import { defineTool } from "./types";

const schema = z.object({
  id: z.string().min(1).describe("Lead ID from search_leads"),
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(255).optional(),
  phone: z.string().trim().min(8).max(20).optional(),
  source: z.string().trim().min(1).max(80).optional(),
  propertyType: z.string().trim().min(1).max(50).optional(),
  budget: z.number().int().min(1).optional().describe("Budget in INR"),
  location: z.string().trim().min(1).max(120).optional(),
  status: z.nativeEnum(LeadStatus).optional(),
  notes: z.string().trim().max(2000).optional(),
  assignedToId: z.string().min(1).optional().describe("Admin only"),
});

export const updateLeadTool = defineTool({
  name: "update_lead",
  description:
    "Update one or more fields of a single lead by ID. Ask which value to set if the user's request is ambiguous.",
  schema,
  execute: async (args, ctx) => {
    const { id, ...fields } = args;
    if (Object.keys(fields).length === 0) {
      return { ok: false, error: "No fields to update were provided. Ask the user what to change." };
    }
    const lead = await leadService.updateLead(ctx.user, id, fields, { actor: "agent" });
    return { ok: true, data: lead };
  },
});
