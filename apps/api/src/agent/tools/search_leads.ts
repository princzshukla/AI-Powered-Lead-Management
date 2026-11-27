import { LeadStatus } from "@prisma/client";
import { z } from "zod";
import { AGENT } from "../../config/constants";
import { leadService } from "../../modules/leads/service";
import { defineTool } from "./types";

const schema = z.object({
  text: z.string().trim().max(120).optional().describe("Name, email, phone or location to search for"),
  status: z.nativeEnum(LeadStatus).optional(),
  propertyType: z.string().trim().max(50).optional(),
  location: z.string().trim().max(120).optional(),
  budgetMin: z.number().int().nonnegative().optional(),
  budgetMax: z.number().int().nonnegative().optional(),
  limit: z.number().int().min(1).max(AGENT.MAX_SEARCH_LIMIT).default(AGENT.DEFAULT_SEARCH_LIMIT),
});

export const searchLeadsTool = defineTool({
  name: "search_leads",
  description:
    "Search leads the signed-in user can access. Returns matching leads with their IDs, fields and pagination info.",
  schema,
  execute: async (args, ctx) => {
    const result = await leadService.listLeads(ctx.user, {
      search: args.text,
      status: args.status,
      propertyType: args.propertyType,
      location: args.location,
      budgetMin: args.budgetMin,
      budgetMax: args.budgetMax,
      page: 1,
      limit: args.limit,
    });
    return { ok: true, data: result.data, meta: result.meta };
  },
});
