"use client";

import React, { useState } from "react";
import { Plus, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateClassSessionMutation } from "@/state/api";

interface ScheduleManagerProps {
  course: Course;
}

const ScheduleManager: React.FC<ScheduleManagerProps> = ({ course }) => {
  const [createClassSession, { isLoading }] = useCreateClassSessionMutation();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [joinUrl, setJoinUrl] = useState("");

  const scheduleEvents = ((course as any).scheduleEvents || []).sort(
    (a: any, b: any) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );

  const resetForm = () => {
    setTitle("");
    setStartTime("");
    setDurationMinutes("60");
    setJoinUrl("");
    setShowForm(false);
  };

  const handleCreate = async () => {
    if (!title.trim() || !startTime) return;
    await createClassSession({
      courseId: course._id,
      title: title.trim(),
      startTime: new Date(startTime).toISOString(),
      durationMinutes: durationMinutes ? Number(durationMinutes) : undefined,
      joinUrl: joinUrl.trim() || undefined,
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
        <h2 className="text-xl font-semibold text-secondary-foreground">Class Schedule</h2>
        <Button type="button" variant="outline" size="sm" onClick={() => setShowForm((p) => !p)}>
          <Plus className="mr-1 h-4 w-4" /> Schedule Class
        </Button>
      </div>

      {showForm && (
        <div className="mb-4 space-y-2 rounded-lg border border-customgreys-dirtyGrey p-3">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Class title" />
          <Input type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          <Input
            type="number"
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
            placeholder="Duration (minutes)"
          />
          <Input value={joinUrl} onChange={(e) => setJoinUrl(e.target.value)} placeholder="Join URL (optional)" />
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={handleCreate} disabled={!title.trim() || !startTime || isLoading}>
              {isLoading ? "Scheduling..." : "Schedule"}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={resetForm}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {scheduleEvents.length === 0 ? (
        <p className="text-sm text-customgreys-dirtyGrey">No class sessions scheduled yet.</p>
      ) : (
        <div className="space-y-2">
          {scheduleEvents.map((event: any, index: number) => (
            <div key={index} className="flex items-center gap-3 rounded-lg border border-customgreys-dirtyGrey p-3">
              <CalendarClock className="size-5 shrink-0 text-primary-400" />
              <div>
                <p className="text-sm font-medium text-white-100">{event.title}</p>
                <p className="text-xs text-customgreys-dirtyGrey">
                  {new Date(event.startTime).toLocaleString()} &middot; {event.durationMinutes} min
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ScheduleManager;
