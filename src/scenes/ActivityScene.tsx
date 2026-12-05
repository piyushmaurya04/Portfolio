import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SceneSection } from '../components/layout/SceneSection';
import { Eyebrow } from '../components/typography/Eyebrow';
import { Reveal } from '../components/typography/Reveal';
import { achievements } from '../data/achievements';

gsap.registerPlugin(ScrollTrigger);

export function ActivityScene() {
  const cardsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = cardsRef.current;
    if (!grid) return;

    const cards = gsap.utils.toArray<HTMLElement>(grid.children);
    if (cards.length === 0) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set(cards, { autoAlpha: 1, x: 0, y: 0, clearProps: 'transform' });
      return;
    }

    const mm = gsap.matchMedia();
    mm.add(
      {
        desktop: '(min-width: 640px)',
        mobile: '(max-width: 639px)',
      },
      (context) => {
        const isMobile = Boolean(context.conditions?.mobile);

        if (isMobile) {
          // Single-column mobile layout: trigger each card individually as it scrolls
          // into view so lower cards animate visibly instead of playing off-screen.
          const mobileDirs = [{ y: -40 }, { x: 48 }, { y: 40 }, { x: -48 }];
          cards.forEach((card, index) => {
            gsap.fromTo(
              card,
              { autoAlpha: 0, ...mobileDirs[index % mobileDirs.length] },
              {
                autoAlpha: 1,
                x: 0,
                y: 0,
                duration: 0.45,
                ease: 'power3.out',
                clearProps: 'transform',
                scrollTrigger: {
                  trigger: card,
                  start: 'top 88%',
                  once: true,
                },
              },
            );
          });
          return;
        }

        // Tablet / desktop 2x2 grid: staggered directional entrance
        const directions = [{ y: -56 }, { x: 72 }, { y: 56 }, { x: -72 }];
        cards.forEach((card, index) =>
          gsap.set(card, { autoAlpha: 0, ...directions[index % directions.length] }),
        );

        const timeline = gsap.timeline({
          scrollTrigger: { trigger: grid, start: 'top 82%', once: true },
        });
        cards.forEach((card) => {
          timeline.to(
            card,
            { autoAlpha: 1, x: 0, y: 0, duration: 0.35, ease: 'power3.out', clearProps: 'transform' },
            '+=0.03',
          );
        });
      },
    );

    return () => mm.revert();
  }, []);

  return (
    <SceneSection id="achievements" index={5}>
      <div className="ml-auto max-w-3xl">
        <Reveal>
          <Eyebrow index="05">Achievements</Eyebrow>
        </Reveal>
        <Reveal delay={0.05} x={80}>
          <h2 className="mt-8 font-display text-bone" style={{ fontSize: 'clamp(2rem, 5vw, 3.4rem)' }}>
            Achievements &amp; coding profiles.
          </h2>
        </Reveal>

        <div ref={cardsRef} className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {achievements.map((a) => (
            <div
              key={a.title}
              className="glass-card rounded-lg border border-bone/20 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_16px_40px_rgba(0,0,0,0.18)] transition-[border-color,background-color,box-shadow] duration-500 ease-editorial hover:border-gilt/50 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_20px_48px_rgba(0,0,0,0.3)]"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-display text-xl text-bone">{a.title}</span>
                <span className="text-[0.64rem] uppercase tracking-[0.18em] text-gilt">{a.meta}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-bone/90">{a.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </SceneSection>
  );
}
