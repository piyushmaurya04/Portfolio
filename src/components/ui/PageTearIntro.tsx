import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { personal } from '../../data/personal';
import type { QualityTier } from '../../lib/deviceTier';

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

const MAX_FIBERS = 96;

const hash = (n: number): number => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function createSeamProfile(steps: number): SeamPoint[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const s = i / steps;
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

function createPaperPattern(
  ctx: CanvasRenderingContext2D,
  dotCount: number,
): { pattern: CanvasPattern | null; release: () => void } {
  if (dotCount <= 0) return { pattern: null, release: () => {} };
  const size = 180;
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const tctx = tile.getContext('2d');
  if (!tctx) return { pattern: null, release: () => {} };

  // Batch fills by color so Canvas2D sets fillStyle twice instead of dotCount times.
  tctx.fillStyle = 'rgba(239, 233, 223, 0.025)';
  for (let i = 0; i < dotCount; i++) {
    if (hash(i * 7.3) > 0.52) {
      tctx.fillRect(hash(i * 3.1 + 1) * size, hash(i * 5.7 + 2) * size, 1.3, 1.3);
    }
  }
  tctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  for (let i = 0; i < dotCount; i++) {
    if (hash(i * 7.3) <= 0.52) {
      tctx.fillRect(hash(i * 3.1 + 1) * size, hash(i * 5.7 + 2) * size, 1.3, 1.3);
    }
  }

  const lineCount = Math.round(dotCount * 0.045);
  tctx.lineWidth = 0.6;
  tctx.strokeStyle = 'rgba(201, 168, 106, 0.03)';
  tctx.beginPath();
  for (let i = 0; i < lineCount; i += 3) {
    const x = hash(i * 11.3 + 9) * size;
    const y = hash(i * 17.9 + 4) * size;
    const len = 6 + hash(i * 23.1) * 14;
    const ang = hash(i * 31.7) * Math.PI * 2;
    tctx.moveTo(x, y);
    tctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
  }
  tctx.stroke();

  tctx.strokeStyle = 'rgba(239, 233, 223, 0.022)';
  tctx.beginPath();
  for (let i = 0; i < lineCount; i++) {
    if (i % 3 === 0) continue;
    const x = hash(i * 11.3 + 9) * size;
    const y = hash(i * 17.9 + 4) * size;
    const len = 6 + hash(i * 23.1) * 14;
    const ang = hash(i * 31.7) * Math.PI * 2;
    tctx.moveTo(x, y);
    tctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
  }
  tctx.stroke();

  return {
    pattern: ctx.createPattern(tile, 'repeat'),
    release: () => {
      tile.width = 0;
      tile.height = 0;
    },
  };
}

interface PageTearIntroProps {
  tier?: QualityTier;
  onStart?: () => void;
  onComplete?: () => void;
}

/**
 * Diagonal paper-tearing entrance reveal from top-left to bottom-right,
 * driven by GSAP with pre-cached sheet artwork, zero-allocation seam buffers
 * and fiber pool, fast layered tear shadows, and dual sheet peel-away.
 */
export const PageTearIntro = memo(function PageTearIntro({
  tier = 'high',
  onStart,
  onComplete,
}: PageTearIntroProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onStartRef = useRef(onStart);
  const onCompleteRef = useRef(onComplete);
  onStartRef.current = onStart;
  onCompleteRef.current = onComplete;

  const [done, setDone] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  useEffect(() => {
    if (done) onCompleteRef.current?.();
  }, [done]);

  useLayoutEffect(() => {
    if (done) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setDone(true);
      return;
    }

    onStartRef.current?.();

    const seamSteps = tier === 'low' ? 88 : 148;
    const maxDpr = tier === 'high' ? 2 : tier === 'balanced' ? 1.5 : 1;
    const patternDots = tier === 'low' ? 0 : tier === 'balanced' ? 400 : 900;

    const seam = createSeamProfile(seamSteps);
    const { pattern, release: releasePatternTile } = createPaperPattern(ctx, patternDots);

    // Pre-allocated fiber particle pool avoids per-frame object allocations and array splices.
    const fiberPool: FiberParticle[] = Array.from({ length: MAX_FIBERS }, () => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      length: 0,
      thickness: 1,
      angle: 0,
      spin: 0,
      life: 0,
      maxLife: 1,
      gilt: false,
    }));
    let activeFibers = 0;

    // Pre-allocated typed buffers eliminate per-frame object allocations during animation.
    const count = seamSteps + 1;
    const upperFiberX = new Float32Array(count);
    const upperFiberY = new Float32Array(count);
    const lowerFiberX = new Float32Array(count);
    const lowerFiberY = new Float32Array(count);
    const upperInkX = new Float32Array(count);
    const upperInkY = new Float32Array(count);
    const lowerInkX = new Float32Array(count);
    const lowerInkY = new Float32Array(count);

    // Offscreen cache for static paper background + texture + monogram.
    const sheetCache = document.createElement('canvas');
    const cacheCtx = sheetCache.getContext('2d');

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    let cacheExtra = 0;
    let fontLoadedAtDraw = false;
    let disposed = false;

    const rebuildSheetCache = () => {
      if (!cacheCtx) return;
      const diag = Math.hypot(width, height) || 1;
      cacheExtra = Math.ceil(diag * 0.22);
      const cacheW = width + cacheExtra * 2;
      const cacheH = height + cacheExtra * 2;
      const cacheDpr = Math.min(dpr, 1.5);
      sheetCache.width = Math.max(1, Math.round(cacheW * cacheDpr));
      sheetCache.height = Math.max(1, Math.round(cacheH * cacheDpr));
      cacheCtx.setTransform(cacheDpr, 0, 0, cacheDpr, 0, 0);
      cacheCtx.translate(cacheExtra, cacheExtra);

      const sheetGrad = cacheCtx.createLinearGradient(0, 0, width, height);
      sheetGrad.addColorStop(0, '#0d0d10');
      sheetGrad.addColorStop(0.5, '#070709');
      sheetGrad.addColorStop(1, '#040405');
      cacheCtx.fillStyle = sheetGrad;
      cacheCtx.fillRect(-cacheExtra, -cacheExtra, cacheW, cacheH);

      if (pattern) {
        cacheCtx.fillStyle = pattern;
        cacheCtx.fillRect(-cacheExtra, -cacheExtra, cacheW, cacheH);
      }

      const sheen = cacheCtx.createRadialGradient(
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
      cacheCtx.fillStyle = sheen;
      cacheCtx.fillRect(-cacheExtra, -cacheExtra, cacheW, cacheH);

      const fontSize = Math.round(Math.min(Math.max(Math.min(width, height) * 0.075, 30), 44));
      const ruleHalf = Math.round(fontSize * 0.6);

      fontLoadedAtDraw =
        typeof document !== 'undefined' &&
        Boolean(document.fonts?.check(`400 ${fontSize}px "Libre Baskerville"`));

      cacheCtx.textAlign = 'center';
      cacheCtx.textBaseline = 'middle';
      cacheCtx.fillStyle = 'rgba(239, 233, 223, 0.78)';
      cacheCtx.font = `400 ${fontSize}px "Libre Baskerville", Georgia, serif`;
      cacheCtx.fillText(personal.monogram, width * 0.5, height * 0.5);

      cacheCtx.strokeStyle = 'rgba(201, 168, 106, 0.42)';
      cacheCtx.lineWidth = 1;
      cacheCtx.beginPath();
      cacheCtx.moveTo(width * 0.5 - ruleHalf, height * 0.5 + fontSize * 0.8);
      cacheCtx.lineTo(width * 0.5 + ruleHalf, height * 0.5 + fontSize * 0.8);
      cacheCtx.stroke();
    };

    const syncSize = (measured?: { width: number; height: number }) => {
      // Avoid calling getBoundingClientRect() synchronously inside useLayoutEffect on mount
      // (it forces full-document Layout before FCP); ResizeObserver delivers exact contentRect next.
      const nextWidth = measured && measured.width > 0 ? measured.width : window.innerWidth;
      const nextHeight = measured && measured.height > 0 ? measured.height : window.innerHeight;
      const nextDpr = Math.min(window.devicePixelRatio || 1, maxDpr);

      // Ignore insignificant mobile browser-toolbar height fluctuations during the 1.7s intro.
      if (
        sheetCache.width > 0 &&
        nextWidth === width &&
        nextDpr === dpr &&
        Math.abs(nextHeight - height) < 100
      ) {
        return false;
      }

      const nextW = Math.max(1, Math.round(nextWidth * nextDpr));
      const nextH = Math.max(1, Math.round(nextHeight * nextDpr));
      const changed =
        nextWidth !== width || nextHeight !== height || canvas.width !== nextW || canvas.height !== nextH;

      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;

      if (changed || sheetCache.width === 0) {
        canvas.width = nextW;
        canvas.height = nextH;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        rebuildSheetCache();
      }
      return changed;
    };
    width = 0;
    syncSize();

    const state = {
      rip: 0,
      peel: 0,
      globalSplit: 0,
      fade: 1,
    };

    let lastSpawnRip = 0.02;
    let lastTime = performance.now();
    let spawnCounter = 0;

    const spawnFibers = (x: number, y: number, nx: number, ny: number, scale: number) => {
      const spawnCount = tier === 'low' ? 1 : 2;
      for (let k = 0; k < spawnCount; k++) {
        if (activeFibers >= MAX_FIBERS) return;
        const sign = k % 2 === 0 ? 1 : -1;
        const seed = spawnCounter * 19 + Math.round(x + y);
        spawnCounter += 1;
        const speed = (32 + hash(seed) * 85) * scale;
        const spread = (hash(seed + 1) - 0.5) * 1.1;
        const dirX = nx * sign + ny * spread;
        const dirY = ny * sign - nx * spread;
        const f = fiberPool[activeFibers++];
        f.x = x;
        f.y = y;
        f.vx = dirX * speed;
        f.vy = dirY * speed - 10 * scale;
        f.length = (4 + hash(seed + 2) * 7) * scale;
        f.thickness = (0.9 + hash(seed + 3) * 1.0) * Math.max(0.85, scale);
        f.angle = hash(seed + 4) * Math.PI * 2;
        f.spin = (hash(seed + 5) - 0.5) * 8;
        f.life = 0;
        f.maxLife = 0.45 + hash(seed + 6) * 0.4;
        f.gilt = hash(seed + 7) > 0.58;
      }
    };

    const render = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      if (state.fade <= 0.005) return;

      const diag = Math.hypot(width, height) || 1;
      const seamScale = Math.min(Math.max(Math.min(width, height) / 760, 0.52), 1.15);
      const nx = height / diag;
      const ny = -width / diag;
      const pad = diag * 0.45;
      const rip = state.rip;
      const split = state.globalSplit;
      const localAmp = diag * (0.16 + state.peel * 0.14);

      for (let i = 0; i <= seamSteps; i++) {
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

        upperFiberX[i] = bx + nx * open;
        upperFiberY[i] = by + ny * open;
        lowerFiberX[i] = bx - nx * open;
        lowerFiberY[i] = by - ny * open;
        upperInkX[i] = bx + nx * (open + coreOffset);
        upperInkY[i] = by + ny * (open + coreOffset);
        lowerInkX[i] = bx - nx * (open + coreOffset);
        lowerInkY[i] = by - ny * (open + coreOffset);
      }

      const tipIndex = Math.min(seamSteps, Math.max(0, Math.round(rip * seamSteps)));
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
      const peelAngle = split * 0.19;
      const cacheDrawW = width + cacheExtra * 2;
      const cacheDrawH = height + cacheExtra * 2;

      let sharedCoreGrad: CanvasGradient | null = null;
      if (tipIndex > 0) {
        sharedCoreGrad = ctx.createLinearGradient(0, 0, width * rip, height * rip);
        sharedCoreGrad.addColorStop(0, 'rgba(229, 221, 206, 0.92)');
        sharedCoreGrad.addColorStop(0.75, 'rgba(209, 193, 165, 0.88)');
        sharedCoreGrad.addColorStop(1, 'rgba(201, 168, 106, 0.72)');
      }

      const drawHalf = (isUpper: boolean) => {
        const sign = isUpper ? 1 : -1;
        const fx = isUpper ? upperFiberX : lowerFiberX;
        const fy = isUpper ? upperFiberY : lowerFiberY;
        const ix = isUpper ? upperInkX : lowerInkX;
        const iy = isUpper ? upperInkY : lowerInkY;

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

        const buildSheetPath = (px: Float32Array, py: Float32Array) => {
          ctx.beginPath();
          if (isUpper) {
            ctx.moveTo(px[0], py[0]);
            ctx.lineTo(width + pad, -pad);
            ctx.lineTo(width + pad, height + pad);
            ctx.lineTo(px[seamSteps], py[seamSteps]);
            for (let i = seamSteps - 1; i >= 0; i--) {
              ctx.lineTo(px[i], py[i]);
            }
          } else {
            ctx.moveTo(px[0], py[0]);
            for (let i = 1; i <= seamSteps; i++) {
              ctx.lineTo(px[i], py[i]);
            }
            ctx.lineTo(-pad, height + pad);
            ctx.lineTo(-pad, py[0]);
          }
          ctx.closePath();
        };

        // Soft cast shadow concentrated along the open tear edge (avoids full-screen shadowBlur).
        if (rip > 0.01 && tipIndex > 0) {
          const offX = -nx * sign * (4 + split * 12) * seamScale;
          const offY = -ny * sign * (4 + split * 12) * seamScale + 8 * seamScale;
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(fx[0] + offX, fy[0] + offY);
          for (let i = 1; i <= tipIndex; i++) {
            ctx.lineTo(fx[i] + offX, fy[i] + offY);
          }
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
          ctx.lineWidth = (40 + split * 24) * Math.max(0.75, seamScale);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.36)';
          ctx.lineWidth = (22 + split * 14) * Math.max(0.75, seamScale);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.56)';
          ctx.lineWidth = 10 * Math.max(0.75, seamScale);
          ctx.stroke();
          ctx.restore();
        }

        // Exposed torn paper core fiber strip along the ripped section
        if (tipIndex > 0 && sharedCoreGrad) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(fx[0], fy[0]);
          for (let i = 1; i <= tipIndex; i++) {
            ctx.lineTo(fx[i], fy[i]);
          }
          for (let i = tipIndex; i >= 0; i--) {
            ctx.lineTo(ix[i], iy[i]);
          }
          ctx.closePath();
          ctx.fillStyle = sharedCoreGrad;
          ctx.fill();
          ctx.restore();
        }

        // Clipped dark paper sheet + pre-rendered cached artwork + curled lip catchlight
        ctx.save();
        buildSheetPath(ix, iy);
        ctx.clip();
        ctx.fillStyle = '#070709';
        ctx.fillRect(-pad * 1.4, -pad * 1.4, width + pad * 2.8, height + pad * 2.8);
        if (cacheCtx) {
          ctx.drawImage(sheetCache, -cacheExtra, -cacheExtra, cacheDrawW, cacheDrawH);
        }

        if (tipIndex > 1) {
          ctx.beginPath();
          ctx.moveTo(ix[0], iy[0]);
          for (let i = 1; i <= tipIndex; i++) {
            ctx.lineTo(ix[i], iy[i]);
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
        const aheadEnd = Math.min(seamSteps, tipIndex + 10);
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

      // Update and render flying paper fiber motes via zero-GC swap-remove pool
      for (let i = activeFibers - 1; i >= 0; i--) {
        const f = fiberPool[i];
        f.life += dt;
        if (f.life >= f.maxLife) {
          activeFibers -= 1;
          if (i !== activeFibers) {
            const swap = fiberPool[activeFibers];
            fiberPool[activeFibers] = f;
            fiberPool[i] = swap;
          }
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

    // Refresh cached monogram once Libre Baskerville resolves if initial draw used fallback metrics.
    if (!fontLoadedAtDraw && typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!disposed && !fontLoadedAtDraw && state.globalSplit < 0.95) {
          rebuildSheetCache();
          render();
        }
      });
    }

    const handleResize = (entries: ResizeObserverEntry[]) => {
      const box = entries[0]?.contentRect;
      if (syncSize(box ? { width: box.width, height: box.height } : undefined)) render();
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(canvas);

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
      disposed = true;
      resizeObserver.disconnect();
      ctxGsap.revert();
      releasePatternTile();
      sheetCache.width = 0;
      sheetCache.height = 0;
    };
  }, [done, tier]);

  if (done) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
});
