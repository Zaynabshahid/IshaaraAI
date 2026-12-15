"use client";
// FAQs: the questions learners, teachers and parents ask most, with a search and a filter by topic. Each answer
// opens smoothly under its question.
import { useMemo, useState } from "react";
import Link from "next/link";
import Hub from "../../components/Hub";

const FAQS = [
  { topic: "Lessons", q: "What is Ishaara AI?", a: "Ishaara AI is a website of Science and Mathematics lessons for Grades 4 to 6. Every lesson is signed in Pakistan Sign Language by a 3D avatar, with captions in English and Urdu." },
  { topic: "Lessons", q: "Who are the lessons for?", a: "For deaf and hard of hearing students, and for the teachers and parents who help them learn." },
  { topic: "Lessons", q: "Which grades and subjects can I watch?", a: "Grade 4 Science is ready now. Grade 4 Maths, and the lessons for Grades 5 and 6, are being prepared and will appear on the site when they are ready." },
  { topic: "Lessons", q: "Who is AJ?", a: "AJ is the 3D avatar who signs every lesson. His hand, face and body movements are read from Pakistan Sign Language dictionary videos." },
  { topic: "Lessons", q: "Where do the lessons come from?", a: "Each lesson follows a topic of the curriculum and a short educational video. AJ signs the lesson beside the pictures of that video, and a link to the original video is shown under every lesson." },
  { topic: "Lessons", q: "Do the lessons have captions?", a: "Yes. Every sentence has captions in English and in Urdu." },
  { topic: "Using the site", q: "How do I start a lesson?", a: "Open Home, choose your grade, then a subject, then a lesson. The lesson to watch next is shown at the top of every subject." },
  { topic: "Using the site", q: "How do I watch in full screen?", a: "Press the full screen button at the bottom right of the player, double click the video, or press F. Press Escape to come back." },
  { topic: "Using the site", q: "Can I use the keyboard?", a: "Yes. Space or K plays and pauses, the left and right arrows go back or ahead 5 seconds, F opens full screen and M turns the sound off and on." },
  { topic: "Using the site", q: "Can I slow a lesson down?", a: "Yes. The speed button on the player changes between 0.75, 1, 1.25 and 1.5 times. You can also choose your usual speed in Settings." },
  { topic: "Using the site", q: "Is there a dark mode?", a: "Yes. Press the moon button in the bar at the top, or choose Light, Dark or the same as your device in Settings." },
  { topic: "Using the site", q: "Can I watch on a phone or tablet?", a: "Yes. The site works on phones, tablets and computers. On a phone, the menu button at the top right opens the links." },
  { topic: "Account", q: "Do I need an account?", a: "No. You can choose Continue as guest on the sign in page and start watching straight away." },
  { topic: "Account", q: "Is my progress saved?", a: "Yes, in this browser: where you stopped in every lesson and which lessons you have watched. Clearing the browser's data, or using another device, starts again." },
  { topic: "Account", q: "How do I start my progress again?", a: "Open Settings and choose Reset my progress." },
  { topic: "Account", q: "How do I log out?", a: "Open the menu with your name at the top right and choose Log out." },
];
const TOPICS = ["All", "Lessons", "Using the site", "Account"];

export default function Faqs() {
  const [topic, setTopic] = useState("All");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(0);

  const shown = useMemo(() => {
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return FAQS.map((f, i) => ({ ...f, i })).filter((f) =>
      (topic === "All" || f.topic === topic) && words.every((w) => `${f.q} ${f.a}`.toLowerCase().includes(w)));
  }, [topic, search]);

  return (
    <Hub open>
      <section className="page faqs">
        <div className="hub-intro" data-reveal>
          <p className="hub-eyebrow">FAQs</p>
          <h1>Questions and answers</h1>
          <p className="hub-sub">Everything about the lessons, the site and your progress.</p>
        </div>

        <div className="faq-tools" data-reveal>
          <label className="faq-search">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <span className="sr-only">Search the questions</span>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search the questions" />
          </label>
          <div className="seg-pills" role="tablist" aria-label="Topic">
            {TOPICS.map((t) => (
              <button key={t} type="button" role="tab" aria-selected={topic === t} onClick={() => setTopic(t)}>{t}</button>
            ))}
          </div>
        </div>

        <div className="faq-list">
          {shown.map((f, k) => {
            const isOpen = open === f.i;
            return (
              <article key={f.i} className={`faq-item spot${isOpen ? " is-open" : ""}`} style={{ animationDelay: `${k * 0.04}s` }}>
                <button type="button" className="faq-q" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : f.i)}>
                  <span className="faq-topic">{f.topic}</span>
                  <span className="faq-text">{f.q}</span>
                  <span className="faq-plus" aria-hidden="true"><i /><i /></span>
                </button>
                <div className="faq-a" role="region"><div><p>{f.a}</p></div></div>
              </article>
            );
          })}
          {!shown.length && <p className="faq-none">No question matches your search. Try other words, or ask us below.</p>}
        </div>

        <div className="faq-more glass-panel spot" data-reveal>
          <div>
            <h2>Still have a question?</h2>
            <p className="hub-sub">Send us a message and we will get back to you.</p>
          </div>
          <Link href="/contact" className="cta">Contact us <span className="cta-hand"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></svg></span></Link>
        </div>
      </section>
    </Hub>
  );
}
