import { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";

import { Role, getEffectiveRoles, hasRole } from "../utils/roles";

// Checks the caller's *current, effective* roles — always fetched fresh so
// a demoted/promoted user can't ride on a stale session token, and
// "effective" so a caller who's chosen to view the app as a lesser role
// (see utils/roles.ts's getEffectiveRoles) actually loses access here too,
// not just in the UI. super-admin automatically satisfies an "admin" check.
const requireRole = (...allowedRoles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { userId } = getAuth(req);

      if (!userId) {
        res.status(401).json({ message: "Authentication required" });
        return;
      }

      const roles = await getEffectiveRoles(req);

      if (!hasRole(roles, ...allowedRoles)) {
        res.status(403).json({ message: "You do not have permission to perform this action" });
        return;
      }

      next();
    } catch (error) {
      res.status(500).json({
        message: "Error verifying permissions",
        error: error instanceof Error ? error.message : error,
      });
    }
  };
};

export default requireRole;
