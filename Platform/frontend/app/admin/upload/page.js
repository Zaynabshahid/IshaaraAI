"use client";
// Upload a video: choose the video (drag and drop, or browse) and see it, write the lesson's details, confirm the team
// may use it, upload with a progress bar, then see the video uploaded.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Icon from "../../../components/Icon";
import Hand from "../../../components/Hand";
import PartsEditor, { cleanParts } from "../../../components/PartsEditor";
import { useAdmin, size, clock, when, setOnSite, uploadVideo } from "../../../components/AdminContext";

const TYPES = [".mp4", ".mov", ".m4v", ".webm", ".mkv"];
const MAX = 4 * 1024 ** 3;
const GRADES = ["Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5", "Grade 6", "Grade 7", "Grade 8"];
const SUBJECTS = ["Science", "Mathematics", "English", "Urdu", "Social Studies", "General Knowledge"];
const empty = { title: "", grade: "Grade 4", subject: "Science", chapter: "", source_url: "", notes: "", permission: false };

export default function Upload() {
  const { user, refresh } = useAdmin();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [partRows, setPartRows] = useState([]);       // the parts of the video: { name, time }
  const player = useRef(null);
  const [seconds, setSeconds] = useState(null);
  const [form, setForm] = useState(empty);
  const [drag, setDrag] = useState(false);
  const [stage, setStage] = useState("pick");          // pick, uploading, done, error
  const [progress, setProgress] = useState({ sent: 0, total: 0, rate: 0 });
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [publishing, setPublishing] = useState(false);
  const input = useRef(null);
  const xhr = useRef(null);                       // the upload under way ({ abort })

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function choose(f) {
    if (!f) return;
    const ext = "." + (f.name.split(".").pop() || "").toLowerCase();
    if (!TYPES.includes(ext)) { setError(`Please choose a video (${TYPES.join(", ")}).`); return; }
    if (f.size > MAX) { setError("The video is larger than 4 GB."); return; }
    setError("");
    setFile(f);
    setSeconds(null);
    setPreview(URL.createObjectURL(f));
    if (!form.title) setForm((x) => ({ ...x, title: f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() }));
  }
  const set = (k) => (e) => setForm((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  function send(e) {
    e.preventDefault();
    if (!file) return setError("Please choose a video first.");
    if (!form.title.trim()) return setError("Please give the lesson a title.");
    if (form.source_url && !/^https?:\/\//i.test(form.source_url.trim())) return setError("The link to the original video should start with https://");
    if (!form.permission) return setError("Please confirm that the team may use this video.");
    const { parts, error: partsError } = cleanParts(partRows, seconds);
    if (partsError) return setError(partsError);
    setError("");
    setStage("uploading");
    const started = Date.now();
    let shown = 0;                                     // the progress is drawn at most 4 times a second
    const job = uploadVideo(file, { ...form, seconds, parts, uploaded_by: user.name }, (sent, total) => {
      const now = Date.now();
      if (sent < total && now - shown < 250) return;
      shown = now;
      const secs = (now - started) / 1000;
      setProgress({ sent, total, rate: secs > 0.3 ? sent / secs : 0 });
    });
    xhr.current = job;
    job.promise
      .then((saved) => { setResult(saved); setStage("done"); refresh(); })
      .catch((err) => {
        if (err.cancelled) { setStage("pick"); setProgress({ sent: 0, total: 0, rate: 0 }); return; }
        setError(err.message); setStage("error");
      });
  }

  async function putOnSite(on) {
    setPublishing(true); setError("");
    try { setResult(await setOnSite(result.id, on)); refresh(); }
    catch (e) { setError(e.message); }
    finally { setPublishing(false); }
  }

  function again() {
    setFile(null); setPreview(""); setSeconds(null); setForm(empty); setResult(null); setPartRows([]);
    setProgress({ sent: 0, total: 0, rate: 0 }); setError(""); setStage("pick");
  }

  // ------------------------------------------------------------------ done: the video uploaded
  if (stage === "done" && result) {
    return (
      <section className="done">
        <div className="done-badge" aria-hidden="true">
          <svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="m15 27 7 7 15-16" /></svg>
        </div>
        <h1>Video uploaded</h1>
        <p className="page-sub">&ldquo;{result.title}&rdquo; {result.on_site ? "is on the site: learners can watch it now." : "is saved. Only MP4 videos can be shown on the site."}</p>

        <div className="done-grid">
          <div className="glass-card done-video">
            {preview ? <video src={preview} controls playsInline preload="metadata" /> : <div className="no-preview"><Icon name="film" /></div>}
            <dl>
              <div><dt>Title</dt><dd>{result.title}</dd></div>
              <div><dt>Class</dt><dd>{[result.grade, result.subject].filter(Boolean).join(" · ") || "—"}</dd></div>
              {result.chapter && <div><dt>Chapter</dt><dd>{result.chapter}</dd></div>}
              <div><dt>File</dt><dd>{result.original_name} · {size(result.size)}{result.seconds ? ` · ${clock(result.seconds)}` : ""}</dd></div>
              <div><dt>Uploaded</dt><dd>{when(result.uploaded_at)} by {result.uploaded_by || "you"}</dd></div>
              <div><dt>Parts</dt><dd>{result.parts?.length ? result.parts.map((p) => `${p.name} (${clock(p.start)})`).join(" · ") : "None (add them in the library)"}</dd></div>
              <div><dt>Status</dt><dd>{result.on_site
                ? <span className="st live"><Icon name="eye" />On the site</span>
                : <span className="st hidden"><Icon name="eyeOff" />Uploaded, not on the site yet</span>}</dd></div>
            </dl>
            {error && <p className="form-error" role="alert"><Icon name="alert" /> {error}</p>}
            {result.src ? (
              <div className="publish">
                <span>{result.on_site ? "Learners can watch it now on the lessons page." : "It is hidden from learners."}</span>
                {result.on_site
                  ? <button type="button" className="ghost small warn" disabled={publishing} onClick={() => putOnSite(false)}><Icon name="eyeOff" /> Hide</button>
                  : <button type="button" className="solid small" disabled={publishing} onClick={() => putOnSite(true)}><Icon name="eye" /> Put on the site</button>}
              </div>
            ) : <p className="rowi-meta">Only MP4 videos can be put on the site.</p>}
          </div>

        </div>

        <div className="done-actions">
          <button type="button" className="cta" onClick={again}>Upload another <span className="cta-hand"><Icon name="upload" /></span></button>
          <Link href="/admin/library" className="ghost">See it in the library</Link>
          <Link href="/admin" className="ghost">Back to the dashboard</Link>
        </div>
      </section>
    );
  }

  // ------------------------------------------------------------------ choose, describe, upload
  const uploading = stage === "uploading";
  const pct = progress.total ? Math.round((100 * progress.sent) / progress.total) : 0;
  const left = progress.rate ? (progress.total - progress.sent) / progress.rate : null;

  return (
    <section>
      <Link href="/admin" className="crumb"><Icon name="back" /> Dashboard</Link>
      <h1 className="page-title">Upload a video</h1>
      <p className="page-sub">Add a lesson video. It is saved in the shared database: every admin and learner sees it.</p>

      <form className="upload-grid" onSubmit={send} noValidate>
        <div className="glass-card">
          {!file ? (
            <div
              className={`drop${drag ? " over" : ""}`}
              role="button"
              tabIndex={0}
              onClick={() => input.current?.click()}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.current?.click(); } }}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); choose(e.dataTransfer.files[0]); }}
            >
              <span className="drop-icon"><Icon name="cloud" /></span>
              <strong>Drag and drop a video here</strong>
              <span>or <u>browse your computer</u></span>
              <small>MP4, MOV, M4V, WEBM or MKV · up to 4 GB</small>
            </div>
          ) : (
            <div className="chosen">
              <video ref={player} src={preview} controls playsInline preload="metadata" onLoadedMetadata={(e) => setSeconds(e.currentTarget.duration)} />
              <div className="chosen-info">
                <span className="thumbi"><Icon name="film" /></span>
                <div>
                  <div className="rowi-title">{file.name}</div>
                  <div className="rowi-meta">{size(file.size)}{seconds ? ` · ${clock(seconds)}` : ""}</div>
                </div>
                {!uploading && <button type="button" className="ghost small" onClick={() => input.current?.click()}>Change</button>}
              </div>
            </div>
          )}
          <input ref={input} type="file" accept={TYPES.join(",") + ",video/*"} hidden onChange={(e) => { choose(e.target.files[0]); e.target.value = ""; }} />
        </div>

        <div className="glass-card form-card">
          <h2>About the lesson</h2>
          <label className="field labelled">
            <span>Lesson title</span>
            <input value={form.title} onChange={set("title")} placeholder="e.g. The water cycle" disabled={uploading} />
          </label>
          <div className="two">
            <label className="field labelled">
              <span>Class</span>
              <select value={form.grade} onChange={set("grade")} disabled={uploading}>{GRADES.map((g) => <option key={g}>{g}</option>)}</select>
            </label>
            <label className="field labelled">
              <span>Subject</span>
              <select value={form.subject} onChange={set("subject")} disabled={uploading}>{SUBJECTS.map((g) => <option key={g}>{g}</option>)}</select>
            </label>
          </div>
          <label className="field labelled">
            <span>Chapter or section <em>(optional)</em></span>
            <input value={form.chapter} onChange={set("chapter")} placeholder="e.g. Chapter 2, section 1" disabled={uploading} />
          </label>
          <label className="field labelled">
            <span>Link to the original video <em>(optional)</em></span>
            <input value={form.source_url} onChange={set("source_url")} placeholder="https://www.youtube.com/watch?v=…" inputMode="url" disabled={uploading} />
          </label>
          <label className="field labelled">
            <span>Notes <em>(optional)</em></span>
            <textarea value={form.notes} onChange={set("notes")} rows={3} placeholder="Anything to remember about this video" disabled={uploading} />
          </label>
          <div className="field labelled">
            <span>Parts <em>(optional: shown as &ldquo;Go to a part&rdquo; for learners)</em></span>
            <PartsEditor rows={partRows} onChange={setPartRows} disabled={uploading}
                         getTime={file ? () => player.current?.currentTime || 0 : null} />
          </div>
          <label className="check">
            <input type="checkbox" checked={form.permission} onChange={set("permission")} disabled={uploading} />
            <span>The team may use this video: it is ours, or its owner has given permission.</span>
          </label>

          {error && <p className="form-error" role="alert"><Icon name="alert" /> {error}</p>}

          {uploading ? (
            <div className="progress" aria-live="polite">
              <div className="progress-top">
                <strong>Uploading… {pct}%</strong>
                <span>{size(progress.sent)} of {size(progress.total)}{left != null ? ` · about ${clock(left)} left` : ""}</span>
              </div>
              <div className="progress-bar"><span style={{ width: `${pct}%` }} /></div>
              <button type="button" className="ghost small" onClick={() => xhr.current?.abort()}><Icon name="x" /> Cancel</button>
            </div>
          ) : (
            <button type="submit" className="cta wide">{stage === "error" ? "Try again" : "Upload video"} <Hand /></button>
          )}
        </div>
      </form>
    </section>
  );
}
