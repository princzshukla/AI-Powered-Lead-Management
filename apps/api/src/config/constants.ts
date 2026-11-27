export const AUTH_COOKIE_NAME = "lead_agent_token";

export const ROLES = {
  ADMIN: "ADMIN",
  AGENT: "AGENT",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const LEAD_STATUSES = [
  "NEW",
  "CONTACTED",
  "FOLLOW_UP",
  "SITE_VISIT",
  "NEGOTIATION",
  "WON",
  "LOST",
] as const;

export const ACTIVITY_TYPES = {
  STATUS_CHANGE: "STATUS_CHANGE",
  NOTE: "NOTE",
  EDIT: "EDIT",
} as const;

/** Agent safety limits. */
export const AGENT = {
  MAX_ITERATIONS: 8,
  /** Ask for confirmation before a bulk write touches more than this many leads. */
  BULK_CONFIRM_THRESHOLD: 5,
  DEFAULT_SEARCH_LIMIT: 20,
  MAX_SEARCH_LIMIT: 100,
} as const;
