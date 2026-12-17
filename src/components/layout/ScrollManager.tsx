import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/**
 * Where the page goes when the route changes.
 *
 * The router swaps content but never moves the viewport, so without this a
 * section link from `/blog` lands wherever the blog was scrolled to. Same page:
 * glide to the section. New page: start there, because animating through a page
 * the reader has not seen yet is only a delay. Back and forward are left alone;
 * the browser already remembers those positions better than we can.
 */
export function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  const navigationType = useNavigationType();
  const reducedMotion = useReducedMotion();
  const previousPath = useRef<string | null>(null);

  // Read through a ref so flipping the OS setting doesn't itself cause a scroll.
  const reduced = useRef(reducedMotion);
  reduced.current = reducedMotion;

  useEffect(() => {
    const firstLoad = previousPath.current === null;
    const samePage = previousPath.current === pathname;
    previousPath.current = pathname;

    if (navigationType === 'POP' && !(firstLoad && hash)) return;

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
