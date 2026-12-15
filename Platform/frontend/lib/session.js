// Who is signed in, kept in this browser only. There is no server and no account database yet: signing in just
// remembers the name, the email and the role chosen (learner or admin; never the password), so that the pages can
// greet the learner and open the admin pages for an admin.
// Before the site is used by real learners this has to be replaced by real accounts on a server.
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

export const isAdmin = (user) => Boolean(user && user.role === "admin");
export const homeFor = (user) => (isAdmin(user) ? "/admin" : "/lessons");
