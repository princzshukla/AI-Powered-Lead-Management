import { z } from "zod";
import { leadService } from "../../modules/leads/service";
import { defineTool } from "./types";

const schema = z.object({});

export const getLeadStatsTool = defineTool({
  name: "get_lead_stats",
  description:
    "Count the signed-in user's leads by status. Use this for questions like how many leads are in negotiation.",
  schema,
  execute: async (_args, ctx) => {
    const stats = await leadService.getLeadStats(ctx.user);
    return { ok: true, data: stats };
  },
});
