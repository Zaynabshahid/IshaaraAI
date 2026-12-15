// The learner's settings, kept in this browser: the theme (light, dark or as the device), the text size and the
// motion. They are put on the <html> element as data-theme, data-text and data-motion, which the styles follow.
// public/prefs.js does the same before the page is drawn.
import { useEffect, useState } from "react";

export const PREFS_KEY = "ishaara.prefs";
export const DEFAULT_PREFS = { theme: "light", text: "normal", motion: "full" };

export function getPrefs() {
  try { return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") }; }
  catch { return { ...DEFAULT_PREFS }; }
}

export function resolveTheme(theme) {
  if (theme !== "system") return theme;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyPrefs(p) {
  const d = document.documentElement;
  d.dataset.theme = resolveTheme(p.theme);
  d.dataset.text = p.text;
  d.dataset.motion = p.motion;
}

export function setPrefs(change) {
  const p = { ...getPrefs(), ...change };
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch { /* private mode: for this visit only */ }
  applyPrefs(p);
  window.dispatchEvent(new CustomEvent("ishaara-prefs", { detail: p }));
  return p;
}

// [prefs, change]: the settings, kept up to date when they change anywhere on the page
export function usePrefs() {
  const [prefs, setState] = useState(DEFAULT_PREFS);
  useEffect(() => {
    setState(getPrefs());
    const on = (e) => setState(e.detail || getPrefs());
    window.addEventListener("ishaara-prefs", on);
    return () => window.removeEventListener("ishaara-prefs", on);
  }, []);
  return [prefs, (change) => setState(setPrefs(change))];
}

// Light or dark, with a circle that spreads from where the learner clicked (where the browser can draw it).
export function switchTheme(next, event) {
  const go = () => setPrefs({ theme: next });
  const still = document.documentElement.dataset.motion === "reduce" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || still) { go(); return; }
  const d = document.documentElement;
  d.style.setProperty("--vt-x", `${event?.clientX ?? window.innerWidth - 80}px`);
  d.style.setProperty("--vt-y", `${event?.clientY ?? 40}px`);
  document.startViewTransition(go);
}
