import { clerkClient } from "@clerk/express";

export type Role = "student" | "teacher" | "admin" | "super-admin";
export const ALL_ROLES: Role[] = ["student", "teacher", "admin", "super-admin"];

const isRole = (value: unknown): value is Role => ALL_ROLES.includes(value as Role);

// Reads roles off a Clerk user's publicMetadata. Supports the new `roles`
// array and falls back to the legacy single `userType` string for accounts
// that predate the multi-role migration, so nothing needs a hard cutover.
// super-admin always carries every admin permission too, so callers never
// have to spell out both — requireRole("admin") already passes for a
// super-admin because the expansion happens here, once, centrally.
export const rolesFromPublicMetadata = (publicMetadata: unknown): Role[] => {
  const meta = (publicMetadata || {}) as { roles?: unknown; userType?: unknown };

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

// Always re-fetches from Clerk rather than trusting a session token, so a
// demoted/promoted user can't ride on stale claims.
export const getUserRoles = async (userId: string | null): Promise<Role[]> => {
  if (!userId) return [];
  const user = await clerkClient.users.getUser(userId).catch(() => null);
  return rolesFromPublicMetadata(user?.publicMetadata);
};

export const hasRole = (roles: Role[], ...allowed: Role[]): boolean =>
  roles.some((r) => allowed.includes(r));

// Checks "admin" OR "super-admin" directly, rather than relying on
// super-admin always having been expanded to also include "admin" first —
// safe to call on a raw, not-yet-expanded roles array (e.g. a request body).
export const isAdminOrAbove = (roles: Role[]): boolean => hasRole(roles, "admin", "super-admin");

export const isSuperAdmin = (roles: Role[]): boolean => hasRole(roles, "super-admin");

// super-admin > admin > teacher > student. Used only to mirror a multi-role
// array into the legacy single `userType` field, for any code that hasn't
// been migrated to read `roles` yet.
const ROLE_PRIORITY: Role[] = ["super-admin", "admin", "teacher", "student"];
export const primaryRole = (roles: Role[]): Role =>
  ROLE_PRIORITY.find((r) => roles.includes(r)) || "student";
