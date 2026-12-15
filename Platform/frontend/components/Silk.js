// The background of the first page and the login: silver and white silk folds with a soft periwinkle tint, swaying
// very slowly.
export default function Silk() {
  return (
    <svg className="silk" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="silk-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e6e9ef" /><stop offset=".38" stopColor="#b9c0cf" />
          <stop offset=".62" stopColor="#aab2c5" /><stop offset="1" stopColor="#dce0e9" />
        </linearGradient>
        <linearGradient id="silk-fold1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" /><stop offset=".4" stopColor="#e3e7f0" /><stop offset="1" stopColor="#aeb7cc" />
        </linearGradient>
        <linearGradient id="silk-fold2" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbfcfe" /><stop offset=".5" stopColor="#dfe3ee" /><stop offset="1" stopColor="#c3cadb" />
        </linearGradient>
        <linearGradient id="silk-fold3" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e4e8f8" /><stop offset=".5" stopColor="#cbd3f0" /><stop offset="1" stopColor="#eef0f8" />
        </linearGradient>
        <filter id="silk-blur-s" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="6" /></filter>
        <filter id="silk-blur-l" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="26" /></filter>
      </defs>
      <rect width="1440" height="900" fill="url(#silk-sky)" />
      <g className="sway sway-a">
        <path d="M-40 250C220 80 520 70 780 200S1230 400 1480 170V-40H-40Z" fill="url(#silk-fold2)" />
        <path d="M-40 268C220 98 520 88 780 218S1230 418 1480 188" fill="none" stroke="#8d97b3" strokeWidth="22" opacity=".35" filter="url(#silk-blur-l)" />
        <path d="M-40 252C220 82 520 72 780 202S1230 402 1480 172" fill="none" stroke="#fff" strokeWidth="4" opacity=".9" filter="url(#silk-blur-s)" />
      </g>
      <g className="sway sway-b">
        <path d="M-40 560C260 380 560 330 880 430S1280 640 1480 470V940H-40Z" fill="url(#silk-fold1)" />
        <path d="M-40 540C260 360 560 310 880 410S1280 620 1480 450" fill="none" stroke="#8d97b3" strokeWidth="30" opacity=".3" filter="url(#silk-blur-l)" />
        <path d="M-40 562C260 382 560 332 880 432S1280 642 1480 472" fill="none" stroke="#fff" strokeWidth="5" opacity=".95" filter="url(#silk-blur-s)" />
      </g>
      <g className="sway sway-c">
        <path d="M-40 760C300 650 620 690 920 770S1320 800 1480 700V940H-40Z" fill="url(#silk-fold3)" opacity=".9" />
        <path d="M-40 762C300 652 620 692 920 772S1320 802 1480 702" fill="none" stroke="#fff" strokeWidth="4" opacity=".85" filter="url(#silk-blur-s)" />
      </g>
      <ellipse cx="720" cy="300" rx="560" ry="150" fill="#8f98b0" opacity=".35" filter="url(#silk-blur-l)" />
    </svg>
  );
}
