import type { StartupPhase } from '../animation/scrollStore';

export interface StartupMilestones {
  shellReadyMs: number | null;
  introRunningMs: number | null;
  introCompleteMs: number | null;
  interactiveMs: number | null;
  threeReadyMs: number | null;
}

export interface FrameWindowSummary {
  frameCount: number;
  medianMs: number;
  p95Ms: number;
  maxMs: number;
  over20ms: number;
  over50ms: number;
}

const milestones: StartupMilestones = {
  shellReadyMs: null,
  introRunningMs: null,
  introCompleteMs: null,
  interactiveMs: null,
  threeReadyMs: null,
};

const PHASE_TO_KEY: Record<StartupPhase, keyof StartupMilestones> = {
  'shell-ready': 'shellReadyMs',
  'intro-running': 'introRunningMs',
  'intro-complete': 'introCompleteMs',
  interactive: 'interactiveMs',
};

/**
 * Records non-intrusive startup lifecycle milestones via User Timing marks.
 * Strictly diagnostic: never triggers React re-renders or lowers visual quality.
 */
export function markStartupPhase(phase: StartupPhase): void {
  if (typeof performance === 'undefined') return;
  const key = PHASE_TO_KEY[phase];
  if (milestones[key] === null) {
    milestones[key] = Math.round(performance.now() * 100) / 100;
    try {
      performance.mark(`portfolio:${phase}`);
    } catch {
      // Ignore environments without User Timing support.
    }
  }
}

export function markThreeReady(): void {
  if (typeof performance === 'undefined') return;
  if (milestones.threeReadyMs === null) {
    milestones.threeReadyMs = Math.round(performance.now() * 100) / 100;
    try {
      performance.mark('portfolio:three-ready');
    } catch {
      // Ignore environments without User Timing support.
    }
  }
}

export function getStartupMilestones(): Readonly<StartupMilestones> {
  return { ...milestones };
}

/**
 * Measures requestAnimationFrame intervals only over a bounded active window
 * (never installs a permanent background polling loop).
 */
export function sampleActiveFrames(
  durationMs = 1000,
  onComplete?: (summary: FrameWindowSummary) => void,
): () => void {
  if (typeof window === 'undefined' || typeof requestAnimationFrame === 'undefined') {
    return () => {};
  }
  const intervals: number[] = [];
  const start = performance.now();
  let last = start;
  let raf = 0;
  let cancelled = false;

  const step = (now: number) => {
    if (cancelled) return;
    if (!document.hidden) {
      intervals.push(now - last);
    }
    last = now;
    if (now - start < durationMs) {
      raf = requestAnimationFrame(step);
      return;
    }
    const sorted = [...intervals].sort((a, b) => a - b);
    const n = sorted.length;
    const summary: FrameWindowSummary = {
      frameCount: n,
      medianMs: n ? Math.round(sorted[Math.floor(n / 2)] * 100) / 100 : 0,
      p95Ms: n ? Math.round(sorted[Math.min(n - 1, Math.floor(n * 0.95))] * 100) / 100 : 0,
      maxMs: n ? Math.round(sorted[n - 1] * 100) / 100 : 0,
      over20ms: intervals.filter((d) => d > 20).length,
      over50ms: intervals.filter((d) => d > 50).length,
    };
    onComplete?.(summary);
  };

  raf = requestAnimationFrame(step);
  return () => {
    cancelled = true;
    if (raf) cancelAnimationFrame(raf);
  };
}
