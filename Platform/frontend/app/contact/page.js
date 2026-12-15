"use client";
// Contact us: a form for a question, a problem or a lesson idea. Messages are kept for the team on this computer
// (app/api/contact, data/messages.json) until the backend is built.
import { useEffect, useState } from "react";
import Link from "next/link";
import Hub from "../../components/Hub";
import Hand from "../../components/Hand";
import { getUser } from "../../lib/session";

const TOPICS = ["A question about a lesson", "Something is not working", "An idea for a lesson", "Something else"];
const MAX = 1500;

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", topic: TOPICS[0], message: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const who = getUser();
    if (who && !who.guest) setForm((f) => ({ ...f, name: who.name || "", email: who.email || "" }));
  }, []);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function send(e) {
    e.preventDefault();
    if (!form.name.trim()) return setError("Please write your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError("Please write an email we can answer.");
    if (form.message.trim().length < 10) return setError("Please write a little more in your message.");
    setError("");
    setBusy(true);
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(body.error || "The message could not be sent. Please try again.");
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Hub open>
      <section className="page contact">
        <div className="hub-intro" data-reveal>
          <p className="hub-eyebrow">Contact us</p>
          <h1>We would love to hear from you</h1>
          <p className="hub-sub">Ask a question, tell us about a problem, or suggest a lesson you would like to see.</p>
        </div>

        <div className="contact-grid">
          <aside className="contact-info">
            {[
              { icon: "M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z", title: "Where we are", text: "School of Electrical Engineering and Computer Science, NUST, Islamabad" },
              { icon: "M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", title: "When we answer", text: "We read every message and answer as soon as we can." },
              { icon: "M9.6 9.4a2.5 2.5 0 0 1 4.8.8c0 1.7-2.4 2.2-2.4 3.6M12 17h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", title: "Quick answers", text: <>Many questions are answered in the <Link href="/faqs">FAQs</Link>.</> },
            ].map((c, i) => (
              <div key={c.title} className="info-card spot" data-reveal style={{ transitionDelay: `${i * 0.08}s` }}>
                <span className="info-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={c.icon} /></svg></span>
                <span><strong>{c.title}</strong><small>{c.text}</small></span>
              </div>
            ))}
          </aside>

          <div className="contact-card glass-panel spot" data-reveal>
            {sent ? (
              <div className="sent">
                <span className="sent-badge" aria-hidden="true">
                  <svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="23" /><path d="m15 27 7.5 7.5L37.5 19" /></svg>
                </span>
                <h2>Thank you, {form.name.split(" ")[0]}!</h2>
                <p className="hub-sub">Your message is with the team. We will answer at {form.email}.</p>
                <div className="sent-actions">
                  <button type="button" className="hub-pill" onClick={() => { setSent(false); setForm((f) => ({ ...f, message: "" })); }}>Send another message</button>
                  <Link href="/home" className="cta">Back to the lessons <Hand /></Link>
                </div>
              </div>
            ) : (
              <form onSubmit={send} noValidate>
                <div className="form-row">
                  <label className="f-field">
                    <span>Your name</span>
                    <input value={form.name} onChange={set("name")} autoComplete="name" maxLength={80} />
                  </label>
                  <label className="f-field">
                    <span>Your email</span>
                    <input value={form.email} onChange={set("email")} type="email" autoComplete="email" maxLength={120} />
                  </label>
                </div>
                <fieldset className="f-topics">
                  <legend>What is it about?</legend>
                  <div className="seg-pills wrap">
                    {TOPICS.map((t) => (
                      <button key={t} type="button" aria-pressed={form.topic === t} onClick={() => setForm((f) => ({ ...f, topic: t }))}>{t}</button>
                    ))}
                  </div>
                </fieldset>
                <label className="f-field">
                  <span>Your message</span>
                  <textarea value={form.message} onChange={set("message")} rows={6} maxLength={MAX} />
                  <small className="f-count">{form.message.length} / {MAX}</small>
                </label>
                {error && <p className="f-error" role="alert">{error}</p>}
                <button className="cta f-send" type="submit" disabled={busy}>
                  {busy ? "Sending" : "Send message"}
                  <span className="cta-hand"><svg viewBox="0 0 24 24"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" /></svg></span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </Hub>
  );
}
