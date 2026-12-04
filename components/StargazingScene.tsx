"use client";

/**
 * A small animated night-sky scene: kids stargazing with a telescope, a pointing friend and a kid
 * with binoculars, under twinkling stars, a drifting shooting star and the Orion constellation.
 * Pure SVG + CSS keyframes (no JS timers). Motion is switched off for prefers-reduced-motion.
 */
export default function StargazingScene({ className = "" }: { className?: string }) {
  const stars: [number, number, number][] = [
    [18, 14, 1.2], [52, 30, 1], [96, 12, 1.3], [128, 38, 0.9], [160, 18, 1.1], [196, 40, 1], [226, 14, 1.2],
    [262, 34, 0.9], [296, 16, 1.3], [336, 44, 1], [24, 62, 0.9], [74, 74, 1.1], [120, 84, 0.8], [188, 78, 1],
    [244, 70, 1.2], [318, 82, 0.9], [346, 20, 0.8], [210, 96, 0.8], [62, 104, 0.9], [284, 100, 1],
  ];
  // Orion: shoulders, belt, knees
  const orion: [number, number][] = [[40, 24], [78, 28], [52, 46], [60, 47], [68, 48], [44, 72], [76, 70]];
  const lines: [number, number][] = [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]];

  return (
    <svg viewBox="0 0 360 220" preserveAspectRatio="xMidYMid meet" className={className} role="img" aria-label="Children stargazing with a telescope under a starry sky">
      <style>{`
        .kd-tw{animation:kd-tw 3.2s ease-in-out infinite}
        .kd-shoot{animation:kd-shoot 9s ease-in infinite}
        .kd-sway{animation:kd-sway 6s ease-in-out infinite;transform-origin:150px 148px}
        .kd-point{animation:kd-point 3.6s ease-in-out infinite;transform-origin:212px 136px}
        .kd-peek{animation:kd-peek 4.4s ease-in-out infinite;transform-origin:131px 140px}
        .kd-tilt{animation:kd-tilt 5s ease-in-out infinite;transform-origin:300px 156px}
        .kd-glow{animation:kd-glow 5s ease-in-out infinite}
        @keyframes kd-tw{0%,100%{opacity:.25}50%{opacity:1}}
        @keyframes kd-shoot{0%{transform:translate(0,0);opacity:0}4%{opacity:1}16%{transform:translate(130px,70px);opacity:0}100%{transform:translate(130px,70px);opacity:0}}
        @keyframes kd-sway{0%,100%{transform:rotate(-1.6deg)}50%{transform:rotate(1.6deg)}}
        @keyframes kd-point{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(6deg)}}
        @keyframes kd-peek{0%,100%{transform:rotate(0deg)}50%{transform:rotate(-3deg)}}
        @keyframes kd-tilt{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(5deg)}}
        @keyframes kd-glow{0%,100%{opacity:.55}50%{opacity:.9}}
        @media (prefers-reduced-motion:reduce){.kd-tw,.kd-shoot,.kd-sway,.kd-point,.kd-peek,.kd-tilt,.kd-glow{animation:none}.kd-shoot{opacity:0}}
      `}</style>
      <defs>
        <radialGradient id="kd-moonglow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#dbe4ff" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#dbe4ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="kd-hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#101a3c" />
          <stop offset="100%" stopColor="#070c1f" />
        </linearGradient>
        <mask id="kd-crescent">
          <rect width="360" height="220" fill="#fff" />
          <circle cx="312" cy="32" r="12" fill="#000" />
        </mask>
      </defs>

      {/* stars */}
      {stars.map(([x, y, r], i) => (
        <circle key={i} className="kd-tw" cx={x} cy={y} r={r} fill="#fff" style={{ animationDelay: `${(i * 0.37) % 3}s`, animationDuration: `${2.6 + (i % 4) * 0.6}s` }} />
      ))}

      {/* Orion */}
      <g opacity="0.85">
        {lines.map(([a, b], i) => (
          <line key={i} x1={orion[a][0]} y1={orion[a][1]} x2={orion[b][0]} y2={orion[b][1]} stroke="#7dd3fc" strokeOpacity="0.35" strokeWidth="0.7" strokeDasharray="2 2" />
        ))}
        {orion.map(([x, y], i) => (
          <circle key={i} className="kd-tw" cx={x} cy={y} r={i === 0 ? 2.4 : i === 6 ? 2.1 : 1.6} fill={i === 0 ? "#fdba74" : "#e0f2fe"} style={{ animationDelay: `${i * 0.45}s` }} />
        ))}
      </g>

      {/* crescent moon */}
      <circle className="kd-glow" cx="308" cy="34" r="30" fill="url(#kd-moonglow)" />
      <circle cx="308" cy="34" r="13" fill="#f4f1e8" mask="url(#kd-crescent)" />

      {/* shooting star */}
      <g className="kd-shoot" style={{ transformBox: "view-box" }}>
        <line x1="150" y1="20" x2="128" y2="9" stroke="url(#kd-moonglow)" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="150" y1="20" x2="134" y2="12" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="150" cy="20" r="1.8" fill="#fff" />
      </g>

      {/* hills */}
      <path d="M0 176 Q70 150 150 170 T290 166 T360 160 V220 H0Z" fill="url(#kd-hill)" />
      <path d="M0 196 Q90 182 180 194 T360 188 V220 H0Z" fill="#050917" />

      <g transform="translate(0,22)">
        {/* telescope: tripod stays, tube sways */}
        <g stroke="#6b7db3" strokeWidth="2.6" strokeLinecap="round">
          <line x1="150" y1="126" x2="130" y2="170" />
          <line x1="150" y1="126" x2="170" y2="170" />
          <line x1="150" y1="126" x2="152" y2="170" strokeOpacity="0.6" />
        </g>
        <g className="kd-sway">
          <g transform="rotate(-34 150 126)">
            <rect x="142" y="119" width="52" height="13" rx="4" fill="#b8c7ee" />
            <rect x="186" y="117" width="12" height="17" rx="3" fill="#8ea3d8" />
            <rect x="134" y="122" width="10" height="7" rx="2" fill="#5b6ca3" />
          </g>
          <circle cx="150" cy="126" r="3.5" fill="#fbbf24" />
        </g>

        {/* kid 1: looking through the telescope */}
        <g className="kd-peek">
          <line x1="112" y1="170" x2="115" y2="142" stroke="#26356e" strokeWidth="6" strokeLinecap="round" />
          <line x1="122" y1="170" x2="120" y2="142" stroke="#26356e" strokeWidth="6" strokeLinecap="round" />
          <line x1="117" y1="144" x2="125" y2="124" stroke="#fbbf24" strokeWidth="15" strokeLinecap="round" />
          <line x1="126" y1="130" x2="144" y2="134" stroke="#f1c9a5" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="132" cy="119" r="8" fill="#f1c9a5" />
          <path d="M124 117a8 8 0 0 1 16-1c-4-4-12-5-16 1z" fill="#3a2a22" />
        </g>

        {/* kid 2: pointing at the sky */}
        <g>
          <line x1="206" y1="170" x2="208" y2="140" stroke="#26356e" strokeWidth="6" strokeLinecap="round" />
          <line x1="216" y1="170" x2="214" y2="140" stroke="#26356e" strokeWidth="6" strokeLinecap="round" />
          <line x1="211" y1="142" x2="211" y2="114" stroke="#22d3ee" strokeWidth="15" strokeLinecap="round" />
          <line x1="206" y1="120" x2="203" y2="138" stroke="#f1c9a5" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="211" cy="101" r="8.5" fill="#f1c9a5" />
          <path d="M202.5 100a8.5 8.5 0 0 1 17 0c-4-4-13-4-17 0z" fill="#1f2937" />
          <g className="kd-point">
            <line x1="214" y1="120" x2="240" y2="92" stroke="#f1c9a5" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="241" cy="91" r="2.6" fill="#f1c9a5" />
          </g>
        </g>

        {/* kid 3: small, binoculars */}
        <g transform="translate(40,22) scale(0.78)">
          <line x1="262" y1="170" x2="264" y2="144" stroke="#26356e" strokeWidth="6.5" strokeLinecap="round" />
          <line x1="272" y1="170" x2="270" y2="144" stroke="#26356e" strokeWidth="6.5" strokeLinecap="round" />
          <line x1="267" y1="146" x2="267" y2="122" stroke="#f472b6" strokeWidth="16" strokeLinecap="round" />
          <g className="kd-tilt" style={{ transformOrigin: "267px 120px" }}>
            <circle cx="267" cy="110" r="9" fill="#f1c9a5" />
            <path d="M258 108a9 9 0 0 1 18 0c-5-5-13-5-18 0z" fill="#7c2d12" />
            <rect x="260" y="106" width="14" height="6" rx="2.5" fill="#334155" />
            <line x1="262" y1="126" x2="262" y2="112" stroke="#f1c9a5" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="272" y1="126" x2="272" y2="112" stroke="#f1c9a5" strokeWidth="4.5" strokeLinecap="round" />
          </g>
        </g>
      </g>
    </svg>
  );
}
