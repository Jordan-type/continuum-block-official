import { rateLimit } from "express-rate-limit";
import { getAuth } from "@clerk/express";
import type { Request } from "express";

// Key by the signed-in user when there is one, so a single abusive account
// can't dodge the limit by rotating IPs, and a shared IP (campus NAT,
// corporate proxy) doesn't throttle every user behind it together. Falls
// back to IP for anonymous requests.
const keyGenerator = (req: Request): string => {
  const { userId } = getAuth(req);
  return userId || req.ip || "unknown";
};

// General API traffic.
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator,
});

// Tighter budget for sensitive/expensive actions: payment initiation, quiz
// submission, role changes — endpoints where abuse is costly (money moved,
// external API calls billed, privilege changes) rather than just read load.
export const sensitiveActionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later." },
  keyGenerator,
});

// Dedicated budget for the public Twitter proxy (twitter.route.ts) — it's
// unauthenticated by necessity (the landing page's testimonials load for
// anonymous visitors too), so this is what actually bounds how hard it can
// be hammered to burn the app's own Twitter API quota, separate from the
// shared general-traffic budget above.
export const twitterProxyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later." },
  keyGenerator,
});
