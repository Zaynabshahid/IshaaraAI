"use client";
// The watch page: one lesson in a large player in the middle, the other lessons of its grade and subject at the
// side. The player has its own controls; full screen shows only the video. Where a lesson was left, and which
// lessons were watched, are kept in this browser.
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Hub from "../../../components/Hub";
import Art, { artFor } from "../../../components/Art";
import { clock, lessonsFor, playlistPath, mainVersion, mainVideo, placeOf, store, subjectInfo, useLessons, watchedUpTo, watchPath } from "../../../lib/catalog";

const SPEEDS = [0.75, 1, 1.25, 1.5];

const ICONS = {
  play: <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" className="fill" />,
  pause: <><rect x="6.5" y="5" width="4" height="14" rx="1.2" className="fill" /><rect x="13.5" y="5" width="4" height="14" rx="1.2" className="fill" /></>,
  back: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><text x="12" y="15.5" textAnchor="middle" className="ico-num">10</text></>,
  ahead: <><path d="M21 12a9 9 0 1 1-3-6.7L21 8" /><path d="M21 3v5h-5" /><text x="12" y="15.5" textAnchor="middle" className="ico-num">10</text></>,
  sound: <><path d="M11 5 6 9H3v6h3l5 4z" className="fill" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></>,
  mute: <><path d="M11 5 6 9H3v6h3l5 4z" className="fill" /><path d="m16 9 6 6M22 9l-6 6" /></>,
  expand: <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3" />,
  shrink: <path d="M3 8h3a2 2 0 0 0 2-2V3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M21 16h-3a2 2 0 0 0-2 2v3" />,
  tick: <path d="m5 12.5 4.5 4.5L19 7.5" />,
};
const Icon = ({ name }) => <svg viewBox="0 0 24 24" className="ico" aria-hidden="true">{ICONS[name]}</svg>;

// a new lesson starts with a fresh player; the lessons come from the site (without those an admin has hidden)
export default function WatchPage({ params }) {
  const { lesson } = use(params);
  const { lessons, error } = useLessons();
  if (lessons === null) {
    return (
      <Hub wide>
        {error ? <section className="hub-empty"><h1>{error}</h1></section> : <section className="hub-blank" />}
      </Hub>
    );
  }
  return <Watch key={lesson} folder={lesson} lessons={lessons} />;
}

