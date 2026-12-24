"use client";

import React from "react";
import { useUser } from "@clerk/nextjs";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { useListMyHomeworkSubmissionsQuery } from "@/state/api";

const UserAssignments = () => {
  const { user, isLoaded } = useUser();

  const { data: submissions, isLoading } = useListMyHomeworkSubmissionsQuery(user?.id ?? "", {
    skip: !isLoaded || !user,
  });

  if (!isLoaded || isLoading) return <Loading />;
  if (!user) return <div>Please sign in to view your assignments.</div>;

  return (
    <div className="user-assignments">
      <Header title="My Assignments" subtitle="Submissions across your enrolled courses" />

      {!submissions || submissions.length === 0 ? (
        <p className="mt-4 text-sm text-customgreys-dirtyGrey">
          No assignments submitted yet. Submit one from a chapter that has an assignment.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {submissions.map((submission, index) => (
            <div
              key={`${submission.courseId}-${submission.chapterId}-${index}`}
              className="rounded-lg border border-customgreys-darkGrey bg-customgreys-secondarybg p-4"
            >
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <p className="font-medium text-white-100">{submission.chapterTitle}</p>
                  <p className="text-sm text-customgreys-dirtyGrey">{submission.courseTitle}</p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-sm font-medium ${
                    submission.graded
                      ? "bg-green-500/20 text-green-400"
                      : "bg-yellow-500/20 text-yellow-400"
                  }`}
                >
                  {submission.graded ? `Grade: ${submission.grade}` : "Awaiting grading"}
                </span>
              </div>
              <p className="whitespace-pre-wrap text-sm text-white-50">{submission.content}</p>
              <p className="mt-2 text-xs text-customgreys-dirtyGrey">
                Submitted {new Date(submission.submittedAt).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default UserAssignments;
