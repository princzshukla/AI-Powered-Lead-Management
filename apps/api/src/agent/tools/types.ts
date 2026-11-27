import type { z } from "zod";
import type { AuthUser } from "../../modules/auth/types";

export interface ToolContext {
  user: AuthUser;
}

export interface ToolResult {
  ok: boolean;
  data?: unknown;
  error?: string;
}

export interface AgentTool {
  name: string;
  description: string;
  schema: z.ZodTypeAny;
  run(args: unknown, ctx: ToolContext): Promise<ToolResult>;
}

export function defineTool<T>(config: {
  name: string;
  description: string;
  schema: z.ZodType<T, z.ZodTypeDef, unknown>;
  execute(args: T, ctx: ToolContext): Promise<ToolResult>;
}): AgentTool {
  return {
    name: config.name,
    description: config.description,
    schema: config.schema,
    run: (args, ctx) => config.execute(config.schema.parse(args) as T, ctx),
  };
}
