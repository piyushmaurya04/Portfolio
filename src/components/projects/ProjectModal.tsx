import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { gsap } from 'gsap';
import { X, ArrowUpRight, ChevronDown } from 'lucide-react';
import type { Project } from '../../data/projects';
import { scrollStore, notifyStoreState } from '../../animation/scrollStore';

const INITIAL_HIGHLIGHTS = 3;

interface ProjectModalProps {
  project: Project | null;
  onClose: () => void;
}

/** Accessible project detail dialog: Escape / overlay close, focus + scroll lock, GSAP transitions. */
export function ProjectModal({ project, onClose }: ProjectModalProps) {
  const backdropRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const isClosingRef = useRef(false);
  const exitTlRef = useRef<gsap.core.Timeline | null>(null);
  const [canScrollDown, setCanScrollDown] = useState(false);
  const [showAllHighlights, setShowAllHighlights] = useState(false);

  const syncScrollHint = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollDown(el.scrollHeight - el.clientHeight - el.scrollTop > 16);
  }, []);

  const scrollDownByStep = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({
      top: Math.max(180, Math.round(el.clientHeight * 0.55)),
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }, []);

  const requestClose = useCallback(() => {
    if (isClosingRef.current) return;
    const backdrop = backdropRef.current;
    const panel = panelRef.current;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion || !backdrop || !panel) {
      onCloseRef.current();
      return;
    }

    isClosingRef.current = true;
    gsap.killTweensOf([backdrop, panel]);
    exitTlRef.current = gsap
      .timeline({
        onComplete: () => {
          exitTlRef.current = null;
          onCloseRef.current();
        },
      })
      .to(panel, { opacity: 0, y: 20, scale: 0.96, duration: 0.24, ease: 'power2.in' }, 0)
      .to(backdrop, { opacity: 0, duration: 0.22, ease: 'power2.in' }, 0);
  }, []);

  useLayoutEffect(() => {
    if (!project) return;
    const backdrop = backdropRef.current;
    const panel = panelRef.current;
    if (!backdrop || !panel) return;

    isClosingRef.current = false;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set(backdrop, { opacity: 1 });
      gsap.set(panel, { opacity: 1, y: 0, scale: 1 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.32, ease: 'power2.out' });
      gsap.fromTo(
        panel,
        { opacity: 0, y: 36, scale: 0.94 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.48,
          ease: 'power3.out',
          clearProps: 'transform',
        },
      );
    });

    return () => {
      exitTlRef.current?.kill();
      exitTlRef.current = null;
      ctx.revert();
    };
  }, [project]);

  useEffect(() => {
    if (!project) return;
    setShowAllHighlights(false);
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    scrollStore.modalOpen = true;
    notifyStoreState();
    scrollStore.lenis?.stop();

    const scrollEl = scrollRef.current;
    if (scrollEl) {
      scrollEl.scrollTop = 0;
    }
    if (panelRef.current) {
      panelRef.current.focus({ preventScroll: true });
    }

    const raf = requestAnimationFrame(syncScrollHint);
    const resizeObserver = scrollEl ? new ResizeObserver(syncScrollHint) : null;
    if (scrollEl && resizeObserver) {
      resizeObserver.observe(scrollEl);
    }
    scrollEl?.addEventListener('scroll', syncScrollHint, { passive: true });
    window.addEventListener('resize', syncScrollHint, { passive: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      scrollEl?.removeEventListener('scroll', syncScrollHint);
      window.removeEventListener('resize', syncScrollHint);
      window.removeEventListener('keydown', onKey);
      setCanScrollDown(false);
      setShowAllHighlights(false);
      document.body.style.overflow = '';
      scrollStore.modalOpen = false;
      notifyStoreState();
      scrollStore.lenis?.start();
      previouslyFocused.current?.focus({ preventScroll: true });
    };
  }, [project, requestClose, syncScrollHint]);

  useEffect(() => {
    if (!project) return;
    const raf = requestAnimationFrame(syncScrollHint);
    return () => cancelAnimationFrame(raf);
  }, [project, showAllHighlights, syncScrollHint]);

  if (!project) return null;

  const hasMoreHighlights = project.highlights.length > INITIAL_HIGHLIGHTS;
  const visibleHighlights =
    showAllHighlights || !hasMoreHighlights
      ? project.highlights
      : project.highlights.slice(0, INITIAL_HIGHLIGHTS);

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex h-dvh items-center justify-center px-4 py-6 sm:px-6 sm:py-10"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
    >
      <button
        ref={backdropRef}
        type="button"
        aria-label="Close details"
        onClick={requestClose}
        className="absolute inset-0 h-full w-full cursor-default bg-ink/80 backdrop-blur-sm"
      />

      <div
        ref={panelRef}
        tabIndex={-1}
        style={{ boxShadow: '0 0 80px 24px rgba(0, 0, 0, 0.75)' }}
        className="relative z-10 max-h-full w-full max-w-2xl overflow-hidden rounded-xl bg-ink-800 outline-none"
      >
        <button
          type="button"
          aria-label="Close"
          onClick={requestClose}
          className="absolute right-5 top-5 z-20 grid h-9 w-9 place-items-center rounded-full border border-bone/15 bg-ink-800/80 text-bone/70 backdrop-blur-sm transition-colors hover:border-gilt/50 hover:text-bone"
        >
          <X size={16} />
        </button>

        <div
          ref={scrollRef}
          data-lenis-prevent
          className="modal-scroll max-h-[calc(100dvh-3rem)] overflow-y-auto overscroll-contain p-7 sm:max-h-[calc(100dvh-5rem)] sm:p-8"
        >
          <div className="flex flex-wrap items-center gap-3 pr-10">
            <span className="text-[0.64rem] uppercase tracking-[0.2em] text-bone/45">{project.type}</span>
            {project.status && (
              <span
                className={`inline-flex items-center gap-1.5 text-[0.62rem] uppercase tracking-[0.18em] ${
                  project.status === 'Live' ? 'text-emerald-300' : 'text-gilt/90'
                }`}
              >
                {project.status === 'Live' && (
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(74,222,128,0.9)]"
                  />
                )}
                {project.status}
              </span>
            )}
          </div>

          <h3 id="project-modal-title" className="mt-2 font-display text-2xl text-bone sm:text-3xl">
            {project.title}
          </h3>

          <p className="mt-3 text-[0.82rem] leading-relaxed text-bone/75">{project.description}</p>

          {visibleHighlights.length > 0 && (
            <div className="mt-5 border-t border-bone/10 pt-5">
              <ul className="space-y-2.5">
                {visibleHighlights.map((h, i) => (
                  <li key={i} className="flex gap-3 text-[0.82rem] leading-relaxed text-bone/75">
                    <span className="mt-0.5 text-[0.64rem] tabular-nums text-gilt/70">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>

              {hasMoreHighlights && (
                <button
                  type="button"
                  aria-expanded={showAllHighlights}
                  onClick={() => setShowAllHighlights((prev) => !prev)}
                  className="mt-3.5 inline-flex items-center gap-1.5 rounded-full border border-gilt/35 bg-gilt/5 px-3.5 py-1.5 text-[0.62rem] uppercase tracking-[0.18em] text-gilt transition-colors hover:border-gilt/70 hover:text-bone"
                >
                  <span>
                    {showAllHighlights
                      ? 'Show less'
                      : `Load more (${project.highlights.length - INITIAL_HIGHLIGHTS})`}
                  </span>
                  <ChevronDown
                    size={13}
                    className={`transition-transform duration-300 ${showAllHighlights ? 'rotate-180' : ''}`}
                  />
                </button>
              )}
            </div>
          )}

          {project.tech.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {project.tech.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-bone/12 px-3 py-1 text-[0.64rem] uppercase tracking-[0.14em] text-bone/55"
                >
                  {t}
                </span>
              ))}
            </div>
          )}

          <div className="mt-6 border-t border-bone/10 pt-5">
            <div className="flex flex-wrap gap-2">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-gilt/50 px-5 py-2.5 text-[0.7rem] uppercase tracking-[0.2em] text-bone/85 transition-colors hover:border-gilt hover:text-bone"
                >
                  Open Live App
                  <ArrowUpRight size={15} />
                </a>
              )}
              {project.repo ? (
              <a
                href={project.repo}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-bone/20 px-5 py-2.5 text-[0.7rem] uppercase tracking-[0.2em] text-bone/85 transition-colors hover:border-gilt/50 hover:text-bone"
              >
                View Repository
                <ArrowUpRight size={15} />
              </a>
              ) : !project.liveUrl ? (
              <p className="text-[0.66rem] uppercase tracking-[0.16em] text-bone/35">
                {project.repoLabel ?? 'Private repository'}
              </p>
              ) : null}
            </div>
          </div>
        </div>

        <div
          aria-hidden={!canScrollDown}
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center bg-gradient-to-t from-ink-800 via-ink-800/85 to-transparent pb-3.5 pt-10 transition-opacity duration-300 ${
            canScrollDown ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <button
            type="button"
            tabIndex={canScrollDown ? 0 : -1}
            onClick={scrollDownByStep}
            aria-label="Scroll down for more details"
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-gilt/35 bg-ink-800/95 px-3.5 py-1.5 text-[0.62rem] uppercase tracking-[0.18em] text-gilt shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition-colors hover:border-gilt/70 hover:text-bone"
          >
            <span>Scroll for more</span>
            <ChevronDown size={13} className="animate-bounce" />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
