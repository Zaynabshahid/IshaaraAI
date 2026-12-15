// Who is signed in, as this browser remembers it: the name, the email and the role (never the password), so that the
// pages can greet the learner at once. The accounts themselves are in the shared database (lib/db.js), which checks
// the password and the role: the admin pages ask the database again, and only an admin can change anything there.
// A guest has no account and is remembered here only.
const KEY = "ishaara.user";

export function getUser() {
  if (typeof window === "undefined") return null;
  try { return JSON.parse(window.localStorage.getItem(KEY)); } catch { return null; }
}

export function signIn(user) {
  try { window.localStorage.setItem(KEY, JSON.stringify(user)); } catch { /* private mode: nothing kept */ }
}

export function signOut() {
  try { window.localStorage.removeItem(KEY); } catch { /* nothing to do */ }
}

// admins and managers open the admin pages; only managers approve new admins (People)
export const isAdmin = (user) => Boolean(user && (user.role === "admin" || user.role === "manager"));
export const isManager = (user) => Boolean(user && user.role === "manager");
export const homeFor = (user) => (isAdmin(user) ? "/admin" : "/home");
