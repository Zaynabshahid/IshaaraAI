// Small drawings for the subject cards and the lesson pictures, in the colours of the site. `id` keeps the gradients
// apart when one drawing appears twice on a page.

function SpaceArt({ id }) {
  return (
    <svg className="art-svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-sun`} cx=".4" cy=".4" r=".7">
          <stop offset="0" stopColor="#fff6dc" /><stop offset=".55" stopColor="#f7d99a" /><stop offset="1" stopColor="#eab9a0" />
        </radialGradient>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor="#fff1cf" stopOpacity=".9" /><stop offset="1" stopColor="#fff1cf" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-earth`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9fb4f2" /><stop offset="1" stopColor="#6c6ed6" />
        </linearGradient>
      </defs>
      <g fill="#fff" opacity=".9">
        <circle cx="40" cy="30" r="1.6" /><circle cx="290" cy="24" r="2" /><circle cx="250" cy="150" r="1.4" />
        <circle cx="160" cy="18" r="1.2" /><circle cx="300" cy="96" r="1.5" /><circle cx="22" cy="140" r="1.3" />
      </g>
      <circle cx="96" cy="92" r="70" fill={`url(#${id}-glow)`} />
      <circle cx="96" cy="92" r="34" fill={`url(#${id}-sun)`} />
      <g className="art-spin" style={{ transformOrigin: "96px 92px" }}>
        <ellipse cx="96" cy="92" rx="150" ry="46" fill="none" stroke="#fff" strokeWidth="1.6" strokeDasharray="3 6" opacity=".85" />
      </g>
      <circle cx="232" cy="122" r="17" fill={`url(#${id}-earth)`} />
      <path d="M222 116c5-4 11-3 13 2s-3 7-8 7-7-5-5-9z" fill="#a8d8bd" opacity=".9" />
      <circle cx="262" cy="98" r="6" fill="#e9ebf6" stroke="#c9cdf3" />
    </svg>
  );
}

function NatureArt({ id }) {
  return (
    <svg className="art-svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-leaf`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#8fc9a8" /><stop offset="1" stopColor="#c8e8d2" />
        </linearGradient>
        <linearGradient id={`${id}-wing`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c8bdf0" /><stop offset="1" stopColor="#8b86c8" />
        </linearGradient>
        <radialGradient id={`${id}-sun`}>
          <stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="210" cy="60" r="80" fill={`url(#${id}-sun)`} />
      <path d="M0 150c60-18 120-18 180-6s110 10 140 0v36H0z" fill="#fff" opacity=".55" />
      <path d="M118 160C96 110 112 56 176 34c18 54-4 108-58 126z" fill={`url(#${id}-leaf)`} />
      <path d="M120 158c14-38 30-72 54-118" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".9" />
      <path d="M86 162c-22-22-24-52-6-74 22 14 26 44 6 74z" fill={`url(#${id}-leaf)`} opacity=".75" />
      <g className="art-float">
        <path d="M236 96c-16-22-34-20-36-6s14 22 36 6z" fill={`url(#${id}-wing)`} />
        <path d="M236 96c16-22 34-20 36-6s-14 22-36 6z" fill={`url(#${id}-wing)`} />
        <path d="M236 98c-10 8-16 22-8 26s10-14 8-26zM236 98c10 8 16 22 8 26s-10-14-8-26z" fill="#d3c6f4" />
        <path d="M236 84v28" stroke="#565b85" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function MathsArt({ id }) {
  return (
    <svg className="art-svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-a`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#aab0f0" /><stop offset="1" stopColor="#6c6ed6" />
        </linearGradient>
        <linearGradient id={`${id}-b`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e6d9f6" /><stop offset="1" stopColor="#b59ade" />
        </linearGradient>
      </defs>
      <circle cx="104" cy="96" r="40" fill={`url(#${id}-b)`} />
      <rect x="168" y="58" width="66" height="66" rx="14" fill={`url(#${id}-a)`} transform="rotate(12 201 91)" />
      <path d="M124 150 158 96l34 54z" fill="#fff" opacity=".85" />
      <g stroke="#fff" strokeWidth="6" strokeLinecap="round" className="art-float">
        <path d="M252 46v22M241 57h22" />
        <path d="M54 52h22" />
        <path d="M262 136h22M262 146h22" />
      </g>
    </svg>
  );
}

function HandArt({ id }) {
  return (
    <svg className="art-svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="160" cy="90" r="80" fill={`url(#${id}-glow)`} />
      <g transform="translate(124 54) scale(3)" fill="none" stroke="#6c6ed6" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 11V6a2 2 0 0 0-4 0" /><path d="M14 10V4a2 2 0 0 0-4 0v2" /><path d="M10 10.5V6a2 2 0 0 0-4 0v8" />
        <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
      </g>
    </svg>
  );
}

const KINDS = { space: SpaceArt, nature: NatureArt, maths: MathsArt, hand: HandArt };

export function artFor(lesson) {
  const words = `${lesson.folder} ${lesson.title}`.toLowerCase();
  if (/earth|solar|sun|moon|planet|space/.test(words)) return "space";
  if (/living|plant|animal|leaf|nature/.test(words)) return "nature";
  return "hand";
}

export default function Art({ kind = "hand", id }) {
  const Drawing = KINDS[kind] || HandArt;
  return <Drawing id={id || `art-${kind}`} />;
}
