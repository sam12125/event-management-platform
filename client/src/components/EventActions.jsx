import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

const CATEGORIES = ["Technology", "Business", "Education", "Music", "Sports", "Workshop", "Other"];

export default function EventActions({ event, onSaved }) {
  const navigate = useNavigate();
  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: {
      name: event.name || "",
      category: event.category || "",
      description: event.description || "",
      date: event.date ? event.date.slice(0, 10) : "",
      startTime: event.startTime || "",
      endTime: event.endTime || "",
      mode: event.mode || "offline",
      venue: event.venue || "",
      organizer: event.organizer || "",
      contact: event.contact || "",
    },
  });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [confirm, setConfirm] = useState(null); // "cancel" | "delete" | null
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);

  const categories = !event.category || CATEGORIES.includes(event.category)
    ? CATEGORIES
    : [event.category, ...CATEGORIES];

  const onSubmit = async ({ banner, logo, ...fields }) => {
    setError("");
    setSaved(false);
    setSaving(true);
    try {
      let { data } = await api.put(`/events/${event._id}`, fields);
      if (banner?.length || logo?.length) {
        const fd = new FormData();
        if (banner?.length) fd.append("banner", banner[0]);
        if (logo?.length) fd.append("logo", logo[0]);
        ({ data } = await api.post(`/events/${event._id}/media`, fd));
      }
      setFileKey((k) => k + 1); // clears the file inputs
      setSaved(true);
      onSaved(data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save changes");
    } finally {
      setSaving(false);
    }
  };

  const cancelEvent = async () => {
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post(`/events/${event._id}/cancel`);
      setConfirm(null);
      onSaved(data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not cancel event");
    } finally {
      setBusy(false);
    }
  };

  const deleteEvent = async () => {
    setError("");
    setBusy(true);
    try {
      await api.delete(`/events/${event._id}`);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete event");
      setBusy(false);
    }
  };

  const input = "w-full border rounded p-2";
  const label = "block text-sm font-medium mb-1";
  const err = (n) => errors[n] && <p className="text-red-500 text-sm mt-1">{errors[n].message}</p>;

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
        <h2 className="text-lg font-semibold">Edit event details</h2>
        {error && <p className="bg-red-50 text-red-600 text-sm p-2 rounded">{error}</p>}
        {saved && <p className="bg-green-50 text-green-700 text-sm p-2 rounded">Saved.</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={label}>Event name *</label>
            <input className={input}
              {...register("name", { required: "Name is required", minLength: { value: 3, message: "At least 3 characters" } })} />
            {err("name")}
          </div>
          <div>
            <label className={label}>Category</label>
            <select className={input} {...register("category")}>
              <option value="">None</option>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className={label}>Description</label>
          <textarea rows={4} className={input} {...register("description")} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={label}>Date</label>
            <input type="date" className={input} {...register("date")} />
          </div>
          <div>
            <label className={label}>Start time</label>
            <input type="time" className={input} {...register("startTime")} />
          </div>
          <div>
            <label className={label}>End time</label>
            <input type="time" className={input}
              {...register("endTime", {
                validate: (v) => !v || !watch("startTime") || v > watch("startTime") || "Must be after start time",
              })} />
            {err("endTime")}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={label}>Mode</label>
            <select className={input} {...register("mode")}>
              <option value="offline">Offline</option>
              <option value="online">Online</option>
            </select>
          </div>
          <div>
            <label className={label}>{watch("mode") === "online" ? "Meeting link / platform" : "Venue / location"}</label>
            <input className={input} {...register("venue")} />
          </div>
          <div>
            <label className={label}>Organizer name</label>
            <input className={input} {...register("organizer")} />
          </div>
          <div>
            <label className={label}>Contact (email or phone)</label>
            <input className={input} {...register("contact")} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={label}>Replace banner (max 2 MB)</label>
            <input key={`b${fileKey}`} type="file" accept="image/*" className={input} {...register("banner")} />
          </div>
          <div>
            <label className={label}>Replace logo (max 2 MB)</label>
            <input key={`l${fileKey}`} type="file" accept="image/*" className={input} {...register("logo")} />
          </div>
        </div>

        <button disabled={saving} className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 disabled:opacity-60">
          {saving ? "Saving..." : "Save changes"}
        </button>
        <p className="text-xs text-gray-500">The public link stays the same even if you rename the event.</p>
      </form>

      <section className="bg-white rounded-xl border border-red-200 p-6 space-y-4">
        <h2 className="text-lg font-semibold text-red-700">Danger zone</h2>

        {event.status !== "cancelled" && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-sm text-gray-600">
              <b>Cancel event:</b> the public page stays up and says the event is cancelled. Registrations are blocked.
            </p>
            <button type="button" onClick={() => { setConfirm("cancel"); setTyped(""); }}
              className="border border-red-300 text-red-600 px-3 py-2 rounded text-sm hover:bg-red-50">
              Cancel event
            </button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="text-sm text-gray-600">
            <b>Delete event:</b> permanently removes the event, its page and all its registrations.
          </p>
          <button type="button" onClick={() => { setConfirm("delete"); setTyped(""); }}
            className="bg-red-600 text-white px-3 py-2 rounded text-sm hover:bg-red-700">
            Delete event
          </button>
        </div>

        {confirm === "cancel" && (
          <div className="bg-red-50 rounded p-4 space-y-3">
            <p className="text-sm">Cancel <b>{event.name}</b>? This cannot be undone.</p>
            <div className="flex gap-2">
              <button disabled={busy} onClick={cancelEvent}
                className="bg-red-600 text-white px-3 py-2 rounded text-sm disabled:opacity-60">
                {busy ? "Cancelling..." : "Yes, cancel the event"}
              </button>
              <button onClick={() => setConfirm(null)} className="border px-3 py-2 rounded text-sm bg-white">Keep it</button>
            </div>
          </div>
        )}

        {confirm === "delete" && (
          <div className="bg-red-50 rounded p-4 space-y-3">
            <p className="text-sm">Type <b>{event.name}</b> to confirm. All {event.totalRegistered} registration(s) will be deleted.</p>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} className={input} />
            <div className="flex gap-2">
              <button disabled={busy || typed !== event.name} onClick={deleteEvent}
                className="bg-red-600 text-white px-3 py-2 rounded text-sm disabled:opacity-50">
                {busy ? "Deleting..." : "Delete permanently"}
              </button>
              <button onClick={() => setConfirm(null)} className="border px-3 py-2 rounded text-sm bg-white">Keep it</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}