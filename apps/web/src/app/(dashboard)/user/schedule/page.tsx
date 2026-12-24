"use client";

import React, { useMemo } from "react";
import { useUser } from "@clerk/nextjs";
import { CalendarClock } from "lucide-react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { Button } from "@/components/ui/button";
import { useListMyScheduleQuery } from "@/state/api";

const JOIN_WINDOW_MINUTES = 15;

const UserSchedule = () => {
  const { user, isLoaded } = useUser();

  const { data: events, isLoading } = useListMyScheduleQuery(user?.id ?? "", {
    skip: !isLoaded || !user,
  });

  const now = Date.now();
  const { upcoming, past } = useMemo(() => {
    const upcoming: ScheduleEvent[] = [];
    const past: ScheduleEvent[] = [];
    (events || []).forEach((event) => {
      const endsAt = new Date(event.startTime).getTime() + event.durationMinutes * 60 * 1000;
      if (endsAt >= now) upcoming.push(event);
      else past.push(event);
    });
    return { upcoming, past };
  }, [events, now]);

  if (!isLoaded || isLoading) return <Loading />;
  if (!user) return <div>Please sign in to view your schedule.</div>;

  const renderEvent = (event: ScheduleEvent, index: number) => {
    const startMs = new Date(event.startTime).getTime();
    const canJoin =
      !!event.joinUrl &&
      startMs - now <= JOIN_WINDOW_MINUTES * 60 * 1000 &&
      startMs + event.durationMinutes * 60 * 1000 >= now;

    return (
      <div
        key={`${event.courseId}-${event.title}-${index}`}
        className="flex items-center justify-between rounded-lg border border-customgreys-darkGrey bg-customgreys-secondarybg p-4"
      >
        <div className="flex items-center gap-3">
          <CalendarClock className="size-6 text-primary-400" />
          <div>
            <p className="font-medium text-white-100">{event.title}</p>
            <p className="text-sm text-customgreys-dirtyGrey">{event.courseTitle}</p>
            <p className="text-xs text-customgreys-dirtyGrey">
              {new Date(event.startTime).toLocaleString()} &middot; {event.durationMinutes} min
            </p>
          </div>
        </div>
        {event.joinUrl ? (
          <Button asChild size="sm" disabled={!canJoin}>
            <a href={canJoin ? event.joinUrl : undefined} target="_blank" rel="noopener noreferrer">
              Join
            </a>
          </Button>
        ) : null}
      </div>
    );
  };

  return (
    <div className="user-schedule">
      <Header title="My Schedule" subtitle="Upcoming classes across your enrolled courses" />

      <div className="mt-4 space-y-3">
        {upcoming.length === 0 ? (
          <p className="text-sm text-customgreys-dirtyGrey">No upcoming classes scheduled.</p>
        ) : (
          upcoming.map(renderEvent)
        )}
      </div>

      {past.length > 0 && (
        <div className="mt-8">
          <h3 className="mb-3 text-sm font-semibold text-customgreys-dirtyGrey">Past</h3>
          <div className="space-y-3 opacity-60">{past.map(renderEvent)}</div>
        </div>
      )}
    </div>
  );
};

export default UserSchedule;
