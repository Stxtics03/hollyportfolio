import { useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlbumMarquee } from './AlbumMarquee';
import { BootCard } from './BootCard';
import { DebugPanel } from './DebugPanel';
import { GrainOverlay } from './GrainOverlay';
import { PixelSpecks } from './PixelSpecks';
import { PixelWave } from './PixelWave';
import { StatusBar } from './StatusBar';
import { TypeSpecimen } from './TypeSpecimen';
import { Wordmark } from './Wordmark';
import { WordmarkFlight } from './WordmarkFlight';
import { DOT_TUNING, DotField } from '../site/DotField';
import { ALBUMS } from '../../data/albums';
import { phaseFor, useBootProgress } from '../../hooks/useBootProgress';
import { useExitTimeline } from '../../hooks/useExitTimeline';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { EASE_REVEAL } from '../../lib/easings';
import type { ExitPhase } from '../../lib/exitPhase';

/** Stable identity so the progress effect doesn't re-run on every render. */
const ALBUM_SOURCES = ALBUMS.map((album) => album.cover);

/**
 * Every tunable in the boot sequence. Nothing below this object hardcodes a
 * duration, an opacity, or a speed — tune the piece from here.
 */
export const BOOT_CONFIG = {
  specks: {
    count: 14,
    seed: 8152026,
  },
  card: {
    /** One lap of the border. Long enough that you catch it, not watch it. */
    sheenSeconds: 6,
    entranceDuration: 0.8,
    entranceDelay: 0.15,
  },
  marquee: {
    /**
     * Smoothing on the strip's chase, per second — NOT its speed. The travel
     * is owned by the progress bar now: the whole set scrolls past exactly
     * once across the boot, so the last cover lands on the centre line as the
     * bar hits 100%.
     */
    chaseRate: 7,
    gap: 14,
    /**
     * Cover size as a fraction of the panel's height, which is also what
     * decides how many are on screen at once. All eight now pass through in
     * one boot, so each needs to be visible for longer than the moment it
     * spends centred: at this ratio a cover has a full neighbour under it
     * rather than a sliver, and stays in frame for about a second.
     */
    coverHeightRatio: 0.56,
    neighbourScale: 0.9,
    neighbourOpacity: 0.45,
    neighbourSaturation: 0.55,
  },
  progress: {
    /**
     * Floor on how long the screen stays up, even on a warm cache. The bar
     * then needs a beat to travel the last few percent and the exit runs for
     * roughly `exit`'s total, which puts a warm load at about five seconds
     * door to door — the sequence plays in full in every new tab, so this is a
     * toll that gets paid over and over and it can't grow much past this.
     *
     * This is also the marquee's speed control. The strip's travel is a
     * function of progress, not of a clock of its own, so the eight covers
     * scroll past in exactly the time the bar takes: stretch this and the
     * whole left panel slows down with it.
     */
    minDisplayMs: 3600,
    /** The bar can't pass this until every real task has resolved. */
    cap: 0.92,
    /** Fixed seed keeps the stall/jump pattern reproducible while tuning. */
    seed: 4242,
  },
  statusBar: {
    tickCount: 40,
    /** Skew is what makes the track read as hatching rather than a bar. */
    skew: -18,
    rollSeconds: 0.32,
  },
  wordmark: {
    revealDuration: 0.85,
    lineStagger: 0.09,
    /** One glitch pass on `.EXE`, this long after mount. */
    glitchDelay: 1.2,
    glitchDuration: 0.12,
  },
  /** Texture on the ground behind the panel. Low: the site has none, and the
   *  two should look like one surface once the wave has passed. */
  grain: { opacity: 0.05, frequency: 0.82 },
  /**
   * The dot field, as on the site: same pitch, same light under the cursor.
   * Only the fades differ, because here it runs edge to edge.
   */
  dots: { ...DOT_TUNING, fade: 1, topBleed: 0 },
  /** The pixel wave. See `PixelWave`. */
  wave: { cell: 24, lead: 9, trail: 11, swell: 3 },
  /** The exit: a beat on READY, then the wave. */
  exit: {
    holdMs: 240,
    sweepMs: 1150,
    /** Reduced motion: no choreography, just this. */
    fadeMs: 400,
  },
} as const;

