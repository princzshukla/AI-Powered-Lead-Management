import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import {
  loginHandler,
  logoutHandler,
  meHandler,
  registerHandler,
} from "./controller";

const router = Router();

router.post("/register", registerHandler);
router.post("/login", loginHandler);
router.post("/logout", logoutHandler);
router.get("/me", authenticate, meHandler);

export default router;
