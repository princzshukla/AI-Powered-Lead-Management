import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { requireAdmin } from "../../middleware/rbac";
import {
  activitiesHandler,
  addNoteHandler,
  bulkStatusHandler,
  createHandler,
  deleteHandler,
  getHandler,
  listHandler,
  updateHandler,
} from "./controller";

const router = Router();
router.use(authenticate);

router.get("/", listHandler);
router.post("/", createHandler);
router.patch("/bulk-status", bulkStatusHandler);
router.get("/:id", getHandler);
router.patch("/:id", updateHandler);
router.post("/:id/notes", addNoteHandler);
router.delete("/:id", requireAdmin, deleteHandler);
router.get("/:id/activities", activitiesHandler);

export default router;
