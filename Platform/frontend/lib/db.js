"use client";
// The shared database (Supabase), from the browser: accounts, the details of the admin's videos and the settings of
// the signed lessons. The video files themselves are in Cloudflare R2: the website's server (app/api/videos) gives an
// admin signed links to upload, play and delete them. Every laptop that runs the website with the same keys (.env.local) sees the same data, so what one admin
// uploads, hides or deletes reaches every admin and every learner.
// What each person may do is checked by the database itself (Platform/backend/supabase/schema.sql), not here.
import { createClient } from "@supabase/supabase-js";
import { signIn as remember, signOut as forget } from "./session";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
export const dbReady = Boolean(URL_ && KEY);
export const NOT_READY = "The database is not connected yet: add the Supabase keys to Platform/frontend/.env.local (see the README).";

export const supabase = dbReady ? createClient(URL_, KEY) : null;

function need() { if (!supabase) throw new Error(NOT_READY); }
function check({ data, error }) {
  if (error) throw new Error(error.message || "The database did not answer.");
  return data;
}
const kindly = (message) => {
  const m = String(message || "");
  if (/invalid login credentials/i.test(m)) return "The email or password is not right.";
  if (/email not confirmed/i.test(m)) return "Please confirm your email first: open the link in the email we sent you.";
  if (/already registered/i.test(m)) return "There is already an account with this email. Please sign in.";
  if (/failed to fetch|network/i.test(m)) return "The database could not be reached. Check the internet connection.";
  return m || "That did not work.";
};

// ------------------------------------------------------------------ accounts
// The profile of the account signed in ({ id, name, email, role }), or null.
export async function myProfile() {
  need();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;
  let { data, error } = await supabase.from("profiles").select("id,name,email,role,admin_requested").eq("id", session.user.id).maybeSingle();
  if (error && /admin_requested/.test(error.message)) {          // a database set up before admin requests existed
    ({ data, error } = await supabase.from("profiles").select("id,name,email,role").eq("id", session.user.id).maybeSingle());
  }
  if (error) throw new Error(kindly(error.message));
  return data || { id: session.user.id, name: session.user.email?.split("@")[0] || "", email: session.user.email || "", role: "learner" };
}

// Signs in; remembers the name and role in this browser for the pages. asAdmin: only an admin account may enter.
export async function signInWithEmail(email, password, asAdmin) {
  need();
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(kindly(error.message));
  const me = await myProfile();
  if (asAdmin && me?.role !== "admin" && me?.role !== "manager") {
    await supabase.auth.signOut();
    throw new Error(me?.admin_requested
      ? "Your request to be an admin is waiting: a manager has to approve it on the People page first."
      : "This account is not an admin. Sign in as a learner, or ask an admin to make you one.");
  }
  const user = { id: me.id, name: me.name || "Learner", email: me.email, role: me.role };
  remember(user);
  return user;
}

// Makes an account. Returns the user signed in, or null when Supabase first wants the email confirmed.
// wantsAdmin: an account made on the Admin side of the login. It is a learner that has asked to be an admin, and
// opens the admin pages only once an admin approves it on People; until then it is not signed in.
export async function signUpWithEmail(name, email, password, wantsAdmin = false) {
  need();
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(), password, options: { data: { name: name.trim(), ...(wantsAdmin ? { wants_admin: true } : {}) } },
  });
  if (error) throw new Error(kindly(error.message));
  if (wantsAdmin) { if (data.session) await supabase.auth.signOut(); return null; }
  if (!data.session) return null;
  const me = await myProfile();
  const user = { id: me.id, name: me.name || name.trim(), email: me.email, role: me.role };
  remember(user);
  return user;
}

export async function signOutEverywhere() {
  forget();
  if (supabase) await supabase.auth.signOut().catch(() => {});
}

// every account, for the People page (admins only)
export async function listPeople() {
  need();
  const r = await supabase.from("profiles").select("id,name,email,role,admin_requested,created_at").order("created_at", { ascending: true });
  if (r.error && /admin_requested/.test(r.error.message)) {
    throw new Error("Please run Platform/backend/supabase/schema.sql again in Supabase's SQL Editor: the database needs the admin requests.");
  }
  return check(r);
}
export async function declineAdmin(id) {
  need();
  const { error } = await supabase.rpc("decline_admin", { target: id });
  if (error) throw new Error(kindly(error.message));
}
export async function setRole(id, role) {
  need();
  const { error } = await supabase.rpc("set_role", { target: id, new_role: role });
  if (error) throw new Error(kindly(error.message));
}

// ------------------------------------------------------------------ the admin's videos
// A video as the admin pages show it (the same fields as before the database).
function asUpload(row, src) {
  return {
    id: row.id,
    title: row.title,
    grade: row.grade,
    subject: row.subject,
    chapter: row.chapter,
    source_url: row.source_url,
    notes: row.notes,
    original_name: row.original_name,
    storage_path: row.storage_path,
    size: row.size,
    seconds: row.seconds,
    uploaded_at: row.created_at,
    uploaded_by: row.uploaded_by_name,
    on_site: row.on_site && row.playable,
    playable: row.playable,
    parts: Array.isArray(row.parts) ? row.parts : [],
    src: row.playable ? src || null : null,
  };
}

