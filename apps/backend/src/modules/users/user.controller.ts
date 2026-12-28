import { Request, Response } from "express";
import { clerkClient, getAuth } from "@clerk/express";

import User from "./model"
import { ALL_ROLES, Role, getEffectiveRoles, getUserRoles, isAdminOrAbove, primaryRole } from "../../utils/roles";
import { hasPermission } from "../../utils/permissions";
import { recordAuditLog } from "../../utils/auditLog";

// Shared by getUser/syncUser/updateUser/deleteUser: only the profile's own
// owner, or an admin, may read or change it. Takes `req` because the admin
// fallback goes through the caller's effective (view-as-aware) roles.
const isSelfOrAdmin = async (req: Request, targetUserId: string): Promise<boolean> => {
  const { userId: authUserId } = getAuth(req);
  if (!authUserId) return false;
  if (authUserId === targetUserId) return true;

  return hasPermission(await getEffectiveRoles(req), "user.profile.manage.any");
};

// Called only by the Clerk `user.created` webhook relay
// (apps/web/src/app/api/webhooks/clerk/routes.ts), never by a signed-in
// browser session — so this can't be gated with requireAuth(). Instead it
// requires a shared secret the webhook relay sends as a header. Unset by
// default, which fails closed (blocks everyone) rather than leaving this an
// open, unauthenticated write endpoint.
const createUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const internalKey = process.env.INTERNAL_API_KEY;
    if (!internalKey || req.headers["x-internal-api-key"] !== internalKey) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    const userData = req.body;
    const roles: Role[] = [userData.userType || "student"];

    // Step 2: Create the user in MongoDB
    const newUser = new User({
      clerkUserId: userData.id,
      firstName: userData.firstName,
      lastName: userData.lastName,
      email: userData.email,
      userType: userData.userType || "student",
      roles,
    });

    await newUser.save();

    res.status(201).json({
      message: "User created successfully",
      data: { 
        newUser 
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Error creating user",
      error: error instanceof Error ? error.message : error,
    });
  }
};

const getUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;

    if (!(await isSelfOrAdmin(req, userId))) {
      res.status(403).json({ message: "You can only view your own profile" });
      return;
    }

    // Fetch user details from Clerk
    const clerkUser = await clerkClient.users.getUser(userId);

    // Fetch user details from MongoDB
    const mongoUser = await User.findOne({ clerkUserId: userId });

    res.json({
      message: "User details retrieved successfully",
      data: { clerkUser, mongoUser },
    });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching user details",
      error: error instanceof Error ? error.message : error,
    });
  }
};

const listUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 10 } = req.query;

    // RolePermission/AuditLog documents physically share this collection
    // (see rolePermission.model.ts) and DO carry a clerkUserId (a synthetic
    // one, to satisfy this collection's unique index), so `docType` is the
    // only reliable way to exclude them — real Users never have that field.
    const realUserFilter = { docType: { $exists: false } };
    const [users, total] = await Promise.all([
      User.find(realUserFilter)
        .sort({ createdAt: -1 })
        .skip((+page - 1) * +limit)
        .limit(+limit),
      User.countDocuments(realUserFilter),
    ]);

    res.json({
      message: "Users retrieved successfully",
      data: { users, total, page: +page, limit: +limit },
    });
  } catch (error) {
    res.status(500).json({
      message: "Error retrieving users",
      error: error instanceof Error ? error.message : error,
    });
  }
};

const syncUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;

    if (!(await isSelfOrAdmin(req, userId))) {
      res.status(403).json({ message: "You can only sync your own profile" });
      return;
    }

    // Fetch user details from Clerk
    const clerkUser = await clerkClient.users.getUser(userId);

    const mongoUserUpdate = {
      firstName: clerkUser.firstName || undefined,
      lastName: clerkUser.lastName || undefined,
      email: clerkUser.emailAddresses[0]?.emailAddress || undefined,
      isVerified: clerkUser.emailAddresses[0]?.verification?.status === "verified",
      clerkMetadata: clerkUser.publicMetadata || {},
    };

    // Update MongoDB
    const updatedMongoUser = await User.findOneAndUpdate(
      { clerkUserId: userId },
      { $set: mongoUserUpdate },
      { new: true, upsert: true }
    );

    res.json({
      message: "User synchronized successfully",
      data: { clerkUser, mongoUser: updatedMongoUser },
    });
  } catch (error) {
    res.status(500).json({
      message: "Error synchronizing user",
      error: error instanceof Error ? error.message : error,
    });
  }
};
  
  
  
const deleteUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;

    // Only the user themself, or an admin, may delete this account.
    if (!(await isSelfOrAdmin(req, userId))) {
      res.status(403).json({ message: "You can only delete your own account" });
      return;
    }

    // Delete user from Clerk
    await clerkClient.users.deleteUser(userId);

    // Delete user from MongoDB
    await User.findOneAndDelete({ clerkUserId: userId });

    res.json({
      message: "User deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Error deleting user",
      error: error instanceof Error ? error.message : error,
    });
  }
};
  

const updateUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.params;
        const userData = req.body;

        // Only the user themself, or an admin, may update this profile.
        if (!(await isSelfOrAdmin(req, userId))) {
          res.status(403).json({ message: "You can only update your own profile" });
          return;
        }

        // Step 1: Update the user in Clerk
        // NOTE: role/userType is intentionally not settable here — use the
        // admin-only PUT /promote-role/:userId endpoint to change roles.
        const clerkUser = await clerkClient.users.updateUserMetadata(userId, {
            publicMetadata: {
              settings: userData?.publicMetadata?.settings,
            },
          });

        // Step 2: Update the user in MongoDB
        const mongoUserUpdate = {
            firstName: clerkUser.firstName || undefined,
            lastName: clerkUser.lastName || undefined,
            email: clerkUser.emailAddresses[0]?.emailAddress || undefined,
            isVerified: clerkUser.emailAddresses[0]?.verification?.status === "verified",
            clerkMetadata: clerkUser.publicMetadata || {},
          };

          const updatedMongoUser = await User.findOneAndUpdate(
            { clerkUserId: userId },
            { $set: mongoUserUpdate },
            { new: true, upsert: true } // Create a new document if one doesn't exist
          );

          console.log("<=updated Mongo User=>", updatedMongoUser)
      
          res.json({ 
            message: "User updated successfully", 
            data: { clerkUser, mongoUser: updatedMongoUser } 
        });
    } catch (error) {
        console.log("<===error===>", error)
        res.status(500).json({ 
            message: "Error updating user", 
            error: error 
        });
    }
}

// Replaces the target's full role set (a user can hold more than one role
// at once, e.g. teacher + super-admin). Granting OR revoking admin/super-admin
// is restricted to super-admin callers — a regular admin can freely move
// anyone between student/teacher, but can't touch the admin tier in either
// direction. requireRole("admin") at the route level lets both admins and
// super-admins reach this handler; the extra check below depends on what's
// actually being requested, so it has to live here.
const promoteUserRole = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const { userId: actorUserId } = getAuth(req);
    const { roles: requestedRoles } = req.body as { roles?: unknown };

    if (
      !Array.isArray(requestedRoles) ||
      requestedRoles.length === 0 ||
      !requestedRoles.every((r) => ALL_ROLES.includes(r))
    ) {
      res.status(400).json({
        message: `roles must be a non-empty array drawn from: ${ALL_ROLES.join(", ")}`,
      });
      return;
    }
    const newRoles = requestedRoles as Role[];

    // Caller: effective (view-as-aware) roles — a super-admin who's chosen
    // to view the app as just "admin" shouldn't retain the super-admin-only
    // power below just because they really are one. Target: always real
    // roles — this has nothing to do with the caller's own view.
    const callerRoles = await getEffectiveRoles(req);
    const targetCurrentRoles = await getUserRoles(userId);

    const touchesPrivilegedTier =
      isAdminOrAbove(newRoles) || isAdminOrAbove(targetCurrentRoles);

    if (touchesPrivilegedTier && !(await hasPermission(callerRoles, "admin.roles.manage"))) {
      res.status(403).json({
        message: "Only a super-admin can grant or revoke the admin/super-admin role",
      });
      return;
    }

    const newPrimaryRole = primaryRole(newRoles);

    // Update Clerk — `roles` is the source of truth going forward; `userType`
    // is mirrored to the highest-priority role so any not-yet-migrated code
    // reading the legacy single field still sees something sane.
    await clerkClient.users.updateUserMetadata(userId, {
      publicMetadata: {
        roles: newRoles,
        userType: newPrimaryRole,
      },
    });

    const updatedMongoUser = await User.findOneAndUpdate(
      { clerkUserId: userId },
      { $set: { roles: newRoles, userType: newPrimaryRole } },
      { new: true }
    );

    await recordAuditLog({
      actorUserId: actorUserId || "unknown",
      action: "role-change",
      targetId: userId,
      previousValue: targetCurrentRoles,
      newValue: newRoles,
    });

    res.json({
      message: `User roles updated to ${newRoles.join(", ")} successfully`,
      data: updatedMongoUser,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error updating user role",
      error: error instanceof Error ? error.message : error,
    });
  }
};
  

export {
    createUser,
    getUser,
    listUsers,
    syncUser,
    deleteUser,
    updateUser,
    promoteUserRole
}