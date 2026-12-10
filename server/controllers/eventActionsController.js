import mongoose from "mongoose";
import { z } from "zod";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import { saveImage, deleteImage } from "../utils/images.js";

const blank = (v) => (v === "" || v === null ? undefined : v);

const editSchema = z.object({
  name: z.string().trim().min(3, "Name is too short").max(150),
  mode: z.enum(["online", "offline"]).optional(),
  description: z.preprocess(blank, z.string().max(5000).optional()),
  category: z.preprocess(blank, z.string().max(60).optional()),
  date: z.preprocess(blank, z.coerce.date().optional()),
  startTime: z.preprocess(blank, z.string().max(10).optional()),
  endTime: z.preprocess(blank, z.string().max(10).optional()),
  venue: z.preprocess(blank, z.string().max(300).optional()),
  organizer: z.preprocess(blank, z.string().max(150).optional()),
  contact: z.preprocess(blank, z.string().max(150).optional()),
});

// optional fields: an empty value in the request clears the field
const OPTIONAL = ["description", "category", "date", "startTime", "endTime", "venue", "organizer", "contact"];

const validId = (id) => mongoose.isValidObjectId(id);

export async function updateEvent(req, res) {
  if (!validId(req.params.id)) return res.status(404).json({ message: "Event not found" });

  const parsed = editSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: parsed.error.issues[0].message });
  const d = parsed.data;

  if (d.startTime && d.endTime && d.endTime <= d.startTime)
    return res.status(400).json({ message: "End time must be after start time" });

  const set = { name: d.name };
  if (d.mode) set.mode = d.mode;
  const unset = {};
  for (const k of OPTIONAL) {
    if (!(k in req.body)) continue;
    if (d[k] === undefined) unset[k] = "";
    else set[k] = d[k];
  }

  const update = { $set: set };
  if (Object.keys(unset).length) update.$unset = unset;

  const event = await Event.findOneAndUpdate(
    { _id: req.params.id, orgId: req.org._id },
    update,
    { new: true }
  );
  if (!event) return res.status(404).json({ message: "Event not found" });
  res.json(event);
}

// Banner and logo upload. Ownership is checked BEFORE anything is stored.
export async function uploadMedia(req, res) {
  if (!validId(req.params.id)) return res.status(404).json({ message: "Event not found" });

  const banner = req.files?.banner?.[0];
  const logo = req.files?.logo?.[0];
  if (!banner && !logo) return res.status(400).json({ message: "No image uploaded" });

  const event = await Event.findOne({ _id: req.params.id, orgId: req.org._id });
  if (!event) return res.status(404).json({ message: "Event not found" });

  const oldBanner = event.banner;
  const oldLogo = event.logo;

  if (banner) event.banner = await saveImage(banner);
  if (logo) event.logo = await saveImage(logo);
  await event.save();

  // remove the replaced files
  if (banner) deleteImage(oldBanner);
  if (logo) deleteImage(oldLogo);

  res.json(event);
}

export async function cancelEvent(req, res) {
  if (!validId(req.params.id)) return res.status(404).json({ message: "Event not found" });

  const event = await Event.findOne({ _id: req.params.id, orgId: req.org._id });
  if (!event) return res.status(404).json({ message: "Event not found" });
  if (event.status === "cancelled")
    return res.status(400).json({ message: "Event is already cancelled" });

  event.status = "cancelled";
  await event.save();
  res.json(event);
}

// every image an event owns: banner, logo and the images inside page sections
function allImages(event) {
  const out = [event.banner, event.logo];
  for (const s of event.sections || []) {
    const c = s.content || {};
    out.push(c.image);
    for (const it of c.items || []) out.push(it.photo, it.logo);
  }
  return out.filter(Boolean);
}

export async function deleteEvent(req, res) {
  if (!validId(req.params.id)) return res.status(404).json({ message: "Event not found" });

  const event = await Event.findOneAndDelete({ _id: req.params.id, orgId: req.org._id });
  if (!event) return res.status(404).json({ message: "Event not found" });

  await Registration.deleteMany({ eventId: event._id }); // no orphaned registrations
  await Promise.all(allImages(event).map(deleteImage)); // no orphaned images

  res.json({ message: "Event deleted" });
}