function Watch({ folder, lessons }) {
  const router = useRouter();
  const lesson = lessons.find((l) => l.folder === folder) || null;
  const was = useRef(null);                            // the lesson as it was, if an admin takes it off the site
  if (lesson) was.current = lesson;
  const place = placeOf(lesson);
  const subject = subjectInfo(place.subject);
  const list = useMemo(() => {
    const same = lesson && place.grade ? lessonsFor(lessons, place.grade, place.subject) : [];
    return same.length ? same : lessons;
  }, [lessons, lesson, place.grade, place.subject]);
  const index = list.findIndex((l) => l.folder === folder);
  const next = index >= 0 ? list[index + 1] : null;

  const version = mainVersion(lesson);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [full, setFull] = useState(false);
  const [idle, setIdle] = useState(false);
  const [failed, setFailed] = useState(false);
  const [watched, setWatched] = useState({});
  const [positions, setPositions] = useState({});
  const [autoplay, setAutoplay] = useState(true);

  const frame = useRef(null);
  const video = useRef(null);
  const pending = useRef({ seek: 0, play: false });
  const lastSaved = useRef(0);
  const idleTimer = useRef(null);
  const begun = useRef(false);

  const chosen = lesson ? lesson.versions[version] : null;

  // the start of every part of the lesson, for the version being watched
  const parts = useMemo(() => {
    if (!lesson || !chosen) return [];
    const seen = new Map();
    for (const p of lesson.parts) {
      const name = (p.part || "").replace(/^part\s*\d+\s*:\s*/i, "").trim();
      const start = chosen.starts[p.id];
      if (!p.card && name && start != null && !seen.has(name)) seen.set(name, start);
    }
    return [...seen].map(([name, start]) => ({ name, start })).sort((a, b) => a.start - b.start);
  }, [lesson, chosen]);
  const partNow = parts.reduce((found, p) => (p.start <= time + 0.05 ? p.name : found), null);

  // start: where this lesson was left
  useEffect(() => {
    if (!lesson || begun.current) return;
    begun.current = true;
    const query = new URLSearchParams(window.location.search);
    const pos = {};
    for (const l of list) pos[l.folder] = watchedUpTo(l);
    pending.current = { seek: watchedUpTo(lesson), play: query.get("auto") === "1" };
    store.set("lesson", lesson.folder);
    setWatched(store.get("watched", {}));
    setPositions(pos);
    setAutoplay(store.get("autoplay", true));
    setSpeed(store.get("speed", 1));
    setReady(true);
  }, [lesson, list]);

  // full screen: follow the browser, whichever way it was left
  useEffect(() => {
    const onChange = () => setFull(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
    };
  }, []);

  const toggleFull = useCallback(() => {
    const box = frame.current, v = video.current;
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
    } else if (box?.requestFullscreen) {
      box.requestFullscreen().catch(() => {});
    } else if (box?.webkitRequestFullscreen) {
      box.webkitRequestFullscreen();
    } else if (v?.webkitEnterFullscreen) {
      v.webkitEnterFullscreen();                      // iPhone: only the video itself can go full screen
    }
  }, []);

  const togglePlay = useCallback(() => {
    const v = video.current;
    if (!v || failed) return;
    if (v.paused) v.play().catch(() => {}); else v.pause();
  }, [failed]);

  const skip = useCallback((s) => {
    const v = video.current;
    if (v && v.duration) v.currentTime = Math.min(v.duration, Math.max(0, v.currentTime + s));
  }, []);

  // keys: space or K play and pause, F full screen, the arrows go back or ahead, M sound
  useEffect(() => {
    function onKey(e) {
      if (e.target.closest?.("input, textarea, select") || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === " " || k === "k") { e.preventDefault(); togglePlay(); }
      else if (k === "f") { e.preventDefault(); toggleFull(); }
      else if (k === "arrowleft") { e.preventDefault(); skip(-5); }
      else if (k === "arrowright") { e.preventDefault(); skip(5); }
      else if (k === "m") { e.preventDefault(); setMuted((m) => !m); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlay, toggleFull, skip]);

  useEffect(() => { if (video.current) video.current.muted = muted; }, [muted, chosen]);
  useEffect(() => { if (video.current) video.current.playbackRate = speed; }, [speed, chosen]);
  useEffect(() => () => clearTimeout(idleTimer.current), []);

  // the controls hide while the lesson plays and the pointer rests
  function wake() {
    setIdle(false);
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setIdle(true), 2600);
  }

  function onLoaded() {
    const v = video.current;
    setDuration(v.duration);
    setFailed(false);
    v.playbackRate = speed;
    v.muted = muted;
    const { seek, play } = pending.current;
    if (seek && seek < v.duration - 5) v.currentTime = seek;
    if (play) v.play().catch(() => {});
    pending.current = { seek: 0, play: false };
  }

  function onTime() {
    const v = video.current;
    setTime(v.currentTime);
    if (Math.abs(v.currentTime - lastSaved.current) > 3) {
      lastSaved.current = v.currentTime;
      store.set(`pos.${lesson.folder}.${version}`, v.currentTime);
      setPositions((p) => ({ ...p, [lesson.folder]: v.currentTime }));
    }
    if (v.duration && v.currentTime > v.duration * 0.9 && !watched[lesson.folder]) {
      const seen = { ...watched, [lesson.folder]: true };
      setWatched(seen);
      store.set("watched", seen);
    }
  }

  function onEnded() {
    store.set(`pos.${lesson.folder}.${version}`, 0);
    setPlaying(false);
    setIdle(false);
    if (autoplay && next) {
      router.push(`${watchPath(next)}?auto=1`);
    }
  }

  function jump(start) {
    const v = video.current;
    if (!v) return;
    v.currentTime = start + 0.05;
    v.play().catch(() => {});
  }

  function setAuto(on) {
    setAutoplay(on);
    store.set("autoplay", on);
  }

  const trail = lesson
    ? [
        place.grade ? { label: `Grade ${place.grade}`, href: `/grade/${place.grade}` } : null,
        subject ? { label: subject.name, href: `/grade/${place.grade}/${subject.key}` } : null,
        { label: lesson.title },
      ].filter(Boolean)
    : [{ label: "Not found" }];

  if (!lesson) {
    const gone = was.current;
    return (
      <Hub trail={trail}>
        <section className="hub-empty">
          <h1>{gone ? "This lesson has been taken off the site" : "This lesson does not exist"}</h1>
          {gone && <p className="hub-sub">{`"${gone.title}" is no longer on the site.`}</p>}
          <Link href={gone ? playlistPath(gone) : "/home"} className="hub-pill">{gone ? "Back to the lessons" : "Back to the grades"}</Link>
        </section>
      </Hub>
    );
  }

  const done = list.filter((l) => watched[l.folder]).length;
  const share = duration ? time / duration : 0;

  return (
    <Hub trail={trail} wide>
      <div className="watch">
        <section className="watch-main">
          <div
            ref={frame}
            className={`player${full ? " is-full" : ""}${playing ? " is-playing" : ""}${idle && playing ? " is-idle" : ""}`}
            onMouseMove={wake}
            onMouseLeave={() => playing && setIdle(true)}
            onTouchStart={wake}
          >
            {ready && chosen && !failed ? (
              <video
                key={chosen.src}
                ref={video}
                src={chosen.src}
                playsInline
                preload="metadata"
                onClick={togglePlay}
                onDoubleClick={toggleFull}
                onLoadedMetadata={onLoaded}
                onTimeUpdate={onTime}
                onPlay={() => { setPlaying(true); setStarted(true); wake(); }}
                onPause={() => { setPlaying(false); setIdle(false); }}
                onEnded={onEnded}
                onError={() => setFailed(true)}
              />
            ) : (
              <div className="player-missing">
                <span className="pm-art"><Art kind={artFor(lesson)} id="missing-art" /></span>
                {ready && <p className="pm-title">This video is not available on this computer yet</p>}
              </div>
            )}

            {ready && chosen && !failed && !playing && (
              <button type="button" className="player-big" onClick={togglePlay} aria-label={started ? "Play" : "Play the lesson"}>
                <Icon name="play" />
              </button>
            )}

            {ready && chosen && !failed && (
              <div className="controls" onClick={(e) => e.stopPropagation()}>
                <input
                  type="range"
                  className="seek"
                  min={0}
                  max={duration || 0}
                  step={0.1}
                  value={Math.min(time, duration || 0)}
                  style={{ "--p": `${share * 100}%` }}
                  onChange={(e) => { const v = video.current; if (v) { v.currentTime = Number(e.target.value); setTime(v.currentTime); } }}
                  aria-label="Position in the lesson"
                />
                <div className="controls-row">
                  <div className="controls-side">
                    <button type="button" className="ctl ctl-main" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
                      <Icon name={playing ? "pause" : "play"} />
                    </button>
                    <button type="button" className="ctl" onClick={() => skip(-10)} aria-label="Back 10 seconds"><Icon name="back" /></button>
                    <button type="button" className="ctl" onClick={() => skip(10)} aria-label="Ahead 10 seconds"><Icon name="ahead" /></button>
                    <span className="ctl-time">{clock(time) || "0:00"} <i>/</i> {clock(duration || chosen.seconds)}</span>
                    {partNow && <span className="ctl-part">{partNow}</span>}
                  </div>
                  <div className="controls-side">
                    <button type="button" className="ctl ctl-speed" aria-label="Playing speed"
                            onClick={() => { const s = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; setSpeed(s); store.set("speed", s); }}>
                      {speed}x
                    </button>
                    {version === "collage" && (
                      <button type="button" className="ctl" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Sound on" : "Sound off"}>
                        <Icon name={muted ? "mute" : "sound"} />
                      </button>
                    )}
                    <button type="button" className="ctl" onClick={toggleFull} aria-label={full ? "Leave full screen" : "Full screen"}>
                      <Icon name={full ? "shrink" : "expand"} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="watch-info">
            <div className="wi-head">
              <div className="wi-titles">
                <p className="hub-eyebrow">Lesson {String(index + 1).padStart(2, "0")}{subject ? ` in Grade ${place.grade} ${subject.name}` : ""}</p>
                <h1>{lesson.title}</h1>
              </div>
            </div>
            {!lesson.uploaded && <p className="wi-note">{version === "collage" ? "AJ signs the lesson in Pakistan Sign Language beside the original video, with English and Urdu captions." : "AJ signs the lesson in Pakistan Sign Language, with English and Urdu captions."}</p>}

            {parts.length > 0 && !failed && (
              <div className="wi-parts">
                <span className="wi-label">Go to a part</span>
                <div className="wi-chips">
                  {parts.map((p) => (
                    <button key={p.name} type="button" className={p.name === partNow ? "on" : ""} onClick={() => jump(p.start)}>
                      {p.name}<small>{clock(p.start)}</small>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {lesson.sources?.some((s) => s.url) && (
              <p className="wi-source">
                Original {lesson.sources.length > 1 ? "videos" : "video"}:{" "}
                {lesson.sources.filter((s) => s.url).map((s, i) => (
                  <span key={s.url}>
                    {i > 0 && ", "}
                    <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title || s.url}</a>
                    {s.channel ? ` by ${s.channel}` : ""}
                  </span>
                ))}
              </p>
            )}
          </div>
        </section>

        <aside className="watch-list" aria-label="Playlist">
          <div className="wl-head">
            <div>
              <p className="hub-eyebrow">{subject ? `Grade ${place.grade}` : "Lessons"}</p>
              <h2>{subject ? subject.name : "All lessons"}</h2>
            </div>
            <label className="switch">
              <input type="checkbox" checked={autoplay} onChange={(e) => setAuto(e.target.checked)} />
              <span className="switch-track" aria-hidden="true"><i /></span>
              Play next
            </label>
          </div>
          <div className="wl-progress">
            <span>{done} of {list.length} watched</span>
            <span className="wl-bar"><i style={{ width: `${list.length ? (100 * done) / list.length : 0}%` }} /></span>
          </div>
          <ol className="wl-items">
            {list.map((l, i) => {
              const now = l.folder === lesson.folder;
              const secs = mainVideo(l)?.seconds;
              const part = watched[l.folder] ? 1 : secs ? Math.min(1, (positions[l.folder] || 0) / secs) : 0;
              return (
                <li key={l.folder}>
                  <Link href={watchPath(l)} className={`wl-item${now ? " is-now" : ""}`} aria-current={now ? "true" : undefined}>
                    <span className="wl-art">
                      <Art kind={artFor(l)} id={`wl-${l.folder}`} />
                      {secs ? <span className="wl-len">{clock(secs)}</span> : null}
                      {part > 0 && part < 1 && <span className="wl-seen"><i style={{ width: `${part * 100}%` }} /></span>}
                    </span>
                    <span className="wl-text">
                      <span className="wl-num">{String(i + 1).padStart(2, "0")}</span>
                      <span className="wl-title">{l.title}</span>
                      {now ? (
                        <span className="wl-state wl-playing">
                          <span className={`eq${playing ? " on" : ""}`} aria-hidden="true"><i /><i /><i /></span>
                          {playing ? "Now playing" : "Now open"}
                        </span>
                      ) : watched[l.folder] ? (
                        <span className="wl-state wl-done"><Icon name="tick" />Watched</span>
                      ) : l === next ? (
                        <span className="wl-state">Up next</span>
                      ) : null}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          <Link href={subject ? `/grade/${place.grade}/${subject.key}` : "/home"} className="wl-back">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
            {subject ? `All Grade ${place.grade} ${subject.name} lessons` : "Back to the grades"}
          </Link>
        </aside>
      </div>
    </Hub>
  );
}
