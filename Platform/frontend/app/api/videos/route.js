// The admin's video files (Cloudflare R2), for the admin pages. Every request carries the admin's Supabase session
// (Authorization: Bearer <token>); the database is asked whether that account is an admin before anything is done.
//   { action: "upload", name, type, size }  -> { key, url }   a link to send one new file to
//   { action: "links", keys }               -> { links }      links to play videos (the hidden ones too)
//   { action: "delete", id }                -> { ok }         deletes an uploaded video: its file and its details
//   { action: "discard", key }              -> { ok }         deletes a file whose details were never saved
import { createClient } from "@supabase/supabase-js";
import { r2Ready, R2_NOT_READY, uploadLink, playLinks, deleteFile } from "../../../lib/r2";

export const dynamic = "force-dynamic";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const TYPES = ["mp4", "mov", "m4v", "webm", "mkv"];
const MAX_BYTES = 4 * 1024 ** 3;                             // 4 GB (one R2 upload can be up to 5 GB)

const fail = (error, status = 400) => Response.json({ error }, { status });
const safeName = (name) => String(name || "video").normalize("NFKD").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(-80) || "video";

// the database, as the person who sent the request (so its rules apply to them), if they are an admin
async function asAdmin(request) {
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!URL_ || !KEY || !token) return null;
  const db = createClient(URL_, KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user } = {}, error } = await db.auth.getUser(token);
  if (error || !user) return null;
  const { data: me } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return me?.role === "admin" || me?.role === "manager" ? db : null;
}

export async function POST(request) {
  if (!r2Ready) return fail(R2_NOT_READY, 503);
  let body;
  try { body = await request.json(); } catch { return fail("Bad request"); }
  const db = await asAdmin(request);
  if (!db) return fail("Only an admin who is signed in can do this. Please sign in again.", 403);

  try {
    if (body.action === "upload") {
      const ext = String(body.name || "").split(".").pop().toLowerCase();
      if (!TYPES.includes(ext)) return fail(`Please choose a video (${TYPES.map((t) => "." + t).join(", ")}).`);
      if (!(body.size > 0)) return fail("The video is empty.");
      if (body.size > MAX_BYTES) return fail("The video is larger than 4 GB.");
      const key = `videos/${crypto.randomUUID()}/${safeName(body.name)}`;
      return Response.json({ key, url: await uploadLink(key, String(body.type || "application/octet-stream")) });
    }

    if (body.action === "links") {
      const keys = (Array.isArray(body.keys) ? body.keys : []).filter((k) => typeof k === "string" && k.startsWith("videos/")).slice(0, 500);
      return Response.json({ links: await playLinks(keys) });
    }

    if (body.action === "delete") {
      const { data: row, error } = await db.from("videos").select("id,storage_path").eq("id", body.id).maybeSingle();
      if (error) return fail(error.message, 500);
      if (!row) return fail("That video is not in the database any more.", 404);
      await deleteFile(row.storage_path);
      const del = await db.from("videos").delete().eq("id", row.id);
      if (del.error) return fail(del.error.message, 500);
      return Response.json({ ok: true });
    }

    if (body.action === "discard") {
      const key = String(body.key || "");
      if (!key.startsWith("videos/")) return fail("Bad request");
      const { data: used } = await db.from("videos").select("id").eq("storage_path", key).maybeSingle();
      if (used) return fail("That file belongs to a saved video.", 409);
      await deleteFile(key);
      return Response.json({ ok: true });
    }

    return fail("Unknown action");
  } catch (e) {
    console.error("videos:", e);
    return fail("The video storage did not answer. Please try again.", 502);
  }
}
