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
import { useListCoursesQuery } from "@/state/api";

const AdminCourses = () => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: courses, isLoading } = useListCoursesQuery({ category: "all" });

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return (courses || []).filter((c: Course) => {
      const matchesStatus = statusFilter === "all" || c.status === statusFilter;
      const matchesSearch =
        !q || c.title.toLowerCase().includes(q) || c.teacherName.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [courses, search, statusFilter]);

  return (
    <div>
      <Header title="Courses" subtitle={`${courses?.length ?? 0} courses across every teacher`} />

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Input
          placeholder="Search by title or teacher..."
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
                <TableHead>Course</TableHead>
                <TableHead>Teacher</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Enrollments</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-customgreys-dirtyGrey">
                    No courses found
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((c: Course) => (
                  <TableRow key={c._id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {c.image && (
                          <img src={c.image} alt={c.title} className="h-8 w-12 shrink-0 rounded object-cover" />
                        )}
                        <span className="text-sm font-medium text-white-100">{c.title}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-customgreys-dirtyGrey">{c.teacherName}</TableCell>
                    <TableCell className="text-customgreys-dirtyGrey">{c.category}</TableCell>
                    <TableCell>
                      <Badge variant={c.status === "Published" ? "default" : "secondary"}>{c.status}</Badge>
                    </TableCell>
                    <TableCell className="text-white-50">{formatPrice(c.price ?? 0)}</TableCell>
                    <TableCell className="text-customgreys-dirtyGrey">{c.enrollments?.length ?? 0}</TableCell>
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

export default AdminCourses;
