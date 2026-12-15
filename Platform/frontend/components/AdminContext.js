"use client";
// The admin signed in, and the data of the admin pages, shared by the admin layout with its pages.
import { createContext, useContext } from "react";

export const AdminContext = createContext({ user: null, data: null, refresh: async () => {} });
export const useAdmin = () => useContext(AdminContext);

export const size = (bytes) => {
  if (bytes == null) return "";
  const u = ["B", "KB", "MB", "GB"];
  let i = 0, n = bytes;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(n >= 10 || i === 0 ? 0 : 1)} ${u[i]}`;
};
export const clock = (s) => {
  if (s == null || isNaN(s)) return "";
  s = Math.round(s);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};
export const when = (iso) => {
  try { return new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }); }
  catch { return ""; }
};

// The actions of the admin pages, on the shared database (lib/db.js)
export { setOnSite, deleteUpload, setLessonHidden, deleteLesson, uploadVideo, listPeople, setRole, declineAdmin, setParts } from "../lib/db";
