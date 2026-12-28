import AuditLog from "../modules/admin/auditLog.model";
import { randomSystemDocIdentity } from "./systemDocIdentity";

type AuditAction = "role-change" | "role-permissions-change";

// Fire-and-forget by design: a logging failure should never block or fail
// the action it's recording. Errors are swallowed (with a console.error)
// rather than surfaced to the caller.
export const recordAuditLog = async (entry: {
  actorUserId: string;
  action: AuditAction;
  targetId: string;
  previousValue: unknown;
  newValue: unknown;
}): Promise<void> => {
  try {
    // Every entry needs its own unique clerkUserId/email (unlike
    // RolePermission's, this can't be deterministic — there will be many
    // entries over time) to satisfy the shared users collection's unique
    // indexes; see rolePermission.model.ts for why this collection is
    // shared at all.
    await AuditLog.create({ ...entry, ...randomSystemDocIdentity("audit_log") });
  } catch (error) {
    console.error("Failed to write audit log entry:", error);
  }
};
