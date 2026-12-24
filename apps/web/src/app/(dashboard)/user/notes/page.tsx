"use client";

import React, { useMemo, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { Pencil, Trash2 } from "lucide-react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useGetUserEnrolledCoursesQuery,
  useListMyNotesQuery,
  useCreateNoteMutation,
  useUpdateNoteMutation,
  useDeleteNoteMutation,
} from "@/state/api";

const UserNotes = () => {
  const { user, isLoaded } = useUser();

  const { data: enrolledCourses, isLoading: isLoadingCourses } =
    useGetUserEnrolledCoursesQuery(user?.id ?? "", { skip: !isLoaded || !user });

  const { data: notes, isLoading: isLoadingNotes } = useListMyNotesQuery(user?.id ?? "", {
    skip: !isLoaded || !user,
  });

  const [createNote, { isLoading: isCreating }] = useCreateNoteMutation();
  const [updateNote] = useUpdateNoteMutation();
  const [deleteNote] = useDeleteNoteMutation();

  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [newNoteContent, setNewNoteContent] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");

  const courseTitleById = useMemo(() => {
    const map = new Map<string, string>();
    (enrolledCourses || []).forEach((course: Course) => map.set(course._id, course.title));
    return map;
  }, [enrolledCourses]);

  const handleCreate = async () => {
    if (!selectedCourseId || !newNoteContent.trim()) return;
    await createNote({ courseId: selectedCourseId, content: newNoteContent.trim() });
    setNewNoteContent("");
  };

  const startEditing = (noteId: string, content: string) => {
    setEditingNoteId(noteId);
    setEditingContent(content);
  };

  const handleSaveEdit = async () => {
    if (!editingNoteId || !editingContent.trim()) return;
    await updateNote({ noteId: editingNoteId, content: editingContent.trim() });
    setEditingNoteId(null);
    setEditingContent("");
  };

  const handleDelete = async (noteId: string) => {
    await deleteNote(noteId);
  };

  if (!isLoaded || isLoadingCourses || isLoadingNotes) return <Loading />;
  if (!user) return <div>Please sign in to view your notes.</div>;

  const hasCourses = (enrolledCourses || []).length > 0;

  return (
    <div className="user-notes">
      <Header title="My Notes" subtitle="Personal notes for your courses" />

      {!hasCourses ? (
        <p className="mt-4 text-sm text-customgreys-dirtyGrey">
          Enroll in a course to start taking notes.
        </p>
      ) : (
        <div className="mt-4 rounded-lg border border-customgreys-darkGrey bg-customgreys-secondarybg p-4">
          <div className="mb-3">
            <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
              <SelectTrigger className="w-full sm:w-72">
                <SelectValue placeholder="Select a course" />
              </SelectTrigger>
              <SelectContent>
                {(enrolledCourses || []).map((course: Course) => (
                  <SelectItem key={course._id} value={course._id}>
                    {course.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Textarea
            value={newNoteContent}
            onChange={(e) => setNewNoteContent(e.target.value)}
            placeholder="Write a note..."
            className="mb-3"
          />
          <Button
            onClick={handleCreate}
            disabled={!selectedCourseId || !newNoteContent.trim() || isCreating}
          >
            {isCreating ? "Saving..." : "Add Note"}
          </Button>
        </div>
      )}

      <div className="mt-6 space-y-3">
        {!notes || notes.length === 0 ? (
          <p className="text-sm text-customgreys-dirtyGrey">
            No notes yet. Add one above to see it here.
          </p>
        ) : (
          notes.map((note) => (
            <div
              key={note._id}
              className="rounded-lg border border-customgreys-darkGrey bg-customgreys-secondarybg p-4"
            >
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-medium text-primary-400">
                  {courseTitleById.get(note.courseId) || "Unknown Course"}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => startEditing(note._id, note.content)}
                    className="text-customgreys-dirtyGrey hover:text-white-100"
                  >
                    <Pencil className="size-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(note._id)}
                    className="text-customgreys-dirtyGrey hover:text-red-400"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>

              {editingNoteId === note._id ? (
                <div className="space-y-2">
                  <Textarea
                    value={editingContent}
                    onChange={(e) => setEditingContent(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleSaveEdit}>
                      Save
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingNoteId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="whitespace-pre-wrap text-sm text-white-50">{note.content}</p>
              )}

              <p className="mt-2 text-xs text-customgreys-dirtyGrey">
                {new Date(note.updatedAt).toLocaleString()}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default UserNotes;
