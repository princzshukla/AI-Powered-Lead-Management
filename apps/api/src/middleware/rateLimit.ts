import rateLimit, { type RateLimitRequestHandler } from "express-rate-limit";
import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

function limited(name: string, windowMs: number, limit: number): RateLimitRequestHandler {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (_req: Request, _res: Response, next: NextFunction) => {
      next(
        new AppError(
          429,
          "RATE_LIMITED",
          `Too many ${name} requests. Please try again later.`,
        ),
      );
    },
  });
}

/** Broad safety net for all /api routes. */
export const apiLimiter = limited("API", 60_000, 200);

/** Login/register are cheaper than chat but still worth throttling. */
export const authLimiter = limited("authentication", 15 * 60_000, 20);

/** Each chat message can trigger several paid LLM calls. */
export const chatLimiter = limited("chat", 60_000, 12);
