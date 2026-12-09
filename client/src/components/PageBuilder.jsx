import { useState } from "react";
import api from "../api/axios";
import LandingPage from "./LandingPage";
import { SECTION_DEFS, FONTS, ITEM_FIELDS } from "../lib/sections";

const uid = () => Math.random().toString(36).slice(2, 10);

const toState = (s) => ({
  key: s._id || uid(),
  _id: s._id,
  type: s.type,
  title: s.title || "",
  enabled: s.enabled !== false,
  content: { ...SECTION_DEFS[s.type].empty(), ...(s.content || {}) },
});

const fresh = (type) => toState({ type });

const input = "w-full border rounded p-2 text-sm";

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-medium mb-1">{label}</label>
      {children}
    </div>
  );
}

function ImageInput({ eventId, value, onChange, onError }) {
  const [busy, setBusy] = useState(false);

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\//.test(file.type) || file.size > 2 * 1024 * 1024)
      return onError("Choose an image under 2 MB");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const { data } = await api.post(`/events/${eventId}/page-image`, fd);
      onChange(data.url);
      onError("");
    } catch (err) {
      onError(err.response?.data?.message || "Image upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {value && <img src={value} alt="" className="h-12 w-12 rounded object-cover border" />}
      <input type="file" accept="image/*" onChange={pick} disabled={busy} className="text-sm" />
      {busy && <span className="text-xs text-gray-500">Uploading...</span>}
      {value && <button type="button" onClick={() => onChange("")} className="text-xs text-red-600">Remove image</button>}
    </div>
  );
}

function ItemsEditor({ type, items, onChange, eventId, onError }) {
  const fields = ITEM_FIELDS[type];
  const setItem = (i, k, v) => onChange(items.map((it, n) => (n === i ? { ...it, [k]: v } : it)));
  const blank = () => Object.fromEntries(fields.map(([k]) => [k, ""]));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const a = [...items];
    [a[i], a[j]] = [a[j], a[i]];
    onChange(a);
  };

  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="border rounded-lg p-3 space-y-2 bg-gray-50">
          {fields.map(([k, label, kind]) => (
            <Field key={k} label={label}>
              {kind === "image" ? (
                <ImageInput eventId={eventId} value={it[k]} onChange={(v) => setItem(i, k, v)} onError={onError} />
              ) : kind === "textarea" ? (
                <textarea rows={2} className={input} value={it[k]} onChange={(e) => setItem(i, k, e.target.value)} />
              ) : (
                <input className={input} value={it[k]} onChange={(e) => setItem(i, k, e.target.value)} />
              )}
            </Field>
          ))}
          <div className="flex gap-2 text-sm">
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="border px-2 py-1 rounded disabled:opacity-40">↑</button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} className="border px-2 py-1 rounded disabled:opacity-40">↓</button>
            <button type="button" onClick={() => onChange(items.filter((_, n) => n !== i))} className="border px-2 py-1 rounded text-red-600">Remove</button>
          </div>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, blank()])} className="text-sm text-indigo-600">+ Add item</button>
    </div>
  );
}

function SectionBodyEditor({ s, setContent, eventId, onError }) {
  const c = s.content;
  if (ITEM_FIELDS[s.type])
    return <ItemsEditor type={s.type} items={c.items} eventId={eventId} onError={onError}
      onChange={(items) => setContent({ items })} />;

  if (s.type === "about")
    return (
      <div className="space-y-3">
        <Field label="About text">
          <textarea rows={5} className={input} value={c.text} onChange={(e) => setContent({ text: e.target.value })} />
        </Field>
        <Field label="Image (optional)">
          <ImageInput eventId={eventId} value={c.image} onChange={(v) => setContent({ image: v })} onError={onError} />
        </Field>
      </div>
    );

  if (s.type === "venue")
    return (
      <div className="space-y-3">
        <Field label="Address">
          <textarea rows={2} className={input} value={c.address} onChange={(e) => setContent({ address: e.target.value })} />
        </Field>
        <Field label="Map link (https://...)">
          <input className={input} value={c.mapLink} onChange={(e) => setContent({ mapLink: e.target.value })} />
        </Field>
        <Field label="Directions / notes">
          <textarea rows={2} className={input} value={c.notes} onChange={(e) => setContent({ notes: e.target.value })} />
        </Field>
      </div>
    );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <Field label="Contact email">
        <input className={input} value={c.email} onChange={(e) => setContent({ email: e.target.value })} />
      </Field>
      <Field label="Phone">
        <input className={input} value={c.phone} onChange={(e) => setContent({ phone: e.target.value })} />
      </Field>
      <Field label="Website (https://...)">
        <input className={input} value={c.website} onChange={(e) => setContent({ website: e.target.value })} />
      </Field>
    </div>
  );
}

