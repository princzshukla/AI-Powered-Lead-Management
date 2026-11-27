import type { RequestHandler } from "express";
import { ROLES, type Role } from "../config/constants";
import { AppError } from "../utils/AppError";

export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(AppError.unauthorized());
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(AppError.forbidden());
      return;
    }
    next();
  };
}

export const requireAdmin: RequestHandler = requireRole(ROLES.ADMIN);
export const requireAgentOrAdmin: RequestHandler = requireRole(ROLES.AGENT, ROLES.ADMIN);
