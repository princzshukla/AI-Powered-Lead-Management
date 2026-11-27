import { AppError } from "../../utils/AppError";
import { logger } from "../../utils/logger";
import type { LLMToolCall, LLMToolDefinition } from "../llm/provider";
import { addNoteTool } from "./add_note";
import { createLeadTool } from "./create_lead";
import { deleteLeadTool } from "./delete_lead";
import { getLeadTool } from "./get_lead";
import { getLeadStatsTool } from "./get_lead_stats";
import { searchLeadsTool } from "./search_leads";
import { updateLeadStatusTool } from "./update_lead_status";
import { updateLeadTool } from "./update_lead";
import type { AgentTool, ToolContext, ToolResult } from "./types";
import { zodToJsonSchema } from "zod-to-json-schema";
import { ZodError } from "zod";

const tools = new Map<string, AgentTool>();

for (const tool of [
  searchLeadsTool,
  getLeadTool,
  getLeadStatsTool,
  createLeadTool,
  updateLeadTool,
  updateLeadStatusTool,
  addNoteTool,
  deleteLeadTool,
]) {
  tools.set(tool.name, tool);
}

export function getToolDefinitions(): LLMToolDefinition[] {
  return [...tools.values()].map((tool) => {
    const schema = zodToJsonSchema(tool.schema, {
      target: "openApi3",
      $refStrategy: "none",
    }) as Record<string, unknown>;
    const { $schema: _ignored, ...parameters } = schema;
    return { name: tool.name, description: tool.description, parameters };
  });
}

export async function executeToolCall(
  call: LLMToolCall,
  ctx: ToolContext,
): Promise<{ id: string; result: ToolResult }> {
  const tool = tools.get(call.name);
  if (!tool) {
    return { id: call.id, result: { ok: false, error: `Unknown tool: ${call.name}` } };
  }

  let args: unknown;
  try {
    args = JSON.parse(call.arguments) as unknown;
  } catch {
    return { id: call.id, result: { ok: false, error: "Tool arguments were not valid JSON" } };
  }

  try {
    return { id: call.id, result: await tool.run(args, ctx) };
  } catch (error) {
    if (error instanceof ZodError) {
      return {
        id: call.id,
        result: { ok: false, error: `Invalid arguments: ${JSON.stringify(error.flatten().fieldErrors)}` },
      };
    }
    if (error instanceof AppError) {
      return { id: call.id, result: { ok: false, error: error.message } };
    }
    logger.error("Tool execution failed", {
      tool: call.name,
      message: error instanceof Error ? error.message : String(error),
    });
    return { id: call.id, result: { ok: false, error: "The tool failed unexpectedly" } };
  }
}
