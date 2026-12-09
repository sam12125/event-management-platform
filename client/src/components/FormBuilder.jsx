import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import api from "../api/axios";

const TYPES = [
  ["text", "Short text"], ["textarea", "Long text"], ["email", "Email"], ["phone", "Phone"],
  ["number", "Number"], ["dropdown", "Dropdown"], ["radio", "Radio"], ["checkbox", "Checkbox"], ["date", "Date"],
];
const OPTION_TYPES = ["dropdown", "radio", "checkbox"];

const PRESETS = [
  { label: "Full name", type: "text", required: true },
  { label: "Email", type: "email", required: true, key: "email" },
  { label: "Phone", type: "phone", required: true, key: "phone" },
  { label: "College / University", type: "text" },
  { label: "Course / Branch", type: "text" },
  { label: "Year of study", type: "number", key: "year" },
  { label: "Company", type: "text" },
  { label: "Designation", type: "text" },
  { label: "Age", type: "number" },
  { label: "Gender", type: "radio", options: ["Male", "Female", "Other"] },
  { label: "Address", type: "textarea" },
];

// Rows saved earlier without a key are matched by label so they lock too
const KEY_BY_LABEL = { email: "email", phone: "phone", "year of study": "year" };

const HINTS = {
  email: "Email only. Always required.",
  phone: "Numbers only, exactly 10 digits.",
  year: "Numbers only, whole number from 1 to 10.",
};

const toRow = (f) => ({
  _id: f._id || "",
  key: f.key || KEY_BY_LABEL[(f.label || "").trim().toLowerCase()] || "",
  label: f.label,
  type: f.type,
  required: !!f.required,
  optionsText: (f.options || []).join("\n"),
});

export default function FormBuilder({ event, onSaved }) {
  const { register, control, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: {
      fields: (event.formFields.length ? event.formFields : PRESETS.slice(0, 3)).map(toRow),
    },
  });
  const { fields, append, remove, move } = useFieldArray({ control, name: "fields" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const current = watch("fields");
  const hasLabel = (l) => current.some((f) => f.label.trim().toLowerCase() === l.toLowerCase());

  const onSubmit = async (data) => {
    setError("");
    setSaved(false);
    setSaving(true);
    try {
      const body = {
        fields: data.fields.map((f) => ({
          ...(f._id ? { _id: f._id } : {}),
          ...(f.key ? { key: f.key } : {}),
          label: f.label.trim(),
          type: f.type,
          required: !!f.required,
          options: OPTION_TYPES.includes(f.type)
            ? f.optionsText.split("\n").map((o) => o.trim()).filter(Boolean)
            : [],
        })),
      };
      const res = await api.put(`/events/${event._id}/form`, body);
      setSaved(true);
      onSaved(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save form");
    } finally {
      setSaving(false);
    }
  };

  const input = "w-full border rounded p-2";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-xl shadow-sm border p-6 space-y-5">
      <h2 className="text-lg font-semibold">Registration form</h2>

      {error && <p className="bg-red-50 text-red-600 text-sm p-2 rounded">{error}</p>}
      {saved && <p className="bg-green-50 text-green-700 text-sm p-2 rounded">Saved.</p>}

      <div>
        <p className="text-sm font-medium mb-2">Quick add</p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.label} type="button" disabled={hasLabel(p.label)}
              onClick={() => append(toRow(p))}
              className="border rounded-full px-3 py-1 text-xs hover:bg-gray-50 disabled:opacity-40">
              + {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {fields.map((f, i) => {
          const type = current[i]?.type;
          const lockKey = current[i]?.key;
          const locked = !!lockKey;
          return (
            <div key={f.id} className="border rounded-lg p-3 space-y-2">
              <input type="hidden" {...register(`fields.${i}._id`)} />
              <input type="hidden" {...register(`fields.${i}.key`)} />

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1">
                  <input
                    placeholder="Field label"
                    readOnly={locked}
                    title={locked ? "This field's label is fixed" : ""}
                    className={`${input} ${locked ? "bg-gray-100 text-gray-500 cursor-not-allowed" : ""}`}
                    {...register(`fields.${i}.label`, { required: "Label is required" })}
                  />
                  {errors.fields?.[i]?.label && (
                    <p className="text-red-500 text-sm">{errors.fields[i].label.message}</p>
                  )}
                </div>

                {locked ? (
                  <>
                    <input type="hidden" {...register(`fields.${i}.type`)} />
                    <span className="border rounded p-2 sm:w-40 bg-gray-100 text-gray-500 text-sm">
                      {TYPES.find(([v]) => v === type)?.[1]} 🔒
                    </span>
                  </>
                ) : (
                  <select className="border rounded p-2 sm:w-40" {...register(`fields.${i}.type`)}>
                    {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                )}

                <label className="flex items-center gap-1 text-sm">
                  <input type="checkbox" disabled={lockKey === "email"}
                    {...register(`fields.${i}.required`)} /> Required
                </label>
              </div>

              {locked && <p className="text-xs text-gray-500">{HINTS[lockKey]}</p>}

              {OPTION_TYPES.includes(type) && (
                <div>
                  <textarea rows={3} placeholder={"One option per line\nOption 1\nOption 2"} className={input}
                    {...register(`fields.${i}.optionsText`, {
                      validate: (v) => v.split("\n").some((o) => o.trim()) || "Add at least one option",
                    })} />
                  {errors.fields?.[i]?.optionsText && (
                    <p className="text-red-500 text-sm">{errors.fields[i].optionsText.message}</p>
                  )}
                </div>
              )}

              <div className="flex gap-2 text-sm">
                <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0}
                  className="border px-2 py-1 rounded disabled:opacity-40">↑</button>
                <button type="button" onClick={() => move(i, i + 1)} disabled={i === fields.length - 1}
                  className="border px-2 py-1 rounded disabled:opacity-40">↓</button>
                <button type="button" onClick={() => remove(i)} disabled={fields.length === 1}
                  className="border px-2 py-1 rounded text-red-600 disabled:opacity-40">Remove</button>
              </div>
            </div>
          );
        })}
        <button type="button" onClick={() => append(toRow({ label: "", type: "text" }))}
          className="text-sm text-indigo-600">
          + Add custom field
        </button>
      </div>

      <button disabled={saving} className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 disabled:opacity-60">
        {saving ? "Saving..." : "Save form"}
      </button>
    </form>
  );
}