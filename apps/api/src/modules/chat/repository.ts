import { type Conversation, type Message, Prisma } from "@prisma/client";
import { prisma } from "../../db/prisma";

export const chatRepository = {
  createConversation(userId: string, title: string): Promise<Conversation> {
    return prisma.conversation.create({ data: { userId, title } });
  },

  getConversation(userId: string, id: string): Promise<Conversation | null> {
    return prisma.conversation.findFirst({ where: { id, userId } });
  },

  listConversations(userId: string): Promise<Array<Conversation & { _count: { messages: number } }>> {
    return prisma.conversation.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { messages: true } } },
    });
  },

  listMessages(conversationId: string): Promise<Message[]> {
    return prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: "asc" },
    });
  },

  async addMessages(
    conversationId: string,
    messages: Array<Omit<Prisma.MessageUncheckedCreateInput, "conversationId">>,
  ): Promise<void> {
    if (messages.length === 0) return;
    await prisma.message.createMany({
      data: messages.map((message) => ({ ...message, conversationId })),
    });
  },
};
