"use client";

import React from "react";
import { useUser } from "@clerk/nextjs";
import { FileDown } from "lucide-react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { useListMyDownloadsQuery } from "@/state/api";

const UserDownloads = () => {
  const { user, isLoaded } = useUser();

  const { data: downloads, isLoading } = useListMyDownloadsQuery(user?.id ?? "", {
    skip: !isLoaded || !user,
  });

  if (!isLoaded || isLoading) return <Loading />;
  if (!user) return <div>Please sign in to view your downloads.</div>;

  return (
    <div className="user-downloads">
      <Header title="Downloads" subtitle="Downloadable files from your enrolled courses" />

      {!downloads || downloads.length === 0 ? (
        <p className="mt-4 text-sm text-customgreys-dirtyGrey">
          No downloads yet. Check back once your instructors add some.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {downloads.map((download, index) => (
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
