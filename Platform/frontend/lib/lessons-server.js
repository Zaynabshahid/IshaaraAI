// Server only: the lessons on the site, for /api/lessons.
//   data/lessons.json   the signed lessons made by the pipeline (written by build_site.py); their videos are on this
//                       computer and are played through /media
//   the database        which signed lessons the admins have hidden or deleted, and the videos the admins uploaded
//                       (Supabase: Platform/backend/supabase/schema.sql). Read with the public key, so only what the
//                       database lets anyone see comes back: the uploaded videos that are on the site.
//   Cloudflare R2       the uploaded video files, played through signed links (lib/r2.js)
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { r2Ready, playLinks, lessonFiles } from "./r2";

const LESSONS = path.join(process.cwd(), "data", "lessons.json");     // npm runs in Platform/frontend
// Online (Vercel) the signed lessons play from Cloudflare R2, where upload_lessons.mjs puts them once the owners of the
// YouTube videos and FESF have given permission. A lesson that is not there is listed as "coming soon".
const ONLINE = Boolean(process.env.VERCEL);
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const db = URL_ && KEY ? createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } }) : null;

export async function readLessons() {
  let lessons = [];
  try { lessons = JSON.parse(fs.readFileSync(LESSONS, "utf8")); } catch { return []; }
  if (!ONLINE) return lessons;
  let there = new Set();
  let links = {};
  try {
    if (r2Ready) { there = await lessonFiles(); links = await playLinks([...there]); }
  } catch (e) { console.error("lessons: the video storage could not be read:", e.message); }
  return lessons.map((l) => {
    const versions = {};
    for (const [name, v] of Object.entries(l.versions || {})) {
      const src = links[`lessons/${l.folder}/${name}.mp4`];
      if (v && src) versions[name] = { ...v, src };
    }
    return { ...l, versions, comingSoon: !Object.keys(versions).length };
  });
}

// what the database says: { settings: { folder: { hidden, removed } }, videos: [...] }, or null without a database
export async function readShared() {
  if (!db) return null;
  const [s, v] = await Promise.all([
    db.from("lesson_settings").select("folder,hidden,removed"),
    db.from("videos").select("*").eq("on_site", true).eq("playable", true).order("created_at", { ascending: true }),
  ]);
  if (s.error) throw new Error(s.error.message);
  if (v.error) throw new Error(v.error.message);
  const src = r2Ready ? await playLinks(v.data.map((r) => r.storage_path)) : {};
  return {
    settings: Object.fromEntries(s.data.map((r) => [r.folder, r])),
    videos: v.data.filter((r) => src[r.storage_path]).map((r) => ({ ...r, src: src[r.storage_path] })),
  };
}

// An uploaded video is a lesson of its own on the site: just the video, without versions or sentences.
export function videoAsLesson(v) {
  const parts = (Array.isArray(v.parts) ? v.parts : []).filter((p) => p && p.name && typeof p.start === "number");
  return {
    number: 0,
    folder: `upload-${v.id}`,
    title: v.title,
    grade: [v.grade, v.subject].filter(Boolean).join(" "),
    chapter: v.chapter || "",
    sources: v.source_url ? [{ url: v.source_url, title: "", channel: "" }] : [],
    sentences: 0,
    parts: parts.map((p, i) => ({ id: `p${i + 1}`, part: p.name })),
    uploaded: true,
    hidden: false,
    versions: { video: { src: v.src, seconds: v.seconds || null, starts: Object.fromEntries(parts.map((p, i) => [`p${i + 1}`, p.start])) } },
  };
}