export default function PageBuilder({ event, onSaved }) {
  const [sections, setSections] = useState(
    event.sections?.length ? event.sections.map(toState) : ["about", "venue", "contact"].map(fresh)
  );
  const [theme, setTheme] = useState({
    primaryColor: event.theme?.primaryColor || "#4f46e5",
    backgroundColor: event.theme?.backgroundColor || "#f9fafb",
    font: event.theme?.font || "Inter",
  });
  const [page, setPage] = useState({
    heading: event.page?.heading || "",
    tagline: event.page?.tagline || "",
    highlights: (event.page?.highlights || []).join("\n"),
  });
  const [view, setView] = useState("edit");
  const [device, setDevice] = useState("desktop");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const patch = (key, fn) => setSections((l) => l.map((s) => (s.key === key ? fn(s) : s)));
  const move = (i, d) =>
    setSections((l) => {
      const j = i + d;
      if (j < 0 || j >= l.length) return l;
      const a = [...l];
      [a[i], a[j]] = [a[j], a[i]];
      return a;
    });

  const present = new Set(sections.map((s) => s.type));
  const highlights = page.highlights.split("\n").map((h) => h.trim()).filter(Boolean);

  const clean = (c) =>
    c.items ? { items: c.items.filter((it) => Object.values(it).some((v) => String(v).trim())) } : c;

  const save = async () => {
    setError("");
    setSaved(false);
    setSaving(true);
    try {
      const body = {
        sections: sections.map((s) => ({
          ...(s._id ? { _id: s._id } : {}),
          type: s.type,
          title: s.title.trim(),
          enabled: s.enabled,
          content: clean(s.content),
        })),
        theme,
        page: { heading: page.heading.trim(), tagline: page.tagline.trim(), highlights },
      };
      const { data } = await api.put(`/events/${event._id}/page`, body);
      setSections(data.sections.map(toState)); // pick up server ids
      setSaved(true);
      onSaved(data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save the page");
    } finally {
      setSaving(false);
    }
  };

  const previewEvent = {
    ...event,
    theme,
    page: { heading: page.heading, tagline: page.tagline, highlights },
    sections: sections.filter((s) => s.enabled).map((s) => ({ _id: s.key, type: s.type, title: s.title, content: clean(s.content) })),
  };

  const tab = (active) =>
    `px-3 py-1.5 rounded text-sm ${active ? "bg-indigo-600 text-white" : "border hover:bg-gray-50"}`;

  return (
    <section className="bg-white rounded-xl shadow-sm border p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Landing page builder</h2>
        <div className="flex gap-2">
          <button type="button" className={tab(view === "edit")} onClick={() => setView("edit")}>Edit</button>
          <button type="button" className={tab(view === "preview")} onClick={() => setView("preview")}>Preview</button>
        </div>
      </div>

      {error && <p className="bg-red-50 text-red-600 text-sm p-2 rounded">{error}</p>}
      {saved && <p className="bg-green-50 text-green-700 text-sm p-2 rounded">Page saved.</p>}

      {view === "preview" ? (
        <div className="space-y-3">
          <div className="flex gap-2">
            <button type="button" className={tab(device === "desktop")} onClick={() => setDevice("desktop")}>Desktop</button>
            <button type="button" className={tab(device === "mobile")} onClick={() => setDevice("mobile")}>Mobile</button>
            <span className="text-xs text-gray-500 self-center">Shows your unsaved changes.</span>
          </div>
          <div className={`border rounded-xl overflow-hidden mx-auto ${device === "mobile" ? "max-w-[390px]" : ""}`}>
            <LandingPage event={previewEvent}>
              <div className="bg-white rounded-xl border border-dashed p-6 text-center text-sm text-gray-500">
                Ticket selection and the registration form appear here on the published page.
              </div>
            </LandingPage>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="space-y-3">
            <h3 className="font-medium">Heading and highlights</h3>
            <Field label="Page heading (leave empty to use the event name)">
              <input className={input} value={page.heading} onChange={(e) => setPage({ ...page, heading: e.target.value })} />
            </Field>
            <Field label="Tagline">
              <input className={input} value={page.tagline} onChange={(e) => setPage({ ...page, tagline: e.target.value })} />
            </Field>
            <Field label="Highlights (one per line)">
              <textarea rows={3} className={input} value={page.highlights}
                onChange={(e) => setPage({ ...page, highlights: e.target.value })} />
            </Field>
            <p className="text-xs text-gray-500">The banner, logo and description come from the event details above.</p>
          </div>

          <div className="space-y-3">
            <h3 className="font-medium">Appearance</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label="Primary color">
                <input type="color" value={theme.primaryColor} onChange={(e) => setTheme({ ...theme, primaryColor: e.target.value })}
                  className="h-10 w-full border rounded" />
              </Field>
              <Field label="Page background">
                <input type="color" value={theme.backgroundColor} onChange={(e) => setTheme({ ...theme, backgroundColor: e.target.value })}
                  className="h-10 w-full border rounded" />
              </Field>
              <Field label="Font">
                <select className={input} value={theme.font} onChange={(e) => setTheme({ ...theme, font: e.target.value })}>
                  {FONTS.map((f) => <option key={f}>{f}</option>)}
                </select>
              </Field>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-medium">Sections (shown in this order)</h3>
            {sections.length === 0 && <p className="text-sm text-gray-500">No sections yet. Add one below.</p>}

            {sections.map((s, i) => (
              <div key={s.key} className="border rounded-lg p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{SECTION_DEFS[s.type].label}</span>
                  <label className="flex items-center gap-1 text-sm ml-auto">
                    <input type="checkbox" checked={s.enabled} onChange={(e) => patch(s.key, (x) => ({ ...x, enabled: e.target.checked }))} />
                    Show
                  </label>
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="border px-2 py-1 rounded text-sm disabled:opacity-40">↑</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === sections.length - 1} className="border px-2 py-1 rounded text-sm disabled:opacity-40">↓</button>
                  <button type="button" onClick={() => setSections((l) => l.filter((x) => x.key !== s.key))}
                    className="border px-2 py-1 rounded text-sm text-red-600">Remove</button>
                </div>
                <Field label="Section heading (optional)">
                  <input className={input} placeholder={SECTION_DEFS[s.type].label} value={s.title}
                    onChange={(e) => patch(s.key, (x) => ({ ...x, title: e.target.value }))} />
                </Field>
                <SectionBodyEditor s={s} eventId={event._id} onError={setError}
                  setContent={(c) => patch(s.key, (x) => ({ ...x, content: { ...x.content, ...c } }))} />
              </div>
            ))}

            <div>
              <p className="text-sm font-medium mb-2">Add section</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(SECTION_DEFS).map(([type, d]) => (
                  <button key={type} type="button" disabled={present.has(type)}
                    onClick={() => setSections((l) => [...l, fresh(type)])}
                    className="border rounded-full px-3 py-1 text-xs hover:bg-gray-50 disabled:opacity-40">
                    + {d.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <button type="button" onClick={save} disabled={saving}
        className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 disabled:opacity-60">
        {saving ? "Saving..." : "Save page"}
      </button>
    </section>
  );
}