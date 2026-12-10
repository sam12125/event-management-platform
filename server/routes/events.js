import { Router } from "express";
import requireAuth from "../middleware/auth.js";
import upload from "../middleware/upload.js";
import {
  createEvent,
  listEvents,
  getEvent,
  updateTickets,
  updateForm,
  updateStatus,
} from "../controllers/eventController.js";
import {
  updateEvent,
  uploadMedia,
  cancelEvent,
  deleteEvent,
} from "../controllers/eventActionsController.js";
import {
  recentRegistrations,
  eventStats,
  listParticipants,
  exportParticipants,
} from "../controllers/registrationController.js";
import { updatePage, uploadPageImage } from "../controllers/pageController.js";

const router = Router();
router.use(requireAuth);

router.get("/registrations/recent", recentRegistrations);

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
router.post("/:id/cancel", cancelEvent);

router.put("/:id/page", updatePage);
router.post("/:id/page-image", upload.single("image"), uploadPageImage);

router.get("/:id/stats", eventStats);
router.get("/:id/registrations", listParticipants);
router.get("/:id/registrations/export", exportParticipants);

export default router;