// asks the website's server to do something with the video files, as the admin signed in
async function videos(body) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Please sign in again: the admin session has ended.");
  let r;
  try {
    r = await fetch("/api/videos", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify(body),
    });
  } catch { throw new Error("The website's server could not be reached."); }
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(out.error || "That did not work.");
  return out;
}

// links that play the videos (private files) for a few hours
async function signedLinks(keys) {
  if (!keys.length) return {};
  try { return (await videos({ action: "links", keys })).links || {}; } catch { return {}; }
}

// every uploaded video, newest first, with a link to watch it (admins see hidden videos too)
export async function listUploads() {
  need();
  const rows = check(await supabase.from("videos").select("*").order("created_at", { ascending: false }));
  const links = await signedLinks(rows.filter((r) => r.playable).map((r) => r.storage_path));
  return rows.map((r) => asUpload(r, links[r.storage_path]));
}

export async function setOnSite(id, onSite) {
  need();
  const row = check(await supabase.from("videos").update({ on_site: Boolean(onSite) }).eq("id", id).select("*").maybeSingle());
  if (!row) throw new Error("That video is not in the database any more.");
  if (onSite && !row.playable) throw new Error("Only MP4 videos can be put on the site.");
  const links = await signedLinks(row.playable ? [row.storage_path] : []);
  return asUpload(row, links[row.storage_path]);
}

// the parts of an uploaded video ([{ name, start }]), for "Go to a part" on the watch page
export async function setParts(id, parts) {
  need();
  const { data, error } = await supabase.from("videos").update({ parts }).eq("id", id).select("id").maybeSingle();
  if (error && /parts/.test(error.message)) throw new Error("Please run Platform/backend/supabase/schema.sql again in Supabase's SQL Editor: the database needs the parts.");
  if (error) throw new Error(kindly(error.message));
  if (!data) throw new Error("That video is not in the database any more.");
}

export async function deleteUpload(upload) {
  need();
  await videos({ action: "delete", id: upload.id });
}

// Uploads a video file, then saves its details. Returns { promise, abort }; onProgress(sent, total).
export function uploadVideo(file, meta, onProgress) {
  let req = null;
  let aborted = false;
  const promise = (async () => {
    need();
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    const type = file.type || "application/octet-stream";
    const { key: path, url } = await videos({ action: "upload", name: file.name, type, size: file.size });
    if (aborted) throw Object.assign(new Error("Cancelled"), { cancelled: true });

    // the file: sent straight to Cloudflare R2 with the signed link, so that the progress can be shown
    await new Promise((resolve, reject) => {
      req = new XMLHttpRequest();
      req.open("PUT", url);
      req.setRequestHeader("content-type", type);
      req.upload.onprogress = (ev) => { if (ev.lengthComputable) onProgress?.(ev.loaded, ev.total); };
      req.onload = () => {
        if (req.status >= 200 && req.status < 300) return resolve();
        reject(new Error(`The video storage did not take the file (${req.status}). Please try again.`));
      };
      req.onerror = () => reject(new Error("The upload could not reach the video storage. Check the internet connection, and that the R2 bucket allows uploads from this site (CORS, see the README)."));
      req.onabort = () => reject(Object.assign(new Error("Cancelled"), { cancelled: true }));
      req.send(file);
    });
    if (aborted) throw Object.assign(new Error("Cancelled"), { cancelled: true });

    // its details
    const details = {
      title: meta.title.trim().slice(0, 140),
      grade: meta.grade || "",
      subject: meta.subject || "",
      chapter: (meta.chapter || "").trim().slice(0, 140),
      source_url: (meta.source_url || "").trim().slice(0, 400),
      notes: (meta.notes || "").trim().slice(0, 2000),
      original_name: file.name.slice(0, 200),
      storage_path: path,
      size: file.size,
      seconds: typeof meta.seconds === "number" && isFinite(meta.seconds) ? Math.round(meta.seconds * 10) / 10 : null,
      playable: ext === "mp4",
      on_site: ext === "mp4",                          // on the site for learners straight away (MP4 only)
      uploaded_by_name: meta.uploaded_by || "",
      parts: meta.parts || [],
    };
    let { data: row, error } = await supabase.from("videos").insert(details).select("*").single();
    if (error && /parts/.test(error.message)) {                  // a database set up before the parts existed
      delete details.parts;
      ({ data: row, error } = await supabase.from("videos").insert(details).select("*").single());
    }
    if (error) {
      await videos({ action: "discard", key: path }).catch(() => {});
      throw new Error(kindly(error.message));
    }
    const links = await signedLinks(row.playable ? [path] : []);
    return asUpload(row, links[path]);
  })();
  return { promise, abort: () => { aborted = true; req?.abort(); } };
}

// ------------------------------------------------------------------ the signed lessons
async function saveLesson(folder, change) {
  need();
  const { data: { session } } = await supabase.auth.getSession();
  check(await supabase.from("lesson_settings").upsert({
    folder, ...change, updated_by: session?.user?.id ?? null, updated_at: new Date().toISOString(),
  }, { onConflict: "folder" }));
}
export const setLessonHidden = (folder, hidden) => saveLesson(folder, { hidden: Boolean(hidden) });
// deleted from the website for everyone; the lesson's video files stay on each computer
export const deleteLesson = (folder) => saveLesson(folder, { removed: true, hidden: false });
