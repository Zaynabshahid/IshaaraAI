"use client";
// The effects of the whole site, in one place:
//   the settings: follow the device's light or dark when the learner chose "as the device", and other open tabs
//   a soft light that follows the pointer over cards marked .spot (and the admin's cards)
//   a ripple where a button is pressed (the glass buttons of every page, the admin's too)
//   parts marked data-reveal rise into view as they are scrolled to
// Nothing here runs when the learner turned the motion off.
import { useEffect } from "react";
import { PREFS_KEY, applyPrefs, getPrefs } from "../lib/prefs";

const still = () => document.documentElement.dataset.motion === "reduce";
const SPOT = ".spot, .acard, .lib-card, .admin .glass-card";
const RIPPLE = ".cta, .hub-pill, .ripple, .ghost, .solid, .seg button, .chips button, .role button, .login-social button";

export default function Effects() {
  useEffect(() => {
    applyPrefs(getPrefs());
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    const onScheme = () => applyPrefs(getPrefs());
    const onStorage = (e) => { if (e.key === PREFS_KEY) applyPrefs(getPrefs()); };
    scheme.addEventListener("change", onScheme);
    window.addEventListener("storage", onStorage);

    const onMove = (e) => {
      const card = e.target.closest?.(SPOT);
      if (!card || still()) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    const onDown = (e) => {
      const button = e.target.closest?.(RIPPLE);
      if (button?.disabled) return;
      if (!button || still()) return;
      const r = button.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 2.2;
      const ink = document.createElement("span");
      ink.className = "ripple-ink";
      ink.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
      button.appendChild(ink);
      setTimeout(() => ink.remove(), 700);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerdown", onDown);

    const seen = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) { entry.target.classList.add("is-in"); seen.unobserve(entry.target); }
      }
    }, { threshold: 0.12, rootMargin: "0px 0px -30px 0px" });
    const look = () => document.querySelectorAll("[data-reveal]:not(.is-in)").forEach((el) => seen.observe(el));
    look();
    const changes = new MutationObserver(look);
    changes.observe(document.body, { childList: true, subtree: true });

    return () => {
      scheme.removeEventListener("change", onScheme);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerdown", onDown);
      seen.disconnect();
      changes.disconnect();
    };
  }, []);
  return null;
}
