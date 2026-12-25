import express, { Router } from "express";
import { requireAuth } from "@clerk/express";

const router: Router = express.Router();

import { listMySchedule, createClassSession } from "../../modules/schedule/schedule.controller";

router.get("/:userId", requireAuth(), listMySchedule);
router.post("/class", requireAuth(), createClassSession);

export default router;
