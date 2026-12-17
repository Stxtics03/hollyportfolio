import { useEffect, useState } from 'react';

/** The line a section has to cross to count as current: 40% down the screen. */
const READING_LINE = 0.4;

/**
 * Which of these sections the reader is in, or `null` above the first one.
 *
 * Takes a comma-joined string of ids rather than an array so a caller can't
 * restart the listener by passing a fresh array every render.
 */
export function useActiveSection(ids: string): string | null {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const names = ids.split(',').filter(Boolean);
    if (names.length === 0) {
      setActive(null);
      return;
    }

    let frame = 0;

    const measure = () => {
      frame = 0;
      const line = window.innerHeight * READING_LINE;
      // The last section can be too short to ever reach the line, so the very
      // bottom of the page always belongs to it.
      const atEnd =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;

      let current: string | null = null;
      for (const name of names) {
        const element = document.getElementById(name);
        if (element && (atEnd || element.getBoundingClientRect().top <= line)) current = name;
      }
      setActive(current);
    };

    const onScroll = () => {
      if (frame === 0) frame = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ids]);

  return active;
}
