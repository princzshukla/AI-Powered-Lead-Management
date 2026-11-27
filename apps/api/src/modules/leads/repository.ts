import { type Lead, type LeadActivity, Prisma } from "@prisma/client";
import { prisma } from "../../db/prisma";

type ActivityInput = Omit<Prisma.LeadActivityUncheckedCreateInput, "leadId">;

export const leadRepository = {
  async findManyAndCount(args: {
    where: Prisma.LeadWhereInput;
    skip: number;
    take: number;
  }): Promise<{ items: Lead[]; total: number }> {
    const [items, total] = await prisma.$transaction([
      prisma.lead.findMany({
        where: args.where,
        skip: args.skip,
        take: args.take,
        orderBy: { updatedAt: "desc" },
      }),
      prisma.lead.count({ where: args.where }),
    ]);
    return { items, total };
  },

  findById(id: string): Promise<Lead | null> {
    return prisma.lead.findUnique({ where: { id } });
  },

  findByIds(ids: string[]): Promise<Lead[]> {
    return prisma.lead.findMany({ where: { id: { in: ids } } });
  },

  userExists(id: string): Promise<boolean> {
    return prisma.user.count({ where: { id } }).then((count) => count > 0);
  },

  async createWithActivity(
    data: Prisma.LeadUncheckedCreateInput,
    activity: ActivityInput,
  ): Promise<Lead> {
    return prisma.$transaction(async (tx) => {
      const lead = await tx.lead.create({ data });
      await tx.leadActivity.create({ data: { ...activity, leadId: lead.id } });
      return lead;
    });
  },

  async updateWithActivities(
    id: string,
    data: Prisma.LeadUncheckedUpdateInput,
    activities: ActivityInput[],
  ): Promise<Lead> {
    return prisma.$transaction(async (tx) => {
      const lead = await tx.lead.update({ where: { id }, data });
      if (activities.length > 0) {
        await tx.leadActivity.createMany({
          data: activities.map((activity) => ({ ...activity, leadId: id })),
        });
      }
      return lead;
    });
  },

  async updateManyWithActivities(
    ids: string[],
    data: Prisma.LeadUncheckedUpdateInput,
    activities: Prisma.LeadActivityUncheckedCreateInput[],
  ): Promise<number> {
    return prisma.$transaction(async (tx) => {
      const result = await tx.lead.updateMany({ where: { id: { in: ids } }, data });
      if (activities.length > 0) {
        await tx.leadActivity.createMany({ data: activities });
      }
      return result.count;
    });
  },

  async remove(id: string): Promise<void> {
    await prisma.lead.delete({ where: { id } });
  },

  async countByStatus(
    where: Prisma.LeadWhereInput,
  ): Promise<Array<{ status: Lead["status"]; count: number }>> {
    const groups = await prisma.lead.groupBy({
      by: ["status"],
      where,
      _count: { _all: true },
    });
    return groups.map((group) => ({ status: group.status, count: group._count._all }));
  },

  listActivities(leadId: string): Promise<Array<LeadActivity & { user: { id: string; name: string } }>> {
    return prisma.leadActivity.findMany({
      where: { leadId },
      orderBy: { createdAt: "desc" },
      include: { user: { select: { id: true, name: true } } },
    });
  },
};
