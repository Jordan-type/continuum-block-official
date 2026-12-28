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

// Downgrade only: lets a user voluntarily narrow to a single lesser role
// they actually hold ("view as teacher"), never claim one beyond their real
// roles. Mirrors the backend's utils/roles.ts computeEffectiveRoles — if
// the requested role isn't literally in realRoles (stale cookie, tampering,
// a role that was revoked since), it's ignored and the full real roles are
// used, so this can never lock someone out or widen their access.
export const computeEffectiveRoles = (realRoles: Role[], requested: unknown): Role[] => {
  if (isRole(requested) && realRoles.includes(requested)) {
    return [requested];
  }
  return realRoles;
};

// Plain (non-httpOnly) cookie: it carries no secret, just a UI preference,
// and both Next's middleware (server-side) and the browser (for the
// X-View-As-Role API header) need to read it.
export const VIEW_AS_COOKIE = "viewAsRole";

export const getViewAsCookie = (): string | null => {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${VIEW_AS_COOKIE}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
};

export const setViewAsCookie = (role: Role | null): void => {
  if (typeof document === "undefined") return;
  document.cookie = role
    ? `${VIEW_AS_COOKIE}=${encodeURIComponent(role)}; path=/; max-age=${60 * 60 * 24 * 7}`
    : `${VIEW_AS_COOKIE}=; path=/; max-age=0`;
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
