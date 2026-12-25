"use client";

import React, { useState } from "react";
import { Plus, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateRecordingMutation } from "@/state/api";

interface RecordingsManagerProps {
  course: Course;
}

const RecordingsManager: React.FC<RecordingsManagerProps> = ({ course }) => {
  const [createRecording, { isLoading }] = useCreateRecordingMutation();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");

  const recordings = (course as any).recordings || [];

  const resetForm = () => {
    setTitle("");
    setVideoUrl("");
    setDurationMinutes("");
    setShowForm(false);
  };

  const handleCreate = async () => {
    if (!title.trim() || !videoUrl.trim()) return;
    await createRecording({
      courseId: course._id,
      title: title.trim(),
      videoUrl: videoUrl.trim(),
      durationMinutes: durationMinutes ? Number(durationMinutes) : undefined,
    });
    resetForm();
  };

  return (
    <div
      className="bg-customgreys-darkGrey mt-4 p-4 rounded-lg"
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA") e.preventDefault();
      }}
    >
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-secondary-foreground">Recordings</h2>
        <Button type="button" variant="outline" size="sm" onClick={() => setShowForm((p) => !p)}>
          <Plus className="mr-1 h-4 w-4" /> Add Recording
        </Button>
      </div>

      {showForm && (
        <div className="mb-4 space-y-2 rounded-lg border border-customgreys-dirtyGrey p-3">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Recording title" />
          <Input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="Video URL" />
          <Input
            type="number"
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
            placeholder="Duration (minutes, optional)"
          />
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={handleCreate} disabled={!title.trim() || !videoUrl.trim() || isLoading}>
              {isLoading ? "Adding..." : "Add"}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={resetForm}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {recordings.length === 0 ? (
        <p className="text-sm text-customgreys-dirtyGrey">No recordings yet.</p>
      ) : (
        <div className="space-y-2">
          {recordings.map((recording: any, index: number) => (
            <div
              key={index}
              className="flex items-center gap-3 rounded-lg border border-customgreys-dirtyGrey p-3"
            >
              <Video className="size-5 shrink-0 text-primary-400" />
              <div>
                <p className="text-sm font-medium text-white-100">{recording.title}</p>
                <p className="text-xs text-customgreys-dirtyGrey">
                  {recording.durationMinutes ? `${recording.durationMinutes} min` : "Duration not set"}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RecordingsManager;
