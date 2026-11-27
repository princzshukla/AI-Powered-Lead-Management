import { PrismaClient } from "@prisma/client";
import { env } from "../config/env";
import { logger } from "../utils/logger";

export const prisma =
  globalThis.__prisma ??
  new PrismaClient({
    log:
      env.NODE_ENV === "development"
        ? [{ emit: "event", level: "query" }]
        : ["warn", "error"],
  });

if (env.NODE_ENV !== "production") {
  globalThis.__prisma = prisma;
}

declare global {
  var __prisma: PrismaClient | undefined;
}

export async function disconnectPrisma(): Promise<void> {
  await prisma.$disconnect();
  logger.info("Prisma disconnected");
}
