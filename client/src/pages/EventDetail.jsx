import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import PublishPanel from "../components/PublishPanel";
import TicketEditor from "../components/TicketEditor";
import FormBuilder from "../components/FormBuilder";
import PageBuilder from "../components/PageBuilder";
import FormPreview from "../components/FormPreview";
import EventActions from "../components/EventActions";

export default function EventDetail() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get(`/events/${id}`)
      .then((res) => setEvent(res.data))
      .catch((err) => setError(err.response?.data?.message || "Could not load event"));
  }, [id]);

  if (error) return <p className="bg-red-50 text-red-600 p-3 rounded">{error}</p>;
  if (!event) return <p className="text-center py-10">Loading...</p>;

  const meta = [event.date && new Date(event.date).toLocaleDateString(), event.venue, event.mode]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-4">
      <Link to="/dashboard" className="text-sm text-indigo-600">← Back to dashboard</Link>
      {event.banner && <img src={event.banner} alt="Banner" className="w-full max-h-64 object-cover rounded-xl" />}

      <div className="bg-white rounded-xl shadow-sm border p-6">
        <div className="flex flex-wrap items-center gap-3">
          {event.logo && <img src={event.logo} alt="Logo" className="h-12 w-12 rounded object-cover" />}
          <h1 className="text-2xl font-bold">{event.name}</h1>
          <span className="text-xs px-2 py-1 rounded-full bg-gray-100 capitalize">{event.status}</span>
          <Link to={`/events/${event._id}/participants`}
            className="ml-auto bg-indigo-600 text-white px-4 py-2 rounded text-sm hover:bg-indigo-700">
            Participants ({event.totalRegistered})
          </Link>
        </div>
        {event.description && <p className="mt-3 text-gray-600">{event.description}</p>}
        <p className="mt-3 text-sm text-gray-500">{meta}</p>
      </div>

      <PublishPanel event={event} onChanged={setEvent} />
      <TicketEditor key={event.updatedAt} event={event} onSaved={setEvent} />
      <FormBuilder key={`form-${event.updatedAt}`} event={event} onSaved={setEvent} />
      <PageBuilder event={event} onSaved={setEvent} />
      <FormPreview key={`preview-${event.updatedAt}`} fields={event.formFields} />
      <EventActions event={event} onSaved={setEvent} />
    </div>
  );
}