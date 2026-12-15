"use client";
// Remove a video: every video in one list. Hide takes it off the learners' site (it can be shown again); Delete
// takes it off the website for good. For an upload, Delete also deletes the file; for a signed lesson the website
// forgets it, but its video files (made by the pipeline, not in git) stay on this computer.
import { useState } from "react";
import Link from "next/link";
import Icon from "../../../components/Icon";
import { useAdmin, size, clock, when, setOnSite } from "../../../components/AdminContext";

export default function Remove() {
  const { data, refresh } = useAdmin();
  const [q, setQ] = useState("");
  const [ask, setAsk] = useState(null);        // { kind: "hide" | "show" | "delete", item }
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const lessons = data?.lessons || [];
  const uploads = data?.uploads || [];
  const match = (t) => !q.trim() || t.toLowerCase().includes(q.trim().toLowerCase());

  async function confirm() {
    const { kind, item } = ask;
    setBusy(true); setError("");
    try {
      if (kind !== "delete" && item.id) await setOnSite(item.id, kind === "show");      // an uploaded video
      else {
        const r = kind === "delete"
          ? await fetch(item.id ? `/api/admin/uploads/${encodeURIComponent(item.id)}` : `/api/admin/lessons/${encodeURIComponent(item.folder)}`, { method: "DELETE" })
          : await fetch("/api/admin/visibility", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ folder: item.folder, hidden: kind === "hide" }),
            });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "That did not work.");
      }
      await refresh();
      setNote(kind === "delete" ? `“${item.title}” was deleted.` : kind === "hide" ? `“${item.title}” is hidden from learners.` : `“${item.title}” is on the site again.`);
      setAsk(null);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  // one list of every video, in the order of the learners' playlist: the signed lessons, then the uploads (oldest first)
  const videos = [
    ...lessons.map((l) => ({ key: l.folder, item: l, title: l.title, upload: false, live: !l.hidden,
      meta: `${l.grade} · signed lesson · ${l.sentences} sentences${l.versions?.psl?.seconds ? ` · ${clock(l.versions.psl.seconds)}` : ""}` })),
    ...[...uploads].reverse().map((u) => ({ key: u.id, item: u, title: u.title, upload: true, live: u.on_site,
      meta: `${[u.grade, u.subject].filter(Boolean).join(" ")} · uploaded ${when(u.uploaded_at)} · ${size(u.size)}${u.seconds ? ` · ${clock(u.seconds)}` : ""}` })),
  ];
  const shown = videos.filter((v) => match(`${v.title} ${v.meta}`));
  const onSite = videos.filter((v) => v.live).length;

  return (
    <section>
      <Link href="/admin" className="crumb"><Icon name="back" /> Dashboard</Link>
      <h1 className="page-title">Remove a video</h1>
      <p className="page-sub">
        <strong>Hide</strong> takes a video off the learners&rsquo; site; you can show it again. <strong>Delete</strong> takes
        it off the website for good.
      </p>

      <div className="toolbar">
        <p className="count-line"><b>{videos.length}</b> videos · <b>{onSite}</b> on the site · <b>{videos.length - onSite}</b> hidden</p>
        <label className="search">
          <Icon name="search" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search" />
        </label>
      </div>

      {note && <p className="notice" role="status"><Icon name="check" /> {note} <button type="button" onClick={() => setNote("")} aria-label="Close"><Icon name="x" /></button></p>}

      <div className="glass-card list-card">
        {!data ? <p className="empty-line">Loading…</p> : shown.length ? (
          <ul className="rows">
            {shown.map((v) => (
              <li key={v.key} className={`rowi${v.live ? "" : " dim"}`}>
                <span className="thumbi num">{videos.indexOf(v) + 1}</span>
                <div className="rowi-text">
                  <div className="rowi-title">{v.title}</div>
                  <div className="rowi-meta">{v.meta}</div>
                </div>
                <div className="row-side">
                {v.live ? <span className="st live"><Icon name="eye" />On the site</span> : <span className="st hidden"><Icon name="eyeOff" />Hidden</span>}
                {v.live
                  ? <button type="button" className="ghost small warn" onClick={() => setAsk({ kind: "hide", item: v.item })}><Icon name="eyeOff" /> Hide</button>
                  : v.upload && !v.item.src
                  ? null
                  : <button type="button" className="ghost small" onClick={() => setAsk({ kind: "show", item: v.item })}><Icon name="eye" /> Show again</button>}
                <button type="button" className="ghost small danger" onClick={() => setAsk({ kind: "delete", item: v.item })}><Icon name="remove" /> Delete</button>
                </div>
              </li>
            ))}
          </ul>
        ) : videos.length ? <p className="empty-line">No video matches “{q}”.</p> : <p className="empty-line">No videos yet.</p>}
      </div>

      {ask && (
        <div className="modal-back" onClick={() => !busy && setAsk(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={(e) => e.stopPropagation()}>
            <span className={`modal-icon ${ask.kind}`}><Icon name={ask.kind === "delete" ? "remove" : ask.kind === "hide" ? "eyeOff" : "eye"} /></span>
            <h2 id="modal-title">
              {ask.kind === "delete" ? "Delete this video?" : ask.kind === "hide" ? "Hide this video?" : "Show this video again?"}
            </h2>
            <p className="modal-name">{ask.item.title}</p>
            <p>
              {ask.kind === "delete"
                ? ask.item.id
                  ? "It is taken off the website, and the video and its details are deleted from this computer. This can't be undone."
                  : "It is taken off the website for learners and admins, for good. Its video files stay on this computer."
                : ask.kind === "hide"
                ? "Learners won't see it in the playlist. Nothing is deleted, and you can show it again here."
                : "Learners will see it in the playlist again."}
            </p>
            {error && <p className="form-error" role="alert"><Icon name="alert" /> {error}</p>}
            <div className="modal-actions">
              <button type="button" className="ghost" onClick={() => setAsk(null)} disabled={busy}>Cancel</button>
              <button type="button" className={`solid ${ask.kind === "delete" ? "danger" : ""}`} onClick={confirm} disabled={busy} autoFocus>
                {busy ? "One moment…" : ask.kind === "delete" ? "Delete" : ask.kind === "hide" ? "Hide" : "Show again"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
