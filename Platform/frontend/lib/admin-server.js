// The admin's data, kept as files until the backend (Platform/backend) is built:
//   data/lessons.json        the lessons on the site (made by build_site.py)
//   data/hidden.json         the lessons hidden from learners (by Remove a video), shown again by removing them here
//   data/removed.json        the signed lessons deleted from the website (by Remove a video). Only the website forgets
//                            them: their video files stay on this computer. Take a folder out of this list to bring it back
//   Platform/uploads/<id>/   each uploaded video, with upload.json about it; kept out of git (the videos may be
//                            someone else's, like the YouTube videos the lessons use)
// Server only. The admin pages have no real sign-in yet, so these routes answer only to this computer
// (npm run dev listens on localhost).
import fs from "node:fs";
import path from "node:path";

export const FRONTEND = process.cwd();                         // npm runs in Platform/frontend
export const PROJECT = path.resolve(FRONTEND, "..", "..");
export const UPLOADS = path.join(PROJECT, "Platform", "uploads");
const LESSONS = path.join(FRONTEND, "data", "lessons.json");
const HIDDEN = path.join(FRONTEND, "data", "hidden.json");
const REMOVED = path.join(FRONTEND, "data", "removed.json");

export const VIDEO_TYPES = [".mp4", ".mov", ".m4v", ".webm", ".mkv"];
export const MAX_BYTES = 4 * 1024 ** 3;                        // 4 GB

const readJson = (file, fallback) => { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; } };

export function isLocal(request) {
  const host = (request.headers.get("host") || "").replace(/:\d+$/, "").toLowerCase();
  return ["localhost", "127.0.0.1", "[::1]", "::1"].includes(host);
}
export const notLocal = () => Response.json({ error: "The admin works only on this computer for now." }, { status: 403 });

// the lessons on the website: those in lessons.json that an admin has not deleted
export function readLessons() {
  const removed = new Set(readRemoved());
  return readJson(LESSONS, []).filter((l) => !removed.has(l.folder));
}
export function readRemoved() { return readJson(REMOVED, []); }
// delete a signed lesson from the website (for learners and admins); its video files are not touched
export function removeLesson(folder) {
  if (!readLessons().some((l) => l.folder === folder)) return false;
  fs.mkdirSync(path.dirname(REMOVED), { recursive: true });
  fs.writeFileSync(REMOVED, JSON.stringify([...new Set([...readRemoved(), folder])].sort(), null, 1) + "\n");
  writeHidden(readHidden().filter((f) => f !== folder));
  return true;
}
export function readHidden() { return readJson(HIDDEN, []); }
export function writeHidden(list) {
  fs.mkdirSync(path.dirname(HIDDEN), { recursive: true });
  fs.writeFileSync(HIDDEN, JSON.stringify([...new Set(list)].sort(), null, 1) + "\n");
}

export const validId = (id) => typeof id === "string" && /^[0-9]{8}-[0-9]{6}_[a-z0-9-]{1,60}$/.test(id);

export function listUploads() {
  if (!fs.existsSync(UPLOADS)) return [];
  return fs.readdirSync(UPLOADS)
    .filter(validId)
    .map((id) => readJson(path.join(UPLOADS, id, "upload.json"), null))
    .filter(Boolean)
    .map((u) => ({ ...u, on_site: Boolean(u.src) && u.on_site !== false }))   // on the site unless the admin hid it
    .sort((a, b) => (a.uploaded_at < b.uploaded_at ? 1 : -1));
}

// a short summary of every lesson, for the admin pages
export function lessonSummaries() {
  const hidden = new Set(readHidden());
  return readLessons().map((l) => ({
    folder: l.folder,
    number: l.number,
    title: l.title,
    grade: l.grade,
    sentences: l.sentences,
    hidden: hidden.has(l.folder),
    versions: Object.fromEntries(Object.entries(l.versions).map(([k, v]) => [k, v ? { seconds: v.seconds, src: v.src } : null])),
  }));
}

export function slug(text) {
  return String(text || "video").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "video";
}

// Every uploaded video is on the site for learners as soon as it is uploaded, as a lesson of its own: just the video,
// without versions or sentences. The admin can hide it (upload.json "on_site": false). Only .mp4 uploads can be
// played in the browser, so only they are shown.
export function setUploadOnSite(id, onSite) {
  const file = path.join(UPLOADS, id, "upload.json");
  const u = readJson(file, null);
  if (!u) return null;
  if (onSite && !u.src) throw new Error("Only MP4 videos can be put on the site.");
  u.on_site = Boolean(onSite);
  fs.writeFileSync(file, JSON.stringify(u, null, 1) + "\n");
  return u;
}

export function uploadAsLesson(u, number) {
  return {
    number,
    folder: `upload-${u.id}`,
    title: u.title,
    grade: [u.grade, u.subject].filter(Boolean).join(" "),
    chapter: u.chapter || "",
    sources: u.source_url ? [{ url: u.source_url, title: "", channel: "" }] : [],
    sentences: 0,
    parts: [],
    uploaded: true,
    hidden: !u.on_site,
    versions: { video: { src: u.src, seconds: u.seconds || null, starts: {} } },
  };
}
