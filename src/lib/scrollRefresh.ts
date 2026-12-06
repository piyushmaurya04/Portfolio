import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let refreshRaf = 0;

/** Coalesces multiple ScrollTrigger.refresh() requests into a single animation frame. */
export function scheduleScrollRefresh(): () => void {
  if (!refreshRaf && typeof window !== 'undefined') {
    refreshRaf = requestAnimationFrame(() => {
      refreshRaf = 0;
      ScrollTrigger.refresh();
    });
  }
  return () => {
    if (refreshRaf) {
      cancelAnimationFrame(refreshRaf);
      refreshRaf = 0;
    }
  };
}
