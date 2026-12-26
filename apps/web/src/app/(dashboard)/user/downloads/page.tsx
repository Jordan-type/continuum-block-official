"use client";

import React, { useMemo, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { FileDown, SearchIcon } from "lucide-react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useListMyDownloadsQuery } from "@/state/api";

const ALL_COURSES = "all";

const UserDownloads = () => {
  const { user, isLoaded } = useUser();

  const { data: downloads, isLoading } = useListMyDownloadsQuery(user?.id ?? "", {
    skip: !isLoaded || !user,
  });

  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState(ALL_COURSES);

  const courseOptions = useMemo(() => {
    const titles = new Set((downloads || []).map((d) => d.courseTitle));
    return Array.from(titles);
  }, [downloads]);

  const filtered = useMemo(() => {
    return (downloads || []).filter((download) => {
      const matchesSearch = download.title.toLowerCase().includes(search.toLowerCase());
      const matchesCourse = courseFilter === ALL_COURSES || download.courseTitle === courseFilter;
      return matchesSearch && matchesCourse;
    });
  }, [downloads, search, courseFilter]);

  if (!isLoaded || isLoading) return <Loading />;
  if (!user) return <div>Please sign in to view your downloads.</div>;

  return (
    <div className="user-downloads">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Header title="Downloads" subtitle="Downloadable files from your enrolled courses" />

        {downloads && downloads.length > 0 && (
          <div className="flex items-center gap-2">
            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-customgreys-dirtyGrey" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search downloads..."
                className="w-48 pl-9"
              />
            </div>
            {courseOptions.length > 0 && (
              <Select value={courseFilter} onValueChange={setCourseFilter}>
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
        )}
      </div>

      {!downloads || downloads.length === 0 ? (
        <p className="mt-6 text-sm text-customgreys-dirtyGrey">
          No downloads yet. Check back once your instructors add some.
        </p>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-lg border border-customgreys-darkerGrey p-8 text-center text-customgreys-dirtyGrey">
          No downloads match your search.
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {filtered.map((download, index) => (
            <a
              key={`${download.courseId}-${download.title}-${index}`}
              href={download.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-lg border border-customgreys-darkGrey bg-customgreys-secondarybg p-4 transition hover:border-primary-500"
            >
              <div className="flex items-center gap-3">
                <FileDown className="size-6 text-primary-400" />
                <div>
                  <p className="font-medium text-white-100">{download.title}</p>
                  <p className="text-sm text-customgreys-dirtyGrey">{download.courseTitle}</p>
                </div>
              </div>
              {download.fileType ? (
                <span className="text-xs uppercase text-customgreys-dirtyGrey">
                  {download.fileType}
                </span>
              ) : null}
            </a>
          ))}
        </div>
      )}
    </div>
  );
};

export default UserDownloads;
