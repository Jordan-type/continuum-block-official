import { Request, Response } from "express";

import Transaction from "../transactions/model";
import User from "../users/model";
import CourseProgress from "../course-progress/model";

const DAYS_OF_HISTORY = 30;

// Only what the frontend can't cheaply derive from the admin-accessible list
// endpoints it already calls (users/all-users, courses/all-courses,
// bootcamps/all-bootcamps, transactions) — those give it raw counts for
// free. Revenue sums and day-by-day trends need server-side aggregation.
const getMetrics = async (req: Request, res: Response): Promise<void> => {
  try {
    const since = new Date(Date.now() - DAYS_OF_HISTORY * 24 * 60 * 60 * 1000);
    const dayKey = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } };

    const [revenueTotalAgg, revenueByDay, signupsByDay, enrollmentsByDay] = await Promise.all([
      Transaction.aggregate([
        { $match: { status: "Completed" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Transaction.aggregate([
        { $match: { status: "Completed", createdAt: { $gte: since } } },
        { $group: { _id: dayKey, amount: { $sum: "$amount" } } },
        { $sort: { _id: 1 } },
      ]),
      // RolePermission/AuditLog documents share this collection physically
      // (see rolePermission.model.ts) and DO carry a clerkUserId (a
      // synthetic one, to satisfy this collection's unique index) — exclude
      // by `docType` instead so they're never miscounted as a signup.
      User.aggregate([
        { $match: { createdAt: { $gte: since }, docType: { $exists: false } } },
        { $group: { _id: dayKey, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      CourseProgress.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: dayKey, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

    res.json({
      message: "Admin metrics retrieved successfully",
      data: {
        revenue: {
          total: revenueTotalAgg[0]?.total || 0,
          byDay: revenueByDay.map((r) => ({ date: r._id, amount: r.amount })),
        },
        signups: {
          byDay: signupsByDay.map((r) => ({ date: r._id, count: r.count })),
        },
        // Course enrollments only — bootcamp members aren't individually
        // timestamped (they're an embedded array on the Bootcamp doc), so
        // they can't be trended the same way.
        courseEnrollments: {
          byDay: enrollmentsByDay.map((r) => ({ date: r._id, count: r.count })),
        },
      },
    });
  } catch (error) {
    console.error("Error retrieving admin metrics:", error);
    res.status(500).json({
      message: "Error retrieving admin metrics",
      error: error instanceof Error ? error.message : error,
    });
  }
};

export { getMetrics };
