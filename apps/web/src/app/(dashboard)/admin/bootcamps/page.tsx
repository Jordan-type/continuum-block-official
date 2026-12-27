"use client";

import React, { useMemo, useState } from "react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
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
import { formatPrice } from "@/lib/utils";
import { useListBootcampsQuery } from "@/state/api";

const AdminBootcamps = () => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: bootcamps, isLoading } = useListBootcampsQuery({ type: "all" });

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return (bootcamps || []).filter((b: Bootcamp) => {
      const matchesStatus = statusFilter === "all" || b.status === statusFilter;
      const matchesSearch =
        !q || b.title.toLowerCase().includes(q) || b.hostedBy.name.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [bootcamps, search, statusFilter]);

  return (
    <div>
      <Header title="Bootcamps" subtitle={`${bootcamps?.length ?? 0} bootcamps across every host`} />

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Input
          placeholder="Search by title or host..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="Published">Published</SelectItem>
            <SelectItem value="Draft">Draft</SelectItem>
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
                <TableHead>Bootcamp</TableHead>
                <TableHead>Host</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Members</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-customgreys-dirtyGrey">
                    No bootcamps found
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((b: Bootcamp) => (
                  <TableRow key={b._id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {b.image && (
                          <img src={b.image} alt={b.title} className="h-8 w-12 shrink-0 rounded object-cover" />
                        )}
                        <span className="text-sm font-medium text-white-100">{b.title}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-customgreys-dirtyGrey">{b.hostedBy.name}</TableCell>
                    <TableCell className="text-customgreys-dirtyGrey">{b.type}</TableCell>
                    <TableCell>
                      <Badge variant={b.status === "Published" ? "default" : "secondary"}>{b.status}</Badge>
                    </TableCell>
                    <TableCell className="text-white-50">{formatPrice(b.price?.amount ?? 0)}</TableCell>
                    <TableCell className="text-customgreys-dirtyGrey">{b.members?.length ?? 0}</TableCell>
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

export default AdminBootcamps;
