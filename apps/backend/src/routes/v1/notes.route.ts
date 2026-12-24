import express, { Router } from "express";
import { requireAuth } from "@clerk/express";

const router: Router = express.Router();

import { listMyNotes, createNote, updateNote, deleteNote } from "../../modules/notes/notes.controller";

router.get("/:userId", requireAuth(), listMyNotes);
router.post("/", requireAuth(), createNote);
router.put("/:noteId", requireAuth(), updateNote);
router.delete("/:noteId", requireAuth(), deleteNote);

export default router;
