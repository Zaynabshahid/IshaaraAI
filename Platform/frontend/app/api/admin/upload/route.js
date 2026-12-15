// Receives a video from Upload a video and keeps it in Platform/uploads/<id>/, with upload.json: the lesson's
// title, grade, subject, chapter, the original video's link, notes, and its status ("uploaded").
// The video comes as the request body (so that the page can show the progress); the details come in headers.
import fs from "node:fs";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { isLocal, notLocal, slug, UPLOADS, VIDEO_TYPES, MAX_BYTES } from "../../../../lib/admin-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const stamp = (d) => d.toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);   // 20261215-142233

export async function POST(request) {
  if (!isLocal(request)) return notLocal();
  let meta, name;
  try {
    meta = JSON.parse(decodeURIComponent(request.headers.get("x-meta") || "{}"));
    name = decodeURIComponent(request.headers.get("x-file-name") || "");
  } catch { return Response.json({ error: "The details of the video could not be read." }, { status: 400 }); }

  const title = String(meta.title || "").trim().slice(0, 140);
  const ext = path.extname(name).toLowerCase();
  if (!title) return Response.json({ error: "Please give the lesson a title." }, { status: 400 });
  if (!VIDEO_TYPES.includes(ext)) return Response.json({ error: `Please choose a video (${VIDEO_TYPES.join(", ")}).` }, { status: 400 });
  if (!meta.permission) return Response.json({ error: "Please confirm that the team may use this video." }, { status: 400 });
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BYTES) return Response.json({ error: "The video is larger than 4 GB." }, { status: 413 });
  if (!request.body) return Response.json({ error: "No video was sent." }, { status: 400 });

  const now = new Date();
  const id = `${stamp(now)}_${slug(title)}`;
  const folder = path.join(UPLOADS, id);
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, "video" + ext);

  let bytes = 0;
  const count = new Transform({
    transform(chunk, _enc, done) {
      bytes += chunk.length;
      done(bytes > MAX_BYTES ? new Error("too big") : null, chunk);
    },
  });
  try {
    await pipeline(Readable.fromWeb(request.body), count, fs.createWriteStream(file));
  } catch (err) {
    fs.rmSync(folder, { recursive: true, force: true });
    const big = String(err && err.message) === "too big";
    return Response.json({ error: big ? "The video is larger than 4 GB." : "The upload stopped before the end." }, { status: big ? 413 : 400 });
  }
  if (!bytes) { fs.rmSync(folder, { recursive: true, force: true }); return Response.json({ error: "The video is empty." }, { status: 400 }); }

  const record = {
    id,
    title,
    grade: String(meta.grade || "").slice(0, 40),
    subject: String(meta.subject || "").slice(0, 60),
    chapter: String(meta.chapter || "").slice(0, 140),
    source_url: String(meta.source_url || "").slice(0, 400),
    notes: String(meta.notes || "").slice(0, 2000),
    original_name: path.basename(name).slice(0, 200),
    file: "video" + ext,
    src: ext === ".mp4" ? `/media/Platform/uploads/${id}/video${ext}` : null,
    size: bytes,
    seconds: typeof meta.seconds === "number" ? Math.round(meta.seconds * 10) / 10 : null,
    uploaded_at: now.toISOString(),
    uploaded_by: String(meta.uploaded_by || "").slice(0, 80),
    status: "uploaded",
    on_site: ext === ".mp4",                                  // on the site for learners straight away (MP4 only)
  };
  fs.writeFileSync(path.join(folder, "upload.json"), JSON.stringify(record, null, 1) + "\n");
  return Response.json(record, { status: 201 });
}
