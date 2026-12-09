import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";

function Stat({ label, value }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border p-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
    </div>
  );
}

export default function Participants() {
  const { id } = useParams();
  const [stats, setStats] = useState(null);
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ ticket: "", from: "", to: "" });
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);

  // debounce the search box
  useEffect(() => {
    const t = setTimeout(() => { setDebounced(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const params = { search: debounced, ...filters };

  useEffect(() => {
    api.get(`/events/${id}/stats`)
      .then((res) => setStats(res.data))
      .catch((err) => setError(err.response?.data?.message || "Could not load event"));
  }, [id]);

  useEffect(() => {
    setLoading(true);
    api.get(`/events/${id}/registrations`, { params: { ...params, page } })
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || "Could not load participants"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, debounced, filters, page]);

  const setFilter = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1); };
  const hasFilters = debounced || filters.ticket || filters.from || filters.to;
  const clear = () => { setSearch(""); setDebounced(""); setFilters({ ticket: "", from: "", to: "" }); setPage(1); };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.get(`/events/${id}/registrations/export`, { params, responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${stats?.slug || "event"}-participants.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Could not export CSV");
    } finally {
      setExporting(false);
    }
  };

  if (error) return <p className="bg-red-50 text-red-600 p-3 rounded">{error}</p>;
  if (!stats) return <p className="text-center py-10">Loading...</p>;

  const input = "border rounded p-2 text-sm";

  return (
    <div className="space-y-5">
      <Link to={`/events/${id}`} className="text-sm text-indigo-600">← Back to event</Link>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{stats.name} · Participants</h1>
        <button onClick={exportCsv} disabled={exporting || data.total === 0}
          className="bg-indigo-600 text-white px-4 py-2 rounded text-sm hover:bg-indigo-700 disabled:opacity-50">
          {exporting ? "Exporting..." : "Export CSV"}
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Total registrations" value={stats.total} />
        <Stat label="Seats remaining" value={stats.seatsRemaining} />
        <Stat label="Event limit" value={stats.maxRegistrations ?? "No limit"} />
        <Stat label="Status" value={stats.status.charAt(0).toUpperCase() + stats.status.slice(1)} />
      </div>

      <section className="bg-white rounded-xl shadow-sm border p-5">
        <h2 className="font-semibold mb-3">Registrations per ticket category</h2>
        <div className="space-y-3">
          {stats.tickets.map((t) => (
            <div key={t._id}>
              <div className="flex justify-between text-sm">
                <span className="font-medium">{t.name}</span>
                <span className="text-gray-500">{t.registered} / {t.quantity} · {t.remaining} left</span>
              </div>
              <div className="h-2 bg-gray-100 rounded mt-1">
                <div className="h-2 bg-indigo-600 rounded"
                  style={{ width: `${Math.min(100, (t.registered / t.quantity) * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-xl shadow-sm border p-5 space-y-4">
        <div className="flex flex-col lg:flex-row gap-2">
          <input placeholder="Search name, email or phone" value={search}
            onChange={(e) => setSearch(e.target.value)} className={`${input} flex-1`} />
          <select value={filters.ticket} onChange={(e) => setFilter("ticket", e.target.value)} className={input}>
            <option value="">All tickets</option>
            {stats.tickets.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
          </select>
          <input type="date" value={filters.from} onChange={(e) => setFilter("from", e.target.value)}
            className={input} title="From date" />
          <input type="date" value={filters.to} onChange={(e) => setFilter("to", e.target.value)}
            className={input} title="To date" />
          {hasFilters && <button onClick={clear} className="border rounded px-3 text-sm">Clear</button>}
        </div>

        {loading ? (
          <p className="text-center py-8 text-gray-500">Loading...</p>
        ) : data.items.length === 0 ? (
          <p className="text-center py-8 text-gray-500">
            {hasFilters ? "No participants match your filters." : "No registrations yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="py-2 pr-4">Participant</th>
                  <th className="py-2 pr-4">Phone</th>
                  <th className="py-2 pr-4">Ticket</th>
                  <th className="py-2 pr-4">ID</th>
                  <th className="py-2 pr-4">Registered</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((r) => (
                  <>
                    <tr key={r._id} className="border-b">
                      <td className="py-2 pr-4">
                        <p className="font-medium">{r.name || "-"}</p>
                        <p className="text-xs text-gray-500">{r.email}</p>
                      </td>
                      <td className="py-2 pr-4">{r.phone || "-"}</td>
                      <td className="py-2 pr-4">{r.ticketName}</td>
                      <td className="py-2 pr-4 font-mono text-xs">{r.registrationId}</td>
                      <td className="py-2 pr-4 whitespace-nowrap">{new Date(r.createdAt).toLocaleString()}</td>
                      <td className="py-2">
                        <button onClick={() => setExpanded(expanded === r._id ? null : r._id)}
                          className="text-indigo-600 text-xs">
                          {expanded === r._id ? "Hide" : "Details"}
                        </button>
                      </td>
                    </tr>
                    {expanded === r._id && (
                      <tr key={`${r._id}-d`} className="bg-gray-50 border-b">
                        <td colSpan={6} className="p-4">
                          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                            {r.answers.map((a) => (
                              <div key={a.fieldId}>
                                <dt className="text-xs text-gray-500">{a.label}</dt>
                                <dd>{Array.isArray(a.value) ? a.value.join(", ") : String(a.value)}</dd>
                              </div>
                            ))}
                          </dl>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">{data.total} participant{data.total === 1 ? "" : "s"}</span>
          <div className="flex items-center gap-2">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)}
              className="border px-3 py-1 rounded disabled:opacity-40">Prev</button>
            <span>Page {data.page} of {data.pages}</span>
            <button disabled={page >= data.pages} onClick={() => setPage(page + 1)}
              className="border px-3 py-1 rounded disabled:opacity-40">Next</button>
          </div>
        </div>
      </section>
    </div>
  );
}