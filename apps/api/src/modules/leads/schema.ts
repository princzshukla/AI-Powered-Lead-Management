import { LeadStatus } from "@prisma/client";
import { z } from "zod";

export const createLeadSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  email: z.string().trim().email("Invalid email").max(255),
  phone: z.string().trim().min(8, "Phone must be at least 8 characters").max(20),
  source: z.string().trim().min(1).max(80),
  propertyType: z.string().trim().min(1).max(50),
  budget: z.coerce
    .number()
    .int("Budget must be a whole number")
    .positive("Budget must be greater than zero")
    .max(Number.MAX_SAFE_INTEGER),
  location: z.string().trim().min(1).max(120),
  status: z.nativeEnum(LeadStatus).default(LeadStatus.NEW),
  notes: z.string().trim().max(2000).optional(),
  assignedToId: z.string().min(1).optional(),
});

export const updateLeadSchema = createLeadSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: "At least one field is required" },
);

export const listLeadsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.nativeEnum(LeadStatus).optional(),
  propertyType: z.string().trim().max(50).optional(),
  location: z.string().trim().max(120).optional(),
  budgetMin: z.coerce.number().int().nonnegative().optional(),
  budgetMax: z.coerce.number().int().nonnegative().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const bulkStatusSchema = z.object({
  leadIds: z.array(z.string().min(1)).min(1).max(100),
  status: z.nativeEnum(LeadStatus),
});

export const noteSchema = z.object({
  note: z.string().trim().min(1, "Note cannot be empty").max(2000),
});

export const idParamSchema = z.object({ id: z.string().min(1) });

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;
export type ListLeadsQuery = z.infer<typeof listLeadsQuerySchema>;
export type BulkStatusInput = z.infer<typeof bulkStatusSchema>;
