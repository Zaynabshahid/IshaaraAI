// The lessons for the lessons page: the signed lessons and the uploaded videos put on the site, without those the
// admin has hidden (?all=1: every lesson and every playable upload, for the admin's preview).
import { readLessons, readHidden, listUploads, uploadAsLesson } from "../../../lib/admin-server";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const all = new URL(request.url).searchParams.get("all") === "1";
  const hidden = new Set(readHidden());
  const lessons = readLessons().map((l) => ({ ...l, hidden: hidden.has(l.folder) }));
  const uploads = listUploads().filter((u) => u.src).reverse()          // oldest first, after the signed lessons
    .map((u) => uploadAsLesson(u, 0)).filter((l) => all || !l.hidden);
  let n = lessons.reduce((m, l) => Math.max(m, l.number || 0), 0);
  uploads.forEach((l) => { l.number = ++n; });                           // numbered after the signed lessons
  const shown = [...lessons, ...uploads].filter((l) => all || !l.hidden);
  if (!all) shown.forEach((l, i) => { l.number = i + 1; });           // learners: 1, 2, 3… with no gaps where one is hidden
  return Response.json(shown, { headers: { "Cache-Control": "no-store" } });
}
