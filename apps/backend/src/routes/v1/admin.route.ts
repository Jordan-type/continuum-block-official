import express, { Router } from "express";
import { requireAuth } from "@clerk/express";

import { getMetrics } from "../../modules/admin/admin.controller";
import requireRole from "../../middlewares/requireRole";

const router: Router = express.Router();

router.get("/metrics", requireAuth(), requireRole("admin"), getMetrics);

export default router;