type BootSequenceProps = {
  /** Renders the typography specimen instead of the poster (`?type` in the URL). */
  showTypeSpecimen?: boolean;
  /** `?debug=boot` — pins progress to a slider and the exit to buttons. */
  debug?: boolean;
  /** `?exit=<phase>` — the exit phase to start pinned at. */
  initialExitPhase?: ExitPhase;
  /** Fired once the loader is finished and safe to unmount. */
  onComplete?: () => void;
  /**
   * Fired on every exit phase change. Wired now, unused for the moment — this
   * is the seam a dark→light theme shift would sync to.
   */
  onPhaseChange?: (phase: ExitPhase) => void;
};

export function BootSequence({
  showTypeSpecimen = false,
  debug = false,
  initialExitPhase = 'idle',
  onComplete,
  onPhaseChange,
}: BootSequenceProps) {
  const reducedMotion = useReducedMotion();
  const [pinnedProgress, setPinnedProgress] = useState(0.42);
  const [pinnedExitPhase, setPinnedExitPhase] = useState<ExitPhase>(initialExitPhase);

  const boot = useBootProgress({
    assets: ALBUM_SOURCES,
    minDisplayMs: BOOT_CONFIG.progress.minDisplayMs,
    cap: BOOT_CONFIG.progress.cap,
    seed: BOOT_CONFIG.progress.seed,
    instant: reducedMotion || debug,
    // STAGE 5: pass the main app's readiness promise in here.
  });

  /** Debug mode has no frame loop to run animations with; so does reduced motion. */
  const frozen = reducedMotion || debug;

  const { phase: timelinePhase, skip } = useExitTimeline({
    // Debug pins progress by hand; the exit must not fire off the slider.
    isReady: debug ? false : boot.isReady,
    timing: BOOT_CONFIG.exit,
    reducedMotion,
    canSkip: !debug,
    onComplete,
    onPhaseChange,
  });

  // Debug scrubs the exit by hand; otherwise the timeline owns it.
  const exitPhase = debug ? pinnedExitPhase : timelinePhase;
  const sweeping = exitPhase === 'sweep';

  const stageRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);

  // Holds the header's wordmark back so there is only ever one on screen. The
  // plain fade has no flight, so there it has to be in place already.
  const holdsWordmark = exitPhase !== 'fade' && !showTypeSpecimen;
  useLayoutEffect(() => {
    if (!holdsWordmark) return;
    const root = document.documentElement;
    root.dataset.booting = '';
    return () => {
      delete root.dataset.booting;
    };
  }, [holdsWordmark]);

  const view = debug
    ? {
        progress: pinnedProgress,
        percent: Math.round(pinnedProgress * 100),
        phase: phaseFor(pinnedProgress),
      }
    : boot;

  /** The cover on the centre line, as reported by the strip. */
  const [albumIndex, setAlbumIndex] = useState(0);
  const album = ALBUMS[albumIndex];

  const screen = (
    <div
      ref={stageRef}
      className="relative h-[100dvh] w-full overflow-hidden"
      // Skippable from the first frame. Esc is handled inside the timeline
      // hook. Debug pins phases by hand, so there a click must do nothing.
      onClick={debug ? undefined : skip}
    >
      {/* Everything the wave eats. The site is mounted behind it throughout. */}
      <motion.div
        ref={screenRef}
        className="bg-ink absolute inset-0 overflow-hidden"
        initial={false}
        animate={{ opacity: exitPhase === 'fade' ? 0 : 1 }}
        transition={{ duration: BOOT_CONFIG.exit.fadeMs / 1000, ease: EASE_REVEAL }}
      >
        <DotField tuning={BOOT_CONFIG.dots} region={stageRef} />
        <PixelSpecks
          count={BOOT_CONFIG.specks.count}
          seed={BOOT_CONFIG.specks.seed}
          still={frozen}
        />
        <GrainOverlay
          opacity={BOOT_CONFIG.grain.opacity}
          frequency={BOOT_CONFIG.grain.frequency}
          blend="screen"
          // Holds still for the exit, which needs every frame it can get.
          animated={!reducedMotion && exitPhase === 'idle'}
        />

        {showTypeSpecimen ? (
          <div className="relative h-full overflow-y-auto">
            <TypeSpecimen />
          </div>
        ) : (
          <div className="relative flex h-full w-full items-center justify-center px-6">
            <BootCard tuning={BOOT_CONFIG.card} still={frozen} staticRender={debug}>
              <div className="flex h-full flex-col">
                <div className="flex min-h-0 flex-1 flex-col md:flex-row [@media(max-height:480px)]:flex-row">
                  <div className="border-rule min-h-0 flex-1 border-b md:w-[36%] md:flex-none md:border-r md:border-b-0 [@media(max-height:480px)]:w-[36%] [@media(max-height:480px)]:flex-none [@media(max-height:480px)]:border-r [@media(max-height:480px)]:border-b-0">
                    <AlbumMarquee
                      albums={ALBUMS}
                      progress={view.progress}
                      tuning={BOOT_CONFIG.marquee}
                      onCentre={setAlbumIndex}
                      still={frozen}
                      className="h-full w-full"
                    />
                  </div>

                  <div className="flex min-w-0 flex-col justify-between gap-6 p-5 md:flex-1 md:p-10">
                    <Wordmark
                      tuning={BOOT_CONFIG.wordmark}
                      still={frozen}
                      markRef={markRef}
                      airborne={sweeping}
                    />

                    {/* What is passing on the left, named. A phone on its side
                        has no height to spare for it. */}
                    <div className="[@media(max-height:480px)]:hidden">
                      <p className="text-bone/60 tracking-body text-micro tabular-nums">
                        On repeat {albumIndex + 1}/{ALBUMS.length}
                      </p>
                      <p className="text-bone tracking-body text-body md:text-lead truncate">
                        {album.title}
                      </p>
                      <p className="text-bone/75 tracking-body text-micro md:text-body truncate">
                        {album.artist}
                      </p>
                    </div>
                  </div>
                </div>

                <StatusBar
                  progress={view.progress}
                  percent={view.percent}
                  phase={view.phase}
                  tuning={BOOT_CONFIG.statusBar}
                  still={frozen}
                />
              </div>
            </BootCard>
          </div>
        )}

        {/* Says the way out exists. Arrives a beat late so the panel lands first. */}
        {debug || showTypeSpecimen ? null : (
          <motion.p
            className="text-bone/60 tracking-body text-micro pointer-events-none absolute inset-x-0 bottom-6 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.8 }}
          >
            Click or press Esc to skip
          </motion.p>
        )}
      </motion.div>

      {sweeping ? (
        <>
          <PixelWave
            screen={screenRef}
            durationMs={BOOT_CONFIG.exit.sweepMs}
            tuning={BOOT_CONFIG.wave}
          />
          {showTypeSpecimen ? null : (
            <WordmarkFlight from={markRef} durationMs={BOOT_CONFIG.exit.sweepMs - 100} />
          )}
        </>
      ) : null}
    </div>
  );

  if (!debug) return screen;

  return (
    <>
      {screen}
      <DebugPanel
        progress={view.progress}
        percent={view.percent}
        phase={view.phase}
        exitPhase={exitPhase}
        onProgressChange={setPinnedProgress}
        onExitPhaseChange={setPinnedExitPhase}
      />
    </>
  );
}
