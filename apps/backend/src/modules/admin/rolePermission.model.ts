import mongoose, { Schema } from "mongoose";

// This cluster is at its hard 500-collection cap (cluster-wide, shared
// across other databases outside this app's control — not something a
// code change can free up), so this can't be its own collection the way
// it normally would be. It physically lives inside the existing `users`
// collection instead, disambiguated by `docType` — every query below is
// auto-scoped to it via the pre-find/pre-count hooks, so it can never be
// returned by, or interfere with, a real User query (and vice versa: real
// Users have no `docType`, so they never match this schema's queries
// either — see user.controller.ts's listUsers for the matching exclusion
// on the User side). `clerkUserId`/`email` are synthetic but genuinely
// unique (see utils/systemDocIdentity.ts) because the `users` collection
// has a unique index on both — every write through this model MUST set
// them explicitly; there's no schema default, so forgetting one fails
// loudly at the DB's unique-index check rather than silently colliding.
// See auditLog.model.ts for the identical pattern.
const DOC_TYPE = "RolePermission";

const rolePermissionSchema = new Schema(
  {
    docType: { type: String, default: DOC_TYPE, immutable: true },
    clerkUserId: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    role: {
      type: String,
      enum: ["student", "teacher", "admin", "super-admin"],
      required: true,
    },
    permissions: { type: [String], default: [] },
  },
  { timestamps: true }
);

rolePermissionSchema.pre(/^find/, function (next) {
  (this as any).where({ docType: DOC_TYPE });
  next();
});
rolePermissionSchema.pre("countDocuments", function (next) {
  (this as any).where({ docType: DOC_TYPE });
  next();
});

const RolePermission = mongoose.model("RolePermissions", rolePermissionSchema, "users");
export default RolePermission;
