// Shown in a story's picture slot when the source gave no image, or the image failed to load.
// Always a night sky, in both themes, so every card keeps the same shape.

const STARS: [number, number, number, number][] = [
  [8, 14, 1.1, 0.9], [19, 62, 0.8, 0.6], [27, 28, 0.7, 0.5], [36, 80, 1, 0.7], [44, 12, 0.8, 0.8],
  [58, 86, 0.7, 0.5], [66, 18, 1.2, 0.9], [73, 70, 0.8, 0.6], [82, 34, 0.9, 0.7], [91, 78, 1.1, 0.8],
  [94, 12, 0.7, 0.5], [12, 88, 0.9, 0.6], [52, 40, 0.6, 0.4], [86, 54, 0.6, 0.5], [4, 44, 0.7, 0.5],
];

export default function NoImage({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`no-img absolute inset-0 ${className}`}>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {STARS.map(([x, y, r, o], i) => (
          <circle key={i} className={i % 3 === 0 ? "no-img-twinkle" : undefined} cx={x} cy={y} r={r * 0.45} fill="#fff" opacity={o} style={{ animationDelay: `${i * 0.4}s` }} />
        ))}
      </svg>

      <div className="no-img-body">
        {/* a ringed planet with one small moon on its orbit */}
        <svg className="no-img-planet" viewBox="0 0 120 80" fill="none">
          <defs>
            <radialGradient id="no-img-globe" cx="38%" cy="32%" r="75%">
              <stop offset="0" stopColor="#b9c8ff" />
              <stop offset="0.55" stopColor="#6d7fe0" />
              <stop offset="1" stopColor="#2a2f6e" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="40" rx="50" ry="13" stroke="rgba(190,205,255,.35)" strokeWidth="1" transform="rotate(-14 60 40)" strokeDasharray="2 3" />
          <ellipse cx="60" cy="40" rx="34" ry="8" stroke="rgba(214,224,255,.55)" strokeWidth="2.2" transform="rotate(-14 60 40)" />
          <circle cx="60" cy="40" r="17" fill="url(#no-img-globe)" />
          <path d="M26 40A34 8 0 0 0 94 40" stroke="rgba(226,233,255,.9)" strokeWidth="2.2" strokeLinecap="round" transform="rotate(-14 60 40)" />
          <circle cx="107" cy="27" r="2.6" fill="#ffe2a8" />
        </svg>
        <span className="no-img-title">No image available</span>
        <span className="no-img-sub">This one is still beyond our telescopes</span>
      </div>
    </div>
  );
}
