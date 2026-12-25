import express, { Router } from "express";
import { requireAuth } from "@clerk/express";

const router: Router = express.Router();

import { listMyRecordings, createRecording } from "../../modules/recordings/recordings.controller";

router.get("/:userId", requireAuth(), listMyRecordings);
router.post("/", requireAuth(), createRecording);

export default router;
