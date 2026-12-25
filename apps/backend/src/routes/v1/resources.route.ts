import express, { Router } from "express";
import { requireAuth } from "@clerk/express";

const router: Router = express.Router();

import { listMyResources } from "../../modules/resources/resources.controller";

router.get("/:userId", requireAuth(), listMyResources);

export default router;
