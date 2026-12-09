import jwt from "jsonwebtoken";
import Organization from "../models/Organization.js";

export default async function requireAuth(req, res, next) {
  try {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ message: "Not logged in" });

    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const org = await Organization.findById(id).select("-passwordHash");
    if (!org || !org.isActive)
      return res.status(401).json({ message: "Account unavailable" });

    req.org = org;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired session" });
  }
}