import { lazy, memo, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { GlobalBackground } from './components/layout/GlobalBackground';
import { Footer } from './components/layout/Footer';
import { TopNavigation } from './components/navigation/TopNavigation';
import { MobileMenu } from './components/navigation/MobileMenu';
import { KeyboardHint } from './components/navigation/KeyboardHint';
import { ScrollProgress } from './components/ui/ScrollProgress';
import { PageTearIntro } from './components/ui/PageTearIntro';
import { SceneErrorBoundary } from './components/SceneErrorBoundary';
import { HeroScene } from './scenes/HeroScene';
import { AboutScene } from './scenes/AboutScene';
import { ProjectsScene } from './scenes/ProjectsScene';
import { ExperienceScene } from './scenes/ExperienceScene';
import { SkillsScene } from './scenes/SkillsScene';
import { ActivityScene } from './scenes/ActivityScene';
import { ContactScene } from './scenes/ContactScene';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import { useKeyboardNav } from './hooks/useKeyboardNav';
import { usePrefersReducedMotion, useMediaQuery } from './hooks/useMediaQuery';
import { notifyStoreState, scrollStore } from './animation/scrollStore';
import {
  applyQualityAttribute,
  detectDeviceProfile,
  supportsWebGLContext,
  type QualityTier,
} from './lib/deviceTier';
import { markStartupPhase } from './lib/perfDiagnostics';

const loadWebGLScene = () => import('./three/WebGLScene');
const WebGLScene = lazy(() =>
  loadWebGLScene().then((m) => ({ default: m.WebGLScene })),
);

const MemoBackground = memo(GlobalBackground);
const MemoScrollProgress = memo(ScrollProgress);
const MemoKeyboardHint = memo(KeyboardHint);
const MemoFooter = memo(Footer);

const PortfolioSections = memo(function PortfolioSections() {
  return (
    <main>
      <HeroScene />
      <AboutScene />
      <ProjectsScene />
      <ExperienceScene />
      <SkillsScene />
      <ActivityScene />
      <ContactScene />
    </main>
  );
});

interface SectionChromeProps {
  isDesktop: boolean;
  webglReady: boolean;
  onSoftwareRenderer: () => void;
}

/**
 * Isolates reactive active-section state so scroll crossings only re-render
 * navigation chrome and the WebGL z-index wrapper, never the 7 scene subtrees.
 */
function SectionSyncedChrome({ isDesktop, webglReady, onSoftwareRenderer }: SectionChromeProps) {
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'));
    const ratios = new Map<number, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const idx = Number((entry.target as HTMLElement).dataset.index);
          ratios.set(idx, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        let best = 0;
        let bestRatio = -1;
        ratios.forEach((r, idx) => {
          if (r > bestRatio) {
            bestRatio = r;
            best = idx;
          }
        });
        if (best !== activeRef.current) {
          activeRef.current = best;
          scrollStore.active = best;
          setActive(best);
        }
      },
      { threshold: [0.25, 0.5, 0.75] },
    );

    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {webglReady && isDesktop && (
        <SceneErrorBoundary>
          <Suspense fallback={null}>
            <WebGLScene
              simplified={false}
              elevated={active === 3}
              onSoftwareRenderer={onSoftwareRenderer}
            />
          </Suspense>
        </SceneErrorBoundary>
      )}
      <TopNavigation active={active} />
      <MobileMenu active={active} />
    </>
  );
}

export default function App() {
  const reducedMotion = usePrefersReducedMotion();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const profileRef = useRef<ReturnType<typeof detectDeviceProfile> | null>(null);
  if (!profileRef.current) {
    // Skip synchronous WebGL context probing during initial render on all devices.
    profileRef.current = detectDeviceProfile({ probeWebGL: false });
  }
  const profile = profileRef.current;

  const [webglState, setWebglState] = useState<{
    checked: boolean;
    available: boolean;
    software: boolean;
  }>({ checked: false, available: false, software: false });

  const effectiveTier: QualityTier =
    reducedMotion || webglState.software ? 'low' : profile.tier;

  useEffect(() => {
    scrollStore.reducedMotion = reducedMotion;
    scrollStore.tier = effectiveTier;
    applyQualityAttribute(effectiveTier);
    notifyStoreState();
  }, [effectiveTier, reducedMotion]);

  useEffect(() => {
    const syncVisibility = () => {
      const hidden = document.hidden;
      scrollStore.tabHidden = hidden;
      document.documentElement.dataset.tabHidden = hidden ? 'true' : 'false';
      notifyStoreState();
    };
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    window.addEventListener('pageshow', syncVisibility);
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility);
      window.removeEventListener('pageshow', syncVisibility);
    };
  }, []);

  // Pre-fetch WebGL chunks immediately in parallel on desktop, then mount the Canvas right
  // after initial frame paint so first paint runs uncontended while the laptop prepares in time.
  useEffect(() => {
    if (!isDesktop) return;

    const available = supportsWebGLContext();
    if (available) {
      void loadWebGLScene();
    }

    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      if (cancelled) return;
      setWebglState({
        checked: true,
        available,
        software: false,
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [isDesktop]);

  const handleSoftwareRenderer = useCallback(() => {
    setWebglState((prev) => (prev.software ? prev : { ...prev, software: true }));
  }, []);

  useSmoothScroll(reducedMotion, effectiveTier, profile.coarsePointer);
  useKeyboardNav(useCallback(() => scrollStore.active, []));

  useEffect(() => {
    scrollStore.simplified = !isDesktop;
  }, [isDesktop]);

  useEffect(() => {
    markStartupPhase('shell-ready');
  }, []);

  const handleIntroStart = useCallback(() => {
    scrollStore.startupPhase = 'intro-running';
    markStartupPhase('intro-running');
    notifyStoreState();
  }, []);

  const handleIntroComplete = useCallback(() => {
    scrollStore.startupPhase = 'intro-complete';
    markStartupPhase('intro-complete');
    notifyStoreState();
    requestAnimationFrame(() => {
      scrollStore.startupPhase = 'interactive';
      markStartupPhase('interactive');
      notifyStoreState();
    });
  }, []);

  return (
    <>
      <a
        href="#hero"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-bone focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>

      <MemoBackground tier={effectiveTier} coarsePointer={profile.coarsePointer} />
      <MemoScrollProgress />

      <SectionSyncedChrome
        isDesktop={isDesktop}
        webglReady={webglState.checked && webglState.available}
        onSoftwareRenderer={handleSoftwareRenderer}
      />

      <MemoKeyboardHint />
      <PortfolioSections />
      <MemoFooter />

      <PageTearIntro
        tier={effectiveTier}
        onStart={handleIntroStart}
        onComplete={handleIntroComplete}
      />
    </>
  );
}
