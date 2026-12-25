import express, { Router } from "express";
import { requireAuth } from "@clerk/express";

const router: Router = express.Router();

import { listMyDownloads } from "../../modules/downloads/downloads.controller";

router.get("/:userId", requireAuth(), listMyDownloads);

export default router;
