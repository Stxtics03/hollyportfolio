/**
 * The loader's way out, as a state machine.
 *
 *   idle  — loading; nothing has fired yet
 *   hold  — the bar has landed on READY and is holding one beat
 *   sweep — the pixel wave eats the loader and uncovers the site behind it,
 *           while the wordmark flies to its place in the header
 *   fade  — reduced motion instead of all that: a plain fade
 *   done  — the loader is finished; `onComplete` has fired
 */
export const EXIT_PHASES = ['idle', 'hold', 'sweep', 'fade', 'done'] as const;

export type ExitPhase = (typeof EXIT_PHASES)[number];

/** Narrow an untrusted string (a query param) to a phase. */
export function toExitPhase(value: string | null): ExitPhase {
  return EXIT_PHASES.includes(value as ExitPhase) ? (value as ExitPhase) : 'idle';
}
