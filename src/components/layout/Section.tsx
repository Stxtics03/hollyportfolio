import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useInViewOnce } from '../../hooks/useInViewOnce';
import { EASE_REVEAL } from '../../lib/easings';

type SectionProps = {
  /** Anchor target; nav links jump here. Also ties the heading to the region. */
  id: string;
  /** The section's heading. */
  label: string;
  /** Marker before the label, drawn in `acid`. See `data/site.ts`. */
  marker?: string;
  /** Rendered full-bleed, outside the column. */
  bleed?: ReactNode;
  /** Backs the heading with the page colour, where artwork runs behind it. */
  plate?: boolean;
  /** Skip the reveal (reduced motion). */
  still?: boolean;
  children?: ReactNode;
};

/**
 * One block of the page.
 *
 * Only the heading reveals here. Whatever sits under it brings its own
 * entrance, if it wants one: fading the block *and* the things inside it meant
 * every card arrived through two fades at once, which read as lag, and a tall
 * section had to be a screen deep before any of it showed.
 */
export function Section({
  id,
  label,
  marker = '*',
  bleed,
  plate = false,
  still = false,
  children,
}: SectionProps) {
  const { ref, inView } = useInViewOnce<HTMLDivElement>({ disabled: still });
  const headingId = `${id}-label`;

  return (
    // Focusable by script only, so a nav jump can carry keyboard focus with it.
    <section id={id} tabIndex={-1} aria-labelledby={headingId} className="scroll-mt-24 outline-none">
      <div ref={ref} className="max-w-page mx-auto w-full px-6">
        <motion.h2
          id={headingId}
          className={`text-bone tracking-heading text-title md:text-display-sm mb-8 flex w-fit items-baseline gap-4 md:mb-10 ${
            plate ? 'bg-ink -ml-3 px-3 py-1' : ''
          }`}
          initial={still ? false : { opacity: 0, y: 12 }}
          animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.6, ease: EASE_REVEAL }}
        >
          <span className="text-acid" aria-hidden>
            {marker}
          </span>
          {label}
        </motion.h2>

        {children}
      </div>

      {bleed}
    </section>
  );
}
