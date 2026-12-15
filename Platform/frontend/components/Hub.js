"use client";
// The frame of the home, grade and subject pages: the silk behind, a floating glass bar with the small logo, where
// the learner is, and the learner's name. Without a learner signed in it goes back to the login.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Silk from "./Silk";
import Logo from "./Logo";
import { getUser, isAdmin } from "../lib/session";
import { signOutEverywhere } from "../lib/db";

function Chevron() {
  return <svg className="hub-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>;
}

export default function Hub({ trail = [], wide = false, children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const who = getUser();
    if (!who) { router.replace("/login"); return; }
    setUser(who);
  }, [router]);

  async function leave() {
    await signOutEverywhere();
    router.push("/login");
  }

  const steps = [{ label: "Home", href: "/home" }, ...trail];

  return (
    <div className="hub">
      <Silk />
      <header className="hub-top">
        <Link href="/home" className="hub-brand" title="Home"><Logo id="hub" animated={false} /></Link>
        <nav className="hub-trail" aria-label="Where you are">
          <ol>
            {steps.map((s, i) => {
              const last = i === steps.length - 1;
              return (
                <li key={`${i}-${s.label}`}>
                  {i > 0 && <Chevron />}
                  {last || !s.href ? <span aria-current={last ? "page" : undefined}>{s.label}</span> : <Link href={s.href}>{s.label}</Link>}
                </li>
              );
            })}
          </ol>
        </nav>
        {user && (
          <div className="hub-who">
            <span className="hub-avatar" aria-hidden="true">{(user.name || "L").trim().charAt(0).toUpperCase()}</span>
            <span className="hub-hello">Hello, <strong>{user.name}</strong></span>
            {isAdmin(user) && <Link href="/admin" className="hub-out">Admin</Link>}
            <button type="button" className="hub-out" onClick={leave}>{user.guest ? "Sign in" : "Sign out"}</button>
          </div>
        )}
      </header>
      <main className={`hub-main${wide ? " hub-wide" : ""}`}>{user ? (typeof children === "function" ? children(user) : children) : null}</main>
    </div>
  );
}
