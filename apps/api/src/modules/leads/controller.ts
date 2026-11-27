import { asyncHandler } from "../../middleware/asyncHandler";
import { currentUser } from "../../middleware/auth";
import {
  bulkStatusSchema,
  createLeadSchema,
  idParamSchema,
  listLeadsQuerySchema,
  noteSchema,
  updateLeadSchema,
} from "./schema";
import { leadService } from "./service";

export const listHandler = asyncHandler(async (req, res) => {
  const query = listLeadsQuerySchema.parse(req.query);
  res.json(await leadService.listLeads(currentUser(req), query));
});

export const getHandler = asyncHandler(async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  res.json(await leadService.getLead(currentUser(req), id));
});

export const createHandler = asyncHandler(async (req, res) => {
  const input = createLeadSchema.parse(req.body);
  res.status(201).json(await leadService.createLead(currentUser(req), input));
});

export const updateHandler = asyncHandler(async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const input = updateLeadSchema.parse(req.body);
  res.json(await leadService.updateLead(currentUser(req), id, input));
});

export const addNoteHandler = asyncHandler(async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const { note } = noteSchema.parse(req.body);
  res.json(await leadService.addNote(currentUser(req), id, note));
});

export const bulkStatusHandler = asyncHandler(async (req, res) => {
  const input = bulkStatusSchema.parse(req.body);
  res.json(await leadService.updateLeadStatus(currentUser(req), input));
});

export const deleteHandler = asyncHandler(async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  await leadService.deleteLead(currentUser(req), id);
  res.status(204).end();
});

export const activitiesHandler = asyncHandler(async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  res.json(await leadService.listActivities(currentUser(req), id));
});
