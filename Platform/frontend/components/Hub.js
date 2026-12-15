"use client";
// The frame of the learners' pages: the silk behind with a few drifting lights, the navigation bar, and where the
// learner is. Pages for learners only send anyone not signed in to the login; open pages (About us, FAQs, Contact
// us, Settings) are for everyone.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Silk from "./Silk";
import Navbar from "./Navbar";
import { getUser } from "../lib/session";

function Chevron() {
  return <svg className="hub-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>;
}

export default function Hub({ trail = [], wide = false, open = false, children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const read = () => {
      const who = getUser();
      if (!who && !open) { router.replace("/login"); return; }
      setUser(who);
      setChecked(true);
    };
    read();
    window.addEventListener("ishaara-user", read);        // the profile page changed the name or colour
    return () => window.removeEventListener("ishaara-user", read);
  }, [router, open]);

  const steps = trail.length ? [{ label: "Home", href: "/home" }, ...trail] : [];
  const show = checked && (user || open);

  return (
    <div className="hub">
      <Silk />
      <div className="hub-lights" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
      <Navbar user={user} />
      <main className={`hub-main${wide ? " hub-wide" : ""}`}>
        {show && steps.length > 0 && (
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
        )}
        {show ? (typeof children === "function" ? children(user) : children) : null}
      </main>
    </div>
  );
}
