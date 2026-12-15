"use client";
// Settings: the theme (light, dark or as the device), the text size, the motion, how lessons play, and starting the
// progress again. Everything is kept in this browser and changes the site at once.
import { useEffect, useState } from "react";
import Hub from "../../components/Hub";
import { store } from "../../lib/catalog";
import { switchTheme, usePrefs } from "../../lib/prefs";

const THEMES = [
  { key: "light", name: "Light", note: "Silver and periwinkle" },
  { key: "dark", name: "Dark", note: "Deep indigo, easy at night" },
  { key: "system", name: "Same as my device", note: "Follows your device" },
];
const SPEEDS = [0.75, 1, 1.25, 1.5];

function Switch({ on, onChange, label }) {
  return (
    <label className="switch big">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch-track" aria-hidden="true"><i /></span>
      <span className="sr-only">{label}</span>
    </label>
  );
}

export default function Settings() {
  const [prefs, setPrefs] = usePrefs();
  const [autoplay, setAutoplay] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [toast, setToast] = useState("");
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    setAutoplay(store.get("autoplay", true));
    setSpeed(store.get("speed", 1));
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 1800);
    return () => clearTimeout(t);
  }, [toast]);

  const saved = (what) => setToast(what);

  function reset() {
    try {
      Object.keys(localStorage).filter((k) => k.startsWith("ishaara.pos.")).forEach((k) => localStorage.removeItem(k));
      ["ishaara.watched", "ishaara.lesson"].forEach((k) => localStorage.removeItem(k));
    } catch { /* nothing kept */ }
    setConfirm(false);
    saved("Your progress was reset");
  }

  return (
    <Hub open trail={[{ label: "Settings" }]}>
      <section className="page settings">
        <div className="hub-intro" data-reveal>
          <p className="hub-eyebrow">Settings</p>
          <h1>Make Ishaara AI yours</h1>
          <p className="hub-sub">Your choices are kept in this browser and change the site at once.</p>
        </div>

        <div className="set-card glass-panel spot" data-reveal>
          <div className="set-head">
            <h2>Appearance</h2>
            <p>Choose how the site looks.</p>
          </div>
          <div className="theme-tiles" role="radiogroup" aria-label="Theme">
            {THEMES.map((t) => (
              <button key={t.key} type="button" role="radio" aria-checked={prefs.theme === t.key}
                      className={`theme-tile${prefs.theme === t.key ? " on" : ""}`}
                      onClick={(e) => { if (t.key === "system") setPrefs({ theme: "system" }); else switchTheme(t.key, e); saved(`${t.name} theme`); }}>
                <span className={`tile-preview p-${t.key}`} aria-hidden="true">
                  <i className="tp-bar" /><i className="tp-card" /><i className="tp-card two" /><i className="tp-dot" />
                </span>
                <strong>{t.name}</strong>
                <small>{t.note}</small>
                <span className="tile-check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></span>
              </button>
            ))}
          </div>
          <div className="set-row">
            <span><strong>Text size</strong><small>Larger text on the lesson pages</small></span>
            <div className="seg-pills" role="radiogroup" aria-label="Text size">
              {[["normal", "Standard"], ["large", "Large"]].map(([k, label]) => (
                <button key={k} type="button" role="radio" aria-checked={prefs.text === k} onClick={() => { setPrefs({ text: k }); saved(`${label} text`); }}>{label}</button>
              ))}
            </div>
          </div>
          <div className="set-row">
            <span><strong>Animations</strong><small>Turn off movement and effects on the whole site</small></span>
            <Switch label="Animations" on={prefs.motion !== "reduce"} onChange={(on) => { setPrefs({ motion: on ? "full" : "reduce" }); saved(on ? "Animations on" : "Animations off"); }} />
          </div>
        </div>

        <div className="set-card glass-panel spot" data-reveal>
          <div className="set-head">
            <h2>Lessons</h2>
            <p>How the lessons play.</p>
          </div>
          <div className="set-row">
            <span><strong>Play the next lesson</strong><small>When a lesson ends, the next one starts</small></span>
            <Switch label="Play the next lesson" on={autoplay} onChange={(on) => { setAutoplay(on); store.set("autoplay", on); saved(on ? "Next lesson plays on" : "Next lesson waits"); }} />
          </div>
          <div className="set-row">
            <span><strong>Usual speed</strong><small>The speed every lesson starts at</small></span>
            <div className="seg-pills" role="radiogroup" aria-label="Usual speed">
              {SPEEDS.map((s) => (
                <button key={s} type="button" role="radio" aria-checked={speed === s} onClick={() => { setSpeed(s); store.set("speed", s); saved(`Speed ${s}x`); }}>{s}x</button>
              ))}
            </div>
          </div>
        </div>

        <div className="set-card glass-panel spot" data-reveal>
          <div className="set-head">
            <h2>Your progress</h2>
            <p>Where you stopped in every lesson, and which lessons you have watched.</p>
          </div>
          <div className="set-row">
            <span><strong>Reset my progress</strong><small>Start every lesson again. This cannot be undone</small></span>
            {confirm ? (
              <span className="set-confirm">
                <button type="button" className="hub-pill danger" onClick={reset}>Yes, reset</button>
                <button type="button" className="hub-pill" onClick={() => setConfirm(false)}>Cancel</button>
              </span>
            ) : (
              <button type="button" className="hub-pill" onClick={() => setConfirm(true)}>Reset</button>
            )}
          </div>
        </div>

        <div className={`toast${toast ? " on" : ""}`} role="status" aria-live="polite">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>{toast}
        </div>
      </section>
    </Hub>
  );
}
