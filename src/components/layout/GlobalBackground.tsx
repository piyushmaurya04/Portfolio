import { useEffect, useRef } from 'react';
import { BackgroundGlow } from './BackgroundGlow';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { scrollStore } from '../../animation/scrollStore';

interface Mote {
  x: number;
  y: number;
  size: number;
  opacity: number;
  gilt: boolean;
}

const hash = (n: number): number => {
  const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
};

const createMotes = (
  count: number,
  seed: number,
  [minSize, maxSize]: [number, number],
  [minAlpha, maxAlpha]: [number, number],
  giltRatio: number,
): Mote[] =>
  Array.from({ length: count }, (_, i) => {
    const s = seed + i * 7;
    return {
      x: 4 + hash(s) * 92,
      y: 3 + hash(s + 1) * 94,
      size: minSize + hash(s + 2) * (maxSize - minSize),
      opacity: minAlpha + hash(s + 3) * (maxAlpha - minAlpha),
      gilt: hash(s + 4) < giltRatio,
    };
  });

const FAR_MOTES = createMotes(18, 11, [1.5, 2.2], [0.14, 0.24], 0.28);
const MID_MOTES = createMotes(12, 103, [2.0, 3.0], [0.22, 0.36], 0.42);
const NEAR_MOTES = createMotes(8, 257, [2.8, 4.0], [0.28, 0.46], 0.55);

const wrapModulo = (value: number, span: number): number =>
  (((value % span) + span) % span);

