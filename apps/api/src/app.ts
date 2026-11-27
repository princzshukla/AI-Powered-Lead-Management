import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { apiLimiter, authLimiter } from "./middleware/rateLimit";
import authRoutes from "./modules/auth/routes";
import chatRoutes from "./modules/chat/routes";
import leadsRoutes from "./modules/leads/routes";
import { logger } from "./utils/logger";

export function createApp(): express.Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(
    helmet({
      crossOriginResourcePolicy: false,
    }),
  );
  app.use(
    cors({
      origin: env.WEB_ORIGIN,
      credentials: true,
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type"],
      maxAge: 600,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "lead-agent-api" });
  });

  app.use("/api", apiLimiter);
  app.use("/api/auth", authLimiter, authRoutes);
  app.use("/api/leads", leadsRoutes);
  app.use("/api", chatRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  logger.info("Express app configured");
  return app;
}
