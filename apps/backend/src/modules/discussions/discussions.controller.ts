import { Request, Response } from "express";
import { getAuth } from "@clerk/express";
import { v4 as uuidv4 } from "uuid";

import CourseProgress from "../course-progress/model";
import Course from "../courses/model";
import User from "../users/model";

// Discussion posts/replies are stored as an embedded array on each Course
// document (not a standalone collection) because this cluster is at its
// 500-collection cap.

const listMyDiscussions = async (req: Request, res: Response): Promise<void> => {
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
      .select("title discussions")
      .lean();

    const posts = courses
      .flatMap((course: any) =>
        (course.discussions || []).map((post: any) => ({
          ...post,
          courseId: course._id,
          courseTitle: course.title,
        }))
      )
      .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.status(200).json({
      message: "Discussions retrieved successfully",
      data: posts,
    });
  } catch (error) {
    console.error("Error fetching discussions:", error);
    res.status(500).json({
      message: "An error occurred while fetching discussions",
      error,
    });
  }
};

const createDiscussionPost = async (req: Request, res: Response): Promise<void> => {
  try {
    const auth = getAuth(req);
    if (!auth) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const { courseId, title, content } = req.body;
    if (!courseId || !title || !content) {
      res.status(400).json({ message: "courseId, title, and content are required" });
      return;
    }

    const course = await Course.findById(courseId);
    if (!course) {
      res.status(404).json({ message: "Course not found" });
      return;
    }

    const isOwner = course.teacherId.toString() === auth.userId;
    const isEnrolled = isOwner || (await CourseProgress.exists({ userId: auth.userId, courseId }));
    if (!isEnrolled) {
      res.status(403).json({ message: "You must be enrolled in this course to post" });
      return;
    }

    const user = await User.findOne({ clerkUserId: auth.userId }).lean();
    const userName = user ? `${user.firstName} ${user.lastName}`.trim() : isOwner ? "Instructor" : "Student";

    const post = {
      postId: uuidv4(),
      userId: auth.userId,
      userName,
      title,
      content,
      createdAt: new Date(),
      replies: [],
    };
    course.discussions.push(post as any);
    await course.save();

    res.status(201).json({
      message: "Discussion post created successfully",
      data: post,
    });
  } catch (error) {
    console.error("Error creating discussion post:", error);
    res.status(500).json({
      message: "An error occurred while creating the discussion post",
      error,
    });
  }
};

const replyToDiscussionPost = async (req: Request, res: Response): Promise<void> => {
  try {
    const auth = getAuth(req);
    const { courseId, postId } = req.params;
    const { content } = req.body;

    if (!auth) {
      res.status(403).json({ message: "Access denied" });
      return;
    }
    if (!content) {
      res.status(400).json({ message: "content is required" });
      return;
    }

    const course = await Course.findById(courseId);
    if (!course) {
      res.status(404).json({ message: "Course not found" });
      return;
    }

    const isOwner = course.teacherId.toString() === auth.userId;
    const isEnrolled = isOwner || (await CourseProgress.exists({ userId: auth.userId, courseId }));
    if (!isEnrolled) {
      res.status(403).json({ message: "You must be enrolled in this course to reply" });
      return;
    }

    const user = await User.findOne({ clerkUserId: auth.userId }).lean();
    const userName = user ? `${user.firstName} ${user.lastName}`.trim() : isOwner ? "Instructor" : "Student";

    const post = course.discussions.id(postId);
    if (!post) {
      res.status(404).json({ message: "Discussion post not found" });
      return;
    }

    const reply = {
      replyId: uuidv4(),
      userId: auth.userId,
      userName,
      content,
      createdAt: new Date(),
    };
    post.replies.push(reply as any);
    await course.save();

    res.status(201).json({
      message: "Reply added successfully",
      data: reply,
    });
  } catch (error) {
    console.error("Error replying to discussion post:", error);
    res.status(500).json({
      message: "An error occurred while replying to the discussion post",
      error,
    });
  }
};

export { listMyDiscussions, createDiscussionPost, replyToDiscussionPost };
