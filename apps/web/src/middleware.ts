import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { VIEW_AS_COOKIE, computeEffectiveRoles, defaultHomeFor, hasRole, rolesFromMetadata } from "@/lib/roles";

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

  // A user can hold more than one role at once (e.g. teacher + super-admin),
  // so this is membership-in-a-list, not a single mutually-exclusive value.
  // `roles` here are *effective* — if the caller has chosen to view the app
  // as a lesser role (the `viewAsRole` cookie, set by the sidebar switcher),
  // this gate actually enforces that restriction rather than it being
  // cosmetic. `defaultHomeFor` is computed off the same effective roles, so
  // a restricted caller gets redirected somewhere their current view can
  // actually reach — never back into this same check.
  const realRoles = rolesFromMetadata(sessionClaims?.metadata);
  const roles = computeEffectiveRoles(realRoles, req.cookies.get(VIEW_AS_COOKIE)?.value);

  if (isStudentRoute(req) && !hasRole(roles, "student")) {
    return NextResponse.redirect(new URL(defaultHomeFor(roles), req.url));
  }

  if (isTeacherRoute(req) && !hasRole(roles, "teacher")) {
    return NextResponse.redirect(new URL(defaultHomeFor(roles), req.url));
  }

  if (isAdminRoute(req) && !hasRole(roles, "admin")) {
    return NextResponse.redirect(new URL(defaultHomeFor(roles), req.url));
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
