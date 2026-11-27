import { z } from "zod";

export const chatSchema = z.object({
  conversationId: z.string().min(1).optional(),
  message: z.string().trim().min(1, "Message cannot be empty").max(4000),
});

export const idParamSchema = z.object({ id: z.string().min(1) });

export type ChatInput = z.infer<typeof chatSchema>;
