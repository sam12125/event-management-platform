import { useEffect } from "react";
import { SECTION_DEFS } from "../lib/sections";

const safeUrl = (u) => (/^https?:\/\/\S+$/i.test(u || "") ? u : null);
const safeImg = (u) => (/^(\/uploads\/[\w.-]+|https:\/\/\S+)$/.test(u || "") ? u : null);

function hasContent(s) {
  const c = s.content || {};
  if (c.items) return c.items.length > 0;
  return Object.values(c).some((v) => String(v || "").trim());
}

function SectionBody({ s, color }) {
  const c = s.content || {};
  switch (s.type) {
    case "about":
      return (
        <div className="space-y-3">
          {safeImg(c.image) && <img src={c.image} alt="" className="w-full max-h-64 object-cover rounded-lg" />}
          {c.text && <p className="whitespace-pre-line text-gray-700">{c.text}</p>}
        </div>
      );
    case "schedule":
      return (
        <ul className="divide-y">
          {c.items.map((it, i) => (
            <li key={i} className="py-3 flex flex-col @xl:flex-row gap-1 @xl:gap-4">
              <span className="@xl:w-32 shrink-0 font-semibold" style={{ color }}>{it.time}</span>
              <div>
                <p className="font-medium">{it.title}</p>
                {it.description && <p className="text-sm text-gray-600">{it.description}</p>}
              </div>
            </li>
          ))}
        </ul>
      );
    case "speakers":
      return (
        <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4">
          {c.items.map((it, i) => (
            <div key={i} className="flex gap-3">
              {safeImg(it.photo)
                ? <img src={it.photo} alt="" className="h-16 w-16 rounded-full object-cover shrink-0" />
                : <div className="h-16 w-16 rounded-full shrink-0 flex items-center justify-center text-white text-xl"
                    style={{ backgroundColor: color }}>{(it.name || "?")[0]}</div>}
              <div>
                <p className="font-semibold">{it.name}</p>
                {it.role && <p className="text-sm text-gray-500">{it.role}</p>}
                {it.bio && <p className="text-sm text-gray-600 mt-1">{it.bio}</p>}
              </div>
            </div>
          ))}
        </div>
      );
    case "sponsors":
      return (
        <div className="grid grid-cols-2 @xl:grid-cols-3 gap-4">
          {c.items.map((it, i) => {
            const inner = (
              <div className="border rounded-lg p-3 h-24 flex items-center justify-center text-center">
                {safeImg(it.logo)
                  ? <img src={it.logo} alt={it.name} className="max-h-full max-w-full object-contain" />
                  : <span className="font-medium">{it.name}</span>}
              </div>
            );
            return safeUrl(it.website)
              ? <a key={i} href={it.website} target="_blank" rel="noopener noreferrer">{inner}</a>
              : <div key={i}>{inner}</div>;
          })}
        </div>
      );
    case "venue":
      return (
        <div className="space-y-2 text-gray-700">
          {c.address && <p className="whitespace-pre-line">{c.address}</p>}
          {c.notes && <p className="text-sm text-gray-600 whitespace-pre-line">{c.notes}</p>}
          {safeUrl(c.mapLink) && (
            <a href={c.mapLink} target="_blank" rel="noopener noreferrer" className="inline-block text-sm underline" style={{ color }}>
              View on map
            </a>
          )}
        </div>
      );
    case "faq":
      return (
        <div className="divide-y">
          {c.items.map((it, i) => (
            <details key={i} className="py-3">
              <summary className="cursor-pointer font-medium">{it.question}</summary>
              <p className="mt-2 text-sm text-gray-600 whitespace-pre-line">{it.answer}</p>
            </details>
          ))}
        </div>
      );
    case "contact":
      return (
        <ul className="space-y-1 text-gray-700">
          {c.email && <li>Email: <a href={`mailto:${c.email}`} style={{ color }} className="underline">{c.email}</a></li>}
          {c.phone && <li>Phone: <a href={`tel:${c.phone}`} style={{ color }} className="underline">{c.phone}</a></li>}
          {safeUrl(c.website) && (
            <li>Website: <a href={c.website} target="_blank" rel="noopener noreferrer" style={{ color }} className="underline">{c.website}</a></li>
          )}
        </ul>
      );
    default:
      return null;
  }
}

export default function LandingPage({ event, children }) {
  const t = event.theme || {};
  const color = t.primaryColor || "#4f46e5";
  const bg = t.backgroundColor || "#f9fafb";
  const font = t.font || "Inter";

  useEffect(() => {
    let link = document.getElementById("landing-font");
    if (!link) {
      link = document.createElement("link");
      link.id = "landing-font";
      link.rel = "stylesheet";
      document.head.appendChild(link);
    }
    link.href = `https://fonts.googleapis.com/css2?family=${font.replace(/ /g, "+")}:wght@400;600;700&display=swap`;
  }, [font]);

  const meta = [
    event.date && new Date(event.date).toLocaleDateString(undefined, { timeZone: "UTC", dateStyle: "long" }),
    event.startTime && `${event.startTime}${event.endTime ? " - " + event.endTime : ""}`,
    event.venue,
    event.mode,
  ].filter(Boolean).join(" · ");

  const highlights = event.page?.highlights || [];

  return (
    <div className="@container min-h-full" style={{ backgroundColor: bg, fontFamily: `"${font}", sans-serif` }}>
      {safeImg(event.banner) && <img src={event.banner} alt="" className="w-full max-h-72 object-cover" />}
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        <header className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center gap-3">
            {safeImg(event.logo) && <img src={event.logo} alt="" className="h-14 w-14 rounded object-cover" />}
            <div>
              <h1 className="text-2xl @xl:text-3xl font-bold" style={{ color }}>
                {event.page?.heading || event.name}
              </h1>
              {event.category && <p className="text-sm text-gray-500">{event.category}</p>}
            </div>
          </div>
          {event.page?.tagline && <p className="mt-3 text-lg text-gray-700">{event.page.tagline}</p>}
          {meta && <p className="mt-3 text-sm text-gray-600">{meta}</p>}
          {event.description && <p className="mt-4 whitespace-pre-line text-gray-700">{event.description}</p>}
          {highlights.length > 0 && (
            <ul className="mt-4 grid grid-cols-1 @xl:grid-cols-2 gap-2">
              {highlights.map((h, i) => (
                <li key={i} className="flex gap-2 text-sm">
                  <span style={{ color }}>✓</span> {h}
                </li>
              ))}
            </ul>
          )}
          {(event.organizer || event.contact) && (
            <p className="mt-4 text-sm text-gray-500">
              {event.organizer && <>Organized by {event.organizer}. </>}
              {event.contact && <>Contact: {event.contact}</>}
            </p>
          )}
        </header>

        {(event.sections || []).filter(hasContent).map((s, i) => (
          <section key={s._id || i} className="bg-white rounded-xl shadow-sm border p-6">
            <h2 className="text-xl font-semibold mb-3" style={{ color }}>
              {s.title || SECTION_DEFS[s.type]?.label}
            </h2>
            <SectionBody s={s} color={color} />
          </section>
        ))}

        {children}
      </div>
    </div>
  );
}