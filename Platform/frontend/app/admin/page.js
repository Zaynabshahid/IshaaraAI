"use client";
// The admin's dashboard: hello, three cards (Upload a video, Remove a video, Lesson library), and the latest uploads.
import Link from "next/link";
import Icon from "../../components/Icon";
import Hand from "../../components/Hand";
import { useAdmin, size, when } from "../../components/AdminContext";

const CARDS = [
  {
    href: "/admin/upload", icon: "upload", tone: "violet", title: "Upload a video",
    text: "Add a new lesson video, with its title, class and subject.",
    action: "Upload",
  },
  {
    href: "/admin/remove", icon: "remove", tone: "rose", title: "Remove a video",
    text: "Hide a lesson from learners (you can show it again), or delete a video you uploaded.",
    action: "Manage",
  },
  {
    href: "/admin/library", icon: "library", tone: "sky", title: "Lesson library",
    text: "Every lesson and upload in one place: put a video on the site, or hide it.",
    action: "Open library",
  },
];

export default function Dashboard() {
  const { user, data } = useAdmin();
  const lessons = data ? data.lessons : [];
  const uploads = data ? data.uploads : [];
  const live = lessons.filter((l) => !l.hidden).length + uploads.filter((u) => u.on_site).length;
  const all = lessons.length + uploads.length;
  const hour = new Date().getHours();
  const part = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";

  return (
    <>
      <section className="hello">
        <p className="hello-eyebrow">Good {part}</p>
        <h1>Hello, {user.name} <Hand /></h1>
        <p className="hello-sub">Here is your Ishaara AI today. What would you like to do?</p>
        <div className="hello-chips">
          <span className="chip"><i className="dot live" />{data ? live : "…"} on the site</span>
          <span className="chip"><i className="dot hidden" />{data ? all - live : "…"} hidden</span>
          <span className="chip"><i className="dot wait" />{data ? uploads.length : "…"} uploaded</span>
        </div>
      </section>

      <section className="acards" aria-label="What to do">
        {CARDS.map((c, i) => (
          <Link key={c.href} href={c.href} className={`acard tone-${c.tone}`} style={{ animationDelay: `${0.1 + i * 0.08}s` }}>
            <span className="acard-icon"><Icon name={c.icon} /></span>
            <h2>{c.title}</h2>
            <p>{c.text}</p>
            <span className="acard-go">{c.action} <Icon name="arrow" /></span>
          </Link>
        ))}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Recent uploads</h2>
          {uploads.length > 0 && <Link href="/admin/library" className="text-link">See all</Link>}
        </div>
        {!data ? (
          <p className="empty">Loading…</p>
        ) : uploads.length === 0 ? (
          <div className="empty">
            <Icon name="film" />
            <p><strong>No uploads yet.</strong> Upload a video to start a new lesson.</p>
            <Link href="/admin/upload" className="cta small">Upload a video <span className="cta-hand"><Icon name="upload" /></span></Link>
          </div>
        ) : (
          <ul className="rows">
            {uploads.slice(0, 5).map((u) => (
              <li key={u.id} className="rowi">
                <span className="thumbi"><Icon name="film" /></span>
                <div className="rowi-main">
                  <div className="rowi-title">{u.title}</div>
                  <div className="rowi-meta">{[u.grade, u.subject, size(u.size), when(u.uploaded_at)].filter(Boolean).join(" · ")}</div>
                </div>
                {u.on_site ? <span className="st live"><Icon name="eye" />On the site</span> : <span className="st hidden"><Icon name="eyeOff" />Hidden</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
