"use client";
// The navigation bar of the whole site.
//   Learners' pages: Home, Grades (a small menu of the grades), About us, FAQs and Contact us, and the learner's menu
//   (Profile, Settings, Log out).
//   Admin pages (variant "admin"): Dashboard, Upload, Remove, Library and People, and the admin's menu (the learners'
//   pages, Settings, Sign out).
// Both have the light and dark switch. A glass pill slides under the link that is open, or the one the pointer is on.
// On a phone the links fold into a menu.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import { GRADES, gradeOpen, lessonsFor, useLessons } from "../lib/catalog";
import { isAdmin, isManager } from "../lib/session";
import { resolveTheme, switchTheme, usePrefs } from "../lib/prefs";

const PATHS = {
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" /></>,
  grades: <><rect x="3" y="3" width="7.5" height="7.5" rx="2" /><rect x="13.5" y="3" width="7.5" height="7.5" rx="2" /><rect x="3" y="13.5" width="7.5" height="7.5" rx="2" /><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" /></>,
  about: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6" /><circle cx="12" cy="7.6" r=".6" className="dot" /></>,
  faqs: <><circle cx="12" cy="12" r="9" /><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.8c0 1.7-2.4 2.2-2.4 3.6" /><circle cx="12" cy="17" r=".6" className="dot" /></>,
  contact: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></>,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
  logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></>,
  admin: <><path d="M12 3 4 6v6c0 5 3.4 8.4 8 9 4.6-.6 8-4 8-9V6z" /><path d="m9 12 2 2 4-4" /></>,
  sun: <><circle cx="12" cy="12" r="4.2" /><path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" /></>,
  moon: <path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  down: <path d="m6 9 6 6 6-6" />,
  signin: <><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><path d="m10 17 5-5-5-5" /><path d="M15 12H3" /></>,
  dashboard: <><rect x="3" y="3" width="8" height="10" rx="2" /><rect x="13" y="3" width="8" height="6" rx="2" /><rect x="13" y="11" width="8" height="10" rx="2" /><rect x="3" y="15" width="8" height="6" rx="2" /></>,
  upload: <><path d="M12 15V4" /><path d="m7 9 5-5 5 5" /><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></>,
  remove: <><path d="M4 7h16" /><path d="M10 11v6M14 11v6" /><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" /><path d="M9 7V4h6v3" /></>,
  library: <><rect x="3" y="4" width="7" height="7" rx="1.5" /><rect x="14" y="4" width="7" height="7" rx="1.5" /><rect x="3" y="15" width="7" height="5" rx="1.5" /><rect x="14" y="15" width="7" height="5" rx="1.5" /></>,
  people: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8" /><path d="M18 14.2a6.5 6.5 0 0 1 3.5 5.8" /></>,
  learn: <><path d="M2 9 12 4l10 5-10 5z" /><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5" /></>,
};
export const NavIcon = ({ name, className = "" }) => (
  <svg viewBox="0 0 24 24" className={`nav-ico ${className}`} aria-hidden="true">{PATHS[name]}</svg>
);

const LINKS = [
  { key: "home", label: "Home", href: "/home" },
  { key: "grades", label: "Grades" },
  { key: "about", label: "About us", href: "/about" },
  { key: "faqs", label: "FAQs", href: "/faqs" },
  { key: "contact", label: "Contact us", href: "/contact" },
];

const ADMIN_LINKS = [
  { key: "dashboard", label: "Dashboard", href: "/admin" },
  { key: "upload", label: "Upload", href: "/admin/upload" },
  { key: "remove", label: "Remove", href: "/admin/remove" },
  { key: "library", label: "Library", href: "/admin/library" },
  { key: "people", label: "People", href: "/admin/people" },
];

// the light and dark switch: the sun and the moon change places, and the new colours spread from the click
export function ThemeToggle({ className = "" }) {
  const [prefs] = usePrefs();
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(resolveTheme(prefs.theme) === "dark"); }, [prefs.theme]);
  return (
    <button type="button" className={`nav-round nav-theme${dark ? " is-dark" : ""} ${className}`}
            onClick={(e) => { e.stopPropagation(); switchTheme(dark ? "light" : "dark", e); }}
            onKeyDown={(e) => e.stopPropagation()}
            aria-label={dark ? "Light mode" : "Dark mode"} title={dark ? "Light mode" : "Dark mode"}>
      <NavIcon name="sun" className="t-sun" /><NavIcon name="moon" className="t-moon" />
    </button>
  );
}

