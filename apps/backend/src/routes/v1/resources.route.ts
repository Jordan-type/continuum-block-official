import express, { Router } from "express";
import { requireAuth } from "@clerk/express";

const router: Router = express.Router();

import { listMyResources, createResource } from "../../modules/resources/resources.controller";

router.get("/:userId", requireAuth(), listMyResources);
router.post("/", requireAuth(), createResource);

export default router;
