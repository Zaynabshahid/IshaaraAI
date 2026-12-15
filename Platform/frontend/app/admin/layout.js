"use client";
// The admin pages: the silk, a glass bar with the small logo, the admin pages and the admin signed in.
// Only for an admin signed in; anyone else goes to the login.
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Silk from "../../components/Silk";
import Logo from "../../components/Logo";
import Icon from "../../components/Icon";
import { AdminContext } from "../../components/AdminContext";
import { getUser, isAdmin, signOut } from "../../lib/session";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: "home" },
  { href: "/admin/upload", label: "Upload", icon: "upload" },
  { href: "/admin/remove", label: "Remove", icon: "remove" },
  { href: "/admin/library", label: "Library", icon: "library" },
];

export default function AdminLayout({ children }) {
  const router = useRouter();
  const here = usePathname();
  const [user, setUser] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/overview", { cache: "no-store" });
      if (!r.ok) throw new Error((await r.json()).error || "The admin data could not be read.");
      setData(await r.json());
      setError("");
    } catch (e) { setError(e.message); }
  }, []);

  useEffect(() => {
    const who = getUser();
    if (!isAdmin(who)) { router.replace("/login?as=admin"); return; }
    setUser(who);
    refresh();
  }, [router, refresh]);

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
            <button type="button" onClick={() => { signOut(); router.push("/login?as=admin"); }}>Sign out</button>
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
