import { nanoid } from "nanoid";
import slugify from "slugify";
import { z } from "zod";
import Event from "../models/Event.js";

const eventSchema = z.object({
  name: z.string().min(3, "Name is too short"),
  description: z.string().optional(),
  category: z.string().optional(),
  date: z.coerce.date().optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  venue: z.string().optional(),
  mode: z.enum(["online", "offline"]).default("offline"),
  organizer: z.string().optional(),
  contact: z.string().optional(),
});

async function uniqueSlug(name) {
  const base = slugify(name, { lower: true, strict: true }) || "event";
  let slug = base;
  while (await Event.exists({ slug })) slug = `${base}-${nanoid(4).toLowerCase()}`;
  return slug;
}

export async function createEvent(req, res) {
  const parsed = eventSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: parsed.error.issues[0].message });

  const event = await Event.create({
    ...parsed.data,
    orgId: req.org._id,
    slug: await uniqueSlug(parsed.data.name),
  });
  res.status(201).json(event);
}

export async function listEvents(req, res) {
  const events = await Event.find({ orgId: req.org._id }).sort({ createdAt: -1 });
  res.json(events);
}

export async function getEvent(req, res) {
  const event = await Event.findOne({ _id: req.params.id, orgId: req.org._id });
  if (!event) return res.status(404).json({ message: "Event not found" });
  res.json(event);
}

export async function updateEvent(req, res) {
  const parsed = eventSchema.partial().safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: parsed.error.issues[0].message });

  const event = await Event.findOneAndUpdate(
    { _id: req.params.id, orgId: req.org._id },
    { $set: parsed.data },
    { new: true }
  );
  if (!event) return res.status(404).json({ message: "Event not found" });
  res.json(event);
}

export async function deleteEvent(req, res) {
  const event = await Event.findOneAndDelete({ _id: req.params.id, orgId: req.org._id });
  if (!event) return res.status(404).json({ message: "Event not found" });
  res.json({ message: "Event deleted" });
}

export async function uploadMedia(req, res) {
  const update = {};
  if (req.files?.banner) update.banner = `/uploads/${req.files.banner[0].filename}`;
  if (req.files?.logo) update.logo = `/uploads/${req.files.logo[0].filename}`;
  if (!Object.keys(update).length)
    return res.status(400).json({ message: "No image uploaded" });

  const event = await Event.findOneAndUpdate(
    { _id: req.params.id, orgId: req.org._id },
    { $set: update },
    { new: true }
  );
  if (!event) return res.status(404).json({ message: "Event not found" });
  res.json(event);
}