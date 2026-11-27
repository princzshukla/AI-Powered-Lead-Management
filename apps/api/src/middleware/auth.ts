import type { Request, RequestHandler } from "express";
import { AUTH_COOKIE_NAME } from "../config/constants";
import { getUserById, verifyToken } from "../modules/auth/service";
import type { AuthUser } from "../modules/auth/types";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "./asyncHandler";

export function currentUser(req: Request): AuthUser {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
}

/** Authenticates via the JWT httpOnly cookie; identity always comes from the token. */
export const authenticate: RequestHandler = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof token !== "string" || !token) {
    throw AppError.unauthorized("Please log in to continue");
  }

  const payload = verifyToken(token);
  req.user = await getUserById(payload.sub);
  next();
});
