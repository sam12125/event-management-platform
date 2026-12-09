import { useState } from "react";

const PHONE_RE = /^\d{10}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(f, v) {
  const empty = v === undefined || v === "" || (Array.isArray(v) && v.length === 0);
  if (empty) return f.required ? `${f.label} is required` : "";
  const t = String(v).trim();
  if (f.type === "email" && !EMAIL_RE.test(t)) return "Enter a valid email";
  if (f.type === "phone" && !PHONE_RE.test(t)) return "Phone must be exactly 10 digits";
  if (f.type === "number") {
    if (isNaN(Number(t))) return "Must be a number";
    if (f.key === "year" && (!Number.isInteger(Number(t)) || Number(t) < 1 || Number(t) > 10))
      return "Year must be a whole number from 1 to 10";
  }
  return "";
}

export default function FormPreview({
  fields,
  onSubmit,
  submitting = false,
  serverError = "",
  title = "Form preview",
  note = "(nothing is saved)",
  submitLabel = "Test submit",
  color = "#4f46e5",
}) {
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [ok, setOk] = useState(false);

  const set = (id, v) => setValues((p) => ({ ...p, [id]: v }));
  const input = "w-full border rounded p-2";

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = {};
    fields.forEach((f) => {
      const m = validate(f, values[f._id]);
      if (m) errs[f._id] = m;
    });
    setErrors(errs);
    const valid = Object.keys(errs).length === 0;
    setOk(valid);
    if (valid && onSubmit) onSubmit(values);
  };

  const render = (f) => {
    const v = values[f._id] ?? "";
    switch (f.type) {
      case "email":
        return <input type="email" className={input} value={v} onChange={(e) => set(f._id, e.target.value)} />;
      case "phone":
        return (
          <input type="tel" inputMode="numeric" maxLength={10} className={input} value={v}
            onChange={(e) => set(f._id, e.target.value.replace(/\D/g, ""))} />
        );
      case "number":
        return (
          <input type="number" className={input} value={v}
            min={f.key === "year" ? 1 : undefined} max={f.key === "year" ? 10 : undefined}
            onChange={(e) => set(f._id, e.target.value)} />
        );
      case "textarea":
        return <textarea rows={3} className={input} value={v} onChange={(e) => set(f._id, e.target.value)} />;
      case "date":
        return <input type="date" className={input} value={v} onChange={(e) => set(f._id, e.target.value)} />;
      case "dropdown":
        return (
          <select className={input} value={v} onChange={(e) => set(f._id, e.target.value)}>
            <option value="">Select...</option>
            {f.options.map((o) => <option key={o}>{o}</option>)}
          </select>
        );
      case "radio":
        return (
          <div className="flex flex-wrap gap-4">
            {f.options.map((o) => (
              <label key={o} className="flex items-center gap-1 text-sm">
                <input type="radio" name={f._id} checked={v === o} onChange={() => set(f._id, o)} /> {o}
              </label>
            ))}
          </div>
        );
      case "checkbox": {
        const arr = Array.isArray(values[f._id]) ? values[f._id] : [];
        return (
          <div className="flex flex-wrap gap-4">
            {f.options.map((o) => (
              <label key={o} className="flex items-center gap-1 text-sm">
                <input type="checkbox" checked={arr.includes(o)}
                  onChange={() => set(f._id, arr.includes(o) ? arr.filter((x) => x !== o) : [...arr, o])} /> {o}
              </label>
            ))}
          </div>
        );
      }
      default:
        return <input className={input} value={v} onChange={(e) => set(f._id, e.target.value)} />;
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
      <h2 className="text-lg font-semibold">
        {title} {note && <span className="text-sm font-normal text-gray-500">{note}</span>}
      </h2>
      {fields.length === 0 && <p className="text-sm text-gray-500">Save the form above first.</p>}
      {fields.map((f) => (
        <div key={f._id}>
          <label className="block text-sm font-medium mb-1">
            {f.label} {f.required && <span className="text-red-500">*</span>}
          </label>
          {render(f)}
          {errors[f._id] && <p className="text-red-500 text-sm mt-1">{errors[f._id]}</p>}
        </div>
      ))}
      {serverError && <p className="bg-red-50 text-red-600 text-sm p-2 rounded">{serverError}</p>}
      {fields.length > 0 && (
        <button disabled={submitting} style={{ backgroundColor: color }}
          className="text-white px-4 py-2 rounded hover:opacity-90 disabled:opacity-60">
          {submitting ? "Submitting..." : submitLabel}
        </button>
      )}
      {ok && !onSubmit && <p className="bg-green-50 text-green-700 text-sm p-2 rounded">All values are valid.</p>}
    </form>
  );
}