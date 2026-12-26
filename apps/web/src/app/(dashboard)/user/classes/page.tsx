"use client";

import React, { useMemo, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { SearchIcon } from "lucide-react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { Input } from "@/components/ui/input";
import BootcampCardGrid from "@/components/BootcampCardGrid";
import { useListMyBootcampsQuery } from "@/state/api";

const UserClasses = () => {
  const { user, isLoaded } = useUser();

  const { data: bootcamps, isLoading } = useListMyBootcampsQuery(user?.id ?? "", {
    skip: !isLoaded || !user,
  });

  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return (bootcamps || []).filter((bootcamp) =>
      bootcamp.title.toLowerCase().includes(search.toLowerCase())
    );
  }, [bootcamps, search]);

  if (!isLoaded || isLoading) return <Loading />;
  if (!user) return <div>Please sign in to view your classes.</div>;

  return (
    <div className="user-classes">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Header title="My Classes" subtitle="Live cohorts and bootcamps you're enrolled in" />

        {bootcamps && bootcamps.length > 0 && (
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-customgreys-dirtyGrey" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search classes..."
              className="w-48 pl-9"
            />
          </div>
        )}
      </div>

      {!bootcamps || bootcamps.length === 0 ? (
        <p className="mt-6 text-sm text-customgreys-dirtyGrey">
          You&apos;re not enrolled in any bootcamps yet.
        </p>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-lg border border-customgreys-darkerGrey p-8 text-center text-customgreys-dirtyGrey">
          No classes match your search.
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((bootcamp) => (
            <BootcampCardGrid key={bootcamp._id} bootcamp={bootcamp} />
          ))}
        </div>
      )}
    </div>
  );
};

export default UserClasses;
