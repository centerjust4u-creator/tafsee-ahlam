/** هلال ذهبي متوهج — رسم SVG خالص بدون صور خارجية. */
export function Crescent({ className = "", size = 220 }: { className?: string; size?: number }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 200 200"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="cr-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ecd08a" stopOpacity="0.35" />
          <stop offset="60%" stopColor="#a08cf0" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#a08cf0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cr-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f6e3b4" />
          <stop offset="55%" stopColor="#d9b25f" />
          <stop offset="100%" stopColor="#9c7a30" />
        </linearGradient>
        <mask id="cr-mask">
          <rect width="200" height="200" fill="#fff" />
          <circle cx="126" cy="82" r="56" fill="#000" />
        </mask>
      </defs>
      <circle cx="100" cy="100" r="98" fill="url(#cr-glow)" />
      <circle cx="100" cy="100" r="60" fill="url(#cr-fill)" mask="url(#cr-mask)" />
      <path d="M152 52 l2.2 5.6 5.6 2.2 -5.6 2.2 -2.2 5.6 -2.2 -5.6 -5.6 -2.2 5.6 -2.2z" fill="#f6e3b4" />
    </svg>
  );
}

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="lm" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6e3b4" />
          <stop offset="1" stopColor="#c39a43" />
        </linearGradient>
      </defs>
      <path d="M20 3.5a12.5 12.5 0 1 0 8.6 21.3A10.5 10.5 0 0 1 20 3.5z" fill="url(#lm)" />
      <path d="M25 6.5l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9z" fill="#f6e3b4" />
    </svg>
  );
}
