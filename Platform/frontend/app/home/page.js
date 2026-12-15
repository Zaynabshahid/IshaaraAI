"use client";
// The home page, opened after the login: the grades as glass cards in a deck that slides. The card in the middle
// opens its grade; a card at the side comes to the middle first. Arrows, the dots, the arrow keys, a swipe or a
// sideways scroll move the deck.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Hub from "../../components/Hub";
import Hand from "../../components/Hand";
import { GRADES, SUBJECTS, gradeOpen, lessonsFor, placeOf, store, useLessons } from "../../lib/catalog";

function Orbit() {
  return (
    <svg className="gc-orbit" viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="92" fill="none" stroke="#fff" strokeWidth="1.2" strokeDasharray="2 7" />
      <circle cx="100" cy="100" r="70" fill="none" stroke="#fff" strokeWidth="1" opacity=".7" />
      <circle cx="100" cy="8" r="5" fill="#fff" />
      <circle cx="170" cy="100" r="3.5" fill="#fff" opacity=".9" />
    </svg>
  );
}

function Arrow({ back }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={back ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
    </svg>
  );
}

export default function Home() {
  const router = useRouter();
  const { lessons } = useLessons();
  const [active, setActive] = useState(0);
  const pointerX = useRef(null);
  const swiped = useRef(false);
  const wheelAt = useRef(0);

  useEffect(() => {
    const i = GRADES.findIndex((g) => g.n === store.get("grade", 4));
    if (i > 0) setActive(i);
    GRADES.forEach((g) => router.prefetch(`/grade/${g.n}`));
  }, [router]);

  const move = (d) => setActive((a) => Math.min(GRADES.length - 1, Math.max(0, a + d)));

  function open(i) {
    if (swiped.current) { swiped.current = false; return; }
    if (i !== active) { setActive(i); return; }
    store.set("grade", GRADES[i].n);
    router.push(`/grade/${GRADES[i].n}`);
  }

  function onKey(e) {
    if (e.key === "ArrowLeft") { e.preventDefault(); move(-1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); move(1); }
  }

  function onWheel(e) {
    if (Math.abs(e.deltaX) < 24 || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
    const now = Date.now();
    if (now - wheelAt.current < 450) return;
    wheelAt.current = now;
    move(e.deltaX > 0 ? 1 : -1);
  }

  return (
    <Hub>
      {(user) => (
        <section className="home">
          <div className="hub-intro">
            <p className="hub-eyebrow">Hello, {user.name}</p>
            <h1>Choose your grade</h1>
            <p className="hub-sub">Slide the cards, then open a grade to begin learning.</p>
          </div>

          <div
            className="deck"
            role="group"
            aria-roledescription="carousel"
            aria-label="Grades"
            onKeyDown={onKey}
            onWheel={onWheel}
            onPointerDown={(e) => { pointerX.current = e.clientX; swiped.current = false; }}
            onPointerUp={(e) => {
              if (pointerX.current == null) return;
              const dx = e.clientX - pointerX.current;
              pointerX.current = null;
              if (Math.abs(dx) > 45) { swiped.current = true; move(dx < 0 ? 1 : -1); }
            }}
          >
            {GRADES.map((g, i) => {
              const offset = i - active;
              const mine = lessonsFor(lessons, g.n);
              const count = mine.length;
              const isOpen = gradeOpen(lessons, g.n);
              const names = SUBJECTS.filter((s) => mine.some((l) => placeOf(l).subject === s.key)).map((s) => s.name);
              const note = g.ready || !isOpen ? g.note : names.join(" and ") || "New lessons";
              return (
                <button
                  key={g.n}
                  type="button"
                  className={`grade-card g${g.n}${offset === 0 ? " is-active" : ""}${isOpen ? "" : " is-soon"}`}
                  style={{ "--o": offset, "--a": Math.abs(offset) }}
                  aria-label={`Grade ${g.n}. ${isOpen ? `${count} ${count === 1 ? "lesson" : "lessons"}` : "Coming soon"}`}
                  aria-current={offset === 0 ? "true" : undefined}
                  tabIndex={offset === 0 ? 0 : -1}
                  onClick={() => open(i)}
                >
                  <span className="gc-glow" aria-hidden="true" />
                  <span className="gc-label">Grade</span>
                  <span className="gc-figure">
                    <Orbit />
                    <span className="gc-num">{g.n}</span>
                  </span>
                  <span className="gc-note">{note}</span>
                  <span className="gc-foot">
                    {isOpen ? (
                      <>
                        <span className="gc-count">{lessons ? `${count} ${count === 1 ? "lesson" : "lessons"} ready` : ""}</span>
                        <span className="gc-open">Open <Hand /></span>
                      </>
                    ) : (
                      <span className="gc-soon">Coming soon</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="deck-nav">
            <button type="button" className="deck-arrow" onClick={() => move(-1)} disabled={active === 0} aria-label="Previous grade">
              <Arrow back />
            </button>
            <div className="deck-dots">
              {GRADES.map((g, i) => (
                <button key={g.n} type="button" className={i === active ? "on" : ""} onClick={() => setActive(i)}
                        aria-label={`Grade ${g.n}`} aria-pressed={i === active} />
              ))}
            </div>
            <button type="button" className="deck-arrow" onClick={() => move(1)} disabled={active === GRADES.length - 1} aria-label="Next grade">
              <Arrow />
            </button>
          </div>
        </section>
      )}
    </Hub>
  );
}
