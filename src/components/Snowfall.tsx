// Gentle snowfall overlay, shown while holiday mode is on.
// Pure CSS animation; pointer-events none so it never blocks taps.

import { useMemo } from 'react';

interface Flake {
  id: number;
  left: number;
  size: number;
  dur: number;
  delay: number;
  drift: number;
  opacity: number;
}

export function Snowfall() {
  const flakes = useMemo<Flake[]>(
    () =>
      Array.from({ length: 45 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 3 + Math.random() * 5,
        dur: 7 + Math.random() * 8,
        delay: -Math.random() * 15, // negative: flakes are mid-fall on load
        drift: (Math.random() - 0.5) * 80,
        opacity: 0.35 + Math.random() * 0.5,
      })),
    []
  );

  return (
    <div className="snowfall" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snowflake"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.dur}s`,
            animationDelay: `${f.delay}s`,
            ['--drift' as any]: `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
