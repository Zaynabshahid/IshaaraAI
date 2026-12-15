"use client";
// One subject of a grade: the lesson to watch next as a large card, then every lesson of the subject. A lesson opens
// on the watch page. What was watched comes from this browser.
import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Hub from "../../../../components/Hub";
import Hand from "../../../../components/Hand";
import Art, { artFor } from "../../../../components/Art";
import { clock, gradeInfo, gradeOpen, lessonsFor, mainVideo, partNames, store, subjectInfo, useLessons, watchedUpTo, watchPath } from "../../../../lib/catalog";

function Play() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>;
}
function Tick() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
}

function Ring({ done, total }) {
  const r = 17, c = 2 * Math.PI * r, part = total ? done / total : 0;
  return (
    <svg className="pl-ring" viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r={r} className="pl-ring-bg" />
      <circle cx="22" cy="22" r={r} className="pl-ring-fg" strokeDasharray={`${c * part} ${c}`} />
    </svg>
  );
}

export default function SubjectPage({ params }) {
  const { grade, subject } = use(params);
  const n = Number(grade);
  const g = gradeInfo(n);
  const s = subjectInfo(subject);
  const { lessons } = useLessons();
  const list = useMemo(() => (g && s ? lessonsFor(lessons, n, s.key) : []), [lessons, g, s, n]);
  const [seen, setSeen] = useState({ watched: {}, pos: {}, last: null });

  useEffect(() => {
    const pos = {};
    for (const l of list) pos[l.folder] = watchedUpTo(l);
    setSeen({ watched: store.get("watched", {}), pos, last: store.get("lesson", null) });
  }, [list]);

  const trail = [{ label: `Grade ${n}`, href: `/grade/${n}` }, { label: s ? s.name : "Not found" }];

  if (!g || !s) {
    return (
      <Hub trail={trail}>
        {g && !gradeOpen(lessons, n) ? <section className="hub-blank" /> : (
          <section className="hub-empty">
            <h1>This page does not exist</h1>
            <Link href="/home" className="hub-pill">Back to the grades</Link>
          </section>
        )}
      </Hub>
    );
  }
  if (lessons === null || !gradeOpen(lessons, n)) return <Hub trail={trail}><section className="hub-blank" /></Hub>;

  if (!list.length) {
    return (
      <Hub trail={trail}>
        <section className="hub-empty">
          <span className="hub-empty-art"><Art kind={s.key === "maths" ? "maths" : "hand"} id="empty-art" /></span>
          <p className="hub-eyebrow">Grade {n} {s.name}</p>
          <h1>Lessons are on the way</h1>
          <p className="hub-sub">The {s.name} lessons for Grade {n} are being prepared.</p>
          <Link href={`/grade/${n}`} className="hub-pill">Back to the subjects</Link>
        </section>
      </Hub>
    );
  }

  const progress = (l) => {
    const secs = mainVideo(l)?.seconds;
    return seen.watched[l.folder] ? 1 : secs ? Math.min(1, (seen.pos[l.folder] || 0) / secs) : 0;
  };
  const done = list.filter((l) => seen.watched[l.folder]).length;
  const minutes = Math.round(list.reduce((t, l) => t + (mainVideo(l)?.seconds || 0), 0) / 60);
  const resume = list.find((l) => l.folder === seen.last && !seen.watched[l.folder] && (seen.pos[l.folder] || 0) > 5);
  const next = resume || list.find((l) => !seen.watched[l.folder]) || list[0];
  const label = resume ? "Continue watching" : done === list.length ? "Watch again" : "Up next";
  const nextShare = progress(next);

  return (
    <Hub trail={trail}>
      <section className="playlist-page">
        <div className="pl-head">
          <div>
            <p className="hub-eyebrow">Grade {n}</p>
            <h1>{s.name}</h1>
            <p className="hub-sub">Lessons signed in Pakistan Sign Language, with English and Urdu captions.</p>
          </div>
          <div className="pl-stats">
            <span className="pl-stat"><strong>{list.length}</strong> {list.length === 1 ? "lesson" : "lessons"}</span>
            {minutes > 0 && <span className="pl-stat">About <strong>{minutes}</strong> minutes</span>}
            <span className="pl-stat pl-progress"><Ring done={done} total={list.length} /><span><strong>{done}</strong> of {list.length} watched</span></span>
          </div>
        </div>

        <article className="feature">
          <Link href={watchPath(next)} className="feature-art" aria-label={`Watch ${next.title}`}>
            <Art kind={artFor(next)} id={`feature-${next.folder}`} />
            <span className="fa-num">{String(next.number).padStart(2, "0")}</span>
            <span className="fa-play"><Play /></span>
            {mainVideo(next)?.seconds ? <span className="fa-len">{clock(mainVideo(next).seconds)}</span> : null}
            {nextShare > 0 && nextShare < 1 && <span className="fa-bar"><i style={{ width: `${nextShare * 100}%` }} /></span>}
          </Link>
          <div className="feature-body">
            <p className="hub-eyebrow">{label}</p>
            <h2>{next.title}</h2>
            <ul className="lesson-chips">
              {partNames(next).map((p) => <li key={p}>{p}</li>)}
            </ul>
            <p className="dots-line">
              <span>Signed in PSL</span>
              <span>English and Urdu captions</span>
            </p>
            <div className="feature-actions">
              <Link href={watchPath(next)} className="cta">{resume ? "Continue lesson" : "Watch lesson"} <Hand /></Link>
            </div>
          </div>
        </article>

        <section className="track" aria-labelledby="track-title">
          <div className="track-head">
            <h2 id="track-title">All lessons</h2>
            <span>Tap a lesson to watch it</span>
          </div>
          <ol className="track-list">
            {list.map((l, i) => {
              const share = progress(l);
              const watched = Boolean(seen.watched[l.folder]);
              return (
                <li key={l.folder} style={{ animationDelay: `${0.2 + i * 0.08}s` }}>
                  <Link href={watchPath(l)} className={`track-item${watched ? " is-done" : ""}${l === next ? " is-next" : ""}`}>
                    <span className="ti-index">{String(i + 1).padStart(2, "0")}</span>
                    <span className="ti-art">
                      <Art kind={artFor(l)} id={`track-${l.folder}`} />
                      {mainVideo(l)?.seconds ? <span className="ti-len">{clock(mainVideo(l).seconds)}</span> : null}
                    </span>
                    <span className="ti-body">
                      <span className="ti-title">{l.title}</span>
                      <span className="dots-line ti-parts">{partNames(l).map((p) => <span key={p}>{p}</span>)}</span>
                      {(watched || share > 0) && (
                        <span className="ti-meta">{watched ? "Watched" : `${Math.round(share * 100)} percent watched`}</span>
                      )}
                      {share > 0 && !watched && <span className="ti-bar"><i style={{ width: `${share * 100}%` }} /></span>}
                    </span>
                    <span className="ti-state">{watched ? <Tick /> : <Play />}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      </section>
    </Hub>
  );
}
