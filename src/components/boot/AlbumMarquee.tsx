import { useEffect, useRef, useState } from 'react';
import { motion, useAnimationFrame, useMotionValue, useTransform, type MotionValue } from 'framer-motion';
import type { Album } from '../../data/albums';

export type MarqueeTuning = {
  /**
   * How hard the strip chases its progress-derived position, per second. This
   * is smoothing, not speed — the travel is owned by the progress bar. High
   * enough to keep up, low enough that the bar's stalls arrive here as a glide
   * rather than a stutter.
   */
  chaseRate: number;
  /** Vertical gap between covers, in px. */
  gap: number;
  /**
   * Cover size as a fraction of the panel's height, capped by its width.
   * This is what decides how many covers are on screen at once: at ~0.55 you
   * get the centre cover plus a slice of the one above and below, which is
   * what makes the scale/dim treatment legible. Size them to the panel's
   * width instead and only one is ever visible, so nothing reads as a
   * neighbour.
   */
  coverHeightRatio: number;
  /** Scale of the covers either side of centre. */
  neighbourScale: number;
  /** Opacity of the covers either side of centre. */
  neighbourOpacity: number;
  /** Saturation of the covers either side of centre, 0–1. */
  neighbourSaturation: number;
};

type AlbumMarqueeProps = {
  albums: Album[];
  /**
   * Eased boot progress, 0-1. The strip's position is a function of this: at 0
   * the first cover is on the centre line, at 1 the last one is.
   */
  progress: number;
  tuning: MarqueeTuning;
  /** Called with the index of the cover on the centre line when it changes. */
  onCentre?: (index: number) => void;
  /** Snap straight to the progress-derived position, with no smoothing. */
  still?: boolean;
  className?: string;
  style?: React.CSSProperties;
};

type CoverProps = {
  album: Album;
  index: number;
  pitch: number;
  size: number;
  panelHeight: number;
  scroll: MotionValue<number>;
  tuning: MarqueeTuning;
};

/**
 * One cover. Its scale/opacity/saturation are derived from the shared scroll
 * value analytically — `useTransform` on a motion value, never a
 * `getBoundingClientRect` in a frame loop. Nothing here reads layout, so the
 * marquee can't thrash it.
 */
function Cover({ album, index, pitch, size, panelHeight, scroll, tuning }: CoverProps) {
  /** Distance of this cover's centre from the panel's centre, in px. */
  const distance = useTransform(scroll, (y) => {
    const centre = index * pitch + size / 2 + y;
    return Math.abs(centre - panelHeight / 2);
  });

  /** 1 at the centre line, 0 once a full pitch away. */
  const proximity = useTransform(distance, (d) => Math.max(0, 1 - d / pitch));

  const scale = useTransform(
    proximity,
    [0, 1],
    [tuning.neighbourScale, 1],
  );
  const opacity = useTransform(proximity, [0, 1], [tuning.neighbourOpacity, 1]);
  const filter = useTransform(
    proximity,
    (p) => `saturate(${(tuning.neighbourSaturation + (1 - tuning.neighbourSaturation) * p).toFixed(3)})`,
  );

  return (
    <motion.img
      src={album.cover}
      alt=""
      aria-hidden
      draggable={false}
      className="absolute left-1/2"
      style={{
        top: index * pitch,
        width: size,
        height: size,
        x: '-50%',
        scale,
        opacity,
        filter,
        // The covers are 96px sources standing in for ~200px objects — the
        // browser's smoothing would sand the dither off and leave a blurry
        // photo, which is the one thing they are not.
        imageRendering: 'pixelated',
        // Covers overlap slightly at the edges of the pitch; a hairline keeps
        // them from merging into one column.
        boxShadow: '0 0 0 1px rgba(255,255,255,0.06)',
      }}
    />
  );
}

