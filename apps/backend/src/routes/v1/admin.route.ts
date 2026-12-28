import express, { Router } from "express";
import { requireAuth } from "@clerk/express";

import { getMetrics } from "../../modules/admin/admin.controller";
import { getRolePermissions, updateRolePermissions, getAuditLog } from "../../modules/admin/rolePermission.controller";
import { requirePermission } from "../../utils/permissions";
import { sensitiveActionLimiter } from "../../middlewares/rateLimiters";

const router: Router = express.Router();

router.get("/metrics", requireAuth(), requirePermission("admin.metrics.view"), getMetrics);

router.get("/role-permissions", requireAuth(), requirePermission("admin.metrics.view"), getRolePermissions);
router.put(
  "/role-permissions/:role",
  sensitiveActionLimiter,
  requireAuth(),
  requirePermission("admin.roles.manage"),
  updateRolePermissions
);

router.get("/audit-log", requireAuth(), requirePermission("admin.metrics.view"), getAuditLog);

export default router;
