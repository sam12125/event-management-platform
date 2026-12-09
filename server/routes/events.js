import { Router } from "express";
import requireAuth from "../middleware/auth.js";
import upload from "../middleware/upload.js";
import {
  createEvent,
  listEvents,
  getEvent,
  updateEvent,
  deleteEvent,
  uploadMedia,
  updateTickets,
  updateForm,
  updateStatus,
} from "../controllers/eventController.js";

const router = Router();
router.use(requireAuth);

router.route("/").get(listEvents).post(createEvent);
router.route("/:id").get(getEvent).put(updateEvent).delete(deleteEvent);

router.post(
  "/:id/media",
  upload.fields([{ name: "banner", maxCount: 1 }, { name: "logo", maxCount: 1 }]),
  uploadMedia
);
router.put("/:id/tickets", updateTickets);
router.put("/:id/form", updateForm);
router.put("/:id/status", updateStatus);

export default router;