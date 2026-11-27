import { z } from "zod";
import { leadService } from "../../modules/leads/service";
import { defineTool } from "./types";

const schema = z.object({
  id: z.string().min(1).describe("Lead ID to delete"),
  confirm: z.boolean().default(false).describe("Must be true only after explicit user confirmation"),
});

export const deleteLeadTool = defineTool({
  name: "delete_lead",
  description:
    "Permanently delete a lead. Admin role required. Always ask for explicit confirmation first, then retry with confirm: true.",
  schema,
  execute: async (args, ctx) => {
    if (!args.confirm) {
      return {
        ok: false,
        error:
          "CONFIRMATION_REQUIRED: deletion is permanent. Ask the user to confirm explicitly, then retry with confirm: true.",
      };
    }
    await leadService.deleteLead(ctx.user, args.id);
    return { ok: true, data: { deleted: true, id: args.id } };
  },
});
