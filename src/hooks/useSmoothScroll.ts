import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { notifyScroll, scrollStore } from '../animation/scrollStore';
import { SECTIONS } from '../animation/sceneConfig';
import type { QualityTier } from '../lib/deviceTier';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

/**
 * Sets up Lenis smooth scrolling on capable pointer devices, or lightweight
 * passive native scroll tracking on touch / low-end / reduced-motion devices.
 * Continuously writes normalized progress into the shared store (no React state).
 */
export function useSmoothScroll(
  reducedMotion: boolean,
  tier: QualityTier,
  coarsePointer: boolean,
): void {
  useEffect(() => {
    const sectionElements = SECTIONS.map((section) => document.getElementById(section.id));
    let anchors: number[] = [];
    let cachedLimit = 0;

    const updateAnchors = () => {
      const currentScroll = scrollStore.lenis?.scroll ?? window.scrollY;
      cachedLimit = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      anchors = sectionElements.map((element) =>
        element ? element.getBoundingClientRect().top + currentScroll : 0,
      );
    };

    const progressFromSections = (scroll: number, fallback: number) => {
      if (anchors.length !== SECTIONS.length) return fallback;
      if (scroll <= anchors[0]) return SECTIONS[0].at;

      for (let index = 0; index < anchors.length - 1; index++) {
        const start = anchors[index];
        const end = anchors[index + 1];
        if (scroll <= end) {
          const ratio = end === start ? 0 : (scroll - start) / (end - start);
          return SECTIONS[index].at + (SECTIONS[index + 1].at - SECTIONS[index].at) * ratio;
        }
      }
      return SECTIONS[SECTIONS.length - 1].at;
    };

    const syncProgress = (scroll: number, limit: number, velocity: number) => {
      scrollStore.progress = limit > 0 ? Math.min(Math.max(scroll / limit, 0), 1) : 0;
      scrollStore.velocity = velocity;
      scrollStore.modelProgress = progressFromSections(scroll, scrollStore.progress);
      notifyScroll();
    };

    scrollStore.reducedMotion = reducedMotion;

    const useLenis = !reducedMotion && !coarsePointer && tier !== 'low';
    let resizeRaf = 0;
    const scheduleAnchorUpdate = () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        updateAnchors();
      });
    };

    const mainEl = document.querySelector('main');
    const resizeObserver = mainEl ? new ResizeObserver(scheduleAnchorUpdate) : null;
    if (mainEl && resizeObserver) resizeObserver.observe(mainEl);

    ScrollTrigger.addEventListener('refresh', updateAnchors);
    window.addEventListener('resize', scheduleAnchorUpdate, { passive: true });

    if (!useLenis) {
      scrollStore.lenis = null;
      let lastScroll = window.scrollY;
      let lastTime = performance.now();

      const onNativeScroll = () => {
        const now = performance.now();
        const scroll = window.scrollY;
        const limit =
          cachedLimit || Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const dt = Math.max(1, now - lastTime);
        const velocity = (scroll - lastScroll) / dt;
        lastScroll = scroll;
        lastTime = now;
        syncProgress(scroll, limit, velocity);
      };

      const initRaf = requestAnimationFrame(() => {
        updateAnchors();
        onNativeScroll();
      });

      window.addEventListener('scroll', onNativeScroll, { passive: true });
      return () => {
        cancelAnimationFrame(initRaf);
        window.removeEventListener('scroll', onNativeScroll);
        ScrollTrigger.removeEventListener('refresh', updateAnchors);
        window.removeEventListener('resize', scheduleAnchorUpdate);
        resizeObserver?.disconnect();
        if (resizeRaf) cancelAnimationFrame(resizeRaf);
      };
    }

    const lenis = new Lenis({
      duration: 1.1,
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.2,
      lerp: 0.1,
    });

    scrollStore.lenis = lenis;
    const initRaf = requestAnimationFrame(() => {
      updateAnchors();
      syncProgress(lenis.scroll, cachedLimit, 0);
    });

    const onScroll = ({ scroll, limit, velocity }: { scroll: number; limit: number; velocity: number }) => {
      // Section anchors include pin spacers, so the model reaches each named
      // composition exactly as its HTML section enters the viewport.
      syncProgress(scroll, limit, velocity);
      ScrollTrigger.update();
    };
    lenis.on('scroll', onScroll);

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      cancelAnimationFrame(initRaf);
      lenis.off('scroll', onScroll);
      gsap.ticker.remove(tick);
      ScrollTrigger.removeEventListener('refresh', updateAnchors);
      window.removeEventListener('resize', scheduleAnchorUpdate);
      resizeObserver?.disconnect();
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      lenis.destroy();
      scrollStore.lenis = null;
    };
  }, [reducedMotion, tier, coarsePointer]);
}
