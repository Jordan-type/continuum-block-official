import { Request, Response } from "express";
import { getAuth } from "@clerk/express";

import CourseProgress from "../course-progress/model";
import Course from "../courses/model";

// Recordings are stored as an embedded array on each Course document (not a
// standalone collection) because this cluster is at its 500-collection cap.

const listMyRecordings = async (req: Request, res: Response): Promise<void> => {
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
      .select("title recordings")
      .lean();

    const recordings = courses
      .flatMap((course: any) =>
        (course.recordings || []).map((recording: any) => ({
          ...recording,
          courseId: course._id,
          courseTitle: course.title,
        }))
      )
      .sort(
        (a: any, b: any) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
      );

    res.status(200).json({
      message: "Recordings retrieved successfully",
      data: recordings,
    });
  } catch (error) {
    console.error("Error fetching recordings:", error);
    res.status(500).json({
      message: "An error occurred while fetching recordings",
      error,
    });
  }
};

export { listMyRecordings };
