import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import api from "../api/axios";

// ISO string -> value for <input type="datetime-local"> in the user's timezone
const toLocalInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export default function TicketEditor({ event, onSaved }) {
  const {
    register, control, handleSubmit, watch, formState: { errors },
  } = useForm({
    defaultValues: {
      tickets: event.tickets.length
        ? event.tickets.map((t) => ({ _id: t._id, name: t.name, quantity: t.quantity }))
        : [{ _id: "", name: "General", quantity: 100 }],
      registrationStart: toLocalInput(event.registrationStart),
      registrationEnd: toLocalInput(event.registrationEnd),
      maxRegistrations: event.maxRegistrations ?? "",
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "tickets" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const registered = (id) => event.tickets.find((t) => t._id === id)?.registeredCount ?? 0;
  const totalSeats = watch("tickets").reduce((s, t) => s + (Number(t.quantity) || 0), 0);

  const onSubmit = async (data) => {
    setError("");
    setSaved(false);
    setSaving(true);
    try {
      const body = {
        tickets: data.tickets.map((t) => ({
          ...(t._id ? { _id: t._id } : {}),
          name: t.name,
          quantity: Number(t.quantity),
        })),
        registrationStart: data.registrationStart ? new Date(data.registrationStart).toISOString() : "",
        registrationEnd: data.registrationEnd ? new Date(data.registrationEnd).toISOString() : "",
        maxRegistrations: data.maxRegistrations === "" ? "" : Number(data.maxRegistrations),
      };
      const res = await api.put(`/events/${event._id}/tickets`, body);
      setSaved(true);
      onSaved(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save tickets");
    } finally {
      setSaving(false);
    }
  };

  const input = "w-full border rounded p-2";
  const label = "block text-sm font-medium mb-1";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-xl shadow-sm border p-6 space-y-5">
      <h2 className="text-lg font-semibold">Tickets & registration</h2>

      {error && <p className="bg-red-50 text-red-600 text-sm p-2 rounded">{error}</p>}
      {saved && <p className="bg-green-50 text-green-700 text-sm p-2 rounded">Saved.</p>}

      <div className="space-y-3">
        {fields.map((f, i) => {
          const used = registered(f._id);
          return (
            <div key={f.id} className="flex flex-col sm:flex-row gap-2 sm:items-start">
              <input type="hidden" {...register(`tickets.${i}._id`)} />
              <div className="flex-1">
                <input placeholder="Category name (e.g. VIP)" className={input}
                  {...register(`tickets.${i}.name`, { required: "Name is required" })} />
                {errors.tickets?.[i]?.name && (
                  <p className="text-red-500 text-sm">{errors.tickets[i].name.message}</p>
                )}
              </div>
              <div className="sm:w-32">
                <input type="number" placeholder="Seats" className={input}
                  {...register(`tickets.${i}.quantity`, {
                    required: "Required",
                    min: { value: Math.max(1, used), message: used ? `Min ${used}` : "Min 1" },
                  })} />
                {errors.tickets?.[i]?.quantity && (
                  <p className="text-red-500 text-sm">{errors.tickets[i].quantity.message}</p>
                )}
              </div>
              <p className="text-xs text-gray-500 sm:w-24 sm:pt-3">{used} registered</p>
              <button type="button" onClick={() => remove(i)}
                disabled={fields.length === 1 || used > 0}
                title={used > 0 ? "Has registrations" : "Remove"}
                className="border px-3 py-2 rounded text-sm disabled:opacity-40">
                Remove
              </button>
            </div>
          );
        })}
        <button type="button" onClick={() => append({ _id: "", name: "", quantity: 10 })}
          className="text-sm text-indigo-600">
          + Add ticket category
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className={label}>Registration opens</label>
          <input type="datetime-local" className={input} {...register("registrationStart")} />
        </div>
        <div>
          <label className={label}>Registration closes</label>
          <input type="datetime-local" className={input}
            {...register("registrationEnd", {
              validate: (v) => !v || !watch("registrationStart") || v > watch("registrationStart") || "Must be after opening time",
            })} />
          {errors.registrationEnd && <p className="text-red-500 text-sm">{errors.registrationEnd.message}</p>}
        </div>
        <div>
          <label className={label}>Max registrations (whole event)</label>
          <input type="number" placeholder="No limit" className={input}
            {...register("maxRegistrations", {
              min: { value: Math.max(1, event.totalRegistered), message: "Too low" },
            })} />
          {errors.maxRegistrations && <p className="text-red-500 text-sm">{errors.maxRegistrations.message}</p>}
        </div>
      </div>

      <p className="text-sm text-gray-500">
        Total seats across categories: <b>{totalSeats}</b>. The event-wide limit applies on top of the category seats.
      </p>

      <button disabled={saving} className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 disabled:opacity-60">
        {saving ? "Saving..." : "Save tickets"}
      </button>
    </form>
  );
}