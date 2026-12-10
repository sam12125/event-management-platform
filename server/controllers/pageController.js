import mongoose from "mongoose";
import { z } from "zod";
import Event from "../models/Event.js";
import { EMAIL_RE } from "../utils/fieldRules.js";
import { saveImage } from "../utils/images.js";

const FONTS = ["Inter", "Poppins", "Roboto", "Montserrat", "Lora", "Playfair Display"];
const HEX = /^#[0-9a-fA-F]{6}$/;

const str = (max) => z.string().trim().max(max).default("");
const url = z
  .string().trim().max(300)
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Links must start with http:// or https://")
  .default("");
// our own uploads only: local dev path or a Cloudinary URL
const img = z
  .string().trim().max(300)
  .refine(
    (v) => v === "" || /^(\/uploads\/[\w.-]+|https:\/\/res\.cloudinary\.com\/[\w.\-/]+)$/.test(v),
    "Invalid image path"
  )
  .default("");
const items = (shape) => z.array(z.object(shape)).max(50).default([]);

// content rules per section type
const CONTENT = {
  about: z.object({ text: str(5000), image: img }),
  schedule: z.object({ items: items({ time: str(40), title: str(150), description: str(500) }) }),
  speakers: z.object({ items: items({ name: str(100), role: str(150), bio: str(600), photo: img }) }),
  sponsors: z.object({ items: items({ name: str(100), logo: img, website: url }) }),
  venue: z.object({ address: str(500), mapLink: url, notes: str(1000) }),
  faq: z.object({ items: items({ question: str(300), answer: str(1500) }) }),
  contact: z.object({
    email: z.string().trim().max(150)
      .refine((v) => v === "" || EMAIL_RE.test(v), "Contact email is not valid").default(""),
    phone: str(30),
    website: url,
  }),
};

const bodySchema = z.object({
  sections: z
    .array(
      z.object({
        _id: z.string().optional(),
        type: z.enum(Object.keys(CONTENT)),
        title: str(100),
        enabled: z.boolean().default(true),
        content: z.unknown(),
      })
    )
    .max(20),
  theme: z.object({
    primaryColor: z.string().regex(HEX, "Invalid primary color"),
    backgroundColor: z.string().regex(HEX, "Invalid background color"),
    font: z.enum(FONTS),
  }),
  page: z.object({
    heading: str(150),
    tagline: str(300),
    highlights: z.array(z.string().trim().min(1).max(120)).max(12).default([]),
  }),
});

export async function updatePage(req, res) {
  if (!mongoose.isValidObjectId(req.params.id))
    return res.status(404).json({ message: "Event not found" });

  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: parsed.error.issues[0].message });
  const { sections, theme, page } = parsed.data;

  const types = sections.map((s) => s.type);
  if (new Set(types).size !== types.length)
    return res.status(400).json({ message: "Each section can be added only once" });

  const event = await Event.findOne({ _id: req.params.id, orgId: req.org._id });
  if (!event) return res.status(404).json({ message: "Event not found" });

  const next = [];
  for (const s of sections) {
    const c = CONTENT[s.type].safeParse(s.content ?? {});
    if (!c.success) return res.status(400).json({ message: c.error.issues[0].message });

    const old = s._id && mongoose.isValidObjectId(s._id) ? event.sections.id(s._id) : null;
    next.push({
      ...(old ? { _id: old._id } : {}),
      type: s.type,
      title: s.title,
      enabled: s.enabled,
      content: c.data,
    });
  }

  event.sections = next; // array order = display order
  event.theme = theme;
  event.page = page;
  await event.save();
  res.json(event);
}

// Image for a page section (speaker photo, sponsor logo, about image)
export async function uploadPageImage(req, res) {
  if (!req.file) return res.status(400).json({ message: "No image uploaded" });

  if (
    !mongoose.isValidObjectId(req.params.id) ||
    !(await Event.exists({ _id: req.params.id, orgId: req.org._id }))
  )
    return res.status(404).json({ message: "Event not found" });

  res.json({ url: await saveImage(req.file) });
}