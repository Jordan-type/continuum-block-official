"use client";

import React, { useMemo, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { CalendarClock, ChevronLeft, ChevronRight, Filter, Plus } from "lucide-react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  useGetUserEnrolledCoursesQuery,
  useListMyScheduleQuery,
  useBookOfficeHoursMutation,
} from "@/state/api";

const ALL_COURSES = "all";
const JOIN_WINDOW_MINUTES = 15;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DURATION_OPTIONS = [15, 30, 45, 60];

const CHIP_PALETTE = [
  "bg-amber-500/15 text-amber-400",
  "bg-blue-500/15 text-blue-400",
  "bg-purple-500/15 text-purple-400",
  "bg-emerald-500/15 text-emerald-400",
  "bg-pink-500/15 text-pink-400",
];
const OFFICE_HOURS_CHIP_CLASS = "bg-primary-500/15 text-primary-400";

const chipColorClass = (event: ScheduleEvent) => {
  if (event.type === "office-hours") return OFFICE_HOURS_CHIP_CLASS;
  let hash = 0;
  for (let i = 0; i < event.title.length; i++) hash = (hash * 31 + event.title.charCodeAt(i)) >>> 0;
  return CHIP_PALETTE[hash % CHIP_PALETTE.length];
};

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const startOfWeek = (date: Date) => {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  return d;
};

const addDays = (date: Date, days: number) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

