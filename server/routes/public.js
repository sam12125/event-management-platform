import { Router } from "express";
import { getPublicEvent, register } from "../controllers/publicController.js";

const router = Router();
router.get("/events/:slug", getPublicEvent);
router.post("/events/:slug/register", register);

export default router;