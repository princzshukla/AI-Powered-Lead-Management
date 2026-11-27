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

export interface ToolCall {
  id: string;
  name: string;
  arguments: string;
}

export interface ChatResponse {
  conversationId: string;
  reply: string;
  mutations: string[];
}

export interface ConversationSummary {
  id: string;
  title: string;
  createdAt: string;
  messageCount: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "tool";
  content: string;
  toolCalls: ToolCall[] | null;
  toolCallId: string | null;
  createdAt: string;
}

export interface ConversationDetail {
  conversation: { id: string; title: string; createdAt: string };
  messages: ChatMessage[];
}
