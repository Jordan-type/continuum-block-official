import express, { Router } from "express";
import { requireAuth } from "@clerk/express";

const router: Router = express.Router();

import { listMyRecordings } from "../../modules/recordings/recordings.controller";

router.get("/:userId", requireAuth(), listMyRecordings);

export default router;
