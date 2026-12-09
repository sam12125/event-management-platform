import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import FormPreview from "../components/FormPreview";

const STATE_TEXT = {
  closed: "Registrations are closed for this event.",
  not_started: "Registration has not opened yet.",
  ended: "The registration period has ended.",
  full: "This event is full.",
    cancelled: "This event has been cancelled.",
};

export default function PublicEvent() {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState("");
  const [ticketId, setTicketId] = useState("");
  const [ticketError, setTicketError] = useState("");
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    api.get(`/public/events/${slug}`)
      .then((res) => {
        setEvent(res.data);
        const open = res.data.tickets.filter((t) => t.remaining > 0);
        if (open.length === 1) setTicketId(open[0]._id);
      })
      .catch(() => setError("This event does not exist or is not published."));
  }, [slug]);

  if (error)
    return <div className="min-h-screen flex items-center justify-center p-6 text-gray-600">{error}</div>;
  if (!event)
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  const color = event.theme?.primaryColor || "#4f46e5";
  const meta = [
    event.date && new Date(event.date).toLocaleDateString(),
    event.startTime && `${event.startTime}${event.endTime ? " - " + event.endTime : ""}`,
    event.venue,
    event.mode,
  ].filter(Boolean).join(" · ");

  const submit = async (values) => {
    setTicketError("");
    setServerError("");
    if (!ticketId) {
      setTicketError("Please choose a ticket category");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post(`/public/events/${slug}/register`, { ticketId, answers: values });
      setDone(data);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setServerError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (done)
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow p-8 text-center space-y-3">
          <div className="text-4xl" style={{ color }}>✓</div>
          <h1 className="text-2xl font-bold">You're registered!</h1>
          <p className="text-gray-600">{done.eventName} · {done.ticketName}</p>
          <p className="text-sm text-gray-500">Your registration ID</p>
          <p className="text-2xl font-mono font-bold tracking-wider">{done.registrationId}</p>
          <p className="text-sm text-gray-500">Keep this ID. Registered email: {done.email}</p>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-50">
      {event.banner && <img src={event.banner} alt="" className="w-full max-h-72 object-cover" />}
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        <header className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center gap-3">
            {event.logo && <img src={event.logo} alt="" className="h-14 w-14 rounded object-cover" />}
            <div>
              <h1 className="text-3xl font-bold" style={{ color }}>{event.name}</h1>
              {event.category && <p className="text-sm text-gray-500">{event.category}</p>}
            </div>
          </div>
          {meta && <p className="mt-3 text-sm text-gray-600">{meta}</p>}
          {event.description && <p className="mt-4 whitespace-pre-line text-gray-700">{event.description}</p>}
          {(event.organizer || event.contact) && (
            <p className="mt-4 text-sm text-gray-500">
              {event.organizer && <>Organized by {event.organizer}. </>}
              {event.contact && <>Contact: {event.contact}</>}
            </p>
          )}
        </header>

        {event.registrationState !== "open" ? (
          <p className="bg-amber-50 text-amber-800 border border-amber-200 rounded-xl p-4">
            {STATE_TEXT[event.registrationState]}
          </p>
        ) : (
          <>
            <section className="bg-white rounded-xl shadow-sm border p-6 space-y-3">
              <h2 className="text-lg font-semibold">Choose your ticket</h2>
              {event.seatsLeft !== null && (
                <p className="text-sm text-gray-500">{event.seatsLeft} seats left for the whole event</p>
              )}
              {ticketError && <p className="text-red-500 text-sm">{ticketError}</p>}
              <div className="space-y-2">
                {event.tickets.map((t) => (
                  <label key={t._id}
                    className={`flex items-center justify-between border rounded-lg p-3 cursor-pointer ${
                      t.remaining === 0 ? "opacity-50 cursor-not-allowed" : ""} ${ticketId === t._id ? "border-2" : ""}`}
                    style={ticketId === t._id ? { borderColor: color } : {}}>
                    <span className="flex items-center gap-2">
                      <input type="radio" name="ticket" disabled={t.remaining === 0}
                        checked={ticketId === t._id} onChange={() => setTicketId(t._id)} />
                      <span className="font-medium">{t.name}</span>
                    </span>
                    <span className="text-sm text-gray-500">
                      {t.remaining === 0 ? "Sold out" : `${t.remaining} left`}
                    </span>
                  </label>
                ))}
              </div>
            </section>

            <FormPreview
              fields={event.formFields}
              title="Your details"
              note=""
              submitLabel="Register"
              submitting={submitting}
              serverError={serverError}
              color={color}
              onSubmit={submit}
            />
          </>
        )}
      </div>
    </div>
  );
}