/**
 * Vertical album marquee.
 *
 * The scroll is not a loop on a clock — it is the progress bar in another
 * shape. The strip travels exactly `albums.length - 1` pitches across the whole
 * boot, so the first cover is centred at 0% and the *last* one lands on the
 * centre line as the bar reaches 100%: every album in the set has passed the
 * centre by the time the card leaves. On a free-running clock at a fixed speed
 * you only ever saw the first two or three, because the boot is over in about
 * three seconds and a full lap took twenty.
 *
 * Motion is driven by a single motion value advanced in `useAnimationFrame`,
 * rather than a keyframe animation, because every cover's scale has to be a
 * function of that same value — one source of truth, one composited transform
 * each. The value chases its target instead of being set from it directly, so
 * the strip stays smooth between the bar's whole-percent steps.
 *
 * The list is rendered three times and the travel happens inside the middle
 * copy, so the first and last covers both have neighbours above and below them
 * and the strip never scrolls into an empty panel at either end.
 */
export function AlbumMarquee({
  albums,
  progress,
  tuning,
  onCentre,
  still = false,
  className = '',
  style,
}: AlbumMarqueeProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const scroll = useMotionValue(0);

  // The frame loop must read the newest progress without re-subscribing.
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    const measure = () => {
      const rect = panel.getBoundingClientRect();
      setBox({ width: rect.width, height: rect.height });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  // Covers are square, inset from the panel's sides, and sized off its height
  // so more than one is ever visible.
  const size = Math.max(Math.min(box.width - 24, box.height * tuning.coverHeightRatio), 0);
  const pitch = size + tuning.gap;

  /**
   * Offset that puts the first cover of the MIDDLE copy on the centre line.
   * Starting on the first copy would open the sequence with an empty top half:
   * cover 0 centred and nothing above it. The copy above supplies neighbours.
   */
  const origin = box.height / 2 - size / 2 - pitch * albums.length;
  /** Total travel: the first cover's centre line to the last cover's. */
  const span = pitch * (albums.length - 1);

  /** Where the strip should be for the progress we are showing right now. */
  const positionFor = (value: number) => origin - Math.min(Math.max(value, 0), 1) * span;

  // Read off the strip itself, not off progress: the strip trails the bar a
  // little, and a caption that ran ahead would name the wrong cover.
  const centred = useRef(0);
  const reportCentre = () => {
    const index = Math.round((origin - scroll.get()) / pitch);
    if (index === centred.current || !albums[index]) return;
    centred.current = index;
    onCentre?.(index);
  };

  useAnimationFrame((_, delta) => {
    if (size === 0) return;
    const target = positionFor(progressRef.current);
    if (still) {
      scroll.set(target);
    } else {
      const current = scroll.get();
      // Frame-rate independent chase — never snaps, never overshoots.
      scroll.set(current + (target - current) * (1 - Math.exp((-tuning.chaseRate * delta) / 1000)));
    }
    reportCentre();
  });

  // Land the strip on its true position whenever the geometry changes, so a
  // resize doesn't leave it gliding in from wherever the old layout put it.
  useEffect(() => {
    if (size > 0) scroll.set(positionFor(progressRef.current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, pitch, box.height]);

  // Three copies. The travel happens inside the middle one; the copies either
  // side are what the first and last covers have as neighbours, so the strip
  // never scrolls into empty panel at either end.
  const strip = [...albums, ...albums, ...albums];

  return (
    <div
      ref={panelRef}
      className={`relative overflow-hidden ${className}`}
      style={{
        ...style,
        // Covers dissolve into the panel rather than clipping at its edges.
        WebkitMaskImage:
          'linear-gradient(to bottom, transparent 0%, #000 18%, #000 82%, transparent 100%)',
        maskImage:
          'linear-gradient(to bottom, transparent 0%, #000 18%, #000 82%, transparent 100%)',
      }}
    >
      {size > 0 ? (
        <motion.div className="absolute inset-0" style={{ y: scroll }}>
          {strip.map((album, index) => (
            <Cover
              key={`${album.title}-${index}`}
              album={album}
              index={index}
              pitch={pitch}
              size={size}
              panelHeight={box.height}
              scroll={scroll}
              tuning={tuning}
            />
          ))}
        </motion.div>
      ) : null}
    </div>
  );
}
