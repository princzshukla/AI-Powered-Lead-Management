import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { chatLimiter } from "../../middleware/rateLimit";
import {
  chatHandler,
  getConversationHandler,
  listConversationsHandler,
} from "./controller";

const router = Router();
router.use(authenticate);

router.post("/chat", chatLimiter, chatHandler);
router.get("/conversations", listConversationsHandler);
router.get("/conversations/:id", getConversationHandler);

export default router;
