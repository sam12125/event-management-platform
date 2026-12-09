import mongoose from "mongoose";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ownership check: returns null if the event is missing or belongs to another org
async function findOwnEvent(req) {
  if (!mongoose.isValidObjectId(req.params.id)) return null;
  return Event.findOne({ _id: req.params.id, orgId: req.org._id });
}

function buildFilter(event, q) {
  const filter = { eventId: event._id };

  const search = String(q.search || "").trim().slice(0, 100);
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }

  const ticket = String(q.ticket || "");
  if (ticket && mongoose.isValidObjectId(ticket)) filter.ticketId = ticket;

  const range = {};
  if (q.from) {
    const d = new Date(`${String(q.from)}T00:00:00`);
    if (!isNaN(d)) range.$gte = d;
  }
  if (q.to) {
    const d = new Date(`${String(q.to)}T23:59:59.999`);
    if (!isNaN(d)) range.$lte = d;
  }
  if (Object.keys(range).length) filter.createdAt = range;

  return filter;
}

// Latest registrations across ALL events of the logged-in org only
export async function recentRegistrations(req, res) {
  const events = await Event.find({ orgId: req.org._id }).select("name").lean();
  const names = new Map(events.map((e) => [String(e._id), e.name]));

  const regs = await Registration.find({ eventId: { $in: events.map((e) => e._id) } })
    .sort({ createdAt: -1 })
    .limit(10)
    .select("registrationId name email ticketName eventId createdAt")
    .lean();

  res.json(regs.map((r) => ({ ...r, eventName: names.get(String(r.eventId)) })));
}

// Per-event stats
export async function eventStats(req, res) {
  const event = await findOwnEvent(req);
  if (!event) return res.status(404).json({ message: "Event not found" });

  const tickets = event.tickets.map((t) => ({
    _id: t._id,
    name: t.name,
    quantity: t.quantity,
    registered: t.registeredCount,
    remaining: Math.max(0, t.quantity - t.registeredCount),
  }));

  let seatsRemaining = tickets.reduce((s, t) => s + t.remaining, 0);
  if (event.maxRegistrations)
    seatsRemaining = Math.max(0, Math.min(seatsRemaining, event.maxRegistrations - event.totalRegistered));

  res.json({
    name: event.name,
    slug: event.slug,
    status: event.status,
    total: event.totalRegistered,
    maxRegistrations: event.maxRegistrations ?? null,
    seatsRemaining,
    tickets,
  });
}

// Participants: search, filter, paginate
export async function listParticipants(req, res) {
  const event = await findOwnEvent(req);
  if (!event) return res.status(404).json({ message: "Event not found" });

  const filter = buildFilter(event, req.query);
  const limit = 20;
  const page = Math.max(1, parseInt(req.query.page) || 1);

  const [items, total] = await Promise.all([
    Registration.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Registration.countDocuments(filter),
  ]);

  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}

// CSV cell: quotes escaped, and formula characters neutralised (CSV injection)
const cell = (v) => {
  let s = Array.isArray(v) ? v.join("; ") : v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s) && isNaN(Number(s))) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};

// CSV export (uses the same filters as the table)
export async function exportParticipants(req, res) {
  const event = await findOwnEvent(req);
  if (!event) return res.status(404).json({ message: "Event not found" });

  const regs = await Registration.find(buildFilter(event, req.query))
    .sort({ createdAt: -1 })
    .lean();

  // columns = current form fields, plus fields that were deleted after people registered
  const columns = event.formFields.map((f) => ({ id: String(f._id), label: f.label }));
  const known = new Set(columns.map((c) => c.id));
  for (const r of regs)
    for (const a of r.answers)
      if (!known.has(a.fieldId)) {
        known.add(a.fieldId);
        columns.push({ id: a.fieldId, label: a.label });
      }

  const header = ["Registration ID", "Ticket", "Registered at", ...columns.map((c) => c.label)];
  const rows = regs.map((r) => {
    const byField = new Map(r.answers.map((a) => [a.fieldId, a.value]));
    return [
      r.registrationId,
      r.ticketName,
      new Date(r.createdAt).toISOString(),
      ...columns.map((c) => byField.get(c.id) ?? ""),
    ];
  });

  const csv = [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${event.slug}-participants.csv"`);
  res.send("\uFEFF" + csv); // BOM so Excel reads UTF-8 correctly
}