import { LeadStatus } from "@prisma/client";
import { z } from "zod";
import { AGENT } from "../../config/constants";
import { leadService } from "../../modules/leads/service";
import { defineTool } from "./types";

const schema = z.object({
  leadIds: z.array(z.string().min(1)).min(1).max(100).describe("Lead IDs to update"),
  status: z.nativeEnum(LeadStatus),
  confirm: z
    .boolean()
    .default(false)
    .describe("Must be true when more than the confirmation threshold of leads are affected"),
});

export const updateLeadStatusTool = defineTool({
  name: "update_lead_status",
  description:
    "Change the status of one or more leads. For more than a few leads you must first ask the user for explicit confirmation and retry with confirm: true.",
  schema,
  execute: async (args, ctx) => {
    const ids = [...new Set(args.leadIds)];
    if (ids.length > AGENT.BULK_CONFIRM_THRESHOLD && !args.confirm) {
      return {
        ok: false,
        error: `CONFIRMATION_REQUIRED: this would change ${ids.length} leads (limit ${AGENT.BULK_CONFIRM_THRESHOLD} without confirmation). Ask the user to confirm explicitly, then retry with confirm: true.`,
      };
    }
    const result = await leadService.updateLeadStatus(
      ctx.user,
      { leadIds: ids, status: args.status },
      { actor: "agent" },
    );
    return { ok: true, data: result };
  },
});
