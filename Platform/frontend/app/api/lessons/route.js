// The lessons on the site: the signed lessons that the admins have not hidden or deleted, then the uploaded videos
// on the site (oldest first), numbered 1, 2, 3… The hidden and deleted lessons and the uploads come from the shared
// database, so every computer shows the same list.
// ?all=1 (the admin pages): the signed lessons with "hidden" marked, the hidden ones included.
import { readLessons, readShared, videoAsLesson } from "../../../lib/lessons-server";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const all = new URL(request.url).searchParams.get("all") === "1";
  let shared = null;
  try {
    shared = await readShared();
  } catch (e) {
    console.error("lessons: the database could not be read:", e.message);
    return Response.json({ error: "The lessons could not be loaded: the database did not answer." }, { status: 502 });
  }
  const settings = shared?.settings || {};
  const lessons = (await readLessons())
    .filter((l) => !settings[l.folder]?.removed)
    .map((l) => ({ ...l, hidden: Boolean(settings[l.folder]?.hidden) }));
  const uploads = (shared?.videos || []).map(videoAsLesson);
  const shown = [...lessons, ...uploads].filter((l) => all || !l.hidden);
  shown.forEach((l, i) => { l.number = i + 1; });
  return Response.json(shown, { headers: { "Cache-Control": "no-store" } });
}
