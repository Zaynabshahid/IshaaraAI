"use client";
// The login: the two signers in an arched glass window beside a frosted glass card with the small logo, the fields,
// Sign in, other ways to sign in, a new account, and continuing as a guest.
//
// The accounts are in the shared database (Supabase Auth, lib/db.js): Create an account makes one, Sign in checks the
// email and password there (the website never keeps the password), and Admin lets in only an admin account. A guest
// has no account. Google, Facebook and X are not connected yet.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Silk from "../../components/Silk";
import Logo from "../../components/Logo";
import Hand from "../../components/Hand";
import { ThemeToggle } from "../../components/Navbar";
import { getUser, signIn, homeFor } from "../../lib/session";
import { dbReady, NOT_READY, signInWithEmail, signUpWithEmail } from "../../lib/db";

const SOCIAL = [
  {
    name: "Google",
    icon: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
    ),
  },
  {
    name: "Facebook",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="12" fill="#1877F2" />
        <path fill="#fff" d="M13.4 19.5v-6.2h2.1l.3-2.4h-2.4V9.4c0-.7.2-1.2 1.2-1.2h1.3V6.1c-.2 0-1-.1-1.9-.1-1.9 0-3.2 1.2-3.2 3.3v1.8H8.7v2.4h2.1v6.2h2.6z" />
      </svg>
    ),
  },
  {
    name: "X",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="12" fill="#14171a" />
        <path fill="#fff" d="M13.1 11.2 17.3 6.5h-1l-3.6 4.1-2.9-4.1H6.5l4.4 6.3-4.4 5h1l3.8-4.4 3.1 4.4h3.3l-4.6-6.6zm-1.4 1.5-.4-.6-3.5-5h1.5l2.9 4.1.4.6 3.7 5.3h-1.5l-3.1-4.4z" />
      </svg>
    ),
  },
];

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState("learner");
  const admin = role === "admin";
  const signup = mode === "signup";

  useEffect(() => {
    const who = getUser();
    if (who) { router.replace(homeFor(who)); return; }
    if (new URLSearchParams(window.location.search).get("as") === "admin") setRole("admin");
    router.prefetch("/home");
  }, [router]);

  function enter(user) {
    signIn(user);
    setBusy(true);
    router.push(homeFor(user));
  }

  async function submit(e) {
    e.preventDefault();
    setNote("");
    if (signup && !name.trim()) return setError("Please write your name.");
    if (!email.trim()) return setError("Please write your email.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("That email does not look right.");
    if (password.length < 6) return setError("The password needs at least 6 characters.");
    if (!dbReady) return setError(NOT_READY);
    setError("");
    setBusy(true);
    try {
      if (signup) {
        const user = await signUpWithEmail(name, email, password, admin);
        if (!user) {
          setBusy(false);
          setMode("signin");
          setPassword("");
          setNote(admin
            ? "Your admin account is made. A manager has to approve it; then sign in here."
            : "Your account is made. Please open the link in the email we sent you, then sign in.");
          return;
        }
        router.push(homeFor(user));
      } else {
        const user = await signInWithEmail(email, password, admin);
        router.push(homeFor(user));
      }
    } catch (err) {
      setBusy(false);
      setError(err.message);
    }
  }

  function switchMode(next) {
    setMode(next);
    setError("");
    setNote("");
  }

  return (
    <main className="login">
      <Silk />
      <div className="hub-lights" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
      <ThemeToggle className="corner-theme" />
      <div className="login-wrap">
        <div className="login-art" aria-hidden="true">
          <div className="window">
            <i className="halo" />
            <img src="/assets/signers.webp" alt="" />
          </div>
        </div>

        <section className="login-card spot" aria-labelledby="login-title">
          <Link href="/" className="login-logo" title="Back to the first page"><Logo id="login" /></Link>
          <div className="role" role="radiogroup" aria-label="Sign in as">
            {[["learner", "Learner"], ["admin", "Admin"]].map(([k, label]) => (
              <button key={k} type="button" role="radio" aria-checked={role === k} className={role === k ? "on" : ""}
                      onClick={() => { setRole(k); setError(""); setNote(""); }}>
                {label}
              </button>
            ))}
          </div>
          <h1 id="login-title">{signup ? (admin ? "Create admin account" : "Create account") : admin ? "Admin sign in" : "Sign in"}</h1>
          <p className="login-sub">
            {signup && admin ? "A manager approves it before you can open the admin pages." : signup ? "Join Ishaara AI and learn science in sign language." : admin ? "Upload, hide and look after the lessons." : "Welcome back! Continue your lessons."}
          </p>

          <form onSubmit={submit} noValidate>
            {signup && (
              <label className="field">
                <span className="sr-only">Your name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" />
                <svg className="field-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
              </label>
            )}
            <label className="field">
              <span className="sr-only">Email</span>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                type="email"
                autoComplete={signup ? "email" : "username"}
              />
              <svg className="field-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 6L2 7" /></svg>
            </label>
            <label className="field">
              <span className="sr-only">Password</span>
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                type={show ? "text" : "password"}
                autoComplete={signup ? "new-password" : "current-password"}
              />
              <button type="button" className="field-toggle" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide the password" : "Show the password"}>
                {show ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.9 4.2A10.9 10.9 0 0 1 12 4c7 0 10 8 10 8a17.6 17.6 0 0 1-2.2 3.3M6.6 6.6A17.4 17.4 0 0 0 2 12s3 8 10 8a9.7 9.7 0 0 0 5.4-1.6" /><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2M2 2l20 20" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3-8 10-8 10 8 10 8-3 8-10 8-10-8-10-8z" /><circle cx="12" cy="12" r="3" /></svg>
                )}
              </button>
            </label>

            {!signup && (
              <div className="login-row">
                <button type="button" className="text-link" onClick={() => setNote("Ask your teacher to reset your password. Resetting by email is not connected yet.")}>
                  Forgot password?
                </button>
              </div>
            )}

            {error && <p className="login-error" role="alert">{error}</p>}

            <button className="cta login-submit" type="submit" disabled={busy}>
              {busy ? "One moment…" : signup ? "Create account" : "Sign in"} <Hand />
            </button>
          </form>

          {!admin && <>
          <div className="login-or"><span>OR</span></div>
          <div className="login-social">
            {SOCIAL.map((s) => (
              <button key={s.name} type="button" title={`Continue with ${s.name}`} aria-label={`Continue with ${s.name}`}
                      onClick={() => setNote(`Signing in with ${s.name} is not connected yet.`)}>
                {s.icon}
              </button>
            ))}
          </div>
          {note && <p className="login-note" role="status">{note}</p>}

          <p className="login-switch">
            {signup ? "Already have an account? " : "New to Ishaara AI? "}
            <button type="button" className="text-link" onClick={() => switchMode(signup ? "signin" : "signup")}>
              {signup ? "Sign in" : "Create an account"}
            </button>
          </p>
          <button type="button" className="login-guest" onClick={() => enter({ name: "Guest", email: "", guest: true })}>
            Continue as guest
          </button>
          </>}
          {admin && <>
          {note && <p className="login-note" role="status">{note}</p>}
          <p className="login-switch">
            {signup ? "Already an admin? " : "New admin? "}
            <button type="button" className="text-link" onClick={() => switchMode(signup ? "signin" : "signup")}>
              {signup ? "Sign in" : "Create an admin account"}
            </button>
          </p>
          </>}
        </section>
      </div>
    </main>
  );
}
