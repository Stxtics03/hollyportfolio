import { useLayoutEffect, useRef, type RefObject } from 'react';
import { WORDMARK } from '../../data/site';

/** Marks the header's copy of the wordmark, which is where the flight lands. */
export const LANDING_SELECTOR = '[data-site-wordmark]';

/** Leaves slowly, travels, settles: it has to be followed by eye. */
const FLIGHT_EASE = 'cubic-bezier(0.6, 0, 0.15, 1)';

type WordmarkFlightProps = {
  /** The loader's wordmark: where the flight starts. */
  from: RefObject<HTMLElement | null>;
  durationMs: number;
};

/**
 * Carries the wordmark from the loader to the header.
 *
 * It is the one thing that survives the transition, so the site arrives as the
 * same thing continuing rather than as a second page. Both ends are measured
 * from the real elements, so it lands exactly, whatever the screen size. The
 * two real wordmarks stay hidden while this copy is in the air.
 */
export function WordmarkFlight({ from, durationMs }: WordmarkFlightProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const flyer = ref.current;
    const start = from.current;
    const landing = document.querySelector<HTMLElement>(LANDING_SELECTOR);
    if (!flyer || !start || !landing) return;

    const startStyle = getComputedStyle(start);
    const endStyle = getComputedStyle(landing);
    const startSize = parseFloat(startStyle.fontSize);
    const endSize = parseFloat(endStyle.fontSize);
    const scale = endSize / startSize;
    /** Tracking in em, so it survives being scaled. */
    const tracking = (style: CSSStyleDeclaration, size: number) =>
      `${(parseFloat(style.letterSpacing) || 0) / size}em`;

    // On the moving element, not the text: its tracking is in em, and em means
    // the size of whichever element carries it.
    const body = flyer.parentElement as HTMLElement;
    body.style.fontSize = `${startSize}px`;

    // Inline boxes are measured by the font, not the line height, so these
    // three line up even though each sits in a different line box.
    const origin = flyer.getBoundingClientRect();
    const a = start.getBoundingClientRect();
    const b = landing.getBoundingClientRect();

    const flight = body.animate(
      [
        {
          transform: `translate(${a.left - origin.left}px, ${a.top - origin.top}px) scale(1)`,
          letterSpacing: tracking(startStyle, startSize),
        },
        {
          transform: `translate(${b.left - origin.left * scale}px, ${b.top - origin.top * scale}px) scale(${scale})`,
          letterSpacing: tracking(endStyle, endSize),
        },
      ],
      { duration: durationMs, easing: FLIGHT_EASE, fill: 'both' },
    );
    // The ground changes under it: dark loader, then the wave, then the site in
    // whichever theme. It stays light until the wave is over the header, and
    // only then takes the header's colour.
    const light = `rgb(${getComputedStyle(body).getPropertyValue('--color-bone').trim().split(/\s+/).join(',')})`;
    const tint = body.animate(
      [
        { color: startStyle.color, offset: 0 },
        { color: light, offset: 0.45 },
        { color: light, offset: 0.74 },
        { color: endStyle.color, offset: 0.84 },
        { color: endStyle.color, offset: 1 },
      ],
      { duration: durationMs, fill: 'both' },
    );
    return () => {
      flight.cancel();
      tint.cancel();
    };
  }, [from, durationMs]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 origin-top-left whitespace-nowrap uppercase"
    >
      <span ref={ref}>{WORDMARK}</span>
    </div>
  );
}
