import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isStudentRoute = createRouteMatcher(["/user/(.*)"]);
const isTeacherRoute = createRouteMatcher(["/teacher/(.*)"]);
const isAdminRoute = createRouteMatcher(["/admin/(.*)"]);

// Only the student/teacher/admin dashboards require sign-in. Everything
// else — landing, courses/search/instructors/bootcamps catalog pages,
// checkout, faq, the (auth) pages, and the Clerk webhook — stays public by
// default. (A previous version tried to hand-maintain a public-routes
// allow-list that included a bare "/", which `startsWith` matched against
// every path — making the middleware a no-op for all routes, signed in or
// not.)
export default clerkMiddleware(async (auth, req) => {
  const protectedRoute = isStudentRoute(req) || isTeacherRoute(req) || isAdminRoute(req);
  if (!protectedRoute) {
    return NextResponse.next();
  }

  const { userId, sessionClaims } = await auth();
  if (!userId) {
    const signInUrl = new URL("/signin", req.url);
    signInUrl.searchParams.set("redirect_url", req.nextUrl.pathname);
    return NextResponse.redirect(signInUrl);
  }

  const userRole =
    (sessionClaims?.metadata as { userType: "student" | "teacher" | "admin" })
      ?.userType || "student";

  // Redirect logic for student routes. Target must NOT be another
  // student-only route, or a role-mismatched visitor would be bounced
  // straight back into this same check forever.
  if (isStudentRoute(req) && userRole !== "student") {
    const url = new URL(userRole === "teacher" ? "/teacher/courses" : "/", req.url);
    return NextResponse.redirect(url);
  }

  // Redirect logic for teacher routes — same loop risk, same fix.
  if (isTeacherRoute(req) && userRole !== "teacher") {
    const url = new URL(userRole === "student" ? "/user/courses" : "/", req.url);
    return NextResponse.redirect(url);
  }

  // Admin dashboard — only admins get in; everyone else bounces to their
  // own dashboard (or home, if neither) rather than looping back into /admin.
  if (isAdminRoute(req) && userRole !== "admin") {
    const url = new URL(
      userRole === "teacher" ? "/teacher/courses" : userRole === "student" ? "/user/courses" : "/",
      req.url
    );
    return NextResponse.redirect(url);
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
