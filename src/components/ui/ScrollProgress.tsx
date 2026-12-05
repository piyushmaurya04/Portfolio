import { useEffect, useRef } from 'react';
import { scrollStore, subscribeScroll } from '../../animation/scrollStore';

/** Thin top progress bar updated only when scroll progress changes (no RAF polling). */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => {
      if (ref.current) {
        ref.current.style.transform = `scale3d(${scrollStore.progress}, 1, 1)`;
      }
    };
    sync();
    return subscribeScroll(sync);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40 h-px bg-transparent">
      <div
        ref={ref}
        className="h-full origin-left bg-gilt/70 will-change-transform"
        style={{ transform: 'scale3d(0, 1, 1)' }}
      />
    </div>
  );
}
