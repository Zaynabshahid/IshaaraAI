// The name ISHAARA AI, drawn: chunky letters with inline cuts, two dots over an A, an R whose leg kicks down to the
// line, and a last I that is a little person. `id` keeps the gradients apart when two logos share a page.
const I1 = "M0 20 H44 V40 H33 V100 H44 V120 H0 V100 H11 V40 H0 Z";
const S = "M44 34 C40 26 32 24 25 24 C14 24 9 31 9 39 C9 50 18 54 28 58 C39 62 47 66 47 80 C47 92 38 98 26 98 C16 98 9 93 6 86";
const H = "M0 20 H22 V60 H42 V20 H64 V120 H42 V80 H22 V120 H0 Z";
const A = "M0 120 L27 20 H39 L66 120 H46 L41 102 H25 L20 120 Z M28 85 H38 L33 63 Z";
const R = "M0 20 H34 C52 20 60 32 60 46 C60 60 52 70 40 72 L74 140 H50 L22 82 V120 H0 Z M22 38 V56 H33 C38 56 40 52 40 47 C40 42 38 38 33 38 Z";

export default function Logo({ id = "logo", className = "", animated = true, title = "Ishaara AI" }) {
  const ink = `${id}-ink`, line = `${id}-line`, ci = `${id}-ci`, ch = `${id}-ch`;
  return (
    <svg className={`wordmark${animated ? " animated" : ""} ${className}`} viewBox="-8 -16 630 166" role="img" aria-label={title}>
      <defs>
        <linearGradient id={ink} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="620" y2="0">
          <stop offset="0" stopColor="#565b85" /><stop offset=".55" stopColor="#6d71ad" /><stop offset="1" stopColor="#8b86c8" />
        </linearGradient>
        <linearGradient id={line} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a9b3ec" /><stop offset="1" stopColor="#c8bdf0" />
        </linearGradient>
        <clipPath id={ci}><path d={I1} /></clipPath>
        <clipPath id={ch}><path d={H} /></clipPath>
      </defs>
      <rect className="wm-line" x="318" y="138" width="300" height="6" rx="3" fill={`url(#${line})`} />
      <g fill={`url(#${ink})`}>
        <path d={I1} />
        <path d={S} transform="translate(56 10)" fill="none" stroke={`url(#${ink})`} strokeWidth="22" />
        <path d={H} transform="translate(120 0)" />
        <path d={A} transform="translate(194 0)" fillRule="evenodd" />
        <path d={A} transform="translate(268 0)" fillRule="evenodd" />
        <path d={R} transform="translate(344 0)" fillRule="evenodd" />
        <path d={A} transform="translate(416 0)" fillRule="evenodd" />
        <path d={A} transform="translate(512 0)" fillRule="evenodd" />
        <rect x="590" y="54" width="22" height="66" />
      </g>
      {/* inline cuts */}
      <g fill="none" clipPath={`url(#${ci})`}>
        <path d={I1} stroke="#eceaf8" strokeWidth="10" /><path d={I1} stroke={`url(#${ink})`} strokeWidth="6.4" />
      </g>
      <g fill="none" clipPath={`url(#${ch})`} transform="translate(120 0)">
        <path d={H} stroke="#eceaf8" strokeWidth="10" /><path d={H} stroke={`url(#${ink})`} strokeWidth="6.4" />
      </g>
      {/* two dots over the first A */}
      <circle className="wm-dot" cx="219" cy="2" r="6" fill="#a9b3ec" />
      <circle className="wm-dot wm-dot-2" cx="235" cy="5" r="6" fill="#c3b6ef" />
      {/* the last I is a person: a head over the stroke */}
      <g className="wm-head">
        <circle cx="601" cy="26" r="21" fill={`url(#${ink})`} />
        <circle cx="594" cy="23" r="2.8" fill="#fff" /><circle cx="608" cy="23" r="2.8" fill="#fff" />
        <path d="M593 32 Q601 39 609 32" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}
