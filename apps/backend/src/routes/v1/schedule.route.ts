import express, { Router } from "express";
import { requireAuth } from "@clerk/express";

const router: Router = express.Router();

import { listMySchedule, createScheduleEvent } from "../../modules/schedule/schedule.controller";

router.get("/:userId", requireAuth(), listMySchedule);
router.post("/", requireAuth(), createScheduleEvent);

export default router;
