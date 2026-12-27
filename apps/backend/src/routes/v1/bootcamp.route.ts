import express, { Router } from "express";
import { requireAuth } from "@clerk/express";

const router: Router = express.Router();

import { imageMulter, videoMulter  } from "../../utils/fileUploader";
import { createBootcamp, listBootcamps, listMyBootcamps, getBootcamp, updateBootcamp, deleteBootcamp, addCourseToBootcamp, enrollMemberInBootcamp, removeMemberFromBootcamp, } from "../../modules/bootcamp/bootcamp.controller";

router.post("/create", requireAuth(), createBootcamp);
router.get("/all-bootcamps", listBootcamps);
router.get("/mine/:userId", requireAuth(), listMyBootcamps);
router.get("/:bootcampId", getBootcamp);
router.put("/update/:bootcampId", requireAuth(), imageMulter, updateBootcamp);
router.delete("/:bootcampId", requireAuth(), deleteBootcamp);
router.post("/add-course", requireAuth(), addCourseToBootcamp);
router.post("/enroll-member", requireAuth(), enrollMemberInBootcamp);
router.post("/remove-member", requireAuth(), removeMemberFromBootcamp);

export default router;