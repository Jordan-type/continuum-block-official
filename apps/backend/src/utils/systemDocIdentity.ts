import crypto from "crypto";

// RolePermission/AuditLog documents live inside the `users` collection
// (see modules/admin/rolePermission.model.ts) but that collection has
// unique indexes on clerkUserId and email — missing/null would collide
// after the first such document. These values are never real identities;
// they only exist to satisfy those indexes, and are obviously
// distinguishable from a real Clerk ID (which never starts with "system_").
export const systemDocIdentity = (discriminator: string): { clerkUserId: string; email: string } => {
  const clerkUserId = `system_${discriminator}`;
  return { clerkUserId, email: `${clerkUserId}@internal.invalid` };
};

export const randomSystemDocIdentity = (prefix: string): { clerkUserId: string; email: string } =>
  systemDocIdentity(`${prefix}_${crypto.randomUUID()}`);
