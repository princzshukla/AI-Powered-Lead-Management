import type { LEAD_STATUSES } from "./constants";

export type Role = "ADMIN" | "AGENT";
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  source: string;
  propertyType: string;
  budget: number;
  location: string;
  status: LeadStatus;
  notes: string | null;
  assignedToId: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeadActivity {
  id: string;
  type: "STATUS_CHANGE" | "NOTE" | "EDIT";
  metadata: Record<string, unknown> | null;
  createdAt: string;
  user: { id: string; name: string };
}

export interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface LeadQuery {
  search?: string;
  status?: LeadStatus;
  propertyType?: string;
  location?: string;
  budgetMin?: number;
  budgetMax?: number;
  page: number;
  limit: number;
}

export interface LeadInput {
  name: string;
  email: string;
  phone: string;
  source: string;
  propertyType: string;
  budget: number;
  location: string;
  status: LeadStatus;
  notes?: string;
  assignedToId?: string;
}
