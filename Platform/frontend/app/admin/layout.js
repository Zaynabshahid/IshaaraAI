"use client";
// The admin pages: the silk with a few drifting lights, the navigation bar of the site (the admin pages, light and
// dark, the admin's menu) and the admin signed in.
// Only for an admin account (checked with the database); anyone else goes to the login. The data (the lessons and
// the uploaded videos) is read again every few seconds, so what another admin changes shows here too.
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Silk from "../../components/Silk";
import Icon from "../../components/Icon";
import Navbar from "../../components/Navbar";
import { AdminContext } from "../../components/AdminContext";
import { getUser, signIn as remember, signOut as forget } from "../../lib/session";
import { dbReady, NOT_READY, myProfile, listUploads, signOutEverywhere } from "../../lib/db";

export default function AdminLayout({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const last = useRef("");

  const refresh = useCallback(async () => {
    try {
      const [r, uploads] = await Promise.all([fetch("/api/lessons?all=1", { cache: "no-store" }), listUploads()]);
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(body.error || "The lessons could not be read.");
      const next = { lessons: body.filter((l) => !l.uploaded), uploads };
      const text = JSON.stringify(next);
      if (text !== last.current) { last.current = text; setData(next); }   // nothing changed: nothing is redrawn
      setError("");
    } catch (e) { setError(e.message); }
  }, []);

  // only an admin account, checked with the database (not just what this browser remembers)
  useEffect(() => {
    if (!dbReady) { setUser({ name: "Admin" }); setError(NOT_READY); return; }
    let gone = false;
    myProfile().then((me) => {
      if (gone) return;
      // forget what this browser remembers too, or the login would send it straight back here
      if (!me || (me.role !== "admin" && me.role !== "manager")) { forget(); router.replace("/login?as=admin"); return; }
      const tint = getUser()?.tint;                      // the avatar colour chosen on the Profile page
      remember({ id: me.id, name: me.name, email: me.email, role: me.role, ...(tint ? { tint } : {}) });
      setUser({ ...me, ...(tint ? { tint } : {}) });
      refresh();
    }).catch((e) => { if (!gone) { setUser({ name: "Admin" }); setError(e.message); } });
    return () => { gone = true; };
  }, [router, refresh]);

  // what other admins change: read again every 10 seconds, and when the page comes back into view
  useEffect(() => {
    if (!user || !dbReady) return;
    const again = () => { if (!document.hidden) refresh(); };
    const timer = setInterval(again, 10000);
    window.addEventListener("focus", again);
    return () => { clearInterval(timer); window.removeEventListener("focus", again); };
  }, [user, refresh]);

  if (!user) return <div className="admin" />;

  return (
    <AdminContext.Provider value={{ user, data, refresh }}>
      <div className="admin">
        <Silk />
        <div className="hub-lights" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
        <Navbar variant="admin" user={user} onSignOut={async () => { await signOutEverywhere(); router.push("/login?as=admin"); }} />
        <main className="admin-main">
          {error && <p className="admin-error" role="alert"><Icon name="alert" /> {error}</p>}
          {children}
        </main>
      </div>
    </AdminContext.Provider>
  );
}
