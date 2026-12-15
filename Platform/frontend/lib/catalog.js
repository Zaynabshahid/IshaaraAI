// The grades and subjects of the site, and which lessons belong to each. A lesson's place comes from its "grade", for
// example "Grade 4 Science" (an uploaded video: the class and subject chosen when it was uploaded).
import { useEffect, useState } from "react";

export const GRADES = [
  { n: 4, ready: true, note: "Science and Maths" },
  { n: 5, ready: false, note: "Lessons on the way" },
  { n: 6, ready: false, note: "Lessons on the way" },
];

export const SUBJECTS = [
  { key: "science", name: "Science", note: "Space, living things and the world around us" },
  { key: "maths", name: "Maths", note: "Numbers, shapes and measuring" },
];

const SUBJECT_NAMES = { science: "science", maths: "maths", math: "maths", mathematics: "maths" };

export function placeOf(lesson) {
  const m = /grade\s*(\d+)\s*(.*)/i.exec(lesson?.grade || "");
  if (!m) return { grade: null, subject: "" };
  return { grade: Number(m[1]), subject: SUBJECT_NAMES[m[2].trim().toLowerCase()] || m[2].trim().toLowerCase() };
}

// The lessons on the site, from /api/lessons: without those an admin has hidden or deleted, and with the uploaded
// videos. Asked for again every few seconds and when the page comes back into view, so that what an admin changes
// reaches a page that is already open. lessons is null until the first answer.
export function useLessons() {
  const [lessons, setLessons] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let gone = false;
    let last = "";
    const load = () => {
      if (document.hidden) return;
      fetch("/api/lessons", { cache: "no-store" })
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error())))
        .then((text) => {
          if (gone) return;
          setError("");
          if (text === last) return;                    // nothing changed: keep the same list
          last = text;
          setLessons(JSON.parse(text));
        })
        .catch(() => { if (!gone) setError("The lessons could not be loaded. Please try again."); });
    };
    load();
    const timer = setInterval(load, 8000);
    window.addEventListener("focus", load);
    document.addEventListener("visibilitychange", load);
    return () => {
      gone = true;
      clearInterval(timer);
      window.removeEventListener("focus", load);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);
  return { lessons, error };
}

export function lessonsFor(list, grade, subject) {
  return (list || []).filter((l) => {
    const p = placeOf(l);
    return p.grade === grade && (!subject || p.subject === subject);
  });
}

export const gradeInfo = (n) => GRADES.find((g) => g.n === n) || null;
// a grade opens when it is ready or an admin has uploaded a video for it
export const gradeOpen = (list, n) => Boolean(gradeInfo(n)?.ready || lessonsFor(list, n).length);
export const subjectInfo = (key) => SUBJECTS.find((s) => s.key === key) || null;

// the page that lists a lesson with the others of its grade and subject
export function playlistPath(lesson) {
  const p = placeOf(lesson);
  return p.grade && p.subject ? `/grade/${p.grade}/${p.subject}` : "/home";
}

// Every lesson shows one video: AJ signing beside the original video ("collage"), AJ alone where that is not made, or
// an uploaded video ("video").
export const mainVersion = (lesson) => ["collage", "psl", "video"].find((k) => lesson?.versions?.[k]) || "psl";
export const mainVideo = (lesson) => lesson?.versions?.[mainVersion(lesson)] || null;
export const watchedUpTo = (lesson) => store.get(`pos.${lesson.folder}.${mainVersion(lesson)}`, 0);

// the page that plays a lesson
export const watchPath = (lesson) => `/watch/${lesson.folder}`;

// the parts of a lesson, without "Part 1:" in front
export function partNames(lesson) {
  const names = [];
  for (const p of lesson.parts) {
    const name = (p.part || "").replace(/^part\s*\d+\s*:\s*/i, "").trim();
    if (!p.card && name && !names.includes(name)) names.push(name);
  }
  return names;
}

// what the lessons page keeps in this browser
export const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem("ishaara." + key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem("ishaara." + key, JSON.stringify(value)); } catch { /* private mode */ }
  },
};

export function clock(s) {
  if (s == null || isNaN(s)) return "";
  s = Math.floor(s);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}
