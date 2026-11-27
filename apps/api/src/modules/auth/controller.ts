import type { Request, Response } from "express";
import { AUTH_COOKIE_NAME } from "../../config/constants";
import { env } from "../../config/env";
import { asyncHandler } from "../../middleware/asyncHandler";
import { AppError } from "../../utils/AppError";
import { loginSchema, registerSchema } from "./schema";
import { login, register, TOKEN_MAX_AGE_MS } from "./service";

const cookieOptions = {
  httpOnly: true,
  sameSite: env.COOKIE_SAMESITE,
  secure: env.COOKIE_SECURE,
  path: "/",
  maxAge: TOKEN_MAX_AGE_MS,
};

export const registerHandler = asyncHandler(async (req, res) => {
  const input = registerSchema.parse(req.body);
  const user = await register(input);
  res.status(201).json({ user });
});

export const loginHandler = asyncHandler(async (req, res) => {
  const input = loginSchema.parse(req.body);
  const { user, token } = await login(input);
  res.cookie(AUTH_COOKIE_NAME, token, cookieOptions);
  res.json({ user });
});

export const logoutHandler = (_req: Request, res: Response): void => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: env.COOKIE_SAMESITE,
    secure: env.COOKIE_SECURE,
    path: "/",
  });
  res.json({ message: "Logged out" });
};

export const meHandler = asyncHandler(async (req, res) => {
  if (!req.user) throw AppError.unauthorized();
  res.json({ user: req.user });
});
