"use client";
// Log out: forgets who is signed in on this browser (the progress and settings stay), waves goodbye, and offers to
// sign in again.
import { useEffect, useState } from "react";
import Link from "next/link";
import Hub from "../../components/Hub";
import Hand from "../../components/Hand";
import { getUser } from "../../lib/session";
import { signOutEverywhere } from "../../lib/db";

export default function Logout() {
  const [name, setName] = useState(null);

  useEffect(() => {
    const who = getUser();
    signOutEverywhere().finally(() => {
      setName(who?.name || "");
      window.dispatchEvent(new Event("ishaara-user"));
    });
  }, []);

  return (
    <Hub open>
      <section className="page bye">
        {name !== null && (
          <div className="bye-card glass-panel">
            <span className="bye-hand" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M18 11V6a2 2 0 0 0-4 0" /><path d="M14 10V4a2 2 0 0 0-4 0v2" /><path d="M10 10.5V6a2 2 0 0 0-4 0v8" />
                <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
              </svg>
            </span>
            <p className="hub-eyebrow">You have logged out</p>
            <h1>See you soon{name ? `, ${name}` : ""}!</h1>
            <p className="hub-sub">Your progress and settings are still kept in this browser for next time.</p>
            <div className="bye-actions">
              <Link href="/login" className="cta">Sign in again <Hand /></Link>
              <Link href="/" className="hub-pill">Back to the first page</Link>
            </div>
          </div>
        )}
      </section>
    </Hub>
  );
}
