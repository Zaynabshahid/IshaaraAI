// Everything the admin pages show: the lessons (with which are hidden) and the uploaded videos.
import { isLocal, notLocal, lessonSummaries, listUploads } from "../../../../lib/admin-server";

export const dynamic = "force-dynamic";

export async function GET(request) {
  if (!isLocal(request)) return notLocal();
  return Response.json({ lessons: lessonSummaries(), uploads: listUploads() });
}
