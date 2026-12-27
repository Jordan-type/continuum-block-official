"use client";

import React, { useMemo, useState } from "react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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

function getInitials(first?: string, last?: string) {
  return ((first?.[0] ?? "") + (last?.[0] ?? "")).toUpperCase() || "?";
}

function roleBadgeVariant(role: string): "default" | "secondary" | "outline" {
  if (role === "admin") return "default";
  if (role === "teacher") return "secondary";
  return "outline";
}

const AdminUsers = () => {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  // v1: one page of up to 100 users, filtered client-side. Fine for the
  // platform's current scale; real server-side search/pagination is a
  // follow-up once the user count actually needs it.
  const { data, isLoading } = useListUsersQuery({ limit: 100 });
  const [promoteUserRole, { isLoading: isPromoting }] = usePromoteUserRoleMutation();

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return (data?.users || []).filter((u) => {
      const matchesRole = roleFilter === "all" || u.userType === roleFilter;
      const matchesSearch =
        !q ||
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q);
      return matchesRole && matchesSearch;
    });
  }, [data, search, roleFilter]);

  const handleRoleChange = async (userId: string, role: "student" | "teacher" | "admin") => {
    await promoteUserRole({ userId, role }).unwrap().catch(() => {});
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
            <SelectItem value="student">Student</SelectItem>
            <SelectItem value="teacher">Teacher</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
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
                <TableHead>Role</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Change role</TableHead>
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
                filtered.map((u) => (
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
                      <Badge variant={roleBadgeVariant(u.userType)}>{u.userType}</Badge>
                    </TableCell>
                    <TableCell className="text-customgreys-dirtyGrey">
                      {u.isVerified ? "Yes" : "No"}
                    </TableCell>
                    <TableCell className="text-customgreys-dirtyGrey">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={u.userType}
                        disabled={isPromoting}
                        onValueChange={(role) =>
                          handleRoleChange(u.clerkUserId, role as "student" | "teacher" | "admin")
                        }
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="student">Student</SelectItem>
                          <SelectItem value="teacher">Teacher</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
};

export default AdminUsers;