function MoteTile({ motes, softGlow }: { motes: Mote[]; softGlow?: boolean }) {
  return (
    <div className="relative h-1/2 w-full">
      {motes.map((m, i) => (
        <span
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${m.x}%`,
            top: `${m.y}%`,
            width: `${m.size}px`,
            height: `${m.size}px`,
            opacity: m.opacity,
            backgroundColor: m.gilt ? '#c9a86a' : '#efe9df',
            boxShadow: softGlow
              ? `0 0 ${Math.round(m.size * 3)}px ${m.gilt ? 'rgba(201,168,106,0.38)' : 'rgba(239,233,223,0.28)'}`
              : undefined,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Fixed layered background sitting behind the WebGL canvas with multi-plane
 * scroll and pointer parallax across near-black base, deep ambient lighting,
 * architectural grid, perspective floor, depth motes, vignette, and grain.
 */
export function GlobalBackground() {
  const showBackgroundGlow = useMediaQuery('(min-width: 1024px)');
  const farRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const floorRef = useRef<HTMLDivElement>(null);
  const dustFarRef = useRef<HTMLDivElement>(null);
  const dustMidRef = useRef<HTMLDivElement>(null);
  const dustNearRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let smoothP = scrollStore.progress;
    let targetX = 0;
    let targetY = 0;
    let smoothX = 0;
    let smoothY = 0;
    let prevP = -1;
    let prevX = 99;
    let prevY = 99;
    let prevReduced = false;
    let lastTime = performance.now();
    let raf = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || window.innerWidth === 0 || window.innerHeight === 0) return;
      targetX = (e.clientX / window.innerWidth) * 2 - 1;
      targetY = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onPointerLeave);

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const reduced = scrollStore.reducedMotion;
      const targetP = reduced ? 0 : scrollStore.progress;

      if (reduced) {
        smoothP = 0;
        smoothX = 0;
        smoothY = 0;
      } else {
        const scrollEase = 1 - Math.exp(-10 * dt);
        const pointerEase = 1 - Math.exp(-6 * dt);
        smoothP += (targetP - smoothP) * scrollEase;
        smoothX += (targetX - smoothX) * pointerEase;
        smoothY += (targetY - smoothY) * pointerEase;
      }

      const changed =
        reduced !== prevReduced ||
        Math.abs(smoothP - prevP) > 0.0001 ||
        Math.abs(smoothX - prevX) > 0.0004 ||
        Math.abs(smoothY - prevY) > 0.0004;

      if (changed) {
        prevReduced = reduced;
        prevP = smoothP;
        prevX = smoothX;
        prevY = smoothY;

        const p = smoothP;
        const px = smoothX;
        const py = smoothY;

        if (farRef.current) {
          farRef.current.style.transform = `translate3d(${(px * -1.1 + Math.sin(p * Math.PI) * 1.4).toFixed(3)}vw, ${((0.5 - p) * 14 - py * 1.1).toFixed(3)}vh, 0)`;
        }
        if (gridRef.current) {
          gridRef.current.style.transform = `translate3d(${(px * -2.2).toFixed(3)}vw, ${(-p * 24 - py * 2.0).toFixed(3)}vh, 0)`;
        }
        if (floorRef.current) {
          floorRef.current.style.transform = `translate3d(${(px * -3.0).toFixed(3)}vw, ${((0.5 - p) * 8 - py * 2.2).toFixed(3)}vh, 0)`;
        }
        if (dustFarRef.current) {
          const yFar = -wrapModulo(p * 36 + py * 0.9, 100);
          dustFarRef.current.style.transform = `translate3d(${(px * -0.9).toFixed(3)}vw, ${yFar.toFixed(3)}vh, 0)`;
        }
        if (dustMidRef.current) {
          const yMid = -wrapModulo(p * 82 + py * 2.1, 100);
          dustMidRef.current.style.transform = `translate3d(${(px * -2.1).toFixed(3)}vw, ${yMid.toFixed(3)}vh, 0)`;
        }
        if (dustNearRef.current) {
          const yNear = -wrapModulo(p * 145 + py * 3.8, 100);
          dustNearRef.current.style.transform = `translate3d(${(px * -3.8).toFixed(3)}vw, ${yNear.toFixed(3)}vh, 0)`;
        }
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('mouseleave', onPointerLeave);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      {/* Layer 1 — near-black base */}
      <div className="absolute inset-0 z-0 bg-ink" />

      {/* Layer 1b — far depth dual-tone studio glows */}
      <div ref={farRef} className="absolute -inset-[12%] z-0 will-change-transform">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(52% 48% at 62% 36%, rgba(84, 76, 66, 0.36) 0%, rgba(12, 12, 14, 0) 68%), radial-gradient(48% 44% at 24% 72%, rgba(201, 168, 106, 0.11) 0%, rgba(12, 12, 14, 0) 68%)',
          }}
        />
      </div>

      {/* Layer 2 — far depth particles */}
      <div ref={dustFarRef} className="absolute -left-[6vw] top-0 z-0 h-[200vh] w-[112vw] will-change-transform">
        <MoteTile motes={FAR_MOTES} />
        <MoteTile motes={FAR_MOTES} />
      </div>

      {/* Layer 2b — glowing neon background object that tracks the model */}
      {showBackgroundGlow && <BackgroundGlow />}

      {/* Layer 3 — architectural grid with stationary radial mask */}
      <div className="arch-grid-mask absolute inset-0 z-[1] overflow-hidden opacity-75">
        <div ref={gridRef} className="arch-grid absolute -inset-x-[6%] -inset-y-[32%] will-change-transform" />
      </div>

      {/* Layer 3b — mid depth particles */}
      <div ref={dustMidRef} className="absolute -left-[6vw] top-0 z-[1] h-[200vh] w-[112vw] will-change-transform">
        <MoteTile motes={MID_MOTES} />
        <MoteTile motes={MID_MOTES} />
      </div>

      {/* Layer 3c — perspective grid floor receding to the horizon */}
      <div ref={floorRef} className="absolute inset-0 z-[1] will-change-transform">
        <div className="persp-grid" />
      </div>

      {/* Layer 4 — near foreground depth particles */}
      <div ref={dustNearRef} className="absolute -left-[6vw] top-0 z-[1] h-[200vh] w-[112vw] will-change-transform">
        <MoteTile motes={NEAR_MOTES} softGlow />
        <MoteTile motes={NEAR_MOTES} softGlow />
      </div>

      {/* Layer 5 — vignette */}
      <div
        className="absolute inset-0 z-[2]"
        style={{
          background:
            'radial-gradient(120% 100% at 50% 45%, transparent 55%, rgba(0,0,0,0.58) 100%)',
        }}
      />

      {/* Layer 6 — grain */}
      <div className="grain absolute inset-0 z-[2]" />
    </div>
  );
}
