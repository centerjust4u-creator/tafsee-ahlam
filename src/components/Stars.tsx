/** نجوم ثابتة التوزيع (مولّد شبه عشوائي ببذرة) حتى يتطابق العرض بين الخادم والمتصفح. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function Stars({ count = 70, seed = 7 }: { count?: number; seed?: number }) {
  const rnd = mulberry32(seed);
  const stars = Array.from({ length: count }, (_, i) => ({
    i,
    top: rnd() * 100,
    left: rnd() * 100,
    size: rnd() < 0.85 ? 1 + rnd() * 1.2 : 2.2 + rnd(),
    delay: rnd() * 6,
    dur: 3 + rnd() * 4,
    gold: rnd() < 0.15,
  }));
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {stars.map((s) => (
        <span
          key={s.i}
          className="absolute animate-twinkle rounded-full"
          style={{
            top: `${s.top}%`,
            left: `${s.left}%`,
            width: s.size,
            height: s.size,
            background: s.gold ? "#ecd08a" : "#eef0f8",
            boxShadow: s.size > 2 ? `0 0 6px ${s.gold ? "#ecd08a" : "#c4b5fd"}` : undefined,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.dur}s`,
          }}
        />
      ))}
    </div>
  );
}
