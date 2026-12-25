import { Request, Response } from "express";
import { getAuth } from "@clerk/express";

import Course from "../courses/model";
import CourseProgress from "../course-progress/model";

// Homework submissions are stored as an embedded array on each Course
// document (not a standalone collection) because this cluster is at its
// 500-collection cap.

const submitHomework = async (req: Request, res: Response): Promise<void> => {
  try {
    const { courseId, chapterId } = req.params;
    const { content } = req.body;
    const auth = getAuth(req);

    if (!auth) {
      res.status(403).json({ message: "Access denied" });
      return;
    }
    if (!content) {
      res.status(400).json({ message: "content is required" });
      return;
    }

    const isEnrolled = await CourseProgress.exists({ userId: auth.userId, courseId });
    if (!isEnrolled) {
      res.status(403).json({ message: "You must be enrolled in this course to submit homework" });
      return;
    }

    const course = await Course.findById(courseId);
    if (!course) {
      res.status(404).json({ message: "Course not found" });
      return;
    }

    const submission = {
      userId: auth.userId,
      chapterId,
      content,
      submittedAt: new Date(),
      graded: false,
    };
    course.homeworkSubmissions.push(submission as any);
    await course.save();

    res.status(201).json({
      message: "Homework submitted successfully",
      data: submission,
    });
  } catch (error) {
    console.error("Error submitting homework:", error);
    res.status(500).json({
      message: "An error occurred while submitting homework",
      error,
    });
  }
};

const listMySubmissions = async (req: Request, res: Response): Promise<void> => {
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
      .select("title sections homeworkSubmissions")
      .lean();

    const submissions = courses
      .flatMap((course: any) => {
        const chapterTitleById = new Map<string, string>();
        (course.sections || []).forEach((section: any) => {
          (section.chapters || []).forEach((chapter: any) => {
            chapterTitleById.set(chapter.chapterId, chapter.title);
          });
        });

        return (course.homeworkSubmissions || [])
          .filter((submission: any) => submission.userId === userId)
          .map((submission: any) => ({
            ...submission,
            courseId: course._id,
            courseTitle: course.title,
            chapterTitle: chapterTitleById.get(submission.chapterId) || "Unknown Chapter",
          }));
      })
      .sort(
        (a: any, b: any) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      );

    res.status(200).json({
      message: "Homework submissions retrieved successfully",
      data: submissions,
    });
  } catch (error) {
    console.error("Error fetching homework submissions:", error);
    res.status(500).json({
      message: "An error occurred while fetching homework submissions",
      error,
    });
  }
};

const listMyAssignments = async (req: Request, res: Response): Promise<void> => {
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
      .select("title sections homeworkSubmissions")
      .lean();

    const assignments = courses.flatMap((course: any) => {
      const submissionByChapterId = new Map<string, any>();
      (course.homeworkSubmissions || [])
        .filter((submission: any) => submission.userId === userId)
        .forEach((submission: any) => submissionByChapterId.set(submission.chapterId, submission));

      const chapters: any[] = [];
      (course.sections || []).forEach((section: any) => {
        (section.chapters || []).forEach((chapter: any) => {
          if (chapter.hasHomework) chapters.push(chapter);
        });
      });

      return chapters.map((chapter: any) => {
        const submission = submissionByChapterId.get(chapter.chapterId);
        const status = !submission ? "Pending" : submission.graded ? "Done" : "Progress";

        return {
          courseId: course._id,
          courseTitle: course.title,
          chapterId: chapter.chapterId,
          chapterTitle: chapter.title,
          assignmentTitle: chapter.assignmentTitle || chapter.title,
          dueDate: chapter.dueDate || null,
          status,
          submissionId: submission?._id || null,
        };
      });
    });

    assignments.sort((a: any, b: any) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });

    res.status(200).json({
      message: "Assignments retrieved successfully",
      data: assignments,
    });
  } catch (error) {
    console.error("Error fetching assignments:", error);
    res.status(500).json({
      message: "An error occurred while fetching assignments",
      error,
    });
  }
};

export { submitHomework, listMySubmissions, listMyAssignments };
