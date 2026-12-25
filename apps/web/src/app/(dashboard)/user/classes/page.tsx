"use client";

import React from "react";
import { useUser } from "@clerk/nextjs";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import BootcampCardGrid from "@/components/BootcampCardGrid";
import { useListMyBootcampsQuery } from "@/state/api";

const UserClasses = () => {
  const { user, isLoaded } = useUser();

  const { data: bootcamps, isLoading } = useListMyBootcampsQuery(user?.id ?? "", {
    skip: !isLoaded || !user,
  });

  if (!isLoaded || isLoading) return <Loading />;
  if (!user) return <div>Please sign in to view your classes.</div>;

  return (
    <div className="user-classes">
      <Header title="My Classes" subtitle="Live cohorts and bootcamps you're enrolled in" />

      {!bootcamps || bootcamps.length === 0 ? (
        <p className="mt-4 text-sm text-customgreys-dirtyGrey">
          You&apos;re not enrolled in any bootcamps yet.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {bootcamps.map((bootcamp) => (
            <BootcampCardGrid key={bootcamp._id} bootcamp={bootcamp} />
          ))}
        </div>
      )}
    </div>
  );
};

export default UserClasses;
