// Hides a lesson from learners, or shows it again: { folder, hidden }. Nothing is deleted.
import { isLocal, notLocal, readLessons, readHidden, writeHidden } from "../../../../lib/admin-server";

export const dynamic = "force-dynamic";

export async function POST(request) {
  if (!isLocal(request)) return notLocal();
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Bad request" }, { status: 400 }); }
  const { folder, hidden } = body || {};
  if (!readLessons().some((l) => l.folder === folder)) return Response.json({ error: "No such lesson" }, { status: 404 });
  const list = readHidden().filter((f) => f !== folder);
  if (hidden) list.push(folder);
  writeHidden(list);
  return Response.json({ folder, hidden: Boolean(hidden) });
}
