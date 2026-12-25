import express, { Router } from "express";
import { requireAuth } from "@clerk/express";

const router: Router = express.Router();

import { listMySchedule, createScheduleEvent, createClassSession } from "../../modules/schedule/schedule.controller";

router.get("/:userId", requireAuth(), listMySchedule);
router.post("/", requireAuth(), createScheduleEvent);
router.post("/class", requireAuth(), createClassSession);

export default router;
