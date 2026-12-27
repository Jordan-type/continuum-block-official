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

export interface AdminUser {
  _id: string;
  clerkUserId: string;
  firstName: string;
  lastName: string;
  email: string;
  userType: "student" | "teacher" | "admin";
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


