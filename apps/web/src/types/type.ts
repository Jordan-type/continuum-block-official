// Assuming this is the structure you receive for mentions
export interface Mention {
  id: string;
  text: string;
  user_id: string; // Assuming each mention has a user_id
}

// User data structure received from the API
export interface User {
  id: string;
  name: string;
  username: string;
  profile_image_url: string;
}

// Combined tweet structure for component usage
export interface Tweet {
  id: string;
  text: string;
  user: TweetUser;
}

export interface TweetUser {
  id: string;
  name: string;
  username: string;
  profile_image_url: string;
}

// A user can hold more than one role at once (e.g. teacher + super-admin).
export type Role = "student" | "teacher" | "admin" | "super-admin";
export const ALL_ROLES: Role[] = ["student", "teacher", "admin", "super-admin"];

export interface AdminUser {
  _id: string;
  clerkUserId: string;
  firstName: string;
  lastName: string;
  email: string;
  // Deprecated in favor of `roles` — kept since existing Mongo rows (and any
  // code that hasn't migrated) still carry it.
  userType: Role;
  roles: Role[];
  imgUrl?: string;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminMetrics {
  revenue: {
    total: number;
    byDay: { date: string; amount: number }[];
  };
  signups: {
    byDay: { date: string; count: number }[];
  };
  courseEnrollments: {
    byDay: { date: string; count: number }[];
  };
}


