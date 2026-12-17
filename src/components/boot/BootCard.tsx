import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { EASE_REVEAL } from '../../lib/easings';

export type BootCardTuning = {
  /** Seconds for the sheen to travel once around the border. */
  sheenSeconds: number;
  entranceDuration: number;
  entranceDelay: number;
};

type BootCardProps = {
  tuning: BootCardTuning;
  /** Kill the sheen. */
  still?: boolean;
  /** Skip the entrance and render the card where it ends up. */
  staticRender?: boolean;
  children?: ReactNode;
};

/**
 * The loader's panel. Same language as the panels on the site it opens onto:
 * solid, square, one hard line. Its sides sit on the site's own column, so the
 * hero appears inside the edges the panel just left.
 *
 * The one thing that moves here is a narrow highlight travelling the border.
 */
export function BootCard({
  tuning,
  still = false,
  staticRender = false,
  children,
}: BootCardProps) {
  return (
    <motion.div
      className="bg-ink border-rule relative h-[min(72dvh,600px)] w-full max-w-[1040px] border md:h-[min(66dvh,540px)]"
      initial={staticRender ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: tuning.entranceDuration,
        delay: tuning.entranceDelay,
        ease: EASE_REVEAL,
      }}
    >
      {children}

      {/* Travelling sheen: a conic gradient clipped to a 1px ring by masking
          the content box out of the border box. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-px"
        style={{
          padding: '1px',
          background: `conic-gradient(from var(--sheen-angle) at 50% 50%, transparent 0deg, transparent 320deg, rgb(var(--color-acid) / 0.7) 345deg, rgb(var(--color-acid-glow)) 357deg, transparent 360deg)`,
          WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor',
          mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          maskComposite: 'exclude',
          animation: still ? undefined : `sheen-sweep ${tuning.sheenSeconds}s linear infinite`,
          opacity: still ? 0 : 1,
        }}
      />
    </motion.div>
  );
}
