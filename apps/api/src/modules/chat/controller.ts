import { runAgent } from "../../agent/agent";
import { asyncHandler } from "../../middleware/asyncHandler";
import { currentUser } from "../../middleware/auth";
import { AppError } from "../../utils/AppError";
import { chatRepository } from "./repository";
import { chatSchema, idParamSchema } from "./schema";

export const chatHandler = asyncHandler(async (req, res) => {
  const input = chatSchema.parse(req.body);
  res.json(await runAgent({ user: currentUser(req), ...input }));
});

export const listConversationsHandler = asyncHandler(async (req, res) => {
  const conversations = await chatRepository.listConversations(currentUser(req).id);
  res.json(
    conversations.map((conversation) => ({
      id: conversation.id,
      title: conversation.title,
      createdAt: conversation.createdAt,
      messageCount: conversation._count.messages,
    })),
  );
});

export const getConversationHandler = asyncHandler(async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const conversation = await chatRepository.getConversation(currentUser(req).id, id);
  if (!conversation) throw AppError.notFound("Conversation not found");

  const messages = await chatRepository.listMessages(id);
  res.json({
    conversation: {
      id: conversation.id,
      title: conversation.title,
      createdAt: conversation.createdAt,
    },
    messages: messages.map((message) => ({
      id: message.id,
      role: message.role,
      content: message.content,
      toolCalls: message.toolCalls,
      toolCallId: message.toolCallId,
      createdAt: message.createdAt,
    })),
  });
});
