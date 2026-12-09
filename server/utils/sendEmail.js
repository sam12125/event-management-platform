import nodemailer from "nodemailer";

let transporter;

function getTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) throw new Error("SMTP is not configured in .env");
  transporter ??= nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10000,
    socketTimeout: 15000,
  });
  return transporter;
}

// escape user-supplied text before putting it in HTML
const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export async function sendConfirmation(event, reg) {
  const base = (process.env.CLIENT_URL || "").replace(/\/$/, "");
  const link = `${base}/event/${event.slug}`;

  const when = [
    event.date &&
      new Date(event.date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
    event.startTime && `${event.startTime}${event.endTime ? " - " + event.endTime : ""}`,
  ].filter(Boolean).join(", ");

  const rows = [
    ["Registration ID", reg.registrationId],
    ["Ticket", reg.ticketName],
    when && ["When", when],
    event.venue && [event.mode === "online" ? "Link / platform" : "Venue", event.venue],
  ].filter(Boolean);

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#111">
    <h2 style="margin-bottom:4px">You're registered!</h2>
    <p>Hi ${esc(reg.name || "there")}, your registration for <b>${esc(event.name)}</b> is confirmed.</p>
    <table style="border-collapse:collapse;width:100%;margin:16px 0">
      ${rows.map(([k, v]) => `<tr>
        <td style="padding:8px;border:1px solid #e5e7eb;background:#f9fafb;width:40%">${esc(k)}</td>
        <td style="padding:8px;border:1px solid #e5e7eb"><b>${esc(v)}</b></td></tr>`).join("")}
    </table>
    <p>Keep your registration ID safe. You may need it at the event.</p>
    <p><a href="${esc(link)}">View event page</a></p>
  </div>`;

  const text =
    `You're registered for ${event.name}.\n\n` +
    rows.map(([k, v]) => `${k}: ${v}`).join("\n") +
    `\n\nEvent page: ${link}`;

  await getTransporter().sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: reg.email,
    subject: `Registration confirmed: ${String(event.name).replace(/[\r\n]+/g, " ")}`,
    text,
    html,
  });
}