import { useCallback, useEffect, useRef, useState } from 'react';
import type { ExitPhase } from '../lib/exitPhase';

export type ExitTiming = {
  /** Beat held on READY before anything moves. */
  holdMs: number;
  /** The pixel wave crossing the screen. */
  sweepMs: number;
  /** Reduced motion: no choreography, just this fade. */
  fadeMs: number;
};

type UseExitTimelineOptions = {
  /** Start the timeline. */
  isReady: boolean;
  timing: ExitTiming;
  /** Reduced motion takes the plain fade path. */
  reducedMotion?: boolean;
  /** Turns Esc off. Debug mode pins phases by hand, so it must not skip. */
  canSkip?: boolean;
  /** Fired once, when the loader is finished and safe to unmount. */
  onComplete?: () => void;
  /** Fired on every phase change. */
  onPhaseChange?: (phase: ExitPhase) => void;
};

/**
 * Drives the exit as a chain of timers rather than one long animation, so each
 * beat can be retuned alone and `skip` can step in from anywhere.
 */
export function useExitTimeline({
  isReady,
  timing,
  reducedMotion = false,
  canSkip = true,
  onComplete,
  onPhaseChange,
}: UseExitTimelineOptions): { phase: ExitPhase; skip: () => void } {
  const [phase, setPhase] = useState<ExitPhase>('idle');
  const timer = useRef(0);
  /** Claims the exit, so the bar finishing mid-skip can't start a second one. */
  const started = useRef(false);
  const leaving = useRef(false);
  const finished = useRef(false);

  // Keep the callbacks current without making them restart the timeline.
  const onCompleteRef = useRef(onComplete);
  const onPhaseChangeRef = useRef(onPhaseChange);
  onCompleteRef.current = onComplete;
  onPhaseChangeRef.current = onPhaseChange;

  const finish = useCallback(() => {
    window.clearTimeout(timer.current);
    if (finished.current) return;
    finished.current = true;
    setPhase('done');
    onCompleteRef.current?.();
  }, []);

  const leave = useCallback(() => {
    started.current = true;
    leaving.current = true;
    window.clearTimeout(timer.current);
    setPhase(reducedMotion ? 'fade' : 'sweep');
    timer.current = window.setTimeout(finish, reducedMotion ? timing.fadeMs : timing.sweepMs);
  }, [finish, reducedMotion, timing]);

  /**
   * Click or Esc. While loading it goes straight to the real exit, which is
   * short and is the good part. A second one, mid-exit, cuts to the end.
   */
  const skip = useCallback(() => {
    if (leaving.current) finish();
    else leave();
  }, [finish, leave]);

  useEffect(() => {
    // Guarded by a ref, not by `phase`: with `phase` as a dependency this would
    // re-run on its own first `setPhase`.
    if (!isReady || started.current) return;
    started.current = true;

    if (reducedMotion) {
      leave();
      return;
    }
    setPhase('hold');
    timer.current = window.setTimeout(leave, timing.holdMs);
  }, [isReady, reducedMotion, timing, leave]);

  useEffect(() => {
    onPhaseChangeRef.current?.(phase);
  }, [phase]);

  // Esc works from the first frame. Clicks are handled by the screen itself.
  useEffect(() => {
    if (!canSkip || phase === 'done') return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') skip();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canSkip, phase, skip]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return { phase, skip };
}
