import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

function StatCard({ label, value }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border p-5">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-3xl font-bold mt-1">{value}</p>
    </div>
  );
}

function EventList({ title, events, emptyText }) {
  return (
    <section className="bg-white rounded-xl shadow-sm border p-5">
      <h2 className="font-semibold mb-3">{title}</h2>
      {events.length === 0 ? (
        <p className="text-sm text-gray-500">{emptyText}</p>
      ) : (
        <ul className="divide-y">
          {events.map((e) => (
            <li key={e._id}>
              <Link to={`/events/${e._id}`} className="flex justify-between items-center py-3 hover:bg-gray-50 px-1 rounded">
                <div>
                  <p className="font-medium">{e.name}</p>
                  <p className="text-xs text-gray-500">
                    {e.date ? new Date(e.date).toLocaleDateString() : "No date set"} · {e.totalRegistered} registered
                  </p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  e.status === "published" ? "bg-green-100 text-green-700"
                  : e.status === "closed" ? "bg-red-100 text-red-700"
                  : "bg-gray-100 text-gray-600"}`}>
                  {e.status}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Dashboard() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/events")
      .then((res) => setEvents(res.data))
      .catch(() => setError("Could not load events"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-center py-10">Loading...</p>;
  if (error) return <p className="bg-red-50 text-red-600 p-3 rounded">{error}</p>;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isPast = (e) => e.date && new Date(e.date) < today;

  const upcoming = events.filter((e) => !isPast(e));
  const past = events.filter(isPast);
  const active = events.filter((e) => e.status === "published").length;
  const totalRegs = events.reduce((sum, e) => sum + (e.totalRegistered || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Link to="/events/new" className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700">
          + Create Event
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total events" value={events.length} />
        <StatCard label="Active (published) events" value={active} />
        <StatCard label="Total registrations" value={totalRegs} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <EventList title="Upcoming events" events={upcoming} emptyText="No upcoming events. Create your first one!" />
        <EventList title="Past events" events={past} emptyText="No past events yet." />
      </div>

      <section className="bg-white rounded-xl shadow-sm border p-5">
        <h2 className="font-semibold mb-2">Recent registrations</h2>
        <p className="text-sm text-gray-500">Registrations will appear here once participants sign up.</p>
      </section>
    </div>
  );
}