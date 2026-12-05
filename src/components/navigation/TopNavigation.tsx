import { SECTIONS } from '../../animation/sceneConfig';
import { scrollToSection } from '../../hooks/useKeyboardNav';
import { personal } from '../../data/personal';

const NAV = SECTIONS.map((s) => ({
  id: s.id,
  label: s.id === 'hero' ? 'Home' : s.label,
}));

interface TopNavigationProps {
  active: number;
}

export function TopNavigation({ active }: TopNavigationProps) {
  return (
    <header className="fixed inset-x-0 top-4 z-30 flex justify-center px-4">
      <nav
        aria-label="Primary"
        className="glass-nav flex items-center gap-1 rounded-full border border-bone/10 p-1 shadow-[0_0_28px_10px_rgba(0,0,0,0.95)] sm:px-2 sm:py-1.5 sm:shadow-none"
      >
        <button
          type="button"
          onClick={() => scrollToSection('hero')}
          aria-label={`${personal.name} — back to top`}
          className="relative block h-9 w-9 overflow-hidden rounded-full sm:hidden"
        >
          <img
            src="/favicon/nav-avatar.webp"
            alt={personal.name}
            width={36}
            height={36}
            decoding="async"
            className="h-full w-full scale-[1.06] object-cover"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_10px_3px_rgba(0,0,0,0.85)]"
          />
        </button>
        <span className="hidden px-3 font-display text-sm tracking-wide text-bone/90 sm:inline">
          {personal.monogram}
        </span>
        <span className="mx-1 hidden h-4 w-px bg-bone/10 sm:block" />
        <ul className="hidden items-center sm:flex">
          {NAV.map((item, i) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => scrollToSection(item.id)}
                className={`rounded-full px-3 py-1.5 text-[0.7rem] uppercase tracking-[0.2em] transition-colors duration-300 ${
                  active === i ? 'text-bone' : 'text-bone/45 hover:text-bone/80'
                }`}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => scrollToSection('contact')}
          className="ml-1 hidden rounded-full border border-bone/15 px-4 py-1.5 text-[0.7rem] uppercase tracking-[0.2em] text-bone/80 transition-colors duration-300 hover:border-gilt/50 hover:text-bone sm:block"
        >
          Let&apos;s Connect
        </button>
      </nav>
    </header>
  );
}
