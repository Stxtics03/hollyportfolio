import { AnimatePresence, motion } from 'framer-motion';
import type { BootPhase } from '../../hooks/useBootProgress';
import { EASE_ROLL } from '../../lib/easings';

export type StatusBarTuning = {
  /** Number of hatch ticks in the track. ~40 is the brief. */
  tickCount: number;
  /** Degrees of skew on each tick — this is what makes it read as hatching. */
  skew: number;
  /** Seconds for a status label to roll out and the next to roll in. */
  rollSeconds: number;
};

type StatusBarProps = {
  /** 0–1, already eased. */
  progress: number;
  /** 0–100, whole numbers. */
  percent: number;
  phase: BootPhase;
  tuning: StatusBarTuning;
  /** No pulse on the leading tick, no roll on the label. */
  still?: boolean;
};

/**
 * The load gate: hatched track, rolling status label, uneven counter.
 *
 * The track is ~40 skewed ticks rather than a filled rectangle, matching the
 * diagonal-stripe sketch in SS1. Ticks are discrete, so this only re-renders
 * when the whole percent changes — at most a hundred times across the entire
 * boot, not once per frame.
 */
export function StatusBar({ progress, percent, phase, tuning, still = false }: StatusBarProps) {
  const filled = Math.round(progress * tuning.tickCount);

  return (
    <div
      // On a phone the track takes a line of its own. Side by side with the
      // label and the counter there was nothing left for it, and it vanished.
      className="border-rule flex flex-col gap-3 border-t p-5 md:flex-row md:items-center md:gap-8 md:px-10 md:py-6"
    >
      {/* Hatched track */}
      <div className="flex min-w-0 items-center gap-[3px] md:flex-1" aria-hidden>
        {Array.from({ length: tuning.tickCount }, (_, index) => {
          const isFilled = index < filled;
          // The tick at the boundary is the one doing the work — it pulses.
          const isLeading = index === filled - 1;

          return (
            <motion.span
              key={index}
              className="h-4 flex-1"
              style={{
                transform: `skewX(${tuning.skew}deg)`,
                // Reads the accent from the theme rather than hardcoding it,
                // so the loader can never drift from the site's palette.
                backgroundColor: isFilled ? 'rgb(var(--color-acid))' : 'var(--smoke)',
              }}
              animate={
                isLeading && !still
                  ? { opacity: [1, 0.35, 1] }
                  : { opacity: isFilled ? 1 : 0.7 }
              }
              transition={
                isLeading && !still
                  ? { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }
                  : { duration: 0.2 }
              }
            />
          );
        })}
      </div>

      <div className="flex items-center justify-between md:gap-6">
        {/* Status label. Rolls vertically — a crossfade here would read as a
            label changing its mind rather than a machine advancing a state. */}
        <div
          className="relative shrink-0 overflow-hidden"
          style={{ height: 20, width: 132 }}
        >
          <AnimatePresence initial={false}>
            <motion.span
              key={phase}
              className="text-acid tracking-label text-micro absolute inset-0 flex items-center uppercase md:justify-end"
              initial={still ? { y: 0 } : { y: '110%' }}
              animate={{ y: 0 }}
              exit={still ? { y: 0 } : { y: '-110%' }}
              transition={{ duration: still ? 0 : tuning.rollSeconds, ease: EASE_ROLL }}
            >
              {phase}
            </motion.span>
          </AnimatePresence>
        </div>

        {/* Counter. Plain numbers, right-aligned in room for `100%`, so gaining a
            digit never moves the label or the track beside it. */}
        <span className="text-bone text-title w-[4ch] shrink-0 text-right tracking-normal tabular-nums">
          {percent}%
        </span>
      </div>
    </div>
  );
}
