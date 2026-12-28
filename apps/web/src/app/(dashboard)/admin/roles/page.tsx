"use client";

import React from "react";
import { useUser } from "@clerk/nextjs";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useGetRolePermissionsQuery, useUpdateRolePermissionsMutation } from "@/state/api";
import { isSuperAdmin, rolesFromMetadata } from "@/lib/roles";
import type { Permission, Role } from "@/types/type";

const ROLE_LABELS: Record<Role, string> = {
  "super-admin": "Super Admin",
  admin: "Admin",
  teacher: "Teacher",
  student: "Student",
};

const AdminRoles = () => {
  const { user } = useUser();
  const canEdit = isSuperAdmin(rolesFromMetadata(user?.publicMetadata));

  const { data, isLoading } = useGetRolePermissionsQuery();
  const [updateRolePermissions, { isLoading: isSaving }] = useUpdateRolePermissionsMutation();

  const toggle = (role: Role, currentPermissions: Permission[], key: Permission, checked: boolean) => {
    const next = checked
      ? [...new Set([...currentPermissions, key])]
      : currentPermissions.filter((p) => p !== key);
    updateRolePermissions({ role, permissions: next }).unwrap().catch(() => {});
  };

  if (isLoading) return <Loading />;

  return (
    <div>
      <Header
        title="Roles & Permissions"
        subtitle={
          canEdit
            ? "What each role can do — edit freely"
            : "What each role can do — view only, super-admin can edit"
        }
      />

      <div className="mt-4 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Permission</TableHead>
              {data?.roles.map(({ role }) => (
                <TableHead key={role} className="text-center">
                  {ROLE_LABELS[role]}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.catalog.map(({ key, label }) => (
              <TableRow key={key}>
                <TableCell className="text-white-50">{label}</TableCell>
                {data.roles.map(({ role, permissions }) => (
                  <TableCell key={role} className="text-center">
                    <Checkbox
                      checked={permissions.includes(key)}
                      disabled={!canEdit || isSaving}
                      onCheckedChange={(checked) => toggle(role, permissions, key, checked === true)}
                    />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default AdminRoles;
