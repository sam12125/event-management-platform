import { Router } from "express";
import requireAuth from "../middleware/auth.js";
import upload from "../middleware/upload.js";
import { signup, login, logout, me } from "../controllers/authController.js";

const router = Router();
router.post("/signup", upload.single("logo"), signup);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", requireAuth, me);

export default router;