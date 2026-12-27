"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  computeEffectiveRoles,
  defaultHomeFor,
  getViewAsCookie,
  rolesFromMetadata,
  setViewAsCookie,
} from "@/lib/roles";
import type { Role } from "@/types/type";

const SURFACE_LABELS: Record<Role, string> = {
  "super-admin": "Super Admin",
  admin: "Admin",
  teacher: "Teacher",
  student: "Student",
};

// Persistent reminder while a "view as" downgrade is active, so nobody
// forgets they've restricted themselves and gets confused by what's
// missing — the restriction is real (middleware + every backend permission
// check honor it, see lib/roles.ts), not just a sidebar display choice.
const ViewAsBanner = () => {
  const { user } = useUser();
  const router = useRouter();
  const [viewAsCookie, setViewAsCookieState] = useState<string | null>(null);

  useEffect(() => {
    setViewAsCookieState(getViewAsCookie());
  }, []);

  if (!user || !viewAsCookie) return null;

  const realRoles = rolesFromMetadata(user.publicMetadata);
  const effectiveRoles = computeEffectiveRoles(realRoles, viewAsCookie);
  const isRestricted = effectiveRoles.length < realRoles.length;
  if (!isRestricted) return null;

  const switchBack = () => {
    setViewAsCookie(null);
    setViewAsCookieState(null);
    router.push(defaultHomeFor(realRoles));
    router.refresh();
  };

  return (
    <div className="flex items-center justify-between gap-3 border-b border-amber-900/40 bg-amber-950/40 px-4 py-2 text-sm text-amber-200">
      <span className="flex items-center gap-2">
        <ShieldAlert className="size-4 shrink-0" />
        Viewing as {SURFACE_LABELS[effectiveRoles[0]]} — some of your real access is hidden.
      </span>
      <Button size="sm" variant="outline" className="h-7 shrink-0 border-amber-700 text-amber-200 hover:bg-amber-900/40" onClick={switchBack}>
        Switch back
      </Button>
    </div>
  );
};

export default ViewAsBanner;
