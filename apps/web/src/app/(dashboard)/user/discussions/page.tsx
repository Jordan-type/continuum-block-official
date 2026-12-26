"use client";

import React, { useMemo, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { MessageSquare, Plus, SearchIcon } from "lucide-react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  useListMyDiscussionsQuery,
  useCreateDiscussionPostMutation,
  useReplyToDiscussionPostMutation,
} from "@/state/api";

const ALL_COURSES = "all";

const UserDiscussions = () => {
  const { user, isLoaded } = useUser();

  const { data: enrolledCourses, isLoading: isLoadingCourses } =
    useGetUserEnrolledCoursesQuery(user?.id ?? "", { skip: !isLoaded || !user });

  const { data: posts, isLoading: isLoadingPosts } = useListMyDiscussionsQuery(user?.id ?? "", {
    skip: !isLoaded || !user,
  });

  const [createPost, { isLoading: isCreating }] = useCreateDiscussionPostMutation();
  const [replyToPost] = useReplyToDiscussionPostMutation();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newCourseId, setNewCourseId] = useState<string>("");
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");

  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");

  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState(ALL_COURSES);

  const hasCourses = (enrolledCourses || []).length > 0;

  const courseOptions = useMemo(() => {
    const titles = new Set((posts || []).map((p) => p.courseTitle));
    return Array.from(titles);
  }, [posts]);

  const sortedPosts = useMemo(() => {
    const filtered = (posts || []).filter((post) => {
      const matchesSearch =
        post.title.toLowerCase().includes(search.toLowerCase()) ||
        post.content.toLowerCase().includes(search.toLowerCase());
      const matchesCourse = courseFilter === ALL_COURSES || post.courseTitle === courseFilter;
      return matchesSearch && matchesCourse;
    });
    return filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [posts, search, courseFilter]);

  const resetCreateForm = () => {
    setNewCourseId("");
    setNewTitle("");
    setNewContent("");
    setShowCreateForm(false);
  };

  const handleCreate = async () => {
    if (!newCourseId || !newTitle.trim() || !newContent.trim()) return;
    await createPost({ courseId: newCourseId, title: newTitle.trim(), content: newContent.trim() });
    resetCreateForm();
  };

  const handleReply = async (courseId: string, postId: string) => {
    if (!replyContent.trim()) return;
    await replyToPost({ courseId, postId, content: replyContent.trim() });
    setReplyContent("");
  };

  if (!isLoaded || isLoadingCourses || isLoadingPosts) return <Loading />;
  if (!user) return <div>Please sign in to view discussions.</div>;

  return (
    <div className="user-discussions">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Header title="Discussions" subtitle="Ask questions and discuss with your course peers" />
        {hasCourses && (
          <div className="flex items-center gap-2">
            {(posts || []).length > 0 && (
              <>
                <div className="relative">
                  <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-customgreys-dirtyGrey" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search discussions..."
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
              </>
            )}
            <Button onClick={() => setShowCreateForm((prev) => !prev)}>
              <Plus className="mr-1 size-4" />
              New Post
            </Button>
          </div>
        )}
      </div>

      {!hasCourses ? (
        <p className="mt-4 text-sm text-customgreys-dirtyGrey">
          Enroll in a course to start a discussion.
        </p>
      ) : (
        showCreateForm && (
          <div className="mt-4 rounded-lg border border-customgreys-darkGrey bg-customgreys-secondarybg p-4">
            <div className="mb-3 grid gap-3 sm:grid-cols-2">
              <Select value={newCourseId} onValueChange={setNewCourseId}>
                <SelectTrigger>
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
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Post title"
              />
            </div>
            <Textarea
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="What's your question or topic?"
              className="mb-3"
            />
            <div className="flex gap-2">
              <Button
                onClick={handleCreate}
                disabled={!newCourseId || !newTitle.trim() || !newContent.trim() || isCreating}
              >
                {isCreating ? "Posting..." : "Post"}
              </Button>
              <Button variant="outline" onClick={resetCreateForm}>
                Cancel
              </Button>
            </div>
          </div>
        )
      )}

      <div className="mt-6 space-y-3">
        {sortedPosts.length === 0 ? (
          <p className="text-sm text-customgreys-dirtyGrey">
            {(posts || []).length === 0
              ? "No discussions yet. Start one above."
              : "No discussions match your search."}
          </p>
        ) : (
          sortedPosts.map((post) => {
            const isExpanded = expandedPostId === post.postId;

            return (
              <div
                key={post.postId}
                className="rounded-lg border border-customgreys-darkGrey bg-customgreys-secondarybg p-4"
              >
                <button
                  onClick={() => setExpandedPostId(isExpanded ? null : post.postId)}
                  className="flex w-full items-start justify-between gap-2 text-left"
                >
                  <div>
                    <p className="text-sm font-medium text-primary-400">{post.courseTitle}</p>
                    <h3 className="font-semibold text-white-100">{post.title}</h3>
                    <p className="mt-1 text-sm text-white-50">{post.content}</p>
                    <p className="mt-2 text-xs text-customgreys-dirtyGrey">
                      {post.userName} &middot; {new Date(post.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1 text-sm text-customgreys-dirtyGrey">
                    <MessageSquare className="size-4" />
                    {post.replies.length}
                  </div>
                </button>

                {isExpanded && (
                  <div className="mt-4 space-y-3 border-t border-customgreys-darkGrey pt-4">
                    {post.replies.map((reply) => (
                      <div key={reply.replyId} className="rounded-md bg-customgreys-primarybg p-3">
                        <p className="text-sm text-white-50">{reply.content}</p>
                        <p className="mt-1 text-xs text-customgreys-dirtyGrey">
                          {reply.userName} &middot; {new Date(reply.createdAt).toLocaleString()}
                        </p>
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <Input
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        placeholder="Write a reply..."
                      />
                      <Button size="sm" onClick={() => handleReply(post.courseId, post.postId)}>
                        Reply
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default UserDiscussions;
