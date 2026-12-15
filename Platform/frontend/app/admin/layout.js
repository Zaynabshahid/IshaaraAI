"use client";
// The admin pages: the silk, a glass bar with the small logo, the admin pages and the admin signed in.
// Only for an admin account (checked with the database); anyone else goes to the login. The data (the lessons and
// the uploaded videos) is read again every few seconds, so what another admin changes shows here too.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Silk from "../../components/Silk";
import Logo from "../../components/Logo";
import Icon from "../../components/Icon";
import { AdminContext } from "../../components/AdminContext";
import { signIn as remember } from "../../lib/session";
import { dbReady, NOT_READY, myProfile, listUploads, signOutEverywhere } from "../../lib/db";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: "home" },
  { href: "/admin/upload", label: "Upload", icon: "upload" },
  { href: "/admin/remove", label: "Remove", icon: "remove" },
  { href: "/admin/library", label: "Library", icon: "library" },
  { href: "/admin/people", label: "People", icon: "people" },
];

export default function AdminLayout({ children }) {
  const router = useRouter();
  const here = usePathname();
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
      if (!me || (me.role !== "admin" && me.role !== "manager")) { router.replace("/login?as=admin"); return; }
      remember({ id: me.id, name: me.name, email: me.email, role: me.role });
      setUser(me);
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
        <header className="admin-bar">
          <Link href="/admin" className="admin-brand" title="Dashboard"><Logo id="admin" animated={false} /></Link>
          <span className="admin-chip">Admin</span>
          <nav className="admin-nav" aria-label="Admin pages">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={here === n.href ? "on" : ""} aria-current={here === n.href ? "page" : undefined}>
                <Icon name={n.icon} /><span>{n.label}</span>
              </Link>
            ))}
          </nav>
          <div className="admin-me">
            <span className="avatar" aria-hidden="true">{(user.name || "A").slice(0, 1).toUpperCase()}</span>
            <span className="me-name">{user.name}</span>
            <button type="button" onClick={async () => { await signOutEverywhere(); router.push("/login?as=admin"); }}>Sign out</button>
          </div>
        </header>
        <main className="admin-main">
          {error && <p className="admin-error" role="alert"><Icon name="alert" /> {error}</p>}
          {children}
        </main>
      </div>
    </AdminContext.Provider>
  );
}
