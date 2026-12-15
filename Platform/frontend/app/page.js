"use client";
// The first page. Begin Learning, a click anywhere, a key (Enter, Space, arrow down), scrolling down or a swipe up
// slides it up like a window and opens the login (or the home page, for a learner already signed in).
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Silk from "../components/Silk";
import Logo from "../components/Logo";
import Hand from "../components/Hand";
import { ThemeToggle } from "../components/Navbar";
import { getUser, homeFor } from "../lib/session";

export default function Landing() {
  const router = useRouter();
  const [lifted, setLifted] = useState(false);
  const touchY = useRef(null);
  const cover = useRef(null);

  useEffect(() => {
    router.prefetch("/login");
    router.prefetch("/home");
    cover.current?.focus({ preventScroll: true });
  }, [router]);

  function go() {
    if (lifted) return;
    setLifted(true);
    const who = getUser();
    const next = who ? homeFor(who) : "/login";
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => router.push(next), still ? 0 : 650);
  }

  return (
    <section
      ref={cover}
      className={`cover${lifted ? " lifted" : ""}`}
      role="button"
      tabIndex={0}
      aria-label="Ishaara AI. Begin learning"
      onClick={go}
      onKeyDown={(e) => { if (["Enter", " ", "ArrowDown", "PageDown"].includes(e.key)) { e.preventDefault(); go(); } }}
      onWheel={(e) => { if (e.deltaY > 20) go(); }}
      onTouchStart={(e) => { touchY.current = e.touches[0].clientY; }}
      onTouchEnd={(e) => {
        const y = e.changedTouches[0].clientY;
        if (touchY.current != null && touchY.current - y > 40) go();
        touchY.current = null;
      }}
    >
      <Silk />
      <div className="hub-lights" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
      <ThemeToggle className="corner-theme" />
      <div className="glass spot">
        <div className="hero">
          <h1 className="logo"><Logo id="landing" /></h1>
          <p className="motto">Learning that speaks with your hands</p>
          <button className="cta" type="button" onClick={(e) => { e.stopPropagation(); go(); }}>
            Begin Learning <Hand />
          </button>
        </div>
        <div className="stage">
          <div className="window">
            <i className="halo" aria-hidden="true" />
            <img src="/assets/people.png" alt="Five people signing in sign language" />
          </div>
        </div>
      </div>
    </section>
  );
}
