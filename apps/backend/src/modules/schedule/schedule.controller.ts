import { Request, Response } from "express";
import { getAuth } from "@clerk/express";

import CourseProgress from "../course-progress/model";
import Course from "../courses/model";

// Schedule events are stored as an embedded array on each Course document
// (not a standalone collection) because this cluster is at its 500-collection cap.

const listMySchedule = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const auth = getAuth(req);
    if (!auth || auth.userId !== userId) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const enrolledProgress = await CourseProgress.find({ userId }).lean();
    const courseIds = enrolledProgress.map((progress: any) => progress.courseId);
    const courses = await Course.find({ _id: { $in: courseIds } })
      .select("title scheduleEvents")
      .lean();

    const events = courses
      .flatMap((course: any) =>
        (course.scheduleEvents || []).map((event: any) => ({
          ...event,
          courseId: course._id,
          courseTitle: course.title,
        }))
      )
      .sort((a: any, b: any) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

    res.status(200).json({
      message: "Schedule retrieved successfully",
      data: events,
    });
  } catch (error) {
    console.error("Error fetching schedule:", error);
    res.status(500).json({
      message: "An error occurred while fetching schedule",
      error,
    });
  }
};

const createScheduleEvent = async (req: Request, res: Response): Promise<void> => {
  try {
    const auth = getAuth(req);
    if (!auth) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const { courseId, title, startTime, durationMinutes, note } = req.body;
    if (!courseId || !startTime) {
      res.status(400).json({ message: "courseId and startTime are required" });
      return;
    }

    const isEnrolled = await CourseProgress.exists({ userId: auth.userId, courseId });
    if (!isEnrolled) {
      res.status(403).json({ message: "You must be enrolled in this course to book office hours" });
      return;
    }

    const course = await Course.findById(courseId);
    if (!course) {
      res.status(404).json({ message: "Course not found" });
      return;
    }

    const event = {
      title: title || `Office Hours with ${course.teacherName}`,
      startTime: new Date(startTime),
      durationMinutes: durationMinutes || 30,
      type: "office-hours",
      bookedBy: auth.userId,
      note,
    };
    course.scheduleEvents.push(event as any);
    await course.save();

    res.status(201).json({
      message: "Office hours booked successfully",
      data: { ...event, courseId: course._id, courseTitle: course.title },
    });
  } catch (error) {
    console.error("Error booking office hours:", error);
    res.status(500).json({
      message: "An error occurred while booking office hours",
      error,
    });
  }
};

const createClassSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const auth = getAuth(req);
    if (!auth) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const { courseId, title, startTime, durationMinutes, joinUrl } = req.body;
    if (!courseId || !title || !startTime) {
      res.status(400).json({ message: "courseId, title, and startTime are required" });
      return;
    }

    const course = await Course.findById(courseId);
    if (!course) {
      res.status(404).json({ message: "Course not found" });
      return;
    }
    if (course.teacherId.toString() !== auth.userId) {
      res.status(403).json({ message: "Not authorized to schedule sessions for this course" });
      return;
    }

    const event = {
      title,
      startTime: new Date(startTime),
      durationMinutes: durationMinutes || 60,
      joinUrl,
      type: "class",
    };
    course.scheduleEvents.push(event as any);
    await course.save();

    res.status(201).json({
      message: "Class session scheduled successfully",
      data: { ...event, courseId: course._id, courseTitle: course.title },
    });
  } catch (error) {
    console.error("Error scheduling class session:", error);
    res.status(500).json({
      message: "An error occurred while scheduling the class session",
      error,
    });
  }
};

export { listMySchedule, createScheduleEvent, createClassSession };
