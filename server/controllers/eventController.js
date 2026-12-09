import { nanoid } from "nanoid";
import slugify from "slugify";
import { z } from "zod";
import Event from "../models/Event.js";

/* ---------- Validation schemas ---------- */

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

const emptyToUndefined = (v) => (v === "" || v === null ? undefined : v);

const ticketsSchema = z.object({
  tickets: z
    .array(
      z.object({
        _id: z.string().optional(),
        name: z.string().trim().min(1, "Ticket name is required"),
        quantity: z.coerce.number().int("Quantity must be a whole number").min(1, "Quantity must be at least 1"),
      })
    )
    .min(1, "Add at least one ticket category"),
  registrationStart: z.preprocess(emptyToUndefined, z.coerce.date().optional()),
  registrationEnd: z.preprocess(emptyToUndefined, z.coerce.date().optional()),
  maxRegistrations: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1, "Max registrations must be at least 1").optional()
  ),
});

const FIELD_TYPES = ["text", "textarea", "email", "phone", "number", "dropdown", "radio", "checkbox", "date"];
const OPTION_TYPES = ["dropdown", "radio", "checkbox"];

// Preset fields: label and type are fixed by the server
const LOCKED = {
  email: { label: "Email", type: "email", required: true },
  phone: { label: "Phone", type: "phone" },
  year: { label: "Year of study", type: "number" },
};
const KEY_BY_LABEL = { email: "email", phone: "phone", "year of study": "year" };

const formSchema = z.object({
  fields: z
    .array(
      z.object({
        _id: z.string().optional(),
        key: z.enum(["email", "phone", "year"]).optional(),
        label: z.string().trim().min(1, "Every field needs a label"),
        type: z.enum(FIELD_TYPES),
        required: z.boolean().default(false),
        options: z.array(z.string().trim().min(1)).default([]),
      })
    )
    .min(1, "Add at least one field"),
});

/* ---------- Helpers ---------- */

async function uniqueSlug(name) {
  const base = slugify(name, { lower: true, strict: true }) || "event";
  let slug = base;
  while (await Event.exists({ slug })) slug = `${base}-${nanoid(4).toLowerCase()}`;
  return slug;
}

/* ---------- Event CRUD ---------- */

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

/* ---------- Media upload ---------- */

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

/* ---------- Tickets & capacity ---------- */

export async function updateTickets(req, res) {
  const parsed = ticketsSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: parsed.error.issues[0].message });
  const { tickets, registrationStart, registrationEnd, maxRegistrations } = parsed.data;

  const event = await Event.findOne({ _id: req.params.id, orgId: req.org._id });
  if (!event) return res.status(404).json({ message: "Event not found" });

  if (registrationStart && registrationEnd && registrationEnd <= registrationStart)
    return res.status(400).json({ message: "Registration end must be after start" });

  if (maxRegistrations && maxRegistrations < event.totalRegistered)
    return res.status(400).json({
      message: `Max registrations cannot be below current registrations (${event.totalRegistered})`,
    });

  const names = tickets.map((t) => t.name.toLowerCase());
  if (new Set(names).size !== names.length)
    return res.status(400).json({ message: "Ticket names must be unique" });

  // tickets that already have registrations cannot be removed
  const keptIds = new Set(tickets.filter((t) => t._id).map((t) => t._id));
  for (const old of event.tickets) {
    if (!keptIds.has(String(old._id)) && old.registeredCount > 0)
      return res.status(400).json({
        message: `Cannot remove "${old.name}": it already has registrations`,
      });
  }

  const next = [];
  for (const t of tickets) {
    const old = t._id ? event.tickets.id(t._id) : null;
    if (t._id && !old) return res.status(400).json({ message: "Unknown ticket category" });
    if (old && t.quantity < old.registeredCount)
      return res.status(400).json({
        message: `"${old.name}" already has ${old.registeredCount} registrations; quantity cannot be lower`,
      });

    next.push({
      ...(old ? { _id: old._id } : {}),
      name: t.name,
      quantity: t.quantity,
      registeredCount: old ? old.registeredCount : 0,
    });
  }

  event.tickets = next;
  event.registrationStart = registrationStart;
  event.registrationEnd = registrationEnd;
  event.maxRegistrations = maxRegistrations;
  await event.save();

  res.json(event);
}

/* ---------- Registration form builder ---------- */

export async function updateForm(req, res) {
  const parsed = formSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: parsed.error.issues[0].message });

  // Preset fields (by key, or by matching label): server forces label, type and options
  const fields = parsed.data.fields.map((f) => {
    const key = f.key || KEY_BY_LABEL[f.label.toLowerCase()];
    return key ? { ...f, key, ...LOCKED[key], options: [] } : f;
  });

  const event = await Event.findOne({ _id: req.params.id, orgId: req.org._id });
  if (!event) return res.status(404).json({ message: "Event not found" });

  const labels = fields.map((f) => f.label.toLowerCase());
  if (new Set(labels).size !== labels.length)
    return res.status(400).json({ message: "Field labels must be unique" });

  if (!fields.some((f) => f.type === "email"))
    return res.status(400).json({ message: "The form needs an email field for confirmation emails" });

  const next = [];
  for (const f of fields) {
    if (OPTION_TYPES.includes(f.type) && f.options.length === 0)
      return res.status(400).json({ message: `"${f.label}" needs at least one option` });

    const old = f._id ? event.formFields.id(f._id) : null;
    if (f._id && !old) return res.status(400).json({ message: "Unknown form field" });

    next.push({
      ...(old ? { _id: old._id } : {}),
      ...(f.key ? { key: f.key } : {}),
      label: f.label,
      type: f.type,
      required: f.required,
      options: OPTION_TYPES.includes(f.type) ? f.options : [],
    });
  }

  event.formFields = next; // array order = display order
  await event.save();
  res.json(event);
}

/* ---------- Publish / unpublish / close ---------- */

export async function updateStatus(req, res) {
  const parsed = z
    .object({ status: z.enum(["draft", "published", "closed"]) })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid status" });
  const { status } = parsed.data;

  const event = await Event.findOne({ _id: req.params.id, orgId: req.org._id });
  if (!event) return res.status(404).json({ message: "Event not found" });

  if (status === "published") {
    if (!event.tickets.length)
      return res.status(400).json({ message: "Save at least one ticket category before publishing" });
    if (!event.formFields.length)
      return res.status(400).json({ message: "Save the registration form before publishing" });
  }
  if (status === "closed" && event.status !== "published")
    return res.status(400).json({ message: "Only a published event can be closed" });

  event.status = status;
  await event.save();
  res.json(event);
}