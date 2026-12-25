"use client";

import React, { useMemo, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { CalendarClock, ChevronLeft, ChevronRight } from "lucide-react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useListMyScheduleQuery } from "@/state/api";

const JOIN_WINDOW_MINUTES = 15;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const CHIP_PALETTE = [
  "bg-amber-500/15 text-amber-400",
  "bg-blue-500/15 text-blue-400",
  "bg-purple-500/15 text-purple-400",
  "bg-emerald-500/15 text-emerald-400",
  "bg-pink-500/15 text-pink-400",
];

const chipColorClass = (title: string) => {
  let hash = 0;
  for (let i = 0; i < title.length; i++) hash = (hash * 31 + title.charCodeAt(i)) >>> 0;
  return CHIP_PALETTE[hash % CHIP_PALETTE.length];
};

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const UserSchedule = () => {
  const { user, isLoaded } = useUser();

  const { data: events, isLoading } = useListMyScheduleQuery(user?.id ?? "", {
    skip: !isLoaded || !user,
  });

  const today = useMemo(() => new Date(), []);
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(today);

  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
    const startOffset = firstOfMonth.getDay();
    const gridStart = new Date(firstOfMonth);
    gridStart.setDate(gridStart.getDate() - startOffset);

    return Array.from({ length: 42 }, (_, i) => {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + i);
      return date;
    });
  }, [visibleMonth]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, ScheduleEvent[]>();
    (events || []).forEach((event) => {
      const key = new Date(event.startTime).toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(event);
    });
    return map;
  }, [events]);

  const selectedDayEvents = (eventsByDay.get(selectedDate.toDateString()) || []).sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );

  const goToMonth = (offset: number) =>
    setVisibleMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));

  const goToToday = () => {
    setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(today);
  };

  if (!isLoaded || isLoading) return <Loading />;
  if (!user) return <div>Please sign in to view your schedule.</div>;

  const now = Date.now();

  return (
    <div className="user-schedule">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Header title="Schedule" subtitle="Classes across your enrolled courses" />
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => goToMonth(-1)}>
            <ChevronLeft className="size-4" />
          </Button>
          <Button variant="outline" onClick={goToToday}>
            Today
          </Button>
          <Button variant="outline" size="icon" onClick={() => goToMonth(1)}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      <h2 className="mt-4 text-lg font-semibold text-white-100">
        {visibleMonth.toLocaleString(undefined, { month: "long", year: "numeric" })}
      </h2>

      <div className="mt-2 overflow-hidden rounded-lg border border-customgreys-darkGrey">
        <div className="grid grid-cols-7 bg-customgreys-secondarybg text-xs font-medium text-customgreys-dirtyGrey">
          {WEEKDAYS.map((day) => (
            <div key={day} className="px-2 py-2 text-center">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {calendarDays.map((date, index) => {
            const inMonth = date.getMonth() === visibleMonth.getMonth();
            const dayEvents = eventsByDay.get(date.toDateString()) || [];
            const isSelected = isSameDay(date, selectedDate);
            const isToday = isSameDay(date, today);

            return (
              <button
                key={index}
                onClick={() => setSelectedDate(date)}
                className={cn(
                  "min-h-24 border-b border-r border-customgreys-darkGrey p-2 text-left align-top last:border-r-0",
                  !inMonth && "bg-customgreys-primarybg/40 text-customgreys-darkerGrey",
                  isSelected && "ring-1 ring-inset ring-primary-500"
                )}
              >
                <span
                  className={cn(
                    "inline-flex size-6 items-center justify-center rounded-full text-sm",
                    isToday ? "bg-primary-500 text-white" : inMonth ? "text-white-100" : "text-customgreys-darkerGrey"
                  )}
                >
                  {date.getDate()}
                </span>
                <div className="mt-1 space-y-1">
                  {dayEvents.slice(0, 2).map((event, i) => (
                    <div
                      key={i}
                      className={cn("truncate rounded px-1.5 py-0.5 text-xs", chipColorClass(event.title))}
                    >
                      {event.title}
                    </div>
                  ))}
                  {dayEvents.length > 2 && (
                    <div className="px-1.5 text-xs text-customgreys-dirtyGrey">
                      +{dayEvents.length - 2} more
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6">
        <h3 className="mb-3 text-sm font-semibold text-customgreys-dirtyGrey">
          {selectedDate.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
        </h3>
        {selectedDayEvents.length === 0 ? (
          <p className="text-sm text-customgreys-dirtyGrey">No classes scheduled on this day.</p>
        ) : (
          <div className="space-y-3">
            {selectedDayEvents.map((event, index) => {
              const startMs = new Date(event.startTime).getTime();
              const canJoin =
                !!event.joinUrl &&
                startMs - now <= JOIN_WINDOW_MINUTES * 60 * 1000 &&
                startMs + event.durationMinutes * 60 * 1000 >= now;

              return (
                <div
                  key={index}
                  className="flex items-center justify-between rounded-lg border border-customgreys-darkGrey bg-customgreys-secondarybg p-4"
                >
                  <div className="flex items-center gap-3">
                    <CalendarClock className="size-6 text-primary-400" />
                    <div>
                      <p className="font-medium text-white-100">{event.title}</p>
                      <p className="text-sm text-customgreys-dirtyGrey">{event.courseTitle}</p>
                      <p className="text-xs text-customgreys-dirtyGrey">
                        {new Date(event.startTime).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        &middot; {event.durationMinutes} min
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
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserSchedule;
