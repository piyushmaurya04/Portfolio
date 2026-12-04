import { useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { personal } from '../../data/personal';

interface SeamPoint {
  s: number;
  offset: number;
  coreDepth: number;
}

interface FiberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  thickness: number;
  angle: number;
  spin: number;
  life: number;
  maxLife: number;
  gilt: boolean;
}

const SEAM_STEPS = 148;

const hash = (n: number): number => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function createSeamProfile(): SeamPoint[] {
  return Array.from({ length: SEAM_STEPS + 1 }, (_, i) => {
    const s = i / SEAM_STEPS;
    const envelope = Math.pow(Math.sin(s * Math.PI), 0.28);
    const macro = (Math.sin(s * 8.2 + 0.6) * 16 + Math.cos(s * 14.9 - 0.7) * 9) * envelope;
    const mid = (Math.sin(s * 49.0 + 1.1) * 5.2 + Math.cos(s * 87.0 + 2.5) * 3.1) * envelope;
    const tooth = (hash(i * 13 + 5) - 0.5) * 7.2 * envelope;
    return {
      s,
      offset: macro + mid + tooth,
      coreDepth: 2.8 + hash(i * 29 + 3) * 4.4,
    };
  });
}

function createPaperPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  const size = 180;
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  for (let i = 0; i < 900; i++) {
    const x = hash(i * 3.1 + 1) * size;
    const y = hash(i * 5.7 + 2) * size;
    const light = hash(i * 7.3) > 0.52;
    tctx.fillStyle = light ? 'rgba(239, 233, 223, 0.025)' : 'rgba(0, 0, 0, 0.24)';
    tctx.fillRect(x, y, 1.3, 1.3);
  }

  tctx.lineWidth = 0.6;
  for (let i = 0; i < 42; i++) {
    const x = hash(i * 11.3 + 9) * size;
    const y = hash(i * 17.9 + 4) * size;
    const len = 6 + hash(i * 23.1) * 14;
    const ang = hash(i * 31.7) * Math.PI * 2;
    tctx.strokeStyle = i % 3 === 0 ? 'rgba(201, 168, 106, 0.03)' : 'rgba(239, 233, 223, 0.022)';
    tctx.beginPath();
    tctx.moveTo(x, y);
    tctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    tctx.stroke();
  }

  return ctx.createPattern(tile, 'repeat');
}

/**
 * Diagonal paper-tearing entrance reveal from top-left to bottom-right,
 * driven by GSAP with progressive rip propagation, deckled fiber edge,
 * cast shadows, flying fibers, and dual sheet peel-away.
 */
