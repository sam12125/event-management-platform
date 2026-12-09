import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

const steps = ["Basic details", "Location & contact", "Images"];
const stepFields = [
  ["name", "category", "description", "date", "startTime", "endTime"],
  ["mode", "venue", "organizer", "contact"],
  [],
];

export default function CreateEvent() {
  const { register, handleSubmit, trigger, watch, formState: { errors } } = useForm({
    defaultValues: { mode: "offline" },
  });
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const last = steps.length - 1;

  const next = async () => {
    if (await trigger(stepFields[step])) setStep(step + 1);
  };

  const onSubmit = async (data) => {
    if (step < last) return next(); // Enter key on earlier steps just goes forward
    setError("");
    setSubmitting(true);
    try {
      const { banner, logo, ...fields } = data;
      const body = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== ""));
      const { data: event } = await api.post("/events", body);

      const hasFile = banner?.length || logo?.length;
      if (hasFile) {
        const fd = new FormData();
        if (banner?.length) fd.append("banner", banner[0]);
        if (logo?.length) fd.append("logo", logo[0]);
        await api.post(`/events/${event._id}/media`, fd);
      }
      navigate(`/events/${event._id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create event");
    } finally {
      setSubmitting(false);
    }
  };

  const input = "w-full border rounded p-2";
  const label = "block text-sm font-medium mb-1";
  const err = (n) => errors[n] && <p className="text-red-500 text-sm mt-1">{errors[n].message}</p>;

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm border p-6">
      <h1 className="text-2xl font-bold mb-4">Create Event</h1>

      {/* Step indicator */}
      <ol className="flex gap-2 mb-6">
        {steps.map((s, i) => (
          <li key={s} className={`flex-1 text-center text-xs sm:text-sm py-2 rounded ${
            i === step ? "bg-indigo-600 text-white" : i < step ? "bg-indigo-100 text-indigo-700" : "bg-gray-100 text-gray-500"}`}>
            {i + 1}. {s}
          </li>
        ))}
      </ol>

      {error && <p className="bg-red-50 text-red-600 text-sm p-2 rounded mb-4">{error}</p>}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {step === 0 && (
          <>
            <div>
              <label className={label}>Event name *</label>
              <input className={input} {...register("name", { required: "Name is required", minLength: { value: 3, message: "At least 3 characters" } })} />
              {err("name")}
            </div>
            <div>
              <label className={label}>Category</label>
              <select className={input} {...register("category")}>
                <option value="">Select category</option>
                {["Technology", "Business", "Education", "Music", "Sports", "Workshop", "Other"].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>Description</label>
              <textarea rows={4} className={input} {...register("description")} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={label}>Date *</label>
                <input type="date" className={input} {...register("date", { required: "Date is required" })} />
                {err("date")}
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
          </>
        )}

        {step === 1 && (
          <>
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
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <label className={label}>Event banner (PNG/JPG/WebP, max 2 MB)</label>
              <input type="file" accept="image/*" className={input} {...register("banner")} />
            </div>
            <div>
              <label className={label}>Event logo</label>
              <input type="file" accept="image/*" className={input} {...register("logo")} />
            </div>
            <p className="text-sm text-gray-500">Images are optional. You can add or change them later.</p>
          </>
        )}

      <div className="flex justify-between pt-2">
  <button
    type="button"
    onClick={() => setStep(step - 1)}
    disabled={step === 0}
    className="border px-4 py-2 rounded disabled:opacity-40"
  >
    Back
  </button>

  {step < last ? (
    <button
      key="next"
      type="button"
      onClick={next}
      className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700"
    >
      Next
    </button>
  ) : (
    <button
      key="submit"
      type="submit"
      disabled={submitting}
      className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 disabled:opacity-60"
    >
      {submitting ? "Creating..." : "Create event"}
    </button>
  )}
</div>
      </form>
    </div>
  );
}