"use client";
// People: every account in the database (learners and admins), and making someone an admin or a learner.
// Accounts made on the Admin side of the login ask to be an admin: they come first, with Approve and Decline.
// Only a manager (set in Supabase) may approve, decline or change roles; the database allows nothing else, and never on
// their own account or another manager's. Admins see the list and the requests, without the buttons.
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Icon from "../../../components/Icon";
import { useAdmin, when, listPeople, setRole, declineAdmin } from "../../../components/AdminContext";
import { NOT_READY } from "../../../lib/db";

export default function People() {
  const { user } = useAdmin();
  const manager = user?.role === "manager";
  const [people, setPeople] = useState(null);
  const [q, setQ] = useState("");
  const [ask, setAsk] = useState(null);          // { person, role: "admin" | "learner" | "decline" }
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try { setPeople(await listPeople()); setError(""); }
    catch (e) { setError(e.message); setPeople((p) => p || []); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function confirm() {
    setBusy(true); setError("");
    try {
      const who = ask.person.name || ask.person.email;
      if (ask.role === "decline") await declineAdmin(ask.person.id);
      else await setRole(ask.person.id, ask.role);
      await load();
      setNote(ask.role === "admin" ? `${who} is now an admin.` : ask.role === "decline" ? `${who}'s request was declined: they stay a learner.` : `${who} is now a learner.`);
      setAsk(null);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  const list = people || [];
  const admins = list.filter((p) => p.role === "admin" || p.role === "manager").length;
  const waiting = list.filter((p) => p.admin_requested && p.role !== "admin");
  const shown = list.filter((p) => !q.trim() || `${p.name} ${p.email}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => Number(Boolean(b.admin_requested && b.role !== "admin")) - Number(Boolean(a.admin_requested && a.role !== "admin")));

  return (
    <section>
      <Link href="/admin" className="crumb"><Icon name="back" /> Dashboard</Link>
      <h1 className="page-title">People</h1>
      <p className="page-sub">
        Everyone with an account. Admins upload, hide and delete videos; <strong>managers</strong> also approve new admins.
        {!manager && " Only a manager can approve or change who is an admin."}
      </p>

      <div className="toolbar">
        <p className="count-line"><b>{list.length}</b> accounts · <b>{admins}</b> admins · <b>{list.length - admins}</b> learners{waiting.length ? <> · <b>{waiting.length}</b> asking to be admin</> : null}</p>
        <label className="search">
          <Icon name="search" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search" />
        </label>
      </div>

      {note && <p className="notice" role="status"><Icon name="check" /> {note} <button type="button" onClick={() => setNote("")} aria-label="Close"><Icon name="x" /></button></p>}
      {error && !ask && error !== NOT_READY && <p className="form-error" role="alert"><Icon name="alert" /> {error}</p>}

      <div className="glass-card list-card">
        {!people ? <p className="empty-line">Loading…</p> : shown.length ? (
          <ul className="rows">
            {shown.map((p) => {
              const me = p.id === user?.id;
              return (
                <li key={p.id} className="rowi">
                  <span className="thumbi num">{(p.name || p.email || "?").trim().charAt(0).toUpperCase()}</span>
                  <div className="rowi-text">
                    <div className="rowi-title">{p.name || "—"}{me ? " (you)" : ""}</div>
                    <div className="rowi-meta">{p.email} · joined {when(p.created_at)}</div>
                  </div>
                  <div className="row-side people-side">
                    {p.role === "manager"
                      ? <span className="st live"><Icon name="shield" />Manager</span>
                      : p.role === "admin"
                      ? <span className="st live"><Icon name="shield" />Admin</span>
                      : p.admin_requested
                      ? <span className="st hidden"><Icon name="clock" />Asks to be admin</span>
                      : <span className="st up"><Icon name="people" />Learner</span>}
                    {me || !manager || p.role === "manager" ? <span /> : p.role === "admin"
                      ? <button type="button" className="ghost small warn" onClick={() => setAsk({ person: p, role: "learner" })}>Make learner</button>
                      : p.admin_requested
                      ? <span className="pair">
                          <button type="button" className="solid small" onClick={() => setAsk({ person: p, role: "admin" })}><Icon name="check" /> Approve</button>
                          <button type="button" className="ghost small warn" onClick={() => setAsk({ person: p, role: "decline" })}>Decline</button>
                        </span>
                      : <button type="button" className="ghost small" onClick={() => setAsk({ person: p, role: "admin" })}><Icon name="shield" /> Make admin</button>}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : list.length ? <p className="empty-line">No one matches “{q}”.</p> : <p className="empty-line">No accounts yet.</p>}
      </div>

      {ask && (
        <div className="modal-back" onClick={() => !busy && setAsk(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={(e) => e.stopPropagation()}>
            <span className={`modal-icon ${ask.role === "admin" ? "show" : "hide"}`}><Icon name={ask.role === "admin" ? "shield" : "people"} /></span>
            <h2 id="modal-title">{ask.role === "admin" ? (ask.person.admin_requested ? "Approve this admin?" : "Make this person an admin?") : ask.role === "decline" ? "Decline this request?" : "Make this admin a learner?"}</h2>
            <p className="modal-name">{ask.person.name || ask.person.email}</p>
            <p>{ask.role === "admin"
              ? "They will be able to open the admin pages, and upload, hide and delete videos for everyone."
              : ask.role === "decline"
              ? "They stay a learner and cannot open the admin pages. They can still watch the lessons."
              : "They will no longer be able to open the admin pages."}</p>
            {error && <p className="form-error" role="alert"><Icon name="alert" /> {error}</p>}
            <div className="modal-actions">
              <button type="button" className="ghost" onClick={() => setAsk(null)} disabled={busy}>Cancel</button>
              <button type="button" className="solid" onClick={confirm} disabled={busy} autoFocus>
                {busy ? "One moment…" : ask.role === "admin" ? (ask.person.admin_requested ? "Approve" : "Make admin") : ask.role === "decline" ? "Decline" : "Make learner"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
