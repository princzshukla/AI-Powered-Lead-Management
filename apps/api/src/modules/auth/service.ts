import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { ROLES, type Role } from "../../config/constants";
import { env } from "../../config/env";
import { prisma } from "../../db/prisma";
import { AppError } from "../../utils/AppError";
import type { LoginInput, RegisterInput } from "./schema";
import type { AuthUser, JwtPayload } from "./types";

const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;
export const TOKEN_MAX_AGE_MS = TOKEN_TTL_SECONDS * 1000;

type UserRecord = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

function toAuthUser(user: UserRecord): AuthUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function signToken(user: AuthUser): string {
  const payload: JwtPayload = { sub: user.id, role: user.role };
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: TOKEN_TTL_SECONDS });
}

export function verifyToken(token: string): JwtPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (
      typeof decoded === "string" ||
      typeof decoded.sub !== "string" ||
      !Object.values(ROLES).includes(decoded.role as Role)
    ) {
      throw new Error("Malformed token payload");
    }
    return { sub: decoded.sub, role: decoded.role as Role };
  } catch {
    throw AppError.unauthorized("Invalid or expired session");
  }
}

export async function getUserById(id: string): Promise<AuthUser> {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw AppError.unauthorized("Account no longer exists");
  return toAuthUser(user);
}

/** Public registration always creates an AGENT — never trust a role from the request. */
export async function register(input: RegisterInput): Promise<AuthUser> {
  const email = normalizeEmail(input.email);
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw AppError.conflict("An account with that email already exists");

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await prisma.user.create({
    data: { name: input.name.trim(), email, passwordHash, role: ROLES.AGENT },
  });
  return toAuthUser(user);
}

export async function login(input: LoginInput): Promise<{ user: AuthUser; token: string }> {
  const user = await prisma.user.findUnique({
    where: { email: normalizeEmail(input.email) },
  });
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw AppError.unauthorized("Invalid email or password");
  }

  const authUser = toAuthUser(user);
  return { user: authUser, token: signToken(authUser) };
}
