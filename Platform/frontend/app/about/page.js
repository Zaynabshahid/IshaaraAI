"use client";
// About us: what Ishaara AI is, why we made it, how a lesson is made, the team (with a space for each member's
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
const STEPS = [
  { title: "Choose a lesson video", text: "We pick a short educational video that follows a topic of the Single National Curriculum.", icon: "M4 6h16v12H4zM10 9.5v5l4-2.5z" },
  { title: "Write it in signs", text: "We turn the narration into a sequence of Pakistan Sign Language signs, with captions in English and Urdu.", icon: "M5 5h14M5 10h14M5 15h9M5 20h6" },
  { title: "Read the movements", text: "Hand, face and body movements are read from Pakistan Sign Language dictionary videos.", icon: "M12 3v4M12 17v4M3 12h4M17 12h4M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" },
  { title: "AJ signs the lesson", text: "Our 3D avatar AJ performs every sign, sentence by sentence, beside the pictures of the original video.", icon: "M12 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM5 21a7 7 0 0 1 14 0" },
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
            <h1 className="shine-text">Learning that speaks with your hands</h1>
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
              <img src="/assets/people.png" alt="People signing in sign language" />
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

        <div className="about-steps">
          <div className="section-head" data-reveal>
            <p className="hub-eyebrow">How a lesson is made</p>
            <h2>From a lesson video to a signed lesson</h2>
          </div>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s.title} className="step spot" data-reveal style={{ transitionDelay: `${i * 0.1}s` }}>
                <span className="step-num">{String(i + 1).padStart(2, "0")}</span>
                <span className="step-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={s.icon} /></svg></span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="about-team">
          <div className="section-head" data-reveal>
            <p className="hub-eyebrow">The team</p>
            <h2>The people behind Ishaara AI</h2>
            <p className="hub-sub">Final Year Design Project, BS Computer Science, School of Electrical Engineering and Computer Science, NUST.</p>
          </div>
          <div className="team">
            {TEAM.map((m, i) => (
              <article key={m.name} className="team-card spot" data-reveal style={{ transitionDelay: `${i * 0.12}s` }}>
                <Photo name={m.name} src={m.photo} />
                <h3>{m.name}</h3>
                <p>BS Computer Science</p>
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
