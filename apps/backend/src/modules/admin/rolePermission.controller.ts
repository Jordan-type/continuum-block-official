import { Request, Response } from "express";
import { getAuth } from "@clerk/express";

import RolePermission from "./rolePermission.model";
import AuditLog from "./auditLog.model";
import { ALL_ROLES, Role } from "../../utils/roles";
import {
  ALL_PERMISSIONS,
  DEFAULT_ROLE_PERMISSIONS,
  Permission,
  PERMISSION_LABELS,
  invalidateRolePermissionCache,
} from "../../utils/permissions";
import { recordAuditLog } from "../../utils/auditLog";
import { systemDocIdentity } from "../../utils/systemDocIdentity";

// The data-driven mapping, plus the (code-defined) catalog of what each
// permission key actually means — the frontend needs both to render a
// roles x permissions matrix with readable labels.
const getRolePermissions = async (req: Request, res: Response): Promise<void> => {
  try {
    const docs = await RolePermission.find();
    const byRole = new Map(docs.map((d: any) => [d.role as Role, d.permissions as Permission[]]));

    const roles = ALL_ROLES.map((role) => ({
      role,
      permissions: byRole.get(role) ?? DEFAULT_ROLE_PERMISSIONS[role],
    }));

    const catalog = ALL_PERMISSIONS.map((key) => ({ key, label: PERMISSION_LABELS[key] }));

    res.json({
      message: "Role permissions retrieved successfully",
      data: { catalog, roles },
    });
  } catch (error) {
    res.status(500).json({
      message: "Error retrieving role permissions",
      error: error instanceof Error ? error.message : error,
    });
  }
};

// Replaces one role's full permission set. Route-level requirePermission
// already restricts this to super-admins (admin.roles.manage) — this is
// the one place in the app where access control itself is configured, so
// it's audit-logged and takes effect immediately (cache invalidated, not
// left to expire on its own TTL).
const updateRolePermissions = async (req: Request, res: Response): Promise<void> => {
  try {
    const { role } = req.params;
    const { permissions } = req.body as { permissions?: unknown };

    if (!ALL_ROLES.includes(role as Role)) {
      res.status(400).json({ message: `role must be one of: ${ALL_ROLES.join(", ")}` });
      return;
    }
    if (!Array.isArray(permissions) || !permissions.every((p) => ALL_PERMISSIONS.includes(p))) {
      res.status(400).json({
        message: `permissions must be an array drawn from: ${ALL_PERMISSIONS.join(", ")}`,
      });
      return;
    }
    const newPermissions = permissions as Permission[];

    const existing = await RolePermission.findOne({ role });
    const previousPermissions = existing?.permissions ?? DEFAULT_ROLE_PERMISSIONS[role as Role];

    const updated = await RolePermission.findOneAndUpdate(
      { role },
      {
        $set: { permissions: newPermissions },
        // Only applied if this upsert is creating a brand-new document —
        // the users collection's unique indexes on clerkUserId/email would
        // otherwise collide with any other document missing them.
        $setOnInsert: systemDocIdentity(`role_permission_${role}`),
      },
      { new: true, upsert: true }
    );

    invalidateRolePermissionCache();

    const { userId: actorUserId } = getAuth(req);
    await recordAuditLog({
      actorUserId: actorUserId || "unknown",
      action: "role-permissions-change",
      targetId: role,
      previousValue: previousPermissions,
      newValue: newPermissions,
    });

    res.json({
      message: `Permissions for ${role} updated successfully`,
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error updating role permissions",
      error: error instanceof Error ? error.message : error,
    });
  }
};

const getAuditLog = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const [entries, total] = await Promise.all([
      AuditLog.find()
        .sort({ createdAt: -1 })
        .skip((+page - 1) * +limit)
        .limit(+limit),
      AuditLog.countDocuments(),
    ]);

    res.json({
      message: "Audit log retrieved successfully",
      data: { entries, total, page: +page, limit: +limit },
    });
  } catch (error) {
    res.status(500).json({
      message: "Error retrieving audit log",
      error: error instanceof Error ? error.message : error,
    });
  }
};

export { getRolePermissions, updateRolePermissions, getAuditLog };
