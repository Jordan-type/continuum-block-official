"use client";

import React from "react";
import { useUser } from "@clerk/nextjs";
import { PlayCircle } from "lucide-react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { useListMyRecordingsQuery } from "@/state/api";

const UserRecordings = () => {
  const { user, isLoaded } = useUser();

  const { data: recordings, isLoading } = useListMyRecordingsQuery(user?.id ?? "", {
    skip: !isLoaded || !user,
  });

  if (!isLoaded || isLoading) return <Loading />;
  if (!user) return <div>Please sign in to view your recordings.</div>;

  return (
    <div className="user-recordings">
      <Header title="My Recordings" subtitle="Recorded sessions from your enrolled courses" />

      {!recordings || recordings.length === 0 ? (
        <p className="mt-4 text-sm text-customgreys-dirtyGrey">
          No recordings yet. Check back once your instructors upload one.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {recordings.map((recording, index) => (
            <a
              key={`${recording.courseId}-${recording.title}-${index}`}
              href={recording.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-lg border border-customgreys-darkGrey bg-customgreys-secondarybg p-4 transition hover:border-primary-500"
            >
              <div className="flex items-center gap-3">
                <PlayCircle className="size-8 text-primary-400" />
                <div>
                  <p className="font-medium text-white-100">{recording.title}</p>
                  <p className="text-sm text-customgreys-dirtyGrey">{recording.courseTitle}</p>
                </div>
              </div>
              <div className="text-right text-sm text-customgreys-dirtyGrey">
                {recording.durationMinutes ? <p>{recording.durationMinutes} min</p> : null}
                <p>{new Date(recording.recordedAt).toLocaleDateString()}</p>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
};

export default UserRecordings;