export function PageTearIntro() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  useLayoutEffect(() => {
    if (done) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setDone(true);
      return;
    }

    const seam = createSeamProfile();
    const pattern = createPaperPattern(ctx);
    const fibers: FiberParticle[] = [];

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width || window.innerWidth;
      height = rect.height || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(1, Math.round(width * dpr));
      const nextH = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();

    const state = {
      rip: 0,
      peel: 0,
      globalSplit: 0,
      fade: 1,
    };

    let lastSpawnRip = 0.02;
    let lastTime = performance.now();

    const spawnFibers = (x: number, y: number, nx: number, ny: number, scale: number) => {
      const count = 2;
      for (let k = 0; k < count; k++) {
        const sign = k % 2 === 0 ? 1 : -1;
        const seed = fibers.length * 19 + Math.round(x + y);
        const speed = (32 + hash(seed) * 85) * scale;
        const spread = (hash(seed + 1) - 0.5) * 1.1;
        const dirX = nx * sign + ny * spread;
        const dirY = ny * sign - nx * spread;
        fibers.push({
          x,
          y,
          vx: dirX * speed,
          vy: dirY * speed - 10 * scale,
          length: (4 + hash(seed + 2) * 7) * scale,
          thickness: (0.9 + hash(seed + 3) * 1.0) * Math.max(0.85, scale),
          angle: hash(seed + 4) * Math.PI * 2,
          spin: (hash(seed + 5) - 0.5) * 8,
          life: 0,
          maxLife: 0.45 + hash(seed + 6) * 0.4,
          gilt: hash(seed + 7) > 0.58,
        });
      }
    };

    const drawSheetArtwork = (pad: number) => {
      const fillX = -pad * 1.4;
      const fillY = -pad * 1.4;
      const fillW = width + pad * 2.8;
      const fillH = height + pad * 2.8;

      const sheetGrad = ctx.createLinearGradient(0, 0, width, height);
      sheetGrad.addColorStop(0, '#0d0d10');
      sheetGrad.addColorStop(0.5, '#070709');
      sheetGrad.addColorStop(1, '#040405');
      ctx.fillStyle = sheetGrad;
      ctx.fillRect(fillX, fillY, fillW, fillH);

      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(fillX, fillY, fillW, fillH);
      }

      // Subtle studio sheen across the paper surface
      const sheen = ctx.createRadialGradient(
        width * 0.46,
        height * 0.44,
        0,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.6,
      );
      sheen.addColorStop(0, 'rgba(201, 168, 106, 0.05)');
      sheen.addColorStop(0.55, 'rgba(239, 233, 223, 0.015)');
      sheen.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(fillX, fillY, fillW, fillH);

      // Centered editorial monogram sliced cleanly by the diagonal tear
      const fontSize = Math.round(Math.min(Math.max(Math.min(width, height) * 0.075, 30), 44));
      const ruleHalf = Math.round(fontSize * 0.6);

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(239, 233, 223, 0.78)';
      ctx.font = `400 ${fontSize}px "Libre Baskerville", Georgia, serif`;
      ctx.fillText(personal.monogram, width * 0.5, height * 0.5);

      ctx.strokeStyle = 'rgba(201, 168, 106, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(width * 0.5 - ruleHalf, height * 0.5 + fontSize * 0.8);
      ctx.lineTo(width * 0.5 + ruleHalf, height * 0.5 + fontSize * 0.8);
      ctx.stroke();
      ctx.restore();
    };

    const render = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      if (state.fade <= 0.005) return;

      const diag = Math.hypot(width, height) || 1;
      const seamScale = Math.min(Math.max(Math.min(width, height) / 760, 0.52), 1.15);
      const nx = height / diag; // upper-right unit normal
      const ny = -width / diag;
      const pad = diag * 0.45;
      const rip = state.rip;
      const split = state.globalSplit;

      // Compute progressive seam coordinates for both sheets
      // fiberEdge = outer torn inner-paper fiber tip (never crosses centerline)
      // inkEdge   = coated dark paper surface pulled slightly back from fiberEdge
      const upperFiber: Array<{ x: number; y: number }> = [];
      const lowerFiber: Array<{ x: number; y: number }> = [];
      const upperInk: Array<{ x: number; y: number }> = [];
      const lowerInk: Array<{ x: number; y: number }> = [];

      const localAmp = diag * (0.16 + state.peel * 0.14);

      for (let i = 0; i <= SEAM_STEPS; i++) {
        const pt = seam[i];
        const scaledOffset = pt.offset * seamScale;
        const bx = pt.s * width + nx * scaledOffset;
        const by = pt.s * height + ny * scaledOffset;

        const behind = rip - pt.s;
        let open = 0;
        let coreOffset = 0;

        if (behind > 0) {
          const flex = Math.sin(Math.min(1, behind) * Math.PI) * 4 * seamScale * Math.min(1, behind * 4);
          open = Math.pow(behind, 1.32) * localAmp + flex;
          coreOffset = pt.coreDepth * seamScale * Math.min(1, behind * 16);
        }

        upperFiber.push({ x: bx + nx * open, y: by + ny * open });
        lowerFiber.push({ x: bx - nx * open, y: by - ny * open });
        upperInk.push({ x: bx + nx * (open + coreOffset), y: by + ny * (open + coreOffset) });
        lowerInk.push({ x: bx - nx * (open + coreOffset), y: by - ny * (open + coreOffset) });
      }

      // Spawn fiber specks at the moving rip point
      const tipIndex = Math.min(SEAM_STEPS, Math.max(0, Math.round(rip * SEAM_STEPS)));
      if (rip > 0.03 && rip < 0.99 && rip - lastSpawnRip >= 0.028) {
        lastSpawnRip = rip;
        const tp = seam[tipIndex];
        const scaledOffset = tp.offset * seamScale;
        spawnFibers(
          tp.s * width + nx * scaledOffset,
          tp.s * height + ny * scaledOffset,
          nx,
          ny,
          seamScale,
        );
      }

      const peelDist = Math.pow(split, 1.25) * diag * 0.68;
      const peelAngle = split * 0.19; // ~11 deg outward peel rotation

      const drawHalf = (isUpper: boolean) => {
        const sign = isUpper ? 1 : -1;
        const fiberPts = isUpper ? upperFiber : lowerFiber;
        const inkPts = isUpper ? upperInk : lowerInk;

        ctx.save();
        ctx.globalAlpha = state.fade;

        if (split > 0.001) {
          const pivotX = isUpper ? width * 0.85 : width * 0.15;
          const pivotY = isUpper ? height * 0.25 : height * 0.75;
          ctx.translate(nx * sign * peelDist, ny * sign * peelDist);
          ctx.translate(pivotX, pivotY);
          ctx.rotate(sign * peelAngle);
          ctx.translate(-pivotX, -pivotY);
        }

        const buildSheetPath = (pts: Array<{ x: number; y: number }>) => {
          ctx.beginPath();
          if (isUpper) {
            ctx.moveTo(pts[0].x, pts[0].y);
            ctx.lineTo(width + pad, -pad);
            ctx.lineTo(width + pad, height + pad);
            ctx.lineTo(pts[SEAM_STEPS].x, pts[SEAM_STEPS].y);
            for (let i = SEAM_STEPS - 1; i >= 0; i--) {
              ctx.lineTo(pts[i].x, pts[i].y);
            }
          } else {
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let i = 1; i <= SEAM_STEPS; i++) {
              ctx.lineTo(pts[i].x, pts[i].y);
            }
            ctx.lineTo(-pad, height + pad);
            ctx.lineTo(-pad, pts[0].y);
          }
          ctx.closePath();
        };

        // Cast drop shadow onto the live webpage underneath as the tear opens
        if (rip > 0.01) {
          ctx.save();
          buildSheetPath(fiberPts);
          ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
          ctx.shadowBlur = (24 + split * 20) * Math.max(0.75, seamScale);
          ctx.shadowOffsetX = -nx * sign * (4 + split * 12) * seamScale;
          ctx.shadowOffsetY = -ny * sign * (4 + split * 12) * seamScale + 8 * seamScale;
          ctx.fillStyle = '#050507';
          ctx.fill();
          ctx.restore();
        }

        // Exposed torn paper core fiber strip along the ripped section
        if (tipIndex > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(fiberPts[0].x, fiberPts[0].y);
          for (let i = 1; i <= tipIndex; i++) {
            ctx.lineTo(fiberPts[i].x, fiberPts[i].y);
          }
          for (let i = tipIndex; i >= 0; i--) {
            ctx.lineTo(inkPts[i].x, inkPts[i].y);
          }
          ctx.closePath();
          const coreGrad = ctx.createLinearGradient(0, 0, width * rip, height * rip);
          coreGrad.addColorStop(0, 'rgba(229, 221, 206, 0.92)');
          coreGrad.addColorStop(0.75, 'rgba(209, 193, 165, 0.88)');
          coreGrad.addColorStop(1, 'rgba(201, 168, 106, 0.72)');
          ctx.fillStyle = coreGrad;
          ctx.fill();
          ctx.restore();
        }

        // Clipped dark paper sheet + textured artwork + curled lip catchlight
        ctx.save();
        buildSheetPath(inkPts);
        ctx.clip();
        drawSheetArtwork(pad);

        if (tipIndex > 1) {
          ctx.beginPath();
          ctx.moveTo(inkPts[0].x, inkPts[0].y);
          for (let i = 1; i <= tipIndex; i++) {
            ctx.lineTo(inkPts[i].x, inkPts[i].y);
          }
          ctx.strokeStyle = 'rgba(239, 233, 223, 0.16)';
          ctx.lineWidth = 3 * Math.max(0.75, seamScale);
          ctx.lineJoin = 'round';
          ctx.stroke();
        }
        ctx.restore();

        ctx.restore();
      };

      drawHalf(false);
      drawHalf(true);

      // Subtle pre-tear tension hairline right ahead of the moving rip tip
      if (rip > 0.01 && rip < 0.96) {
        const aheadEnd = Math.min(SEAM_STEPS, tipIndex + 10);
        if (aheadEnd > tipIndex) {
          ctx.save();
          ctx.beginPath();
          const startPt = seam[tipIndex];
          ctx.moveTo(
            startPt.s * width + nx * startPt.offset * seamScale,
            startPt.s * height + ny * startPt.offset * seamScale,
          );
          for (let i = tipIndex + 1; i <= aheadEnd; i++) {
            const p = seam[i];
            ctx.lineTo(
              p.s * width + nx * p.offset * seamScale,
              p.s * height + ny * p.offset * seamScale,
            );
          }
          ctx.strokeStyle = 'rgba(201, 168, 106, 0.28)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Update and render flying paper fiber motes
      for (let i = fibers.length - 1; i >= 0; i--) {
        const f = fibers[i];
        f.life += dt;
        if (f.life >= f.maxLife) {
          fibers.splice(i, 1);
          continue;
        }
        f.vx *= 0.95;
        f.vy = f.vy * 0.95 + 24 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.angle += f.spin * dt;

        const alpha = (1 - f.life / f.maxLife) * 0.85 * state.fade;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.angle);
        ctx.strokeStyle = f.gilt
          ? `rgba(201, 168, 106, ${alpha})`
          : `rgba(239, 233, 223, ${alpha})`;
        ctx.lineWidth = f.thickness;
        ctx.beginPath();
        ctx.moveTo(-f.length * 0.5, 0);
        ctx.lineTo(f.length * 0.5, 0);
        ctx.stroke();
        ctx.restore();
      }
    };

    const handleResize = () => {
      syncSize();
      render();
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(canvas);
    window.addEventListener('resize', handleResize);

    render();

    const ctxGsap = gsap.context(() => {
      const tl = gsap.timeline({
        delay: 0.22,
        onUpdate: render,
        onComplete: () => setDone(true),
      });

      tl.to(state, { rip: 0.08, duration: 0.14, ease: 'power2.out' })
        .to(state, { rip: 1, duration: 0.82, ease: 'power2.inOut' })
        .to(state, { peel: 1, duration: 0.78, ease: 'power2.out' }, 0.14)
        .to(state, { globalSplit: 1, duration: 0.72, ease: 'power3.inOut' }, 0.78)
        .to(state, { fade: 0, duration: 0.28, ease: 'power2.out' }, 1.24);
    });

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      ctxGsap.revert();
    };
  }, [done]);

  if (done) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
