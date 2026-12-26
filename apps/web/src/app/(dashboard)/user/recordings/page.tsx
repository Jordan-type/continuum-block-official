"use client";

import React, { useMemo, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { Video, SearchIcon } from "lucide-react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";
import { useListMyRecordingsQuery } from "@/state/api";

const ALL_COURSES = "all";
const PAGE_SIZE = 6;

const BANNER_PALETTE = [
  "bg-amber-500/10 border-amber-500/20 text-amber-400",
  "bg-purple-500/10 border-purple-500/20 text-purple-400",
  "bg-blue-500/10 border-blue-500/20 text-blue-400",
  "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
  "bg-pink-500/10 border-pink-500/20 text-pink-400",
];

const bannerClass = (title: string) => {
  let hash = 0;
  for (let i = 0; i < title.length; i++) hash = (hash * 31 + title.charCodeAt(i)) >>> 0;
  return BANNER_PALETTE[hash % BANNER_PALETTE.length];
};

const UserRecordings = () => {
  const { user, isLoaded } = useUser();

  const { data: recordings, isLoading } = useListMyRecordingsQuery(user?.id ?? "", {
    skip: !isLoaded || !user,
  });

  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState(ALL_COURSES);
  const [page, setPage] = useState(1);

  const courseOptions = useMemo(() => {
    const titles = new Set((recordings || []).map((r) => r.courseTitle));
    return Array.from(titles);
  }, [recordings]);

  const filtered = useMemo(() => {
    return (recordings || []).filter((recording) => {
      const matchesSearch = recording.title.toLowerCase().includes(search.toLowerCase());
      const matchesCourse = courseFilter === ALL_COURSES || recording.courseTitle === courseFilter;
      return matchesSearch && matchesCourse;
    });
  }, [recordings, search, courseFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleCourseFilterChange = (value: string) => {
    setCourseFilter(value);
    setPage(1);
  };

  if (!isLoaded || isLoading) return <Loading />;
  if (!user) return <div>Please sign in to view your recordings.</div>;

  return (
    <div className="user-recordings">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Header title="Class Recordings" subtitle="Access and review past class sessions" />

        <div className="flex items-center gap-2">
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-customgreys-dirtyGrey" />
            <Input
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search recordings..."
              className="w-48 pl-9"
            />
          </div>

          {courseOptions.length > 0 && (
            <Select value={courseFilter} onValueChange={handleCourseFilterChange}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Filter by course" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_COURSES}>All courses</SelectItem>
                {courseOptions.map((title) => (
                  <SelectItem key={title} value={title}>
                    {title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {!recordings || recordings.length === 0 ? (
        <p className="mt-6 text-sm text-customgreys-dirtyGrey">
          No recordings yet. Check back once your instructors upload one.
        </p>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-lg border border-customgreys-darkerGrey p-8 text-center text-customgreys-dirtyGrey">
          No recordings match your search.
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {paginated.map((recording, index) => (
              <div
                key={`${recording.courseId}-${recording.title}-${index}`}
                className="flex flex-col overflow-hidden rounded-lg border border-customgreys-darkerGrey bg-customgreys-secondarybg"
              >
                <div className={cn("flex items-center gap-3 border-b p-4", bannerClass(recording.title))}>
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-black/10">
                    <Video className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{recording.title}</p>
                    <p className="truncate text-xs opacity-80">{recording.courseTitle}</p>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <p className="text-xs text-customgreys-dirtyGrey">
                    {recording.durationMinutes ? `${recording.durationMinutes / 60 >= 1 ? `${Math.floor(recording.durationMinutes / 60)}h ` : ""}${recording.durationMinutes % 60}min` : "Duration not set"}
                    {" · "}
                    {new Date(recording.recordedAt).toLocaleDateString()}
                  </p>

                  <div className="flex gap-2">
                    <Button asChild size="sm" className="flex-1">
                      <a href={recording.videoUrl} target="_blank" rel="noopener noreferrer">
                        Watch Now
                      </a>
                    </Button>
                    <Button asChild size="sm" variant="outline" className="flex-1">
                      <a href={recording.videoUrl} download target="_blank" rel="noopener noreferrer">
                        Download
                      </a>
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <Pagination className="mt-8">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (page > 1) setPage(page - 1);
                    }}
                    className={page === 1 ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <PaginationItem key={p}>
                    <PaginationLink
                      href="#"
                      isActive={p === page}
                      onClick={(e) => {
                        e.preventDefault();
                        setPage(p);
                      }}
                    >
                      {p}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (page < totalPages) setPage(page + 1);
                    }}
                    className={page === totalPages ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </>
      )}
    </div>
  );
};

export default UserRecordings;
