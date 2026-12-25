"use client";

import React from "react";
import { useUser } from "@clerk/nextjs";
import { Link as LinkIcon } from "lucide-react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { useListMyResourcesQuery } from "@/state/api";

const UserResources = () => {
  const { user, isLoaded } = useUser();

  const { data: resources, isLoading } = useListMyResourcesQuery(user?.id ?? "", {
    skip: !isLoaded || !user,
  });

  if (!isLoaded || isLoading) return <Loading />;
  if (!user) return <div>Please sign in to view your resources.</div>;

  return (
    <div className="user-resources">
      <Header title="Resources" subtitle="Reference materials from your enrolled courses" />

      {!resources || resources.length === 0 ? (
        <p className="mt-4 text-sm text-customgreys-dirtyGrey">
          No resources yet. Check back once your instructors add some.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {resources.map((resource, index) => (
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
