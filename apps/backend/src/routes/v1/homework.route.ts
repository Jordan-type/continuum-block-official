import express, { Router } from "express";
import { requireAuth } from "@clerk/express";

const router: Router = express.Router();

import { submitHomework, listMySubmissions, listMyAssignments } from "../../modules/home-work/home.controllers";

router.get("/:userId/assignments", requireAuth(), listMyAssignments);
router.get("/:userId", requireAuth(), listMySubmissions);
router.post("/:courseId/chapters/:chapterId/submit", requireAuth(), submitHomework);

export default router;
