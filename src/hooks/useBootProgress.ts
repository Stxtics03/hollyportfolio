import { useEffect, useRef, useState } from 'react';
import { createRng } from '../lib/rng';

/** Phase thresholds, as fractions of visible progress. */
export const BOOT_PHASES = [
  { at: 0, label: 'INITIALIZING' },
  { at: 0.25, label: 'PREPARING' },
  { at: 0.55, label: 'SETTING UP' },
  { at: 0.85, label: 'ALMOST THERE' },
  { at: 1, label: 'READY' },
] as const;

export type BootPhase = (typeof BOOT_PHASES)[number]['label'];

/**
 * Chase rate for the visible value, per second. The second one takes over once
 * every task has resolved and the minimum display time is served: at the
 * browsing rate a bar sitting at the cap needs about a second and a half to
 * crawl the last few percent, which is exactly the part of a loader nobody
 * wants to watch.
 */
const CHASE_RATE = 5;
const RELEASE_RATE = 9;

export type BootProgressOptions = {
  /** Image URLs to preload. Real bytes — this is what the bar is measuring. */
  assets: readonly string[];
  /** Floor on how long the screen stays up, so fast connections still see it. */
  minDisplayMs: number;
  /** The bar can't pass this until every task has actually resolved. */
  cap: number;
  /** Resolve when the main app is mounted and ready. Optional for now. */
  appReady?: Promise<unknown>;
  /** Skip the easing entirely — reduced motion, or the debug slider. */
  instant?: boolean;
  /** Fixed seed keeps the stall pattern reproducible while tuning. */
  seed?: number;
};

export type BootProgressState = {
  /** Eased, visible progress, 0–1. */
  progress: number;
  /** `progress` as a whole number, 0–100. */
  percent: number;
  phase: BootPhase;
  /** Everything resolved, minimum time served, bar landed on 100. */
  isReady: boolean;
};

export function phaseFor(progress: number): BootPhase {
  let label: BootPhase = BOOT_PHASES[0].label;
  for (const phase of BOOT_PHASES) {
    if (progress >= phase.at) label = phase.label;
  }
  // Only ever say READY at a true 100.
  if (progress < 1 && label === 'READY') return 'ALMOST THERE';
  return label;
}

/**
 * Boot progress driven by real work.
 *
 * The bar measures actual tasks — `document.fonts.ready`, every album cover
 * decoding, and (later) a promise for main-app readiness. A fake timer would
 * be free, and would also lie: it would hit 100% while the covers were still
 * blank. What *is* synthetic is the shape of the motion between those events:
 * the visible value chases the real one through a damped spring, with
 * scheduled stalls and speed changes, because a perfectly linear bar reads as
 * a progress-shaped decoration rather than a loader.
 *
 * Two gates sit in front of 100%: every task must resolve, and `minDisplayMs`
 * must have elapsed. Until both, the value is capped.
 *
 * A third gate sits in front of everything *else*: the target can never run
 * ahead of the elapsed fraction of `minDisplayMs`. Without it a warm cache
 * settles all nine tasks inside one frame, the target snaps to the cap, and the
 * chase — however smooth — covers half the track in a quarter of a second, so
 * the bar looks like it started in the middle. Pacing the target against the
 * clock means the bar always leaves from a dead zero and travels the whole
 * distance; real work only ever slows it down from there, never speeds it up.
 *
 * Whether the loader plays at all is decided in `bootGate`. Once it does, it
 * always runs in full, from zero.
 */
export function useBootProgress({
  assets,
  minDisplayMs,
  cap,
  appReady,
  instant = false,
  seed = 4242,
}: BootProgressOptions): BootProgressState {
  const [state, setState] = useState<BootProgressState>({
    progress: 0,
    percent: 0,
    phase: 'INITIALIZING',
    isReady: false,
  });

  // Live counters the frame loop reads. Refs, not state — the loop must not
  // depend on React having re-rendered.
  const settled = useRef(0);
  const total = useRef(1);
  const minElapsed = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const markSettled = () => {
      if (!cancelled) settled.current += 1;
    };

    // ---- The real work -------------------------------------------------
    const tasks: Promise<unknown>[] = [];

    tasks.push(document.fonts.ready);

    for (const src of assets) {
      tasks.push(
        new Promise<void>((resolve) => {
          const image = new Image();
          image.onload = () => resolve();
          // A broken cover must not wedge the loader forever.
          image.onerror = () => resolve();
          image.src = src;
        }),
      );
    }

    if (appReady) tasks.push(Promise.resolve(appReady));

    total.current = tasks.length;
    settled.current = 0;
    for (const task of tasks) task.then(markSettled, markSettled);

    // ---- The minimum-display gate ---------------------------------------
    minElapsed.current = false;
    const minTimer = window.setTimeout(
      () => {
        minElapsed.current = true;
      },
      instant ? 0 : minDisplayMs,
    );

    // ---- The visible value ----------------------------------------------
    const rng = createRng(seed);
    let value = 0;
    const started = performance.now();
    let lastFrame = started;
    let stallUntil = 0;
    let speed = 1;
    let frame = 0;
    let lastPercent = -1;

    const commit = (next: number, done: boolean) => {
      const percent = Math.round(next * 100);
      if (percent === lastPercent && !done) return;
      lastPercent = percent;
      setState({
        progress: next,
        percent,
        phase: phaseFor(next),
        isReady: done,
      });
    };

    const tick = (frameTime: number) => {
      // A frame's timestamp is when the frame began, which on a busy machine is
      // before this effect ran. Taken as is, time runs backwards for one step
      // and the bar leaps off zero, then slips back.
      const now = Math.max(frameTime, lastFrame);
      const delta = Math.min((now - lastFrame) / 1000, 0.05);
      lastFrame = now;

      const allSettled = settled.current >= total.current;
      const released = allSettled && minElapsed.current;
      // Whichever is furthest behind: the work actually done, or the clock.
      const workTarget = settled.current / total.current;
      const timeTarget = minDisplayMs > 0 ? (now - started) / minDisplayMs : 1;
      const target = released ? 1 : Math.min(workTarget, timeTarget, cap);

      if (now >= stallUntil) {
        // Critically damped chase — frame-rate independent, never snaps.
        const rate = released ? RELEASE_RATE : CHASE_RATE;
        value += (target - value) * (1 - Math.exp(-rate * speed * delta));

        // Real loaders stall and jump. Only below the cap: stalling at 99%
        // is the thing everyone hates about real loaders.
        if (value < 0.85 && rng() < 0.02) {
          stallUntil = now + 100 + rng() * 340;
          speed = 0.55 + rng() * 1.9;
        }
      }

      const done = released && value > 0.999;
      if (done) value = 1;

      commit(value, done);
      if (!done) frame = requestAnimationFrame(tick);
    };

    if (instant) {
      // Reduced motion or debug: no easing, no stalls. Still waits for the
      // tasks, so the covers are never blank when the screen leaves.
      Promise.all(tasks).then(() => {
        if (!cancelled) commit(1, true);
      });
    } else {
      frame = requestAnimationFrame(tick);
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(minTimer);
    };
  }, [assets, minDisplayMs, cap, appReady, instant, seed]);

  return state;
}
