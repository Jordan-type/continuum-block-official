import { Request, Response } from "express";
import { getAuth } from "@clerk/express";

import User from "../users/model";

// Notes are stored as embedded subdocuments on the User document (not a
// standalone collection) because this cluster is at its 500-collection cap.

const listMyNotes = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const auth = getAuth(req);
    if (!auth || auth.userId !== userId) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const user = await User.findOne({ clerkUserId: userId }).lean();
    const notes = [...(user?.notes || [])].sort(
      (a: any, b: any) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

    res.status(200).json({
      message: "Notes retrieved successfully",
      data: notes,
    });
  } catch (error) {
    console.error("Error fetching notes:", error);
    res.status(500).json({
      message: "An error occurred while fetching notes",
      error,
    });
  }
};

const createNote = async (req: Request, res: Response): Promise<void> => {
  try {
    const auth = getAuth(req);
    if (!auth) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const { courseId, chapterId, title, tags, content } = req.body;
    if (!content) {
      res.status(400).json({ message: "content is required" });
      return;
    }

    const user = await User.findOne({ clerkUserId: auth.userId });
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    user.notes.push({
      courseId: courseId || undefined,
      chapterId,
      title,
      tags,
      content,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as any);
    await user.save();
    const note = user.notes[user.notes.length - 1];

    res.status(201).json({
      message: "Note created successfully",
      data: note,
    });
  } catch (error) {
    console.error("Error creating note:", error);
    res.status(500).json({
      message: "An error occurred while creating the note",
      error,
    });
  }
};

const updateNote = async (req: Request, res: Response): Promise<void> => {
  try {
    const auth = getAuth(req);
    const { noteId } = req.params;
    const { content, title, tags } = req.body;

    if (!auth) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const user = await User.findOne({ clerkUserId: auth.userId, "notes._id": noteId });
    if (!user) {
      res.status(404).json({ message: "Note not found" });
      return;
    }

    const note = user.notes.id(noteId);
    if (!note) {
      res.status(404).json({ message: "Note not found" });
      return;
    }

    if (content !== undefined) note.content = content;
    if (title !== undefined) note.title = title;
    if (tags !== undefined) note.tags = tags;
    note.updatedAt = new Date();
    await user.save();

    res.status(200).json({
      message: "Note updated successfully",
      data: note,
    });
  } catch (error) {
    console.error("Error updating note:", error);
    res.status(500).json({
      message: "An error occurred while updating the note",
      error,
    });
  }
};

const deleteNote = async (req: Request, res: Response): Promise<void> => {
  try {
    const auth = getAuth(req);
    const { noteId } = req.params;

    if (!auth) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const user = await User.findOne({ clerkUserId: auth.userId, "notes._id": noteId });
    if (!user) {
      res.status(404).json({ message: "Note not found" });
      return;
    }

    user.notes.id(noteId)?.deleteOne();
    await user.save();

    res.status(200).json({ message: "Note deleted successfully" });
  } catch (error) {
    console.error("Error deleting note:", error);
    res.status(500).json({
      message: "An error occurred while deleting the note",
      error,
    });
  }
};

export { listMyNotes, createNote, updateNote, deleteNote };
