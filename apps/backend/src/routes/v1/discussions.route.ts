import express, { Router } from "express";
import { requireAuth } from "@clerk/express";

const router: Router = express.Router();

import {
  listMyDiscussions,
  createDiscussionPost,
  replyToDiscussionPost,
} from "../../modules/discussions/discussions.controller";

router.get("/:userId", requireAuth(), listMyDiscussions);
router.post("/", requireAuth(), createDiscussionPost);
router.post("/:courseId/posts/:postId/reply", requireAuth(), replyToDiscussionPost);

export default router;
