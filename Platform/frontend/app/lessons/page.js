"use client";
// The lessons: one player, two versions of every lesson, the lesson's sentences, and the playlist.
// Opened after the login; without a learner signed in it goes back to the login.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Logo from "../../components/Logo";
import { getUser, signOut, isAdmin } from "../../lib/session";

const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem("ishaara." + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem("ishaara." + key, JSON.stringify(value)); } catch { /* private mode */ } },
};

function clock(s) {
  if (s == null || isNaN(s)) return "";
  s = Math.floor(s);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}
const available = (lesson, v) => Boolean(lesson && lesson.versions[v]);
// an uploaded video put on the site has one version, "video", and no sentences
const firstVersion = (lesson) => ["psl", "collage", "video"].find((k) => available(lesson, k)) || "psl";
// learners and admins see the same list: what is on the site (an admin previews hidden videos in the Library)
const fetchLessons = () => fetch("/api/lessons", { cache: "no-store" }).then((r) => (r.ok ? r.json() : Promise.reject(new Error())));
const VERSIONS = [
  { key: "psl", name: "PSL lesson", note: "AJ signs, with the lesson's pictures" },
  { key: "collage", name: "With the YouTube video", note: "The original video and its sound, beside AJ" },
];

export default function Lessons() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [current, setCurrent] = useState(0);
  const [version, setVersion] = useState("psl");
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [watched, setWatched] = useState({});
  const [autoplay, setAutoplay] = useState(true);
  const [ready, setReady] = useState(false);
  const [LESSONS, setLessons] = useState([]);      // from /api/lessons: without the lessons an admin has hidden
  const [loadError, setLoadError] = useState("");
  const [goneNote, setGoneNote] = useState("");    // shown when the lesson being watched was taken off the site
  const list = useRef([]);
  const currentRef = useRef(0);
  const player = useRef(null);
  const pending = useRef({ play: false, seek: 0 });
  const lastSaved = useRef(0);
  const partsBox = useRef(null);
  const rowRefs = useRef({});

  const lesson = LESSONS[current];
  currentRef.current = current;
  const chosen = lesson ? lesson.versions[version] : null;

  // rows that can be played, in time order
  const rows = useMemo(() => {
    if (!lesson || !chosen) return [];
    return lesson.parts.filter((p) => chosen.starts[p.id] != null)
      .map((p) => ({ id: p.id, start: chosen.starts[p.id] }))
      .sort((a, b) => a.start - b.start);
  }, [lesson, chosen]);
  const nowId = useMemo(() => {
    let found = null;
    for (const r of rows) { if (r.start <= time + 0.05) found = r.id; else break; }
    return found;
  }, [rows, time]);

  const load = useCallback((i, v, play, segment) => {
    const next = list.current[i];
    if (!next) return;
    if (!available(next, v)) v = firstVersion(next);
    const target = next.versions[v];
    pending.current = {
      play,
      seek: segment === null ? 0 : segment !== undefined && target ? target.starts[segment] : store.get(`pos.${next.folder}.${v}`, 0),
    };
    store.set("version", v);
    store.set("lesson", next.folder);
    window.history.replaceState(null, "", `#${next.folder}/${v}`);
    setCurrent(i);
    currentRef.current = i;
    setVersion(v);
    setTime(pending.current.seek || 0);
  }, []);

  // start: only for a learner signed in; then the lesson in the address, or the last one watched
  useEffect(() => {
    const who = getUser();
    if (!who) { router.replace("/login"); return; }
    setUser(who);
    setWatched(store.get("watched", {}));
    setAutoplay(store.get("autoplay", true));
    let gone = false;
    fetchLessons()
      .catch(() => { setLoadError("The lessons could not be loaded. Please try again."); return []; })
      .then((all) => {
        if (gone) return;
        list.current = all;
        setLessons(all);
        if (all.length) {
          const [folder, v] = decodeURIComponent(window.location.hash.slice(1)).split("/");
          const wanted = folder || store.get("lesson", all[0].folder);
          load(Math.max(0, all.findIndex((l) => l.folder === wanted)), v || store.get("version", "psl"), false);
        }
        setReady(true);
      });
    return () => { gone = true; };
  }, [router, load]);

  // what an admin adds, hides or deletes reaches an open page too: the list is asked for again every few
  // seconds and whenever the page comes back into view
  useEffect(() => {
    if (!ready) return;
    let gone = false;
    const check = () => {
      if (document.hidden) return;
      fetchLessons().then((all) => {
        if (gone) return;
        const before = list.current;
        const same = before.length === all.length && before.every((l, i) => l.folder === all[i].folder && l.number === all[i].number && l.title === all[i].title);
        if (same) return;
        const playingNow = before[currentRef.current];
        list.current = all;
        setLessons(all);
        setLoadError("");
        if (!all.length) return;
        const still = playingNow ? all.findIndex((l) => l.folder === playingNow.folder) : -1;
        if (still >= 0) { setCurrent(still); return; }                // the lesson being watched is still there
        setGoneNote(playingNow ? `“${playingNow.title}” has been taken off the site.` : "");
        load(Math.min(currentRef.current, all.length - 1), store.get("version", "psl"), false, null);
      }).catch(() => { /* keep the list we have; try again next time */ });
    };
    const timer = setInterval(check, 8000);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => { gone = true; clearInterval(timer); window.removeEventListener("focus", check); document.removeEventListener("visibilitychange", check); };
  }, [ready, load]);

  // keep the sentence playing in view
  useEffect(() => {
    if (!playing || !nowId) return;
    const box = partsBox.current, row = rowRefs.current[nowId];
    if (!box || !row) return;
    const top = row.offsetTop - box.offsetTop;
    if (top < box.scrollTop || top > box.scrollTop + box.clientHeight - 60) box.scrollTo({ top: top - 80, behavior: "smooth" });
  }, [nowId, playing]);

  function onLoaded() {
    const v = player.current;
    const { seek, play } = pending.current;
    if (seek && seek < v.duration - 5) v.currentTime = seek;
    if (play) v.play().catch(() => { /* the browser may want a click first */ });
  }
  function onTime() {
    const v = player.current;
    setTime(v.currentTime);
    if (Math.abs(v.currentTime - lastSaved.current) > 3) {
      lastSaved.current = v.currentTime;
      store.set(`pos.${lesson.folder}.${version}`, v.currentTime);
    }
    if (v.duration && v.currentTime > v.duration * 0.9 && !watched[lesson.folder]) {
      const seen = { ...watched, [lesson.folder]: true };
      setWatched(seen);
      store.set("watched", seen);
    }
  }
  function onEnded() {
    store.set(`pos.${lesson.folder}.${version}`, 0);
    if (autoplay && current + 1 < LESSONS.length) load(current + 1, version, true, null);
  }
  function switchVersion(k) {
    if (k === version) return;
    load(current, k, player.current ? !player.current.paused : false, nowId ?? undefined);
  }
  function playFrom(start) {
    const v = player.current;
    if (!v) return;
    v.currentTime = start + 0.05;
    v.play().catch(() => {});
  }
  function leave() {
    signOut();
    router.push("/login");
  }

  if (!ready || !user) return <div className="lessons-wait" />;

  const done = LESSONS.filter((l) => watched[l.folder]).length;
  let group = null;

  return (
    <div className="lessons-page">
      <header className="top">
        <div className="top-in">
          <Link href="/" className="brand" title="Back to the first page">
            <Logo id="header" animated={false} />
            <span className="tagline">Science lessons in Pakistan Sign Language, with English and Urdu captions</span>
          </Link>
          <div className="who">
            {isAdmin(user) && <Link href="/admin" className="signout to-admin">Admin</Link>}
            <span className="hello">Hello, <strong>{user.name}</strong></span>
            <button type="button" className="signout" onClick={leave}>{user.guest ? "Sign in" : "Sign out"}</button>
          </div>
        </div>
      </header>

      {!lesson ? (
        <main className="layout"><h1>{loadError || <>No lessons yet: run <code>python3 build_site.py</code></>}</h1></main>
      ) : (
        <main className="layout">
          <section className="watch">
            {goneNote && <div className="gone-note" role="status">{goneNote}
              <button type="button" aria-label="Close" onClick={() => setGoneNote("")}>×</button></div>}
            <div className="screen">
              {chosen ? (
                <video key={chosen.src} ref={player} src={chosen.src} controls playsInline preload="metadata"
                       onLoadedMetadata={onLoaded} onTimeUpdate={onTime} onEnded={onEnded}
                       onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
              ) : (
                <div className="missing">
                  <p><strong>This video is not on this computer.</strong></p>
                  <p>Make it with the pipeline (<code>make_lesson.py</code>, <code>make_collage.py</code>), then run
                    <code>python3 build_site.py</code> in <code>Platform/frontend</code> again.</p>
                </div>
              )}
            </div>

            {!lesson.uploaded && <div className="versions" role="tablist" aria-label="Version of the lesson">
              {VERSIONS.map((x) => (
                <button key={x.key} role="tab" data-version={x.key} aria-selected={x.key === version}
                        disabled={!available(lesson, x.key)} onClick={() => switchVersion(x.key)}>
                  <span className={`vdot ${x.key}`} />{x.name}
                  <small>{x.note}</small>
                </button>
              ))}
            </div>}

            <div className="about">
              <div className="eyebrow">Lesson {lesson.number} · {lesson.grade}{lesson.chapter ? ` · ${lesson.chapter}` : ""}</div>
              <h1>{lesson.title}</h1>
              <div className="meta">
                {!lesson.uploaded && <span>{lesson.sentences} signed sentences</span>}
                {chosen && chosen.seconds ? <span>{clock(chosen.seconds)}</span> : null}
                <span>{lesson.uploaded ? "Video" : version === "psl" ? "PSL lesson" : "With the YouTube video"}</span>
              </div>
              {lesson.sources.length > 0 && <div className="source">
                <div>{lesson.uploaded ? "Original video:" : lesson.sources.length > 1 ? "Original YouTube videos:" : "Original YouTube video:"}</div>
                {lesson.sources.map((s) => (
                  <div key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title || s.url}</a>{s.channel ? `, ${s.channel}` : ""}</div>
                ))}
              </div>}
              {!lesson.uploaded && <div className="draft">Draft: the signing has not yet been checked by a PSL signer.</div>}
            </div>

            {lesson.parts.length > 0 && <div className="contents">
              <div className="contents-head">
                <h2>In this lesson</h2>
                <span className="hint">Click a sentence to watch it</span>
              </div>
              <ol className="parts" ref={partsBox}>
                {lesson.parts.map((p) => {
                  const start = chosen ? chosen.starts[p.id] : undefined;
                  const g = p.card ? null : p.part;
                  const heading = g && g !== group ? g : null;
                  group = g || group;
                  return [
                    heading && <li key={`g-${p.id}`} className="group">{heading}</li>,
                    <li key={p.id} ref={(el) => { rowRefs.current[p.id] = el; }}
                        className={`row${p.card ? " card" : ""}${start == null ? " disabled" : ""}${p.id === nowId ? " now" : ""}`}
                        onClick={start != null ? () => playFrom(start) : undefined}>
                      <span className="time">{clock(start)}</span>
                      <div>
                        <div className="en">{p.card ? (p.title ? `${p.title}. ${p.en}` : p.en) : p.en}</div>
                        {p.ur && <div className="ur">{p.ur}</div>}
                      </div>
                    </li>,
                  ];
                })}
              </ol>
            </div>}
          </section>

          <aside className="playlist" aria-label="Playlist">
            <div className="playlist-head">
              <div>
                <h2>Playlist</h2>
                <div className="progress-text">{LESSONS.length} lessons · {done} watched</div>
              </div>
              <label className="autoplay">
                <input type="checkbox" checked={autoplay} onChange={(e) => { setAutoplay(e.target.checked); store.set("autoplay", e.target.checked); }} />
                Play next
              </label>
            </div>
            <div className="bar"><span style={{ width: LESSONS.length ? `${(100 * done) / LESSONS.length}%` : 0 }} /></div>
            <ol className="items">
              {LESSONS.map((l, i) => {
                const v = l.versions[version] || l.versions.psl || l.versions.collage || l.versions.video;
                const made = l.versions.psl || l.versions.collage || l.versions.video;
                return (
                  <li key={l.folder} className={`item${i === current ? " now" : ""}${made ? "" : " unavailable"}`} onClick={() => { setGoneNote(""); load(i, version, true); }}>
                    <div className="thumb">
                      {String(l.number).padStart(2, "0")}
                      {v && v.seconds ? <span className="len">{clock(v.seconds)}</span> : null}
                      {watched[l.folder] ? <span className="tick">✓</span> : null}
                    </div>
                    <div>
                      {i === current && <div className="playing">Now playing</div>}
                      <div className="t">{l.title}</div>
                      <div className="s">{l.grade} · {l.uploaded ? "video" : `${l.sentences} sentences`}{made ? "" : " · not made yet"}</div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </aside>
        </main>
      )}

      <footer className="foot">
        Ishaara AI, by Zaynab Shahid and Laiba Riaz. Final Year Design Project, SEECS, NUST.
        Signs from the Pakistan Sign Language dictionary, psl.org.pk (FESF). Lesson pictures and narration from the YouTube
        videos named with each lesson. For the team only: not to be published before the owners&apos; permission.
      </footer>
    </div>
  );
}
