"use client";
// About us: what Ishaara AI is, why we made it, the team (with a space for each member's
// photo) and our supervisors. To add a photo, put it in public/team/ as zaynab.jpg or laiba.jpg: it appears in the
// frame on its own; until then the frame shows an empty space.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Hub from "../../components/Hub";
import Hand from "../../components/Hand";
import { useLessons } from "../../lib/catalog";

const TEAM = [
  { name: "Zaynab Shahid", photo: "/team/zaynab.jpg" },
  { name: "Laiba Riaz", photo: "/team/laiba.jpg" },
];
const GUIDES = [
  { role: "Supervisor", name: "Dr. Momina Moetesum" },
  { role: "Co-supervisor", name: "Dr. Neelma Naz" },
];

// a number that counts up when it comes into view
function Count({ to }) {
  const [n, setN] = useState(0);
  const el = useRef(null);
  useEffect(() => {
    const node = el.current;
    if (!node || to == null) return;
    if (document.documentElement.dataset.motion === "reduce") { setN(to); return; }
    let frame;
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      watch.disconnect();
      const start = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - start) / 1100);
        setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
        if (k < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    watch.observe(node);
    return () => { watch.disconnect(); cancelAnimationFrame(frame); };
  }, [to]);
  return <span ref={el}>{n}</span>;
}

function Photo({ name, src }) {
  const [ok, setOk] = useState(true);
  return (
    <span className="team-photo">
      <i className="team-ring" aria-hidden="true" />
      {ok ? (
        <img src={src} alt={name} onError={() => setOk(false)} />
      ) : (
        <span className="team-empty">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13.5" r="3.5" /></svg>
          <small>Photo</small>
        </span>
      )}
    </span>
  );
}

export default function About() {
  const { lessons } = useLessons();
  return (
    <Hub open>
      <section className="page about">
        <div className="about-hero">
          <div className="about-copy" data-reveal>
            <p className="hub-eyebrow">About us</p>
            <h1 className="shine-text">Every lesson, in your language</h1>
            <p className="hub-sub">
              Ishaara AI brings Science and Mathematics lessons for Grades 4 to 6 to deaf and hard of hearing students, signed
              in Pakistan Sign Language, with captions in English and Urdu.
            </p>
            <p className="about-meaning"><strong>Ishaara</strong> means a sign, or a gesture, in Urdu.</p>
            <div className="about-actions">
              <Link href="/home" className="cta">Start learning <Hand /></Link>
              <Link href="/faqs" className="hub-pill">Read the FAQs</Link>
            </div>
          </div>
          <div className="about-art" data-reveal>
            <div className="window float">
              <i className="halo" />
              <img src="/assets/people.webp" alt="People signing in sign language" />
            </div>
          </div>
        </div>

        <div className="about-stats">
          {[
            { value: lessons ? lessons.length : null, label: "lessons on the site" },
            { value: 3, label: "grades, 4 to 6" },
            { value: 2, label: "subjects, Science and Maths" },
            { value: 2, label: "caption languages, English and Urdu" },
          ].map((s, i) => (
            <div key={s.label} className="stat-card spot" data-reveal style={{ transitionDelay: `${i * 0.08}s` }}>
              <strong>{s.value == null ? "" : <Count to={s.value} />}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>

        <div className="about-why glass-panel spot" data-reveal>
          <div>
            <p className="hub-eyebrow">Why we made it</p>
            <h2>Every child should be able to learn in their own language</h2>
          </div>
          <p>
            Deaf students in Pakistan have very few curriculum lessons in Pakistan Sign Language. Most lessons are spoken, and
            captions alone are hard to follow for a child whose first language is sign. We are building a library of short,
            curriculum based lessons that a deaf student can watch at home or at school, in sign, at their own pace.
          </p>
        </div>

        <div className="about-team">
          <div className="section-head" data-reveal>
            <p className="hub-eyebrow">The team</p>
            <h2>The people behind Ishaara AI</h2>
          </div>
          <div className="team">
            {TEAM.map((m, i) => (
              <article key={m.name} className="team-card spot" data-reveal style={{ transitionDelay: `${i * 0.12}s` }}>
                <Photo name={m.name} src={m.photo} />
                <h3>{m.name}</h3>
                <p>BS Computer Science, NUST</p>
              </article>
            ))}
          </div>
          <div className="guides" data-reveal>
            {GUIDES.map((g) => (
              <div key={g.role} className="guide">
                <small>{g.role}</small>
                <strong>{g.name}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>
    </Hub>
  );
}
