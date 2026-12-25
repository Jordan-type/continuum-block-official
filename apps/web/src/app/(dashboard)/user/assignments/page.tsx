"use client";

import React from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { useListMyAssignmentsQuery } from "@/state/api";

const statusStyles: Record<Assignment["status"], string> = {
  Done: "bg-green-500/20 text-green-400",
  Progress: "bg-blue-500/20 text-blue-400",
  Pending: "bg-red-500/20 text-red-400",
};

const UserAssignments = () => {
  const { user, isLoaded } = useUser();

  const { data: assignments, isLoading } = useListMyAssignmentsQuery(user?.id ?? "", {
    skip: !isLoaded || !user,
  });

  if (!isLoaded || isLoading) return <Loading />;
  if (!user) return <div>Please sign in to view your assignments.</div>;

  return (
    <div className="user-assignments">
      <Header title="Assignments" subtitle="View and manage your course assignments" />

      {!assignments || assignments.length === 0 ? (
        <p className="mt-4 text-sm text-customgreys-dirtyGrey">
          No assignments yet. They&apos;ll show up here once a chapter requires one.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-lg border border-customgreys-darkGrey">
          <table className="w-full text-left text-sm">
            <thead className="bg-customgreys-secondarybg text-customgreys-dirtyGrey">
              <tr>
                <th className="px-4 py-3 font-medium">Assignment</th>
                <th className="px-4 py-3 font-medium">Course / Chapter</th>
                <th className="px-4 py-3 font-medium">Due Date</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Submit</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((assignment, index) => (
                <tr
                  key={`${assignment.courseId}-${assignment.chapterId}-${index}`}
                  className="border-t border-customgreys-darkGrey"
                >
                  <td className="max-w-xs truncate px-4 py-3 text-white-100">
                    {assignment.assignmentTitle}
                  </td>
                  <td className="max-w-xs truncate px-4 py-3 text-customgreys-dirtyGrey">
                    {assignment.courseTitle} / {assignment.chapterTitle}
                  </td>
                  <td className="px-4 py-3 text-customgreys-dirtyGrey">
                    {assignment.dueDate
                      ? new Date(assignment.dueDate).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })
                      : "No due date"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles[assignment.status]}`}
                    >
                      {assignment.status === "Progress" ? "In Progress" : assignment.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {assignment.status === "Done" ? (
                      <span className="text-customgreys-dirtyGrey">Submitted</span>
                    ) : (
                      <Link
                        href={`/user/courses/${assignment.courseId}/chapters/${assignment.chapterId}`}
                        className="font-medium text-primary-400 hover:underline"
                      >
                        {assignment.status === "Progress" ? "View" : "Upload"}
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default UserAssignments;
