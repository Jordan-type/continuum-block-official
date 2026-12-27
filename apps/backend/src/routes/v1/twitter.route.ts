import express, { Request, Response, Router } from "express";
import { twitterProxyLimiter } from "../../middlewares/rateLimiters";

// The landing page's Testimonials section is the only caller, and it only
// ever asks about this one account (apps/web/.../Testimonials.tsx hardcodes
// the same handle) — there's no legitimate reason for this public, unauthed
// route to proxy lookups for an arbitrary username, so it's pinned here too.
const KNOWN_TWITTER_USERNAME = "type_jordan";

const fetchTwitterAPI = async (url: string) => {
  const token = process.env.TWITTER_BEARER_TOKEN;

  const options = {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  try {
    const response = await fetch(url, options);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error("Error fetching data:", error);
    throw error;
  }
};

const router: Router = express.Router();

router.get('/user/by/username/:username', twitterProxyLimiter, async (req: Request, res: Response) => {
  const { username } = req.params;
  if (username !== KNOWN_TWITTER_USERNAME) {
    res.status(403).json({ message: 'This endpoint only serves the site\'s own Twitter account' });
    return;
  }
  const url = `https://api.twitter.com/2/users/by/username/${username}`;

  try {
    const userData = await fetchTwitterAPI(url);
    res.json(userData);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch user data' });
  }
});


// userId is only ever a Twitter-assigned numeric ID resolved from the
// lookup above (never something a caller should know ahead of time), so
// this can't be pinned the same way — rate-limited instead to bound abuse.
router.get('/user/:userId/mentions', twitterProxyLimiter, async (req: Request, res: Response) => {
  const { userId } = req.params;
  const url = `https://api.twitter.com/2/users/${userId}/mentions`;

  try {
    const mentionsData = await fetchTwitterAPI(url);
    res.json(mentionsData);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch mentions' });
  }
});


export default router