const toDatetimeLocalValue = (date: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const UserSchedule = () => {
  const { user, isLoaded } = useUser();

  const { data: events, isLoading } = useListMyScheduleQuery(user?.id ?? "", {
    skip: !isLoaded || !user,
  });
  const { data: enrolledCourses, isLoading: isLoadingCourses } =
    useGetUserEnrolledCoursesQuery(user?.id ?? "", { skip: !isLoaded || !user });
  const [bookOfficeHours, { isLoading: isBooking }] = useBookOfficeHoursMutation();

  const today = useMemo(() => new Date(), []);
  const [view, setView] = useState<"monthly" | "weekly" | "daily">("monthly");
  const [anchorDate, setAnchorDate] = useState(today);
  const [courseFilter, setCourseFilter] = useState(ALL_COURSES);

  const [showBookingDialog, setShowBookingDialog] = useState(false);
  const [bookingCourseId, setBookingCourseId] = useState("");
  const [bookingStart, setBookingStart] = useState(toDatetimeLocalValue(today));
  const [bookingDuration, setBookingDuration] = useState(30);
  const [bookingNote, setBookingNote] = useState("");

  const courseOptions = useMemo(() => {
    const map = new Map<string, string>();
    (events || []).forEach((event) => map.set(event.courseId, event.courseTitle));
    return Array.from(map.entries());
  }, [events]);

  const filteredEvents = useMemo(() => {
    if (courseFilter === ALL_COURSES) return events || [];
    return (events || []).filter((event) => event.courseId === courseFilter);
  }, [events, courseFilter]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, ScheduleEvent[]>();
    filteredEvents.forEach((event) => {
      const key = new Date(event.startTime).toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(event);
    });
    return map;
  }, [filteredEvents]);

  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1);
    const gridStart = startOfWeek(firstOfMonth);
    return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  }, [anchorDate]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(anchorDate);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [anchorDate]);

  const goToPrev = () => {
    if (view === "monthly") setAnchorDate(new Date(anchorDate.getFullYear(), anchorDate.getMonth() - 1, 1));
    else if (view === "weekly") setAnchorDate(addDays(anchorDate, -7));
    else setAnchorDate(addDays(anchorDate, -1));
  };
  const goToNext = () => {
    if (view === "monthly") setAnchorDate(new Date(anchorDate.getFullYear(), anchorDate.getMonth() + 1, 1));
    else if (view === "weekly") setAnchorDate(addDays(anchorDate, 7));
    else setAnchorDate(addDays(anchorDate, 1));
  };
  const goToToday = () => setAnchorDate(today);

  const goToDay = (date: Date) => {
    setAnchorDate(date);
    setView("daily");
  };

  const resetBookingForm = () => {
    setBookingCourseId("");
    setBookingStart(toDatetimeLocalValue(today));
    setBookingDuration(30);
    setBookingNote("");
  };

  const handleBook = async () => {
    if (!bookingCourseId || !bookingStart) return;
    await bookOfficeHours({
      courseId: bookingCourseId,
      startTime: new Date(bookingStart).toISOString(),
      durationMinutes: bookingDuration,
      note: bookingNote.trim() || undefined,
    });
    resetBookingForm();
    setShowBookingDialog(false);
  };

  const selectedCourse = (enrolledCourses || []).find((c: Course) => c._id === bookingCourseId);

  if (!isLoaded || isLoading) return <Loading />;
  if (!user) return <div>Please sign in to view your schedule.</div>;

  const now = Date.now();

  const renderEvent = (event: ScheduleEvent, index: number) => {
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
              {new Date(event.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}{" "}
              &middot; {event.durationMinutes} min
              {event.type === "office-hours" && " · Office hours"}
            </p>
            {event.note ? <p className="mt-1 text-xs text-customgreys-dirtyGrey">{event.note}</p> : null}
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

  const navLabel =
    view === "monthly"
      ? anchorDate.toLocaleString(undefined, { month: "long", year: "numeric" })
      : view === "weekly"
        ? `${weekDays[0].toLocaleDateString(undefined, { month: "short", day: "numeric" })} - ${weekDays[6].toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`
        : anchorDate.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  return (
    <div className="user-schedule">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Header title="Schedule" subtitle="Classes across your enrolled courses" />
        <div className="flex items-center gap-2">
          {courseOptions.length > 0 && (
            <Select value={courseFilter} onValueChange={setCourseFilter}>
              <SelectTrigger className="w-44">
                <Filter className="mr-1 size-4 text-customgreys-dirtyGrey" />
                <SelectValue placeholder="Filter by course" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_COURSES}>All courses</SelectItem>
                {courseOptions.map(([courseId, courseTitle]) => (
                  <SelectItem key={courseId} value={courseId}>
                    {courseTitle}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button onClick={() => setShowBookingDialog(true)}>
            <Plus className="mr-1 size-4" />
            Book Office Hours
          </Button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={view} onValueChange={(v) => setView(v as typeof view)}>
          <TabsList>
            <TabsTrigger value="monthly">Monthly</TabsTrigger>
            <TabsTrigger value="weekly">Weekly</TabsTrigger>
            <TabsTrigger value="daily">Daily</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={goToPrev}>
            <ChevronLeft className="size-4" />
          </Button>
          <Button variant="outline" onClick={goToToday}>
            Today
          </Button>
          <Button variant="outline" size="icon" onClick={goToNext}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      <h2 className="mt-4 text-lg font-semibold text-white-100">{navLabel}</h2>

      {/* Monthly view */}
      {view === "monthly" && (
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
              const inMonth = date.getMonth() === anchorDate.getMonth();
              const dayEvents = eventsByDay.get(date.toDateString()) || [];
              const isToday = isSameDay(date, today);

              return (
                <button
                  key={index}
                  onClick={() => goToDay(date)}
                  className={cn(
                    "min-h-24 border-b border-r border-customgreys-darkGrey p-2 text-left align-top last:border-r-0",
                    !inMonth && "bg-customgreys-primarybg/40 text-customgreys-darkerGrey"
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
                      <div key={i} className={cn("truncate rounded px-1.5 py-0.5 text-xs", chipColorClass(event))}>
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
      )}

      {/* Weekly view */}
      {view === "weekly" && (
        <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-7">
          {weekDays.map((date, index) => {
            const dayEvents = (eventsByDay.get(date.toDateString()) || []).sort(
              (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
            );
            const isToday = isSameDay(date, today);

            return (
              <div key={index} className="rounded-lg border border-customgreys-darkGrey bg-customgreys-secondarybg p-2">
                <button
                  onClick={() => goToDay(date)}
                  className="mb-2 flex w-full items-center justify-between text-left"
                >
                  <span className="text-xs text-customgreys-dirtyGrey">{WEEKDAYS[date.getDay()]}</span>
                  <span
                    className={cn(
                      "inline-flex size-6 items-center justify-center rounded-full text-sm",
                      isToday ? "bg-primary-500 text-white" : "text-white-100"
                    )}
                  >
                    {date.getDate()}
                  </span>
                </button>
                <div className="space-y-1">
                  {dayEvents.length === 0 ? (
                    <p className="text-xs text-customgreys-darkerGrey">No classes</p>
                  ) : (
                    dayEvents.map((event, i) => (
                      <div key={i} className={cn("rounded px-1.5 py-1 text-xs", chipColorClass(event))}>
                        <p className="truncate font-medium">{event.title}</p>
                        <p className="opacity-80">
                          {new Date(event.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Daily view */}
      {view === "daily" && (
        <div className="mt-4 space-y-3">
          {(eventsByDay.get(anchorDate.toDateString()) || [])
            .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
            .map(renderEvent)}
          {(eventsByDay.get(anchorDate.toDateString()) || []).length === 0 && (
            <p className="text-sm text-customgreys-dirtyGrey">No classes scheduled on this day.</p>
          )}
        </div>
      )}

      {/* Book Office Hours dialog */}
      <Dialog
        open={showBookingDialog}
        onOpenChange={(open) => {
          setShowBookingDialog(open);
          if (!open) resetBookingForm();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Book Office Hours</DialogTitle>
          </DialogHeader>

          {isLoadingCourses ? (
            <p className="text-sm text-customgreys-dirtyGrey">Loading your courses...</p>
          ) : !enrolledCourses || enrolledCourses.length === 0 ? (
            <p className="text-sm text-customgreys-dirtyGrey">Enroll in a course to book office hours.</p>
          ) : (
            <div className="space-y-3">
              <Select value={bookingCourseId} onValueChange={setBookingCourseId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a course" />
                </SelectTrigger>
                <SelectContent>
                  {enrolledCourses.map((course: Course) => (
                    <SelectItem key={course._id} value={course._id}>
                      {course.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {selectedCourse && (
                <p className="text-sm text-customgreys-dirtyGrey">
                  Booking a call with{" "}
                  <span className="text-white-100">{selectedCourse.teacherName}</span>
                </p>
              )}

              <Input
                type="datetime-local"
                value={bookingStart}
                onChange={(e) => setBookingStart(e.target.value)}
              />

              <Select
                value={String(bookingDuration)}
                onValueChange={(v) => setBookingDuration(Number(v))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DURATION_OPTIONS.map((mins) => (
                    <SelectItem key={mins} value={String(mins)}>
                      {mins} minutes
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Textarea
                value={bookingNote}
                onChange={(e) => setBookingNote(e.target.value)}
                placeholder="What would you like to discuss? (optional)"
              />

              <Button
                onClick={handleBook}
                disabled={!bookingCourseId || !bookingStart || isBooking}
                className="w-full"
              >
                {isBooking ? "Booking..." : "Book Office Hours"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UserSchedule;
