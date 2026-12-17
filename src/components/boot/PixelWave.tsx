import { useLayoutEffect, useRef, type RefObject } from 'react';
import { bayerThreshold } from '../../lib/dither';
import { createRng } from '../../lib/rng';

export type PixelWaveTuning = {
  /** Side of one cell, px. Matches the dot field's pitch, so it lands on it. */
  cell: number;
  /** Rows of loose pixels ahead of the front, over the loader. */
  lead: number;
  /** Rows of pixels trailing behind it, over the site. */
  trail: number;
  /** How far columns run ahead of or behind each other, rows. */
  swell: number;
};

type PixelWaveProps = {
  /** The element being eaten. Clipped to whatever the wave hasn't reached. */
  screen: RefObject<HTMLElement | null>;
  durationMs: number;
  tuning: PixelWaveTuning;
};

/** Nearly steady. A harder curve spends its time off screen and rushes the part you see. */
const easeInOut = (t: number) => t + (0.5 - Math.cos(Math.PI * t) / 2 - t) * 0.5;

/**
 * The transition: the bar hits 100% and boils over.
 *
 * A front of pixels rises from the bottom of the screen. Ahead of it the loader
 * breaks up, at the front it is solid, and behind it the pixels thin out with
 * the live site already showing between them. It never passes through an empty
 * screen, which is what the old exit did for half a second.
 *
 * Two things move together each frame. The loader is clipped to a stepped edge,
 * one step per column, and a canvas draws the pixels either side of that edge.
 * The cells on the edge itself are always filled, so the cut is never visible.
 * The colours are the tree's, read from the page.
 */
export function PixelWave({ screen, durationMs, tuning }: PixelWaveProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const target = screen.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !target || !ctx) return;

    const { cell, lead, trail, swell } = tuning;
    const width = window.innerWidth;
    const height = window.innerHeight;
    // One canvas pixel per CSS pixel: everything drawn is a whole-cell square,
    // so a denser buffer would cost more and look identical.
    canvas.width = width;
    canvas.height = height;

    const cols = Math.ceil(width / cell);
    const rows = Math.ceil(height / cell);

    const styles = getComputedStyle(canvas);
    const colour = (name: string) => `rgb(${styles.getPropertyValue(name).trim().split(/\s+/).join(',')})`;
    const deep = colour('--color-acid-deep');
    const acid = colour('--color-acid');
    const glow = colour('--color-acid-glow');

    const rng = createRng(90210);
    // Two slow waves and a little jitter: a swell, not a comb.
    const phaseA = rng() * Math.PI * 2;
    const phaseB = rng() * Math.PI * 2;
    const offsets = Array.from({ length: cols }, (_, col) => {
      const x = col / cols;
      const wave = Math.sin(x * 7 + phaseA) * 0.6 + Math.sin(x * 17 + phaseB) * 0.4;
      return wave * swell + (rng() - 0.5) * 2;
    });
    const reach = swell + 1;

    // Fixed per cell, so a pixel switches on once and off once. Ordered dither
    // for the texture, loosened so it doesn't read as a printed pattern.
    const thresholds = new Float32Array(cols * rows);
    const shades: string[] = [];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        thresholds[row * cols + col] = bayerThreshold(col, row) * 0.6 + rng() * 0.4;
        const pick = rng();
        shades.push(pick < 0.3 ? deep : pick < 0.82 ? acid : glow);
      }
    }

    const draw = (t: number) => {
      const p = easeInOut(t);
      // Starts with the whole band below the screen, ends with it all above.
      const front = (rows + lead + reach) * (1 - p) - (trail + reach) * p;

      ctx.clearRect(0, 0, width, height);
      const edge: string[] = [];

      for (let col = 0; col < cols; col += 1) {
        const cut = Math.round(front + offsets[col]);
        const y = Math.max(0, Math.min(height, cut * cell));
        edge.push(`${col * cell}px ${y}px`, `${(col + 1) * cell}px ${y}px`);

        const from = Math.max(0, cut - lead);
        const to = Math.min(rows - 1, cut + trail);
        for (let row = from; row <= to; row += 1) {
          const distance = row < cut ? (cut - 0.5 - row) / lead : (row + 0.5 - cut) / trail;
          // Solid for the rows touching the cut, then thinning to nothing.
          if (thresholds[row * cols + col] > 1.18 - distance * 1.25) continue;
          ctx.fillStyle = shades[row * cols + col];
          ctx.fillRect(col * cell, row * cell, cell, cell);
        }
      }

      target.style.clipPath = `polygon(0 0, ${edge.join(', ')}, ${cols * cell}px 0)`;
    };

    draw(0);
    const started = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, (now - started) / durationMs));
      draw(t);
      if (t < 1) frame = requestAnimationFrame(tick);
    });

    return () => {
      cancelAnimationFrame(frame);
      target.style.clipPath = '';
    };
  }, [screen, durationMs, tuning]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
