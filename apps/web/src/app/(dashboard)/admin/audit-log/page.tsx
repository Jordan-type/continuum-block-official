"use client";

import React from "react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useGetAuditLogQuery } from "@/state/api";

function formatValue(value: unknown): string {
  if (Array.isArray(value)) return value.length ? value.join(", ") : "none";
  return String(value ?? "—");
}

const AdminAuditLog = () => {
  const { data, isLoading } = useGetAuditLogQuery({ limit: 50 });

  return (
    <div>
      <Header title="Audit Log" subtitle={`${data?.total ?? 0} recorded access changes`} />

      <div className="mt-4">
        {isLoading ? (
          <Loading />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Before</TableHead>
                <TableHead>After</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.entries.length ?? 0) === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-customgreys-dirtyGrey">
                    No access changes recorded yet
                  </TableCell>
                </TableRow>
              ) : (
                data?.entries.map((entry) => (
                  <TableRow key={entry._id}>
                    <TableCell className="text-customgreys-dirtyGrey">
                      {new Date(entry.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-customgreys-dirtyGrey">
                      {entry.actorUserId}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {entry.action === "role-change" ? "Role change" : "Permission change"}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-white-50">{entry.targetId}</TableCell>
                    <TableCell className="text-customgreys-dirtyGrey">{formatValue(entry.previousValue)}</TableCell>
                    <TableCell className="text-white-50">{formatValue(entry.newValue)}</TableCell>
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

export default AdminAuditLog;
