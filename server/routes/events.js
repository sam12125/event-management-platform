import { Router } from "express";
import requireAuth from "../middleware/auth.js";
import {
  createEvent, listEvents, getEvent, updateEvent, deleteEvent,
} from "../controllers/eventController.js";

import upload from "../middleware/upload.js";
import { uploadMedia } from "../controllers/eventController.js"; // or add to your existing import


const router = Router();
router.use(requireAuth);

router.route("/").get(listEvents).post(createEvent);
router.route("/:id").get(getEvent).put(updateEvent).delete(deleteEvent);

router.post(
  "/:id/media",
  upload.fields([{ name: "banner", maxCount: 1 }, { name: "logo", maxCount: 1 }]),
  uploadMedia
);

export default router;