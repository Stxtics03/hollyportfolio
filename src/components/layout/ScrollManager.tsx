import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/**
 * Where the page goes when the route changes.
 *
 * The router swaps content but never moves the viewport, so without this a
 * section link from `/blog` lands wherever the blog was scrolled to. Same page:
 * glide to the section. New page: start there, because animating through a page
 * the reader has not seen yet is only a delay.
 *
 * Back and forward return to where that page was left. The browser's own
 * version runs before the router has swapped the content, so coming back from a
 * short post to the long home page it stopped at the post's height.
 */
export function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  const navigationType = useNavigationType();
  const reducedMotion = useReducedMotion();
  const previousPath = useRef<string | null>(null);
  /** Last scroll position of each history entry, by its router key. */
  const positions = useRef(new Map<string, number>());
  const currentKey = useRef(key);

  // Read through a ref so flipping the OS setting doesn't itself cause a scroll.
  const reduced = useRef(reducedMotion);
  reduced.current = reducedMotion;

  useEffect(() => {
    const remember = () => positions.current.set(currentKey.current, window.scrollY);
    // Handed back on the way out, so a reload still restores its own position.
    const release = () => {
      window.history.scrollRestoration = 'auto';
    };
    const takeOver = () => {
      window.history.scrollRestoration = 'manual';
    };

    takeOver();
    // The jump to a linked section can land before this listener exists, so the
    // starting position is recorded outright rather than waited for.
    remember();
    window.addEventListener('scroll', remember, { passive: true });
    window.addEventListener('pagehide', release);
    window.addEventListener('pageshow', takeOver);
    return () => {
      release();
      window.removeEventListener('scroll', remember);
      window.removeEventListener('pagehide', release);
      window.removeEventListener('pageshow', takeOver);
    };
  }, []);

  // Before paint, so a restored page never shows its top for a frame first.
  useLayoutEffect(() => {
    const firstLoad = previousPath.current === null;
    const samePage = previousPath.current === pathname;
    previousPath.current = pathname;
    currentKey.current = key;

    if (navigationType === 'POP' && !(firstLoad && hash)) {
      const saved = positions.current.get(key);
      if (!firstLoad && saved !== undefined) window.scrollTo({ top: saved, behavior: 'instant' });
      return;
    }

    const behavior: ScrollBehavior = samePage && !reduced.current ? 'smooth' : 'instant';

    const target = hash ? document.getElementById(hash.slice(1)) : null;
    if (!target) {
      window.scrollTo({ top: 0, behavior });
      return;
    }

    target.scrollIntoView({ behavior, block: 'start' });
    // Native anchors move keyboard focus along with the viewport; a router
    // link does not, which would leave Tab back up in the header.
    target.focus({ preventScroll: true });
  }, [pathname, hash, key, navigationType]);

  return null;
}
