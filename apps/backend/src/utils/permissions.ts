import { Request, Response, NextFunction } from "express";

import RolePermission from "../modules/admin/rolePermission.model";
import { ALL_ROLES, Role, getEffectiveRoles } from "./roles";

// The catalog of permission keys that exist is defined in code — adding a
// brand-new permission is inherently a deploy (something has to check for
// it). Which roles currently hold which of these keys lives in the
// RolePermission collection instead, so THAT part is editable without a
// deploy. This list is exactly the checks that existed as hardcoded
// role-literal comparisons before this migration — behavior-preserving,
// not a redesign of what anyone can do.
export const ALL_PERMISSIONS = [
  "admin.metrics.view",
  "admin.users.list",
  "admin.users.promote",
  "admin.roles.manage",
  "course.view.any",
  "bootcamp.manage.any",
  "user.profile.manage.any",
  "transaction.view.any",
  "teacher.students.view.any",
] as const;
export type Permission = (typeof ALL_PERMISSIONS)[number];

export const PERMISSION_LABELS: Record<Permission, string> = {
  "admin.metrics.view": "View platform metrics (admin dashboard)",
  "admin.users.list": "List every user account",
  "admin.users.promote": "Change a user's student/teacher role",
  "admin.roles.manage": "Grant or revoke the admin/super-admin role",
  "course.view.any": "View any course's full content (bypass the redacted preview)",
  "bootcamp.manage.any": "Create/update/delete any bootcamp, not just one's own",
  "user.profile.manage.any": "View/edit/delete any user's profile, not just one's own",
  "transaction.view.any": "View any user's transactions",
  "teacher.students.view.any": "View any teacher's student roster",
};

// The mapping this platform ships with — identical to what was hardcoded
// before this migration. Used both to seed RolePermission on first run and
// as the fallback for any role that's missing a document (so a partially
// seeded or brand-new role never silently has zero permissions by accident).
export const DEFAULT_ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  student: [],
  teacher: [],
  admin: [
    "admin.metrics.view",
    "admin.users.list",
    "admin.users.promote",
    "course.view.any",
    "bootcamp.manage.any",
    "user.profile.manage.any",
    "transaction.view.any",
    "teacher.students.view.any",
  ],
  "super-admin": [
    "admin.metrics.view",
    "admin.users.list",
    "admin.users.promote",
    "admin.roles.manage",
    "course.view.any",
    "bootcamp.manage.any",
    "user.profile.manage.any",
    "transaction.view.any",
    "teacher.students.view.any",
  ],
};

// In-memory cache: the mapping changes rarely (an admin editing it is a
// deliberate, infrequent action), so a short TTL plus explicit invalidation
// on write avoids a DB round trip on every permission check without ever
// serving a change-you-just-made as stale for more than the TTL.
const CACHE_TTL_MS = 60_000;
let cache: Record<Role, Permission[]> | null = null;
let cacheExpiresAt = 0;

export const invalidateRolePermissionCache = (): void => {
  cache = null;
  cacheExpiresAt = 0;
};

const loadRolePermissionMap = async (): Promise<Record<Role, Permission[]>> => {
  const docs = await RolePermission.find();
  const byRole = new Map(docs.map((d: any) => [d.role as Role, d.permissions as Permission[]]));

  const map = {} as Record<Role, Permission[]>;
  for (const role of ALL_ROLES) {
    map[role] = byRole.get(role) ?? DEFAULT_ROLE_PERMISSIONS[role];
  }
  return map;
};

const getRolePermissionMap = async (): Promise<Record<Role, Permission[]>> => {
  if (cache && Date.now() < cacheExpiresAt) return cache;
  cache = await loadRolePermissionMap();
  cacheExpiresAt = Date.now() + CACHE_TTL_MS;
  return cache;
};

export const getPermissionsForRoles = async (roles: Role[]): Promise<Set<Permission>> => {
  const map = await getRolePermissionMap();
  const result = new Set<Permission>();
  for (const role of roles) {
    for (const permission of map[role] || []) result.add(permission);
  }
  return result;
};

export const hasPermission = async (roles: Role[], permission: Permission): Promise<boolean> => {
  const permissions = await getPermissionsForRoles(roles);
  return permissions.has(permission);
};

// Same "effective roles" semantics as requireRole — a caller currently
// viewing the app as a lesser role actually loses the permission here too.
export const requirePermission = (permission: Permission) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const roles = await getEffectiveRoles(req);

      if (!(await hasPermission(roles, permission))) {
        res.status(403).json({ message: "You do not have permission to perform this action" });
        return;
      }

      next();
    } catch (error) {
      res.status(500).json({
        message: "Error verifying permissions",
        error: error instanceof Error ? error.message : error,
      });
    }
  };
};
