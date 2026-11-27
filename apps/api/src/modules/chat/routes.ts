import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import {
  chatHandler,
  getConversationHandler,
  listConversationsHandler,
} from "./controller";

const router = Router();
router.use(authenticate);

router.post("/chat", chatHandler);
router.get("/conversations", listConversationsHandler);
router.get("/conversations/:id", getConversationHandler);

export default router;
