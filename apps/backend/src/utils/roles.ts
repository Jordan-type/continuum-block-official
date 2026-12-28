import { Request } from "express";
import { clerkClient, getAuth } from "@clerk/express";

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

// Downgrade only: a caller can voluntarily narrow their own power to a
// single lesser role they actually hold ("view as teacher"), but can never
// use this to claim a role beyond their real ones. If the requested role
// isn't literally in realRoles (bad input, tampering, or a role that was
// revoked since the cookie was set), the request is ignored and the caller
// keeps their full real roles — it fails safe, never locked-out or widened.
export const computeEffectiveRoles = (realRoles: Role[], requested: unknown): Role[] => {
  if (isRole(requested) && realRoles.includes(requested)) {
    return [requested];
  }
  return realRoles;
};

// Same as getUserRoles, but additionally applies the caller's own
// self-requested downgrade (the `x-view-as-role` header the frontend sends
// on every API call). Use this — never getUserRoles — for "does THIS
// caller have permission to do this", so that an admin who's chosen to
// view the app as a teacher actually loses admin-level access for the
// duration, rather than the toggle being cosmetic. Still use getUserRoles
// when inspecting some *other* user's real roles (e.g. promoteUserRole's
// target), since that lookup has nothing to do with the caller's own view.
export const getEffectiveRoles = async (req: Request): Promise<Role[]> => {
  const { userId } = getAuth(req);
  const realRoles = await getUserRoles(userId);
  return computeEffectiveRoles(realRoles, req.headers["x-view-as-role"]);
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
