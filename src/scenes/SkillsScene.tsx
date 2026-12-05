import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SceneSection } from '../components/layout/SceneSection';
import { Eyebrow } from '../components/typography/Eyebrow';
import { Reveal } from '../components/typography/Reveal';
import { skillGroups } from '../data/skills';
import { scrollStore } from '../animation/scrollStore';

gsap.registerPlugin(ScrollTrigger);

export function SkillsScene() {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const cards = gsap.utils.toArray<HTMLElement>(grid.children);
    if (cards.length <= 1) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set(cards, { opacity: 1, y: 0, clearProps: 'transform' });
      return;
    }

    // First card visible; the rest reveal one-by-one while the section is pinned
    // on both desktop and mobile viewports.
    const hidden = cards.slice(1);
    gsap.set(hidden, { opacity: 0, y: 40 });

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '#skills',
        start: 'top top',
        end: () => '+=' + hidden.length * window.innerHeight * (window.innerWidth < 640 ? 0.5 : 0.7),
        pin: true,
        anticipatePin: 1,
        scrub: 0.6,
        invalidateOnRefresh: true,
        // Expose the pin range so the 3D scene can subtract it and stay in sync.
        onRefresh: (self) => {
          scrollStore.skillsPin = { start: self.start, distance: self.end - self.start };
        },
      },
    });
    hidden.forEach((card) => {
      tl.to(card, { opacity: 1, y: 0, ease: 'power2.out', duration: 1 }, '+=0.6');
    });

    return () => {
      tl.scrollTrigger?.kill();
      tl.kill();
      scrollStore.skillsPin = null;
    };
  }, []);

  return (
    <SceneSection id="skills" index={4} className="!py-12 sm:!py-24">
      <div className="w-full">
        <Reveal>
          <Eyebrow index="04">Skills</Eyebrow>
        </Reveal>

        <Reveal delay={0.05}>
          <h2 className="mt-4 font-display text-bone sm:mt-8" style={{ fontSize: 'clamp(2rem, 5vw, 3.4rem)' }}>
            The stack.
          </h2>
        </Reveal>

        <div ref={gridRef} className="mt-5 grid grid-cols-1 gap-2 sm:mt-12 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
          {skillGroups.map((g) => (
            <div
              key={g.label}
              className="glass-card rounded-lg border border-bone/20 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_16px_40px_rgba(0,0,0,0.18)] transition-[border-color,background-color,box-shadow] duration-500 ease-editorial hover:border-gilt/50 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_20px_48px_rgba(0,0,0,0.3)] sm:p-5"
            >
              <p className="text-[0.62rem] uppercase tracking-[0.2em] text-gilt/80">{g.label}</p>
              <p className="mt-1 text-xs leading-snug text-bone/75 sm:mt-2 sm:text-sm sm:leading-relaxed">{g.items.join(' · ')}</p>
            </div>
          ))}
        </div>
      </div>
    </SceneSection>
  );
}
