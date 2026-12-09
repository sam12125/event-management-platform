import { Router } from "express";
import requireAuth from "../middleware/auth.js";
import {
  createEvent, listEvents, getEvent, updateEvent, deleteEvent,
} from "../controllers/eventController.js";

const router = Router();
router.use(requireAuth);

router.route("/").get(listEvents).post(createEvent);
router.route("/:id").get(getEvent).put(updateEvent).delete(deleteEvent);

export default router;