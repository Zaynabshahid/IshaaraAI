"use client";
// Lesson library: every lesson and upload, with its status, a preview, and a button to put it on the site or hide it.
import { useRef, useState } from "react";
import PartsEditor, { cleanParts, rowsFrom } from "../../../components/PartsEditor";
import Link from "next/link";
import Icon from "../../../components/Icon";
import { useAdmin, size, clock, when, setOnSite, setLessonHidden, setParts } from "../../../components/AdminContext";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "live", label: "On the site" },
  { key: "hidden", label: "Hidden" },
  { key: "wait", label: "Uploaded" },
];

export default function Library() {
  const { data, refresh } = useAdmin();
  const [filter, setFilter] = useState("all");
  const [watch, setWatch] = useState(null);     // a lesson or upload to preview
  const [busy, setBusy] = useState("");          // the lesson or upload being changed
  const [note, setNote] = useState(null);        // { ok, text }
  const [editing, setEditing] = useState(null);  // { upload, rows, error, saving }: the parts of an upload
  const editPlayer = useRef(null);

  async function saveParts() {
    const { parts, error } = cleanParts(editing.rows, editing.upload.seconds);
    if (error) { setEditing((e) => ({ ...e, error })); return; }
    setEditing((e) => ({ ...e, saving: true, error: "" }));
    try {
      await setParts(editing.upload.id, parts);
      await refresh();
      setNote({ ok: true, text: parts.length ? `The parts of “${editing.upload.title}” are saved: learners see them under the video.` : `“${editing.upload.title}” has no parts now.` });
      setEditing(null);
    } catch (e) { setEditing((x) => ({ ...x, saving: false, error: e.message })); }
  }

  // put on the site, or hide: a signed lesson (by its folder) or an uploaded video (by its id)
  async function toggle(kind, item, onSite) {
    setBusy(kind === "upload" ? item.id : item.folder); setNote(null);
    try {
      if (kind === "upload") await setOnSite(item.id, onSite);
      else await setLessonHidden(item.folder, !onSite);
      await refresh();
      setNote({ ok: true, text: onSite ? `“${item.title}” is on the site: learners can watch it now.` : `“${item.title}” is hidden from learners.` });
    } catch (e) { setNote({ ok: false, text: e.message }); }
    finally { setBusy(""); }
  }

  const lessons = data?.lessons || [];
  const uploads = data?.uploads || [];
  const count = {
    all: lessons.length + uploads.length,
    live: lessons.filter((l) => !l.hidden).length + uploads.filter((u) => u.on_site).length,
    hidden: lessons.filter((l) => l.hidden).length + uploads.filter((u) => !u.on_site).length,
    wait: uploads.length,
  };
  const pick = (live) => filter === "all" || (filter === "live" && live) || (filter === "hidden" && !live);
  const showLessons = filter === "wait" ? [] : lessons.filter((l) => pick(!l.hidden));
  const showUploads = filter === "wait" ? uploads : uploads.filter((u) => pick(u.on_site));

  return (
    <section>
      <Link href="/admin" className="crumb"><Icon name="back" /> Dashboard</Link>
      <h1 className="page-title">Lesson library</h1>
      <p className="page-sub">Every lesson and every uploaded video, and where each one is.</p>

      <div className="chips" role="group" aria-label="Show">
        {FILTERS.map((f) => (
          <button key={f.key} type="button" className={filter === f.key ? "on" : ""} aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
            {f.label} <b>{count[f.key]}</b>
          </button>
        ))}
      </div>

      {note && (
        <p className={note.ok ? "notice" : "admin-error"} role="status">
          <Icon name={note.ok ? "check" : "alert"} /> {note.text}
          {note.ok && <button type="button" onClick={() => setNote(null)} aria-label="Close"><Icon name="x" /></button>}
        </p>
      )}

      {!data ? <p className="empty-line">Loading…</p> : (
        <div className="lib">
          {showLessons.map((l) => (
            <article key={l.folder} className={`glass-card lib-card${l.hidden ? " dim" : ""}`}>
              <div className="lib-thumb tone-violet">
                <span className="lib-num">{String(l.number).padStart(2, "0")}</span>
                {l.hidden ? <span className="st hidden"><Icon name="eyeOff" />Hidden</span> : <span className="st live"><Icon name="eye" />On the site</span>}
              </div>
              <h2>{l.title}</h2>
              <p className="rowi-meta">{l.grade} · {l.sentences} signed sentences</p>
              <ul className="lib-facts">
                <li><span>PSL lesson</span><b>{l.versions?.psl ? clock(l.versions.psl.seconds) || "ready" : "not yet"}</b></li>
                <li><span>With the video</span><b>{l.versions?.collage ? clock(l.versions.collage.seconds) || "ready" : "not yet"}</b></li>
              </ul>
              <div className="lib-actions">
                {(l.versions?.psl || l.versions?.collage)?.src
                  ? <button type="button" className="ghost small round" title="Preview" aria-label={`Preview ${l.title}`}
                            onClick={() => setWatch({ title: l.title, src: (l.versions.psl || l.versions.collage).src })}><Icon name="play" /></button>
                  : <span className="ghost small round" title="Not made yet" aria-hidden="true"><Icon name="play" /></span>}
                {l.hidden
                  ? <button type="button" className="solid small" disabled={busy === l.folder} onClick={() => toggle("lesson", l, true)}><Icon name="eye" /> Put on the site</button>
                  : <button type="button" className="ghost small warn" disabled={busy === l.folder} onClick={() => toggle("lesson", l, false)}><Icon name="eyeOff" /> Hide</button>}
              </div>
            </article>
          ))}
          {showUploads.map((u) => (
            <article key={u.id} className={`glass-card lib-card${u.on_site ? "" : " dim"}`}>
              <div className="lib-thumb tone-sky">
                <span className="lib-num"><Icon name="film" /></span>
                {u.on_site ? <span className="st live"><Icon name="eye" />On the site</span> : <span className="st hidden"><Icon name="eyeOff" />Hidden</span>}
              </div>
              <h2>{u.title}</h2>
              <p className="rowi-meta">{[u.grade, u.subject].filter(Boolean).join(" · ")}</p>
              <ul className="lib-facts">
                <li><span>Uploaded</span><b>{when(u.uploaded_at)}</b></li>
                <li><span>File</span><b>{size(u.size)}{u.seconds ? ` · ${clock(u.seconds)}` : ""}</b></li>
                <li><span>Parts</span><b>{u.parts?.length || "none"}</b></li>
              </ul>
              {u.src ? (
                <div className="lib-actions">
                  <button type="button" className="ghost small round" title="Preview" aria-label={`Preview ${u.title}`} onClick={() => setWatch(u)}><Icon name="play" /></button>
                  <button type="button" className="ghost small round" title="Parts" aria-label={`Parts of ${u.title}`}
                          onClick={() => setEditing({ upload: u, rows: rowsFrom(u.parts), error: "", saving: false })}><Icon name="clock" /></button>
                  {u.on_site
                    ? <button type="button" className="ghost small warn" disabled={busy === u.id} onClick={() => toggle("upload", u, false)}><Icon name="eyeOff" /> Hide</button>
                    : <button type="button" className="solid small" disabled={busy === u.id} onClick={() => toggle("upload", u, true)}><Icon name="eye" /> Put on the site</button>}
                </div>
              ) : <span className="rowi-meta">Only MP4 videos can be played and put on the site</span>}
            </article>
          ))}
          {!showLessons.length && !showUploads.length && (
            <div className="glass-card empty">
              <p>Nothing here yet.</p>
              {filter === "wait" && <Link href="/admin/upload" className="cta small">Upload a video</Link>}
            </div>
          )}
        </div>
      )}

      {editing && (
        <div className="modal-back" onClick={() => !editing.saving && setEditing(null)}>
          <div className="modal wide parts-modal" role="dialog" aria-modal="true" aria-labelledby="parts-title" onClick={(e) => e.stopPropagation()}>
            <h2 id="parts-title">Parts of “{editing.upload.title}”</h2>
            <p className="rowi-meta">Play the video, pause where a part starts, and press <b>Now</b>. Learners see these as &ldquo;Go to a part&rdquo;.</p>
            {editing.upload.src && <video ref={editPlayer} src={editing.upload.src} controls playsInline preload="metadata" />}
            <PartsEditor rows={editing.rows} onChange={(rows) => setEditing((e) => ({ ...e, rows }))} disabled={editing.saving}
                         getTime={editing.upload.src ? () => editPlayer.current?.currentTime || 0 : null} />
            {editing.error && <p className="form-error" role="alert"><Icon name="alert" /> {editing.error}</p>}
            <div className="modal-actions">
              <button type="button" className="ghost" onClick={() => setEditing(null)} disabled={editing.saving}>Cancel</button>
              <button type="button" className="solid" onClick={saveParts} disabled={editing.saving}>{editing.saving ? "Saving…" : "Save parts"}</button>
            </div>
          </div>
        </div>
      )}

      {watch && (
        <div className="modal-back" onClick={() => setWatch(null)}>
          <div className="modal wide" role="dialog" aria-modal="true" aria-label={watch.title} onClick={(e) => e.stopPropagation()}>
            <video src={watch.src} controls autoPlay playsInline />
            <div className="modal-actions">
              <span className="modal-name">{watch.title}</span>
              <button type="button" className="ghost" onClick={() => setWatch(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
