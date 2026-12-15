"use client";
// Profile: the learner's name and colour, what they have watched, and the lessons to continue. The colour and the
// progress are kept in this browser (lib/session.js and the lessons' progress). A guest can change the name here; an
// account's name is kept in the shared database with the account.
import { useEffect, useState } from "react";
import Link from "next/link";
import Hub from "../../components/Hub";
import Hand from "../../components/Hand";
import Art, { artFor } from "../../components/Art";
import { clock, mainVideo, store, useLessons, watchedUpTo, watchPath } from "../../lib/catalog";
import { getUser, isAdmin, isManager, signIn } from "../../lib/session";

const TINTS = ["violet", "lavender", "sky", "rose", "mint"];

function Ring({ share }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <svg className="pf-ring" viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <linearGradient id="pf-ring-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#858be3" /><stop offset="1" stopColor="#c3a3ea" /></linearGradient>
      </defs>
      <circle cx="60" cy="60" r={r} className="pf-ring-bg" />
      <circle cx="60" cy="60" r={r} className="pf-ring-fg" stroke="url(#pf-ring-g)" strokeDasharray={`${c * share} ${c}`} />
    </svg>
  );
}

function ProfileBody({ user }) {
  const { lessons } = useLessons();
  const [name, setName] = useState(user.name || "");
  const [tint, setTint] = useState(user.tint || "violet");
  const [saved, setSaved] = useState(false);
  const [seen, setSeen] = useState({ watched: {}, pos: {} });

  useEffect(() => {
    if (!lessons) return;
    const pos = {};
    for (const l of lessons) pos[l.folder] = watchedUpTo(l);
    setSeen({ watched: store.get("watched", {}), pos });
  }, [lessons]);

  function save(change) {
    const next = { ...getUser(), ...change };
    signIn(next);
    window.dispatchEvent(new Event("ishaara-user"));
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  const list = lessons || [];
  const secs = (l) => mainVideo(l)?.seconds || 0;
  const done = list.filter((l) => seen.watched[l.folder]);
  const going = list.filter((l) => !seen.watched[l.folder] && (seen.pos[l.folder] || 0) > 5);
  const minutes = Math.round(list.reduce((t, l) => t + (seen.watched[l.folder] ? secs(l) : Math.min(secs(l), seen.pos[l.folder] || 0)), 0) / 60);
  const share = list.length ? done.length / list.length : 0;
  const role = user.guest ? "Guest" : isManager(user) ? "Manager" : isAdmin(user) ? "Admin" : "Learner";
  const account = Boolean(user.id);          // an account in the shared database: its name is kept there

  return (
    <section className="page profile">
      <div className="pf-hero glass-panel spot" data-reveal>
        <div className="pf-avatar-wrap">
          <span className={`pf-avatar tint-${tint}`} aria-hidden="true">{(name || "L").trim().charAt(0).toUpperCase()}</span>
          <i className="pf-orbit" aria-hidden="true" />
        </div>
        <div className="pf-who">
          <p className="hub-eyebrow">{role}</p>
          {account ? (
            <h1 className="pf-fixed-name">{user.name}</h1>
          ) : (
            <form className="pf-name" onSubmit={(e) => { e.preventDefault(); if (name.trim()) save({ name: name.trim() }); }}>
              <label className="sr-only" htmlFor="pf-name">Your name</label>
              <input id="pf-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
              <button type="submit" className="hub-pill" disabled={!name.trim() || name.trim() === user.name}>Save name</button>
            </form>
          )}
          <p className="pf-mail">{user.guest ? "You are learning as a guest. Your progress is kept in this browser." : user.email || "No email added"}</p>
          <div className="pf-tints" role="radiogroup" aria-label="Your colour">
            {TINTS.map((t) => (
              <button key={t} type="button" role="radio" aria-checked={tint === t} aria-label={t}
                      className={`pf-tint tint-${t}${tint === t ? " on" : ""}`} onClick={() => { setTint(t); save({ tint: t }); }} />
            ))}
          </div>
        </div>
        <div className="pf-progress">
          <Ring share={share} />
          <span className="pf-progress-text"><strong>{Math.round(share * 100)}%</strong><small>of the lessons watched</small></span>
        </div>
        <span className={`pf-saved${saved ? " on" : ""}`} role="status">{saved ? "Saved" : ""}</span>
      </div>

      <div className="pf-stats">
        {[
          { n: done.length, label: done.length === 1 ? "lesson watched" : "lessons watched", icon: "m5 12.5 4.5 4.5L19 7.5" },
          { n: going.length, label: "in progress", icon: "M8 5.5v13l11-6.5z" },
          { n: minutes, label: minutes === 1 ? "minute of signing" : "minutes of signing", icon: "M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" },
        ].map((s, i) => (
          <div key={s.label} className="stat-card spot" data-reveal style={{ transitionDelay: `${i * 0.08}s` }}>
            <span className="stat-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={s.icon} /></svg></span>
            <strong>{lessons ? s.n : ""}</strong>
            <span>{s.label}</span>
          </div>
        ))}
      </div>

      <div className="pf-section">
        <div className="section-head left" data-reveal>
          <h2>{going.length ? "Continue watching" : "Your lessons"}</h2>
        </div>
        <div className="pf-lessons">
          {(going.length ? going : list).map((l, i) => {
            const total = secs(l);
            const part = seen.watched[l.folder] ? 1 : total ? Math.min(1, (seen.pos[l.folder] || 0) / total) : 0;
            return (
              <Link key={l.folder} href={watchPath(l)} className="pf-lesson spot" data-reveal style={{ transitionDelay: `${i * 0.06}s` }}>
                <span className="pf-art"><Art kind={artFor(l)} id={`pf-${l.folder}`} />{total ? <span className="wl-len">{clock(total)}</span> : null}</span>
                <span className="pf-lesson-text">
                  <small>{l.grade}</small>
                  <strong>{l.title}</strong>
                  <span className="pf-bar"><i style={{ width: `${part * 100}%` }} /></span>
                  <small>{seen.watched[l.folder] ? "Watched" : part > 0 ? `${Math.round(part * 100)} percent watched` : "Not started"}</small>
                </span>
              </Link>
            );
          })}
          {lessons && !list.length && <p className="hub-sub">There are no lessons on the site yet.</p>}
        </div>
      </div>

      <div className="pf-links" data-reveal>
        <Link href="/home" className="cta">Go to the lessons <Hand /></Link>
        <Link href="/settings" className="hub-pill">Settings</Link>
        <Link href="/logout" className="hub-pill">Log out</Link>
      </div>
    </section>
  );
}

export default function Profile() {
  return <Hub trail={[{ label: "Profile" }]}>{(user) => <ProfileBody user={user} />}</Hub>;
}
