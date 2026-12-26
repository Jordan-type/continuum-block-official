"use client";

import React, { useMemo, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { Link as LinkIcon, SearchIcon } from "lucide-react";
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
import { useListMyResourcesQuery } from "@/state/api";

const ALL_COURSES = "all";

const UserResources = () => {
  const { user, isLoaded } = useUser();

  const { data: resources, isLoading } = useListMyResourcesQuery(user?.id ?? "", {
    skip: !isLoaded || !user,
  });

  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState(ALL_COURSES);

  const courseOptions = useMemo(() => {
    const titles = new Set((resources || []).map((r) => r.courseTitle));
    return Array.from(titles);
  }, [resources]);

  const filtered = useMemo(() => {
    return (resources || []).filter((resource) => {
      const matchesSearch = resource.title.toLowerCase().includes(search.toLowerCase());
      const matchesCourse = courseFilter === ALL_COURSES || resource.courseTitle === courseFilter;
      return matchesSearch && matchesCourse;
    });
  }, [resources, search, courseFilter]);

  if (!isLoaded || isLoading) return <Loading />;
  if (!user) return <div>Please sign in to view your resources.</div>;

  return (
    <div className="user-resources">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Header title="Resources" subtitle="Reference materials from your enrolled courses" />

        {resources && resources.length > 0 && (
          <div className="flex items-center gap-2">
            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-customgreys-dirtyGrey" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search resources..."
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

      {!resources || resources.length === 0 ? (
        <p className="mt-6 text-sm text-customgreys-dirtyGrey">
          No resources yet. Check back once your instructors add some.
        </p>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-lg border border-customgreys-darkerGrey p-8 text-center text-customgreys-dirtyGrey">
          No resources match your search.
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {filtered.map((resource, index) => (
            <a
              key={`${resource.courseId}-${resource.title}-${index}`}
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 rounded-lg border border-customgreys-darkGrey bg-customgreys-secondarybg p-4 transition hover:border-primary-500"
            >
              <LinkIcon className="mt-1 size-5 shrink-0 text-primary-400" />
              <div>
                <p className="font-medium text-white-100">{resource.title}</p>
                <p className="text-sm text-customgreys-dirtyGrey">{resource.courseTitle}</p>
                {resource.description ? (
                  <p className="mt-1 text-sm text-white-50">{resource.description}</p>
                ) : null}
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
};

export default UserResources;
