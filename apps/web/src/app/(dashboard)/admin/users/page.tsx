"use client";

import React, { useMemo, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { ChevronDown } from "lucide-react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useListUsersQuery, usePromoteUserRoleMutation } from "@/state/api";
import { ALL_ROLES, Role } from "@/types/type";
import { hasRole, isAdminOrAbove, isSuperAdmin, rolesFromMetadata } from "@/lib/roles";

function getInitials(first?: string, last?: string) {
  return ((first?.[0] ?? "") + (last?.[0] ?? "")).toUpperCase() || "?";
}

function roleBadgeVariant(role: Role): "default" | "secondary" | "outline" {
  if (role === "super-admin" || role === "admin") return "default";
  if (role === "teacher") return "secondary";
  return "outline";
}

const AdminUsers = () => {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const { user: currentUser } = useUser();
  const callerIsSuperAdmin = isSuperAdmin(rolesFromMetadata(currentUser?.publicMetadata));

  // v1: one page of up to 100 users, filtered client-side. Fine for the
  // platform's current scale; real server-side search/pagination is a
  // follow-up once the user count actually needs it.
  const { data, isLoading } = useListUsersQuery({ limit: 100 });
  const [promoteUserRole, { isLoading: isPromoting }] = usePromoteUserRoleMutation();

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return (data?.users || []).filter((u) => {
      const matchesRole = roleFilter === "all" || (u.roles || [u.userType]).includes(roleFilter as Role);
      const matchesSearch =
        !q ||
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q);
      return matchesRole && matchesSearch;
    });
  }, [data, search, roleFilter]);

  // Mirrors the backend restriction: touching admin/super-admin in either
  // direction (granting or revoking) is super-admin only. A regular admin
  // can't edit any role on an account that already holds one of those.
  const handleToggleRole = async (targetUserId: string, currentRoles: Role[], role: Role, checked: boolean) => {
    const nextRoles = checked
      ? [...new Set([...currentRoles, role])]
      : currentRoles.filter((r) => r !== role);

    if (nextRoles.length === 0) return; // must keep at least one role

    await promoteUserRole({ userId: targetUserId, roles: nextRoles }).unwrap().catch(() => {});
  };

  return (
    <div>
      <Header title="Users" subtitle={`${data?.total ?? 0} accounts on the platform`} />

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Input
          placeholder="Search by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            {ALL_ROLES.map((role) => (
              <SelectItem key={role} value={role}>
                {role}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4">
        {isLoading ? (
          <Loading />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Edit roles</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-customgreys-dirtyGrey">
                    No users found
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((u) => {
                  const userRoles = u.roles?.length ? u.roles : [u.userType];
                  // A regular admin can't touch any role on an account that
                  // already holds admin/super-admin — only super-admins can.
                  const rowLocked = !callerIsSuperAdmin && isAdminOrAbove(userRoles);

                  return (
                    <TableRow key={u._id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9 shrink-0">
                            <AvatarImage src={u.imgUrl} alt={`${u.firstName} ${u.lastName}`} />
                            <AvatarFallback className="text-xs font-medium">
                              {getInitials(u.firstName, u.lastName)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm font-medium text-white-100">
                            {u.firstName} {u.lastName}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-customgreys-dirtyGrey">{u.email}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {userRoles.map((role) => (
                            <Badge key={role} variant={roleBadgeVariant(role)}>
                              {role}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-customgreys-dirtyGrey">
                        {u.isVerified ? "Yes" : "No"}
                      </TableCell>
                      <TableCell className="text-customgreys-dirtyGrey">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm" disabled={rowLocked || isPromoting} className="w-32">
                              Roles <ChevronDown className="ml-1 h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {ALL_ROLES.map((role) => {
                              // Granting/revoking admin or super-admin is
                              // super-admin only, even on an otherwise
                              // unlocked row.
                              const disabled =
                                rowLocked || (isAdminOrAbove([role]) && !callerIsSuperAdmin);

                              return (
                                <DropdownMenuCheckboxItem
                                  key={role}
                                  checked={userRoles.includes(role)}
                                  disabled={disabled}
                                  onCheckedChange={(checked) =>
                                    handleToggleRole(u.clerkUserId, userRoles, role, checked)
                                  }
                                >
                                  {role}
                                </DropdownMenuCheckboxItem>
                              );
                            })}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
};

export default AdminUsers;
