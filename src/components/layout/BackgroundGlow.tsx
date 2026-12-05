import { forwardRef, useEffect, useRef } from 'react';

/**
 * Glowing neon background object that follows the model across scenes.
 * Pre-bakes its multi-radius Gaussian halo into an offscreen canvas once so
 * floating and scroll tracking run purely on the GPU compositor (zero per-frame blur).
 */
export const BackgroundGlow = forwardRef<HTMLDivElement>(function BackgroundGlow(_, ref) {
  const haloCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = haloCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 480;
    const h = 320;
    canvas.width = w;
    canvas.height = h;

    // Align canvas coordinates (152% oversized box) 1:1 with the 240x160 SVG overlay.
    const svgScale = w / (240 * 1.52);

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w * 0.5 + 4 * svgScale, h * 0.5 + 2 * svgScale);
    ctx.scale(svgScale, svgScale);

    const drawRings = (alphaScale: number) => {
      const rings = [
        { rx: 76, ry: 48, width: 10, alpha: 1, deg: -13 },
        { rx: 57, ry: 35, width: 7, alpha: 0.82, deg: 22 },
        { rx: 38, ry: 23, width: 5, alpha: 0.62, deg: -40 },
      ];
      for (const r of rings) {
        ctx.save();
        ctx.rotate((r.deg * Math.PI) / 180);
        ctx.beginPath();
        ctx.ellipse(0, 0, r.rx, r.ry, 0, 0, Math.PI * 2);
        ctx.lineWidth = r.width;
        ctx.strokeStyle = `rgba(220, 230, 255, ${r.alpha * alphaScale})`;
        ctx.stroke();
        ctx.restore();
      }
    };

    const passes = [
      { blur: 52, color: 'rgba(200, 214, 255, 0.48)' },
      { blur: 24, color: 'rgba(224, 232, 255, 0.68)' },
      { blur: 8, color: 'rgba(255, 255, 255, 0.92)' },
    ];
    for (const p of passes) {
      ctx.save();
      ctx.shadowColor = p.color;
      ctx.shadowBlur = p.blur;
      drawRings(0.85);
      ctx.restore();
    }
    ctx.restore();
  }, []);

  return (
    <div
      ref={ref}
      className="absolute left-1/2 top-1/2 z-0 w-[58vw] max-w-[640px] opacity-50 will-change-transform"
      style={{ transform: 'translate3d(-50%, -50%, 0)' }}
    >
      <div className="glow-cloud relative w-full">
        <canvas
          ref={haloCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[26%] h-[152%] w-[152%]"
        />
        <svg viewBox="0 0 240 160" className="relative w-full" aria-hidden="true">
          <defs>
            <linearGradient id="ringGlow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="#eef2ff" />
              <stop offset="100%" stopColor="#cad7ff" />
            </linearGradient>
          </defs>
          <g fill="none" stroke="url(#ringGlow)" strokeLinecap="round">
            <ellipse cx="124" cy="82" rx="76" ry="48" strokeWidth="10" transform="rotate(-13 124 82)" />
            <ellipse cx="124" cy="82" rx="57" ry="35" strokeWidth="7" strokeOpacity="0.82" transform="rotate(22 124 82)" />
            <ellipse cx="124" cy="82" rx="38" ry="23" strokeWidth="5" strokeOpacity="0.62" transform="rotate(-40 124 82)" />
          </g>
        </svg>
      </div>
    </div>
  );
});
