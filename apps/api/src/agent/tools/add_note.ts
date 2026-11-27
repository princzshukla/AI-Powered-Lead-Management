import { z } from "zod";
import { leadService } from "../../modules/leads/service";
import { defineTool } from "./types";

const schema = z.object({
  leadId: z.string().min(1).describe("Lead ID from search_leads"),
  note: z.string().trim().min(1).max(2000).describe("Note text to append"),
});

export const addNoteTool = defineTool({
  name: "add_note",
  description: "Append a note to a lead's existing notes and record a NOTE activity.",
  schema,
  execute: async (args, ctx) => {
    const lead = await leadService.addNote(ctx.user, args.leadId, args.note, { actor: "agent" });
    return { ok: true, data: lead };
  },
});
