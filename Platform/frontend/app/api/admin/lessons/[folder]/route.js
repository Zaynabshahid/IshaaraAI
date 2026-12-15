// Deletes a signed lesson from the website: learners and the admin pages no longer list it.
// Its video files (made by the pipeline, kept out of git) stay on this computer; see data/removed.json.
import { isLocal, notLocal, removeLesson } from "../../../../../lib/admin-server";

export const dynamic = "force-dynamic";

export async function DELETE(request, { params }) {
  if (!isLocal(request)) return notLocal();
  const { folder } = await params;
  if (!removeLesson(folder)) return Response.json({ error: "No such lesson" }, { status: 404 });
  return Response.json({ folder, removed: true });
}