function activeKey(path, admin) {
  if (admin) {
    const hit = ADMIN_LINKS.filter((l) => l.href !== "/admin").find((l) => path.startsWith(l.href));
    return hit ? hit.key : path === "/admin" ? "dashboard" : null;
  }
  if (path === "/home") return "home";
  if (path.startsWith("/grade") || path.startsWith("/watch")) return "grades";
  if (path.startsWith("/about")) return "about";
  if (path.startsWith("/faqs")) return "faqs";
  if (path.startsWith("/contact")) return "contact";
  return null;
}

// the grades, with how many lessons each has
function GradesMenu({ onPick }) {
  const { lessons } = useLessons();
  return (
    <div className="nav-grades" role="menu">
      {GRADES.map((g, i) => {
        const open = gradeOpen(lessons, g.n);
        const count = lessonsFor(lessons, g.n).length;
        return (
          <Link key={g.n} href={`/grade/${g.n}`} role="menuitem" onClick={onPick}
                className={`ng-card g${g.n}${open ? "" : " is-soon"}`} style={{ animationDelay: `${i * 0.05}s` }}>
            <span className="ng-num">{g.n}</span>
            <span className="ng-text">
              <strong>Grade {g.n}</strong>
              <small>{lessons === null ? "" : open ? `${count} ${count === 1 ? "lesson" : "lessons"}` : "Coming soon"}</small>
            </span>
          </Link>
        );
      })}
    </div>
  );
}

