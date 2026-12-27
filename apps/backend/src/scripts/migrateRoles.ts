// One-off, idempotent migration: populates the new multi-role `roles` field
// (Mongo + Clerk publicMetadata) from the legacy single `userType` for every
// account that doesn't have it yet, then sets a specific target account's
// roles. Safe to re-run — every step only touches accounts missing `roles`,
// except the final explicit assignment.
import * as dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import { clerkClient } from "@clerk/express";

import User from "../modules/users/model";
import { ALL_ROLES, Role } from "../utils/roles";

const TARGET_EMAIL = "jordanmuthemba@gmail.com";
const TARGET_ROLES: Role[] = ["teacher", "super-admin"];

const isRole = (v: unknown): v is Role => typeof v === "string" && ALL_ROLES.includes(v as Role);

async function migrateMongoUsers(): Promise<void> {
  const users = await User.find({
    $or: [{ roles: { $exists: false } }, { roles: { $size: 0 } }],
  });
  console.log(`Mongo: ${users.length} user(s) missing roles`);
  for (const user of users) {
    const fallback: Role = isRole(user.userType) ? user.userType : "student";
    user.roles = [fallback];
    await user.save();
    console.log(`  Mongo: ${user.clerkUserId} (${user.email}) -> roles=[${fallback}]`);
  }
}

async function migrateClerkUsers(): Promise<void> {
  let migrated = 0;
  let offset = 0;
  const limit = 100;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const { data: page } = await clerkClient.users.getUserList({ limit, offset });
    if (page.length === 0) break;

    for (const user of page) {
      const meta = (user.publicMetadata || {}) as { roles?: unknown; userType?: unknown };
      if (Array.isArray(meta.roles) && meta.roles.some(isRole)) continue; // already migrated

      const fallback: Role = isRole(meta.userType) ? meta.userType : "student";
      await clerkClient.users.updateUserMetadata(user.id, {
        publicMetadata: { ...meta, roles: [fallback] },
      });
      migrated++;
      console.log(`  Clerk: ${user.id} (${user.emailAddresses[0]?.emailAddress}) -> roles=[${fallback}]`);
    }

    offset += limit;
  }
  console.log(`Clerk: migrated ${migrated} user(s)`);
}

async function setTargetRoles(): Promise<void> {
  const { data: matches } = await clerkClient.users.getUserList({ emailAddress: [TARGET_EMAIL] });
  const target = matches[0];
  if (!target) {
    console.error(`No Clerk user found with email ${TARGET_EMAIL} — skipping role assignment.`);
    return;
  }

  await clerkClient.users.updateUserMetadata(target.id, {
    publicMetadata: {
      ...(target.publicMetadata || {}),
      roles: TARGET_ROLES,
      userType: "super-admin",
    },
  });

  const updated = await User.findOneAndUpdate(
    { clerkUserId: target.id },
    { $set: { roles: TARGET_ROLES, userType: "super-admin" } },
    { new: true }
  );

  console.log(`Set ${TARGET_EMAIL} (${target.id}) roles -> [${TARGET_ROLES.join(", ")}]`);
  if (!updated) {
    console.warn(`  Warning: no Mongo User document exists for clerkUserId ${target.id}; Clerk was updated but Mongo was not.`);
  }
}

async function main(): Promise<void> {
  const uri = process.env.PRO_MONGO_URI;
  if (!uri) {
    throw new Error("PRO_MONGO_URI must be set to run this migration.");
  }

  await mongoose.connect(uri);
  console.log("Connected to MongoDB");

  await migrateMongoUsers();
  await migrateClerkUsers();
  await setTargetRoles();

  await mongoose.disconnect();
  console.log("Done.");
}

if (require.main === module) {
  main().catch((error) => {
    console.error("Migration failed:", error);
    process.exit(1);
  });
}
