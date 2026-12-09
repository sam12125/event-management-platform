import fs from "fs";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { z } from "zod";
import Organization from "../models/Organization.js";

const signupSchema = z.object({
  name: z.string().min(2, "Name is too short"),
  email: z.email("Invalid email"),
  phone: z.string().regex(/^[0-9+\-\s]{10,15}$/, "Invalid phone"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  description: z.string().optional(),
});

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

const cookieOptions = {
  httpOnly: true,
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const sign = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

export async function signup(req, res) {
  // remove the uploaded logo again if signup is rejected
  const discard = () => req.file && fs.unlink(req.file.path, () => {});

  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    discard();
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const { password, ...rest } = parsed.data;
  if (await Organization.findOne({ email: rest.email.toLowerCase() })) {
    discard();
    return res.status(409).json({ message: "Email already registered" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const org = await Organization.create({
    ...rest,
    passwordHash,
    ...(req.file ? { logo: `/uploads/${req.file.filename}` } : {}),
  });

  res.cookie("token", sign(org._id), cookieOptions);
  res.status(201).json({ id: org._id, name: org.name, email: org.email, logo: org.logo });
}

export async function login(req, res) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: "Email and password required" });

  const org = await Organization.findOne({ email: parsed.data.email.toLowerCase() });
  const ok = org && (await bcrypt.compare(parsed.data.password, org.passwordHash));
  if (!ok) return res.status(401).json({ message: "Invalid email or password" });
  if (!org.isActive) return res.status(403).json({ message: "Account deactivated" });

  res.cookie("token", sign(org._id), cookieOptions);
  res.json({ id: org._id, name: org.name, email: org.email });
}

export function logout(req, res) {
  res.clearCookie("token", cookieOptions);
  res.json({ message: "Logged out" });
}

export function me(req, res) {
  res.json(req.org);
}