export default function Navbar({ user, variant = "learner", onSignOut }) {
  const admin = variant === "admin";
  const links = admin ? ADMIN_LINKS : LINKS;
  const path = usePathname() || "";
  const here = activeKey(path, admin);
  const [hover, setHover] = useState(null);
  const [menu, setMenu] = useState(null);             // "grades", "user" or "mobile"
  const [scrolled, setScrolled] = useState(false);
  const [pill, setPill] = useState(null);
  const bar = useRef(null);
  const linksBox = useRef(null);
  const linkRefs = useRef({});

  // the pill under the link the pointer is on, or else the page that is open
  const place = useCallback(() => {
    const key = hover || here;
    const el = key && linkRefs.current[key];
    const box = linksBox.current;
    if (!el || !box || !el.offsetWidth) { setPill(null); return; }
    setPill({ x: el.offsetLeft, w: el.offsetWidth, still: !hover });
  }, [hover, here]);
  useLayoutEffect(place, [place]);
  useEffect(() => {
    window.addEventListener("resize", place);
    document.fonts?.ready.then(place);
    return () => window.removeEventListener("resize", place);
  }, [place]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // a menu closes on a click outside it, on Escape, and when another page opens
  useEffect(() => {
    if (!menu) return;
    const onClick = (e) => { if (!bar.current?.contains(e.target)) setMenu(null); };
    const onKey = (e) => { if (e.key === "Escape") setMenu(null); };
    document.addEventListener("pointerdown", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onClick); document.removeEventListener("keydown", onKey); };
  }, [menu]);
  useEffect(() => { setMenu(null); }, [path]);

  const toggle = (name) => setMenu((m) => (m === name ? null : name));
  const initial = (user?.name || (admin ? "A" : "L")).trim().charAt(0).toUpperCase();
  const close = () => setMenu(null);
  const roleName = isManager(user) ? "Manager" : isAdmin(user) ? "Admin" : "Learner";
  const signOut = () => { close(); onSignOut?.(); };

  // what the learner's or the admin's menu holds, in the bar and in the phone menu
  const userItems = admin
    ? [
        { key: "learn", label: "Learners' pages", href: "/home" },
        { key: "settings", label: "Settings", href: "/settings" },
        { key: "logout", label: "Sign out", action: signOut, out: true },
      ]
    : [
        { key: "profile", label: "Profile", href: "/profile" },
        { key: "settings", label: "Settings", href: "/settings" },
        ...(isAdmin(user) ? [{ key: "admin", label: "Admin pages", href: "/admin" }] : []),
        { key: "logout", label: "Log out", href: "/logout", out: true },
      ];
  const item = (it, cls, extra = {}) => {
    const className = `${cls}${it.out ? " nu-out" : ""}`;
    return it.href
      ? <Link key={it.key} href={it.href} className={className} onClick={close} {...extra}><NavIcon name={it.key} />{it.label}</Link>
      : <button key={it.key} type="button" className={className} onClick={it.action} {...extra}><NavIcon name={it.key} />{it.label}</button>;
  };

  return (
    <header ref={bar} className={`nav${admin ? " is-admin" : ""}${scrolled ? " is-scrolled" : ""}${menu === "mobile" ? " is-mobile-open" : ""}`}>
      <div className="nav-in">
        <Link href={admin ? "/admin" : user ? "/home" : "/"} className="nav-brand" title={admin ? "Dashboard" : "Home"}><Logo id="nav" animated={false} /></Link>
        {admin && <span className="nav-chip">{roleName}</span>}

        <nav className="nav-links" ref={linksBox} aria-label={admin ? "Admin pages" : "Main"} onMouseLeave={() => setHover(null)}>
          {pill && <span className={`nav-pill${pill.still ? " is-here" : ""}`} style={{ width: pill.w, transform: `translateX(${pill.x}px)` }} aria-hidden="true" />}
          {links.map((l) => {
            const on = here === l.key;
            const common = {
              ref: (el) => { linkRefs.current[l.key] = el; },
              onMouseEnter: () => setHover(l.key),
              className: `nav-link${on ? " is-on" : ""}`,
            };
            return l.href ? (
              <Link key={l.key} href={l.href} {...common} aria-current={on ? "page" : undefined}>
                <NavIcon name={l.key} />{l.label}
              </Link>
            ) : (
              <button key={l.key} type="button" {...common} aria-haspopup="menu" aria-expanded={menu === "grades"} onClick={() => toggle("grades")}>
                <NavIcon name={l.key} />{l.label}<NavIcon name="down" className={`nav-caret${menu === "grades" ? " is-up" : ""}`} />
              </button>
            );
          })}
        </nav>
        {menu === "grades" && <div className="nav-drop nav-drop-grades"><GradesMenu onPick={close} /></div>}

        <div className="nav-right">
          <ThemeToggle />

          {user ? (
            <div className="nav-user-wrap">
              <button type="button" className={`nav-user${menu === "user" ? " is-open" : ""}`} onClick={() => toggle("user")}
                      aria-haspopup="menu" aria-expanded={menu === "user"}>
                <span className={`nav-avatar tint-${user.tint || "violet"}`} aria-hidden="true">{initial}</span>
                <span className="nav-name">{user.name}</span>
                <NavIcon name="down" className={`nav-caret${menu === "user" ? " is-up" : ""}`} />
              </button>
              {menu === "user" && (
                <div className="nav-drop nav-drop-user" role="menu">
                  <div className="nu-head">
                    <span className={`nav-avatar big tint-${user.tint || "violet"}`} aria-hidden="true">{initial}</span>
                    <span><strong>{user.name}</strong><small>{user.guest ? "Learning as a guest" : user.email || roleName}</small></span>
                  </div>
                  {userItems.filter((it) => !it.out).map((it) => item(it, "nu-item", { role: "menuitem" }))}
                  <span className="nu-line" />
                  {userItems.filter((it) => it.out).map((it) => item(it, "nu-item", { role: "menuitem" }))}
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="cta nav-signin">Sign in <span className="cta-hand"><NavIcon name="signin" /></span></Link>
          )}

          <button type="button" className="nav-round nav-burger" onClick={() => toggle("mobile")}
                  aria-label={menu === "mobile" ? "Close the menu" : "Open the menu"} aria-expanded={menu === "mobile"}>
            <NavIcon name={menu === "mobile" ? "close" : "menu"} />
          </button>
        </div>
      </div>

      {menu === "mobile" && (
        <nav className="nav-mobile" aria-label="Menu">
          {links.filter((l) => l.href).map((l, i) => (
            <Link key={l.key} href={l.href} className={`nm-link${here === l.key ? " is-on" : ""}`} style={{ animationDelay: `${i * 0.04}s` }}>
              <NavIcon name={l.key} />{l.label}
            </Link>
          ))}
          {!admin && <><p className="nm-label">Grades</p><GradesMenu onPick={close} /></>}
          {user && (
            <>
              <p className="nm-label">{user.name}</p>
              {userItems.map((it) => item(it, "nm-link"))}
            </>
          )}
        </nav>
      )}
    </header>
  );
}
