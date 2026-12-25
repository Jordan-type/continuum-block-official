"use client";

import React, { useState } from "react";
import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useReplyToDiscussionPostMutation } from "@/state/api";

interface DiscussionsManagerProps {
  course: Course;
}

const DiscussionsManager: React.FC<DiscussionsManagerProps> = ({ course }) => {
  const [replyToPost] = useReplyToDiscussionPostMutation();
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");

  const posts = [...((course as any).discussions || [])].sort(
    (a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const handleReply = async (postId: string) => {
    if (!replyContent.trim()) return;
    await replyToPost({ courseId: course._id, postId, content: replyContent.trim() });
    setReplyContent("");
  };

  return (
    <div
      className="bg-customgreys-darkGrey mt-4 p-4 rounded-lg"
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA") e.preventDefault();
      }}
    >
      <h2 className="mb-2 text-xl font-semibold text-secondary-foreground">Discussions</h2>

      {posts.length === 0 ? (
        <p className="text-sm text-customgreys-dirtyGrey">No discussions yet for this course.</p>
      ) : (
        <div className="space-y-2">
          {posts.map((post: any) => {
            const isExpanded = expandedPostId === post.postId;

            return (
              <div key={post.postId} className="rounded-lg border border-customgreys-dirtyGrey p-3">
                <button
                  type="button"
                  onClick={() => setExpandedPostId(isExpanded ? null : post.postId)}
                  className="flex w-full items-start justify-between gap-2 text-left"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-white-100">{post.title}</h3>
                    <p className="mt-1 text-sm text-customgreys-dirtyGrey">{post.content}</p>
                    <p className="mt-1 text-xs text-customgreys-dirtyGrey">
                      {post.userName} &middot; {new Date(post.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1 text-sm text-customgreys-dirtyGrey">
                    <MessageSquare className="size-4" />
                    {post.replies?.length || 0}
                  </div>
                </button>

                {isExpanded && (
                  <div className="mt-3 space-y-2 border-t border-customgreys-dirtyGrey pt-3">
                    {(post.replies || []).map((reply: any) => (
                      <div key={reply.replyId} className="rounded-md bg-customgreys-primarybg p-2">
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
                      <Button type="button" size="sm" onClick={() => handleReply(post.postId)}>
                        Reply
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DiscussionsManager;
