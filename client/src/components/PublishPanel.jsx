import { useState } from "react";
import api from "../api/axios";

const BADGE = {
  draft: "bg-gray-100 text-gray-700",
  published: "bg-green-100 text-green-700",
  closed: "bg-red-100 text-red-700",
    cancelled: "bg-amber-100 text-amber-700",
};

export default function PublishPanel({ event, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const url = `${window.location.origin}/event/${event.slug}`;

  const change = async (status) => {
    setError("");
    setBusy(true);
    try {
      const res = await api.put(`/events/${event._id}/status`, { status });
      onChanged(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update status");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const btn = "border px-3 py-2 rounded text-sm hover:bg-gray-50 disabled:opacity-50";

    if (event.status === "cancelled")
    return (
      <section className="bg-white rounded-xl shadow-sm border p-6 space-y-2">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold">Publishing</h2>
          <span className={`text-xs px-2 py-1 rounded-full ${BADGE.cancelled}`}>cancelled</span>
        </div>
        <p className="text-sm text-gray-600">
          This event is cancelled. Its public page shows a cancelled notice and registration is blocked.
        </p>
      </section>
    );

  return (
    <section className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
      <div className="flex items-center gap-3">
        <h2 className="text-lg font-semibold">Publishing</h2>
        <span className={`text-xs px-2 py-1 rounded-full ${BADGE[event.status]}`}>{event.status}</span>
      </div>

      {error && <p className="bg-red-50 text-red-600 text-sm p-2 rounded">{error}</p>}

      {event.status === "draft" ? (
        <p className="text-sm text-gray-500">
          Save your tickets and form first, then publish to get a public link.
        </p>
      ) : (
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          <input readOnly value={url} className="flex-1 border rounded p-2 text-sm bg-gray-50" />
          <button type="button" onClick={copy} className={btn}>{copied ? "Copied!" : "Copy link"}</button>
          <a href={url} target="_blank" rel="noreferrer" className={btn}>Open page</a>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {event.status === "draft" && (
          <button disabled={busy} onClick={() => change("published")}
            className="bg-indigo-600 text-white px-4 py-2 rounded text-sm hover:bg-indigo-700 disabled:opacity-60">
            Publish
          </button>
        )}
        {event.status === "published" && (
          <>
            <button disabled={busy} onClick={() => change("closed")} className={btn}>Close registrations</button>
            <button disabled={busy} onClick={() => change("draft")} className={btn}>Unpublish</button>
          </>
        )}
        {event.status === "closed" && (
          <>
            <button disabled={busy} onClick={() => change("published")} className={btn}>Reopen registrations</button>
            <button disabled={busy} onClick={() => change("draft")} className={btn}>Unpublish</button>
          </>
        )}
      </div>
    </section>
  );
}