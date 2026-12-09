import { customAlphabet } from "nanoid";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import { validateAnswer } from "../utils/fieldRules.js";
import { sendConfirmation } from "../utils/sendEmail.js";

const makeRegId = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 8);

// open | closed | cancelled | not_started | ended | full
function registrationState(e, now = new Date()) {
  if (e.status === "cancelled") return "cancelled";
  if (e.status === "closed") return "closed";
  if (e.registrationStart && now < new Date(e.registrationStart)) return "not_started";
  if (e.registrationEnd && now > new Date(e.registrationEnd)) return "ended";
  const seatsLeft = e.tickets.some((t) => t.registeredCount < t.quantity);
  const underMax = !e.maxRegistrations || e.totalRegistered < e.maxRegistrations;
  return seatsLeft && underMax ? "open" : "full";
}

const BLOCKED_MESSAGE = {
  cancelled: "This event has been cancelled",
  closed: "Registrations are closed for this event",
  not_started: "Registration has not started yet",
  ended: "The registration period has ended",
  full: "This event is full",
};

function toPublic(e) {
  return {
    name: e.name,
    slug: e.slug,
    description: e.description,
    category: e.category,
    date: e.date,
    startTime: e.startTime,
    endTime: e.endTime,
    venue: e.venue,
    mode: e.mode,
    organizer: e.organizer,
    contact: e.contact,
    banner: e.banner,
    logo: e.logo,
    status: e.status,
    registrationStart: e.registrationStart,
    registrationEnd: e.registrationEnd,
    theme: e.theme,
    page: e.page,
    sections: (e.sections || [])
      .filter((s) => s.enabled)
      .map((s) => ({ _id: s._id, type: s.type, title: s.title, content: s.content })),
    formFields: e.formFields.map((f) => ({
      _id: f._id, key: f.key, label: f.label, type: f.type, required: f.required, options: f.options,
    })),
    tickets: e.tickets.map((t) => ({
      _id: t._id,
      name: t.name,
      remaining: Math.max(0, t.quantity - t.registeredCount),
    })),
    seatsLeft: e.maxRegistrations ? Math.max(0, e.maxRegistrations - e.totalRegistered) : null,
    registrationState: registrationState(e),
  };
}

const findLive = (slug) =>
  Event.findOne({ slug, status: { $in: ["published", "closed", "cancelled"] } }).lean();

export async function getPublicEvent(req, res) {
  const event = await findLive(req.params.slug);
  if (!event) return res.status(404).json({ message: "Event not found" });
  res.json(toPublic(event));
}

export async function register(req, res) {
  const event = await findLive(req.params.slug);
  if (!event) return res.status(404).json({ message: "Event not found" });

  const state = registrationState(event);
  if (state !== "open") return res.status(409).json({ message: BLOCKED_MESSAGE[state] });

  const { ticketId, answers } = req.body ?? {};
  if (!answers || typeof answers !== "object" || Array.isArray(answers))
    return res.status(400).json({ message: "Invalid form data" });

  const ticket = event.tickets.find((t) => String(t._id) === String(ticketId));
  if (!ticket) return res.status(400).json({ message: "Please choose a ticket category" });
  if (ticket.registeredCount >= ticket.quantity)
    return res.status(409).json({ message: `"${ticket.name}" is sold out` });

  // validate every field on the server
  const saved = [];
  for (const f of event.formFields) {
    const raw = answers[String(f._id)];
    const message = validateAnswer(f, raw);
    if (message) return res.status(400).json({ message });
    if (raw === undefined || raw === null || raw === "" || (Array.isArray(raw) && !raw.length)) continue;

    const value = Array.isArray(raw) ? raw.map((v) => String(v).trim()) : String(raw).trim();
    if (String(value).length > 1000)
      return res.status(400).json({ message: `${f.label} is too long` });
    saved.push({ fieldId: String(f._id), label: f.label, type: f.type, key: f.key, value });
  }

  const pick = (fn) => saved.find(fn)?.value;
  const email = String(pick((a) => a.type === "email") || "").toLowerCase();
  const phone = pick((a) => a.type === "phone");
  const name =
    pick((a) => a.type === "text" && /name/i.test(a.label)) || pick((a) => a.type === "text");

  if (!email) return res.status(400).json({ message: "Email is required" });
  if (await Registration.exists({ eventId: event._id, email }))
    return res.status(409).json({ message: "This email is already registered for the event" });

  // Atomic seat reservation: the update only succeeds if a seat is still free
  const filter = {
    _id: event._id,
    status: "published",
    tickets: { $elemMatch: { _id: ticket._id, registeredCount: { $lt: ticket.quantity } } },
  };
  if (event.maxRegistrations) filter.totalRegistered = { $lt: event.maxRegistrations };

  const reserved = await Event.updateOne(filter, {
    $inc: { "tickets.$.registeredCount": 1, totalRegistered: 1 },
  });
  if (reserved.modifiedCount === 0)
    return res.status(409).json({ message: "Sorry, the last seats were just taken" });

  try {
    const reg = await Registration.create({
      registrationId: `EVT-${makeRegId()}`,
      eventId: event._id,
      ticketId: ticket._id,
      ticketName: ticket.name,
      name,
      email,
      phone,
      answers: saved.map(({ fieldId, label, value }) => ({ fieldId, label, value })),
    });

    // confirmation email: never blocks or breaks the registration
    sendConfirmation(event, reg)
      .then(() => Registration.updateOne({ _id: reg._id }, { emailStatus: "sent" }))
      .catch((err) => {
        console.error("Confirmation email failed:", err.message);
        return Registration.updateOne({ _id: reg._id }, { emailStatus: "failed" });
      })
      .catch(() => {});

    res.status(201).json({
      registrationId: reg.registrationId,
      eventName: event.name,
      ticketName: ticket.name,
      email: reg.email,
    });
  } catch (err) {
    // give the seat back if saving failed
    await Event.updateOne(
      { _id: event._id, "tickets._id": ticket._id },
      { $inc: { "tickets.$.registeredCount": -1, totalRegistered: -1 } }
    );
    if (err.code === 11000)
      return res.status(409).json({ message: "This email is already registered for the event" });
    throw err;
  }
}