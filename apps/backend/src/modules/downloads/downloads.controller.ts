import { Request, Response } from "express";
import { getAuth } from "@clerk/express";

import CourseProgress from "../course-progress/model";
import Course from "../courses/model";

// Downloads are stored as an embedded array on each Course document (not a
// standalone collection) because this cluster is at its 500-collection cap.

const listMyDownloads = async (req: Request, res: Response): Promise<void> => {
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
      .select("title downloads")
      .lean();

    const downloads = courses
      .flatMap((course: any) =>
        (course.downloads || []).map((download: any) => ({
          ...download,
          courseId: course._id,
          courseTitle: course.title,
        }))
      )
      .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.status(200).json({
      message: "Downloads retrieved successfully",
      data: downloads,
    });
  } catch (error) {
    console.error("Error fetching downloads:", error);
    res.status(500).json({
      message: "An error occurred while fetching downloads",
      error,
    });
  }
};

const createDownload = async (req: Request, res: Response): Promise<void> => {
  try {
    const auth = getAuth(req);
    if (!auth) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const { courseId, title, fileUrl, fileType } = req.body;
    if (!courseId || !title || !fileUrl) {
      res.status(400).json({ message: "courseId, title, and fileUrl are required" });
      return;
    }

    const course = await Course.findById(courseId);
    if (!course) {
      res.status(404).json({ message: "Course not found" });
      return;
    }
    if (course.teacherId.toString() !== auth.userId) {
      res.status(403).json({ message: "Not authorized to add downloads to this course" });
      return;
    }

    const download = { title, fileUrl, fileType, createdAt: new Date() };
    course.downloads.push(download as any);
    await course.save();

    res.status(201).json({
      message: "Download added successfully",
      data: { ...download, courseId: course._id, courseTitle: course.title },
    });
  } catch (error) {
    console.error("Error adding download:", error);
    res.status(500).json({
      message: "An error occurred while adding the download",
      error,
    });
  }
};

export { listMyDownloads, createDownload };
