"use client";
// One grade: its subjects as two glass cards. Grades that have no lessons yet show an empty page.
import { use } from "react";
import Link from "next/link";
import Hub from "../../../components/Hub";
import Art from "../../../components/Art";
import { SUBJECTS, gradeInfo, gradeOpen, lessonsFor, useLessons } from "../../../lib/catalog";

export default function GradePage({ params }) {
  const { grade } = use(params);
  const n = Number(grade);
  const info = gradeInfo(n);
  const { lessons } = useLessons();

  if (!info) {
    return (
      <Hub trail={[{ label: "Not found" }]}>
        <section className="hub-empty">
          <h1>This page does not exist</h1>
          <Link href="/home" className="hub-pill">Back to the grades</Link>
        </section>
      </Hub>
    );
  }

  return (
    <Hub trail={[{ label: `Grade ${n}` }]}>
      {lessons === null && !info.ready ? (
        <section className="hub-blank" />
      ) : gradeOpen(lessons, n) ? (
        <section className="grade">
          <div className="hub-intro">
            <p className="hub-eyebrow">Grade {n}</p>
            <h1>Choose a subject</h1>
            <p className="hub-sub">Every lesson is signed in Pakistan Sign Language, with English and Urdu captions.</p>
          </div>

          <div className="subjects">
            {SUBJECTS.map((s, i) => {
              const count = lessonsFor(lessons, n, s.key).length;
              return (
                <Link key={s.key} href={`/grade/${n}/${s.key}`} className={`subject-card${count || lessons === null ? "" : " is-soon"}`}
                      style={{ animationDelay: `${0.15 + i * 0.12}s` }}>
                  <span className="sc-window"><Art kind={s.key === "maths" ? "maths" : "space"} id={`subject-${s.key}`} /></span>
                  <span className="sc-body">
                    <span className="sc-name">{s.name}</span>
                    <span className="sc-note">{s.note}</span>
                    <span className="sc-foot">
                      <span className="sc-count">{lessons === null ? "" : count ? `${count} ${count === 1 ? "lesson" : "lessons"}` : "Coming soon"}</span>
                      <span className="sc-go" aria-hidden="true">
                        <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                      </span>
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="hub-blank" aria-label={`Grade ${n}`} />
      )}
    </Hub>
  );
}
