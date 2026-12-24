import express, { Router } from "express";
import { requireAuth } from "@clerk/express";

const router: Router = express.Router();

import { listMySchedule } from "../../modules/schedule/schedule.controller";

router.get("/:userId", requireAuth(), listMySchedule);

export default router;
