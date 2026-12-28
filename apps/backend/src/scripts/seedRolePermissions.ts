// One-off, idempotent: creates the 4 RolePermission documents from
// DEFAULT_ROLE_PERMISSIONS for any role that doesn't have one yet. The app
// works correctly even without this (every read falls back to the same
// defaults, and the first edit via PUT /admin/role-permissions/:role
// upserts automatically) — this just makes the mapping explicit and
// inspectable in the DB from day one, rather than implicit in code until
// someone edits it.
import * as dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";

import RolePermission from "../modules/admin/rolePermission.model";
import { ALL_ROLES } from "../utils/roles";
import { DEFAULT_ROLE_PERMISSIONS } from "../utils/permissions";
import { systemDocIdentity } from "../utils/systemDocIdentity";

async function main(): Promise<void> {
  const uri = process.env.PRO_MONGO_URI;
  if (!uri) {
    throw new Error("PRO_MONGO_URI must be set to run this seed script.");
  }

  await mongoose.connect(uri);
  console.log("Connected to MongoDB");

  for (const role of ALL_ROLES) {
    const existing = await RolePermission.findOne({ role });
    if (existing) {
      console.log(`  ${role}: already has a RolePermission document, skipping.`);
      continue;
    }

    await RolePermission.create({
      role,
      permissions: DEFAULT_ROLE_PERMISSIONS[role],
      ...systemDocIdentity(`role_permission_${role}`),
    });
    console.log(`  ${role}: seeded with [${DEFAULT_ROLE_PERMISSIONS[role].join(", ") || "none"}]`);
  }

  await mongoose.disconnect();
  console.log("Done.");
}

if (require.main === module) {
  main().catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  });
}
