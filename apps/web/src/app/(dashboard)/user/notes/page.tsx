"use client";

import React, { useMemo, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { Pencil, Trash2, Plus } from "lucide-react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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

const NO_COURSE_VALUE = "none";

const TAG_PALETTE = [
  "bg-amber-500/15 text-amber-400 border-amber-500/30",
  "bg-blue-500/15 text-blue-400 border-blue-500/30",
  "bg-purple-500/15 text-purple-400 border-purple-500/30",
  "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  "bg-pink-500/15 text-pink-400 border-pink-500/30",
  "bg-orange-500/15 text-orange-400 border-orange-500/30",
];

const COURSE_TAG_CLASS = "bg-primary-500/15 text-primary-400 border-primary-500/30";

const tagColorClass = (tag: string) => {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) hash = (hash * 31 + tag.charCodeAt(i)) >>> 0;
  return TAG_PALETTE[hash % TAG_PALETTE.length];
};

const parseTags = (value: string) =>
  value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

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

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newCourseId, setNewCourseId] = useState<string>(NO_COURSE_VALUE);
  const [newTitle, setNewTitle] = useState("");
  const [newTags, setNewTags] = useState("");
  const [newContent, setNewContent] = useState("");

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [editingTags, setEditingTags] = useState("");
  const [editingContent, setEditingContent] = useState("");

  const courseTitleById = useMemo(() => {
    const map = new Map<string, string>();
    (enrolledCourses || []).forEach((course: Course) => map.set(course._id, course.title));
    return map;
  }, [enrolledCourses]);

  const sortedNotes = useMemo(
    () =>
      [...(notes || [])].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      ),
    [notes]
  );

  const hasCourses = (enrolledCourses || []).length > 0;

  const resetCreateForm = () => {
    setNewCourseId(NO_COURSE_VALUE);
    setNewTitle("");
    setNewTags("");
    setNewContent("");
    setShowCreateForm(false);
  };

  const handleCreate = async () => {
    if (!newContent.trim()) return;
    await createNote({
      courseId: newCourseId === NO_COURSE_VALUE ? undefined : newCourseId,
      title: newTitle.trim() || undefined,
      tags: parseTags(newTags),
      content: newContent.trim(),
    });
    resetCreateForm();
  };

  const startEditing = (note: Note) => {
    setEditingNoteId(note._id);
    setEditingTitle(note.title || "");
    setEditingTags((note.tags || []).join(", "));
    setEditingContent(note.content);
  };

  const cancelEditing = () => {
    setEditingNoteId(null);
    setEditingTitle("");
    setEditingTags("");
    setEditingContent("");
  };

  const handleSaveEdit = async () => {
    if (!editingNoteId || !editingContent.trim()) return;
    await updateNote({
      noteId: editingNoteId,
      title: editingTitle.trim() || undefined,
      tags: parseTags(editingTags),
      content: editingContent.trim(),
    });
    cancelEditing();
  };

  const handleDelete = async (noteId: string) => {
    await deleteNote(noteId);
  };

  if (!isLoaded || isLoadingCourses || isLoadingNotes) return <Loading />;
  if (!user) return <div>Please sign in to view your notes.</div>;

  return (
    <div className="user-notes">
      <div className="flex items-center justify-between">
        <Header title="My Notes" subtitle="Personal notes for your learning" />
        <Button onClick={() => setShowCreateForm((prev) => !prev)}>
          <Plus className="mr-1 size-4" />
          Add Note
        </Button>
      </div>

      {showCreateForm && (
        <div className="mt-4 rounded-lg border border-customgreys-darkGrey bg-customgreys-secondarybg p-4">
          <div className="mb-3 grid gap-3 sm:grid-cols-2">
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Title (optional)"
            />
            {hasCourses ? (
              <Select value={newCourseId} onValueChange={setNewCourseId}>
                <SelectTrigger>
                  <SelectValue placeholder="No course (personal)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_COURSE_VALUE}>No course (personal)</SelectItem>
                  {(enrolledCourses || []).map((course: Course) => (
                    <SelectItem key={course._id} value={course._id}>
                      {course.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
          </div>
          <Input
            value={newTags}
            onChange={(e) => setNewTags(e.target.value)}
            placeholder="Tags, comma separated (optional)"
            className="mb-3"
          />
          <Textarea
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Write a note..."
            className="mb-3"
          />
          <div className="flex gap-2">
            <Button onClick={handleCreate} disabled={!newContent.trim() || isCreating}>
              {isCreating ? "Saving..." : "Add Note"}
            </Button>
            <Button variant="outline" onClick={resetCreateForm}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sortedNotes.length === 0 ? (
          <p className="text-sm text-customgreys-dirtyGrey">
            No notes yet. Add one to see it here.
          </p>
        ) : (
          sortedNotes.map((note) => {
            const courseTitle = note.courseId ? courseTitleById.get(note.courseId) : undefined;
            const isEditing = editingNoteId === note._id;

            return (
              <div
                key={note._id}
                className="flex flex-col rounded-lg border border-customgreys-darkGrey bg-customgreys-secondarybg p-4"
              >
                {isEditing ? (
                  <div className="flex flex-1 flex-col gap-2">
                    <Input
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      placeholder="Title (optional)"
                    />
                    <Input
                      value={editingTags}
                      onChange={(e) => setEditingTags(e.target.value)}
                      placeholder="Tags, comma separated"
                    />
                    <Textarea
                      value={editingContent}
                      onChange={(e) => setEditingContent(e.target.value)}
                      className="flex-1"
                    />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={handleSaveEdit}>
                        Save
                      </Button>
                      <Button size="sm" variant="outline" onClick={cancelEditing}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      {courseTitle ? (
                        <Badge className={COURSE_TAG_CLASS}>{courseTitle}</Badge>
                      ) : null}
                      {(note.tags || []).map((tag) => (
                        <Badge key={tag} className={tagColorClass(tag)}>
                          {tag}
                        </Badge>
                      ))}
                    </div>

                    <div className="mb-2 flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-white-100">
                        {note.title || "Untitled note"}
                      </h3>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          onClick={() => startEditing(note)}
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

                    <p className="line-clamp-3 flex-1 whitespace-pre-wrap text-sm text-white-50">
                      {note.content}
                    </p>

                    <p className="mt-3 text-xs text-customgreys-dirtyGrey">
                      {new Date(note.updatedAt).toLocaleString()}
                    </p>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default UserNotes;
