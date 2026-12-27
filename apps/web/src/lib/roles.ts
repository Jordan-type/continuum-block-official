import { ALL_ROLES, Role } from "@/types/type";

const isRole = (value: unknown): value is Role => ALL_ROLES.includes(value as Role);

// Reads roles off a Clerk user's publicMetadata (or a session's
// sessionClaims.metadata, same shape). Supports the new `roles` array and
// falls back to the legacy single `userType` string for accounts that
// predate the multi-role migration. super-admin always carries every admin
// permission too, mirroring the backend's utils/roles.ts.
export const rolesFromMetadata = (metadata: unknown): Role[] => {
  const meta = (metadata || {}) as { roles?: unknown; userType?: unknown };

  let roles: Role[];
  if (Array.isArray(meta.roles) && meta.roles.some(isRole)) {
    roles = meta.roles.filter(isRole);
  } else {
    roles = [isRole(meta.userType) ? meta.userType : "student"];
  }

  if (roles.includes("super-admin") && !roles.includes("admin")) {
    roles = [...roles, "admin"];
  }
  return roles;
};

export const hasRole = (roles: Role[], ...allowed: Role[]): boolean =>
  roles.some((r) => allowed.includes(r));

// Checks "admin" OR "super-admin" directly, rather than relying on
// super-admin always having been expanded to also include "admin" first —
// safe to call on a raw, not-yet-expanded roles array.
export const isAdminOrAbove = (roles: Role[]): boolean => hasRole(roles, "admin", "super-admin");

export const isSuperAdmin = (roles: Role[]): boolean => hasRole(roles, "super-admin");

// super-admin > admin > teacher > student — used only to pick one default
// landing page for a multi-role account.
const ROLE_PRIORITY: Role[] = ["super-admin", "admin", "teacher", "student"];
export const primaryRole = (roles: Role[]): Role =>
  ROLE_PRIORITY.find((r) => roles.includes(r)) || "student";

export const defaultHomeFor = (roles: Role[]): string => {
  if (isAdminOrAbove(roles)) return "/admin/dashboard";
  if (hasRole(roles, "teacher")) return "/teacher/courses";
  if (hasRole(roles, "student")) return "/user/courses";
  return "/";
};
