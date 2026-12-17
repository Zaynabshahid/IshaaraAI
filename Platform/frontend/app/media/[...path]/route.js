// Plays the lesson videos from where the pipeline put them (they are not copied into the website: they show the
// YouTube videos and the PSL dictionary's signs). /media/<path from the project folder> serves that .mp4 file, in
// parts as the player asks, so that it can seek. Only .mp4 files inside the project folder are served.
// For running on this computer only (npm run dev): on the public website (Vercel) it answers "Not found".
import fs from "node:fs";
import path from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROJECT = path.resolve(process.cwd(), "..", "..");   // npm runs in Platform/frontend

// The file (or part of it) as a stream that reads only as fast as the browser takes it, and stops quietly when the
// browser cancels (it does, often, while seeking).
function stream(file, part) {
  const reader = fs.createReadStream(/*turbopackIgnore: true*/ file, part);
  let done = false;
  return new ReadableStream({
    start(controller) {
      reader.on("data", (chunk) => {
        if (done) return;
        try { controller.enqueue(new Uint8Array(chunk)); } catch { done = true; reader.destroy(); return; }
        if (controller.desiredSize <= 0) reader.pause();
      });
      reader.on("end", () => { if (!done) { done = true; try { controller.close(); } catch { /* already closed */ } } });
      reader.on("error", (err) => { if (!done) { done = true; try { controller.error(err); } catch { /* already closed */ } } });
    },
    pull() { reader.resume(); },
    cancel() { done = true; reader.destroy(); },
  });
}

export async function GET(request, { params }) {
  if (process.env.VERCEL) return new Response("Not found", { status: 404 });
  const { path: parts } = await params;
  const file = path.resolve(PROJECT, ...parts.map(decodeURIComponent));
  if (!file.startsWith(PROJECT + path.sep) || path.extname(file).toLowerCase() !== ".mp4") {
    return new Response("Not found", { status: 404 });
  }
  let size;
  let found = file;
  if (!fs.existsSync(/*turbopackIgnore: true*/ found)) found = inVideoFolders(path.basename(file)) || found;
  try { size = fs.statSync(/*turbopackIgnore: true*/ found).size; } catch { return new Response("Not found", { status: 404 }); }
  return serve(request, found, size);
}

// A video that is not where the playlist says (computers keep some videos in different folders) is also looked for,
// by its name, in the output and collage_prototype folders of every lesson video.
function inVideoFolders(name) {
  const videos = path.join(PROJECT, "Platform", "videos");
  let folders = [];
  try { folders = fs.readdirSync(/*turbopackIgnore: true*/ videos, { withFileTypes: true }).filter((d) => d.isDirectory()); } catch { return null; }
  for (const d of folders) {
    for (const place of ["output", "collage_prototype"]) {
      const candidate = path.join(videos, d.name, place, name);
      if (fs.existsSync(/*turbopackIgnore: true*/ candidate)) return candidate;
    }
  }
  return null;
}

function serve(request, file, size) {

  const headers = { "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Cache-Control": "no-store" };
  const range = request.headers.get("range");
  if (!range) {
    return new Response(stream(file), { status: 200, headers: { ...headers, "Content-Length": String(size) } });
  }
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  let start = m && m[1] ? parseInt(m[1], 10) : 0;
  let end = m && m[2] ? parseInt(m[2], 10) : size - 1;
  if (m && !m[1] && m[2]) { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
  end = Math.min(end, size - 1);
  if (!m || start > end || start >= size) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  return new Response(stream(file, { start, end }), {
    status: 206,
    headers: { ...headers, "Content-Length": String(end - start + 1), "Content-Range": `bytes ${start}-${end}/${size}` },
  });
}
