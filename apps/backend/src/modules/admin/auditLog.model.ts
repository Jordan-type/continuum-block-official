import mongoose, { Schema } from "mongoose";

// Same shared-collection workaround as rolePermission.model.ts — see the
// comment there for why, and why clerkUserId/email are required with no
// default (every write must set them explicitly via
// utils/systemDocIdentity.ts). Who changed what access, when: append-only,
// nothing in this codebase ever updates or deletes an entry.
const DOC_TYPE = "AuditLog";

const auditLogSchema = new Schema(
  {
    docType: { type: String, default: DOC_TYPE, immutable: true },
    clerkUserId: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    actorUserId: { type: String, required: true }, // who made the change
    action: {
      type: String,
      enum: ["role-change", "role-permissions-change"],
      required: true,
    },
    // For "role-change": the Clerk userId whose roles changed.
    // For "role-permissions-change": the role whose permission set changed.
    targetId: { type: String, required: true },
    previousValue: { type: Schema.Types.Mixed, required: true },
    newValue: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

auditLogSchema.pre(/^find/, function (next) {
  (this as any).where({ docType: DOC_TYPE });
  next();
});
auditLogSchema.pre("countDocuments", function (next) {
  (this as any).where({ docType: DOC_TYPE });
  next();
});

const AuditLog = mongoose.model("AuditLogs", auditLogSchema, "users");
export default AuditLog;
