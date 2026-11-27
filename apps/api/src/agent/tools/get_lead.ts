import { z } from "zod";
import { leadService } from "../../modules/leads/service";
import { defineTool } from "./types";

const schema = z.object({
  id: z.string().min(1).describe("The lead ID, usually obtained from search_leads"),
});

export const getLeadTool = defineTool({
  name: "get_lead",
  description: "Get the full details of one lead by ID. Only works for leads the signed-in user can access.",
  schema,
  execute: async (args, ctx) => {
    const lead = await leadService.getLead(ctx.user, args.id);
    return { ok: true, data: lead };
  },
});
