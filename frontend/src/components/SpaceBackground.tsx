import React, { useEffect, useState } from 'react';

interface Star {
  id: number;
  x: number;
  y: number;
  size: number;
  opacity: number;
  layer: 1 | 2;
}

const STARS: Star[] = Array.from({ length: 85 }, (_, i) => {
  // Deterministic pseudo-random layout so re-renders never flicker
  const seed1 = Math.sin(i * 12.9898) * 43758.5453;
  const seed2 = Math.sin(i * 78.233) * 24634.6345;
  const seed3 = Math.sin(i * 39.425) * 15973.1234;
  return {
    id: i,
    x: (seed1 - Math.floor(seed1)) * 100,
    y: (seed2 - Math.floor(seed2)) * 100,
    size: (seed3 - Math.floor(seed3)) > 0.78 ? 2 : 1.2,
    opacity: 0.18 + (seed3 - Math.floor(seed3)) * 0.48,
    layer: i % 2 === 0 ? 1 : 2,
  };
});

export const SpaceBackground: React.FC = () => {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    let frame = 0;
    const handleMouseMove = (e: MouseEvent) => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        const nx = (e.clientX / window.innerWidth - 0.5) * 14;
        const ny = (e.clientY / window.innerHeight - 0.5) * 10;
        setParallax({ x: -nx, y: -ny });
        frame = 0;
      });
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050814]"
    >
      {/* Subtle deep-space atmospheric radial gradients */}
      <div
        className="animate-nebula absolute -left-1/4 -top-1/4 h-[70vh] w-[70vw] rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(30, 64, 175, 0.16) 0%, rgba(14, 116, 144, 0.08) 45%, transparent 72%)',
        }}
      />
      <div
        className="animate-nebula absolute -bottom-1/4 -right-1/4 h-[75vh] w-[75vw] rounded-full blur-3xl"
        style={{
          animationDelay: '-12s',
          background:
            'radial-gradient(circle, rgba(109, 40, 217, 0.14) 0%, rgba(30, 58, 138, 0.07) 45%, transparent 72%)',
        }}
      />

      {/* Fine coordinate grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148, 163, 184, 0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.5) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      {/* Starfield Layer 1 */}
      <div
        className="animate-starfield-slow absolute inset-[-40px] transition-transform duration-500 ease-out"
        style={
          reducedMotion
            ? undefined
            : { transform: `translate3d(${parallax.x * 0.45}px, ${parallax.y * 0.45}px, 0)` }
        }
      >
        {STARS.filter((s) => s.layer === 1).map((star) => (
          <span
            key={star.id}
            className="absolute rounded-full bg-slate-200"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              opacity: star.opacity,
            }}
          />
        ))}
      </div>

      {/* Starfield Layer 2 (subtle depth parallax) */}
      <div
        className="absolute inset-[-30px] transition-transform duration-500 ease-out"
        style={
          reducedMotion
            ? undefined
            : { transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)` }
        }
      >
        {STARS.filter((s) => s.layer === 2).map((star) => (
          <span
            key={star.id}
            className="absolute rounded-full bg-cyan-100"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              opacity: star.opacity * 0.85,
            }}
          />
        ))}
      </div>

      {/* Occasional subtle shooting stars */}
      {!reducedMotion && (
        <>
          <div className="animate-shooting-star absolute right-[18%] top-[14%] h-[1px] w-28 bg-gradient-to-r from-cyan-300/70 via-sky-200/30 to-transparent" />
          <div className="animate-shooting-star-delayed absolute right-[42%] top-[28%] h-[1px] w-20 bg-gradient-to-r from-violet-300/60 via-cyan-200/20 to-transparent" />
        </>
      )}
    </div>
  );
};
