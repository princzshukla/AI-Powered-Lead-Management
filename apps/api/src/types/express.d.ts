import type { AuthUser } from "../modules/auth/types";

declare module "express-serve-static-core" {
  interface Request {
    user?: AuthUser;
  }
}
