import express, { Router } from "express";
import { requireAuth } from "@clerk/express";

const router: Router = express.Router();

import { listMyDownloads, createDownload } from "../../modules/downloads/downloads.controller";

router.get("/:userId", requireAuth(), listMyDownloads);
router.post("/", requireAuth(), createDownload);

export default router;
