import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';

const SIZE = 320;
const C = SIZE / 2; // center
const R = 148; // slice radius
const COLORS = ['#c8102e', '#0b6e4f', '#f2b705', '#fdf8ee', '#8b0a1e', '#14915f'];
const TEXT_COLOR = { '#f2b705': '#3a2a00', '#fdf8ee': '#8b0a1e' };
const LIGHTS = 24;
const IDLE_SPEED = 0.006; // degrees per millisecond (about 6 per second)

const norm = (deg) => ((deg % 360) + 360) % 360;
const polar = (deg, r = R) => ({
  x: C + r * Math.cos((deg * Math.PI) / 180),
  y: C + r * Math.sin((deg * Math.PI) / 180),
});
const shorten = (name, max) => (name.length > max ? `${name.slice(0, max - 1)}…` : name);

function sliceColor(i, n) {
  let color = COLORS[i % COLORS.length];
  // Avoid two slices of the same color touching where the wheel closes.
  if (n > 1 && i === n - 1 && color === COLORS[0]) color = COLORS[(i + 1) % COLORS.length];
  return color;
}

/**
 * The spinning wheel of names.
 * - idle: turns slowly by itself.
 * - ref.spin(index): spins and stops with that name under the pointer.
 * - ref.showAt(index): jumps straight to that name (no animation).
 */
const Wheel = forwardRef(function Wheel({ names, idle = true, highlight = -1 }, ref) {
  const rotorRef = useRef(null);
  const rotation = useRef(Math.random() * 360);
  const spinning = useRef(false);
  const n = names.length;
  const seg = n ? 360 / n : 360;

  const apply = (deg, transition = 'none') => {
    const el = rotorRef.current;
    if (!el) return;
    el.style.transition = transition;
    el.style.transform = `rotate(${deg}deg)`;
  };

  // Angle that puts the middle of slice `index` under the pointer (top).
  const angleFor = (index, jitter = 0) => norm(-90 - (index + 0.5) * seg - jitter);

  useLayoutEffect(() => apply(rotation.current), []);

  useEffect(() => {
    if (!idle) return undefined;
    let raf;
    let last = performance.now();
    const tick = (now) => {
      const dt = now - last;
      last = now;
      if (!spinning.current) {
        rotation.current = norm(rotation.current + dt * IDLE_SPEED);
        apply(rotation.current);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [idle]);

  useImperativeHandle(
    ref,
    () => ({
      spin(index, duration = 6000) {
        return new Promise((resolve) => {
          const el = rotorRef.current;
          if (!el || !n || index < 0) {
            resolve();
            return;
          }
          spinning.current = true;
          // Land somewhere inside the slice, not always dead center.
          const jitter = (Math.random() - 0.5) * seg * 0.6;
          const current = rotation.current;
          let delta = angleFor(index, jitter) - norm(current);
          if (delta < 0) delta += 360;
          const target = current + 360 * 7 + delta;

          apply(current);
          void el.getBoundingClientRect(); // make the browser register the start angle
          apply(target, `transform ${duration}ms cubic-bezier(0.15, 0.55, 0.1, 1)`);
          rotation.current = target;

          setTimeout(() => {
            rotation.current = norm(target);
            apply(rotation.current);
            spinning.current = false;
            resolve();
          }, duration + 80);
        });
      },
      showAt(index) {
        if (!n || index < 0) return;
        rotation.current = angleFor(index);
        apply(rotation.current);
      },
    }),
    [n, seg],
  );

  const fontSize = n <= 8 ? 16 : Math.max(8, Math.round(16 - (n - 8) * 0.35));
  const maxChars = n <= 8 ? 12 : 10;

  return (
    <div className="wheel">
      <div className="wheel-rotor" ref={rotorRef}>
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`Wheel with ${n} names`}>
          {n === 0 && (
            <>
              <circle cx={C} cy={C} r={R} fill="#0a3d2c" />
              <text x={C} y={C + 52} textAnchor="middle" className="wheel-empty">
                No players yet
              </text>
            </>
          )}
          {n === 1 && (
            <>
              <circle cx={C} cy={C} r={R} fill={COLORS[0]} />
              <text x={C} y={C - 60} textAnchor="middle" fill="#fff" fontSize="18" className="wheel-name">
                {shorten(names[0], 14)}
              </text>
            </>
          )}
          {n > 1 &&
            names.map((name, i) => {
              const a0 = i * seg;
              const a1 = (i + 1) * seg;
              const p0 = polar(a0);
              const p1 = polar(a1);
              const mid = a0 + seg / 2;
              const color = sliceColor(i, n);              return (
                <g key={`${name}-${i}`} className={i === highlight ? 'slice is-win' : 'slice'}>
                  <path
                    d={`M ${C} ${C} L ${p0.x} ${p0.y} A ${R} ${R} 0 ${seg > 180 ? 1 : 0} 1 ${p1.x} ${p1.y} Z`}
                    fill={color}
                    stroke="rgba(0,0,0,.18)"
                    strokeWidth="1"
                  />
                  <text
                    x={C + R - 12}
                    y={C}
                    transform={`rotate(${mid} ${C} ${C})`}
                    textAnchor="end"
                    dominantBaseline="central"
                    fontSize={fontSize}
                    fill={TEXT_COLOR[color] || '#fff'}
                    className="wheel-name"
                  >
                    {shorten(name, maxChars)}
                  </text>
                </g>
              );
            })}
        </svg>
      </div>

      {/* Fixed parts: gold rim with blinking lights, the center gift, the pointer. */}
      <svg className="wheel-rim" viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
        <circle cx={C} cy={C} r={R + 5} fill="none" stroke="#f2b705" strokeWidth="10" />
        {Array.from({ length: LIGHTS }, (_, i) => {
          const p = polar((360 / LIGHTS) * i, R + 5);
          return <circle key={i} cx={p.x} cy={p.y} r="3.2" className={`light light-${i % 3}`} />;
        })}
        <circle cx={C} cy={C} r="26" fill="#fdf8ee" stroke="#f2b705" strokeWidth="5" />
        <text x={C} y={C + 1} textAnchor="middle" dominantBaseline="central" fontSize="24">
          🎁
        </text>
      </svg>
      <div className="wheel-pointer" aria-hidden="true" />
    </div>
  );
});

export default Wheel;
