"use client";
// The parts of an uploaded video, for "Go to a part" on the watch page: a name and the time the part starts.
// "Now" takes the time of the video playing beside it (getTime), so the admin can pause where a part starts.
import Icon from "./Icon";

// "2:51" or "1:02:03" or "171" -> seconds; null when it is not a time
export function toSeconds(text) {
  const t = String(text || "").trim();
  if (!/^\d+(:\d{1,2}){0,2}$/.test(t)) return null;
  return t.split(":").reduce((sum, n) => sum * 60 + Number(n), 0);
}
export function toClock(s) {
  if (s == null || isNaN(s)) return "";
  s = Math.floor(s);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

// rows as typed -> the parts to save ([{ name, start }], in time order), or { error }
export function cleanParts(rows, seconds) {
  const parts = [];
  for (const [i, r] of rows.entries()) {
    const name = r.name.trim();
    if (!name && !r.time.trim()) continue;                       // an empty row is left out
    if (!name) return { error: `Part ${i + 1} needs a name.` };
    const start = toSeconds(r.time);
    if (start == null) return { error: `“${name}”: write the start time like 2:51.` };
    if (seconds && start >= seconds) return { error: `“${name}” starts after the end of the video (${toClock(seconds)}).` };
    parts.push({ name: name.slice(0, 80), start });
  }
  parts.sort((a, b) => a.start - b.start);
  return { parts };
}
export const rowsFrom = (parts) => (parts || []).map((p) => ({ name: p.name, time: toClock(p.start) }));

export default function PartsEditor({ rows, onChange, getTime, disabled }) {
  const set = (i, k, v) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  return (
    <div className="parts-edit">
      {rows.length === 0 && <p className="rowi-meta">No parts yet. Add one for each topic of the video, with the time it starts.</p>}
      {rows.map((r, i) => (
        <div className="part-row" key={i}>
          <input value={r.name} onChange={(e) => set(i, "name", e.target.value)} placeholder={`Part ${i + 1}, e.g. Day and night`}
                 aria-label={`Name of part ${i + 1}`} disabled={disabled} />
          <input className="part-time" value={r.time} onChange={(e) => set(i, "time", e.target.value)} placeholder="2:51"
                 aria-label={`Start of part ${i + 1}`} inputMode="numeric" disabled={disabled} />
          {getTime && (
            <button type="button" className="ghost small" title="The time of the video now" disabled={disabled}
                    onClick={() => set(i, "time", toClock(getTime()))}><Icon name="clock" /> Now</button>
          )}
          <button type="button" className="ghost small round" aria-label={`Remove part ${i + 1}`} disabled={disabled}
                  onClick={() => onChange(rows.filter((_, j) => j !== i))}><Icon name="x" /></button>
        </div>
      ))}
      <button type="button" className="ghost small" disabled={disabled}
              onClick={() => onChange([...rows, { name: "", time: getTime ? toClock(getTime()) : "" }])}>+ Add a part</button>
    </div>
  );
}
