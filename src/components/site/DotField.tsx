import { useEffect, useRef, type RefObject } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/**
 * The dot field behind the top of the page.
 *
 * A lattice of square pixels on faint ruled lines — graph paper, essentially —
 * that lights up under the cursor. It gives the first screenful a ground to sit
 * on, and it answers the pointer, which is the one thing a static background
 * cannot do.
 *
 * The light comes up in whole steps, not a smooth falloff: every other surface
 * here is a bitmap, and soft round dots fading through slate read as a smudge
 * on it. The accent is never mixed with the resting grey, for the same reason —
 * halfway between the two is mud.
 *
 * Content never sits directly on the lattice. Whatever is laid over it brings
 * its own solid ground (see `SiteShell`), so no dot shows through a letter or
 * a drawing.
 *
 * The lattice is pinned to the viewport, not to the page: the layer is
 * `fixed`, so the dots hold still and the sections scroll over them. That is
 * what makes it read as a screen the site is running on rather than as paper
 * the sections are printed on, and it means the cursor always meets the same
 * lattice wherever it is.
 *
 * Which leaves the question of where the field ends, since a fixed layer has
 * no natural end. `region` answers it: the field is masked to that element's
 * box, re-derived on every scroll, so it dissolves exactly where the region
 * does. `sticky` would have been the cheaper way to pin, but a sticky element
 * can only travel inside its container — with a region barely taller than the
 * viewport it comes unpinned almost immediately and the illusion goes with it.
 *
 * Two stacked canvases rather than one, because the two layers change at
 * completely different rates. The lattice is fixed geometry: it is painted
 * once per resize (and once per theme change) and then left alone. Only the
 * few hundred dots inside the cursor's radius are repainted per frame, on the
 * canvas above — so a moving pointer costs a couple of hundred arcs, not a
 * full-field repaint of several thousand.
 *
 * Sibling of the pond grid behind the work sections, deliberately: same idea
 * of a field that reacts to the cursor, drawn at a coarser pitch so the two
 * never read as the same surface repeated twice.
 */

export type DotFieldTuning = {
  /** Distance between dot centres, px. */
  cell: number;
  /** Side of a resting dot, px. */
  dot: number;
  /**
   * The light, outermost step first: side of the square in px, and its opacity.
   * Each step covers an equal share of `radius`.
   */
  steps: readonly { size: number; alpha: number }[];
  /** A ruled line every N cells. */
  rule: number;
  /** How far the cursor's light reaches, px. */
  radius: number;
  /** Easing on the light coming up and going out. Lower is heavier. */
  ease: number;
  /** Opacity of a resting dot. */
  dotAlpha: number;
  /** Opacity of the ruled lines. Always fainter than the dots. */
  ruleAlpha: number;
  /** Height of the fade at the region's edges, px. */
  fade: number;
  /**
   * How far above its region the field may reach, px. The region starts under
   * the fixed header — without this the top of the screen is a bare strip.
   */
  topBleed: number;
};

/** Shared by the site and the loader, so one opens onto the other seamlessly. */
export const DOT_TUNING: DotFieldTuning = {
  /** Coarser than the pond grid's 8px, so the two never read as one surface. */
  cell: 24,
  /** Even sizes only, so each square centres on whole pixels. */
  dot: 2,
  steps: [
    { size: 2, alpha: 0.55 },
    { size: 4, alpha: 0.7 },
    { size: 4, alpha: 1 },
    { size: 6, alpha: 1 },
  ],
  /** A ruled line every fourth dot — graph paper, not squared paper. */
  rule: 4,
  radius: 132,
  ease: 0.12,
  /** Both low enough that body copy always wins over the ground. */
  dotAlpha: 0.16,
  ruleAlpha: 0.05,
  /** Height of the fade at the region's edges, so the field ends by
   *  dissolving into the page rather than stopping on a line. */
  fade: 160,
  /** Reaches up behind the fixed header, which is `h-14` — 56px. */
  topBleed: 56,
};

type DotFieldProps = {
  tuning: DotFieldTuning;
  /**
   * The stretch of page the field belongs to. Everything outside this
   * element's box is masked away, which is what stops a viewport-fixed layer
   * from following the reader down the whole site.
   */
  region: RefObject<HTMLElement | null>;
  className?: string;
};

/** `"242 242 242"` → `[242, 242, 242]`, the form every token is stored in. */
function readTriplet(styles: CSSStyleDeclaration, name: string): [number, number, number] {
  const parts = styles.getPropertyValue(name).trim().split(/[\s,]+/).map(Number);
  if (parts.length < 3 || parts.some(Number.isNaN)) return [242, 242, 242];
  return [parts[0], parts[1], parts[2]];
}

export function DotField({ tuning, region, className = '' }: DotFieldProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const latticeRef = useRef<HTMLCanvasElement>(null);
  const lightRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const layer = layerRef.current;
    const lattice = latticeRef.current;
    const light = lightRef.current;
    if (!layer || !lattice || !light) return;

    const latticeCtx = lattice.getContext('2d');
    const lightCtx = light.getContext('2d');
    if (!latticeCtx || !lightCtx) return;

    const { cell, dot, steps, rule, radius, ease, dotAlpha, ruleAlpha, fade, topBleed } = tuning;

    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let raf = 0;

    /** Theme colours, re-read whenever `data-theme` flips. */
    let bone: [number, number, number] = [242, 242, 242];
    let acid: [number, number, number] = [68, 156, 242];

    /** Pointer in viewport coordinates — which, for a fixed layer, is also the
     *  field's own coordinate space. */
    let pointerX = 0;
    let pointerY = 0;
    let hasPointer = false;
    /** False once the region has scrolled past: nothing visible left to light. */
    let inRegion = false;
    let active = false;
    /** Eased 0→1 presence of the light, so it fades in and out rather than
     *  snapping on at the edge of the field. */
    let strength = 0;
    let lastStrength = -1;
    /** Last mask written, so a scroll that changes nothing writes nothing. */
    let lastMask = '';

    const readTheme = () => {
      // From the layer, not the root: the loader pins its own subtree to dark.
      const styles = getComputedStyle(layer);
      bone = readTriplet(styles, '--color-bone');
      acid = readTriplet(styles, '--color-acid');
    };

    const paintLattice = () => {
      latticeCtx.clearRect(0, 0, width, height);

      // Ruled lines first, so the dots sit on top of the paper rather than
      // being cut by it. Offset by half a pixel: a 1px line on a whole
      // coordinate straddles two device pixels and renders as a 2px smudge.
      latticeCtx.strokeStyle = `rgba(${bone[0]}, ${bone[1]}, ${bone[2]}, ${ruleAlpha})`;
      latticeCtx.lineWidth = 1;
      latticeCtx.beginPath();
      for (let col = 0; col <= cols; col += rule) {
        const x = Math.round(col * cell) + 0.5;
        latticeCtx.moveTo(x, 0);
        latticeCtx.lineTo(x, height);
      }
      for (let row = 0; row <= rows; row += rule) {
        const y = Math.round(row * cell) + 0.5;
        latticeCtx.moveTo(0, y);
        latticeCtx.lineTo(width, y);
      }
      latticeCtx.stroke();

      // Every dot in one path and one fill — they are all the same colour at
      // rest, and 4,000 individual fills to paint one static image is 4,000
      // state changes for no visible difference.
      latticeCtx.fillStyle = `rgba(${bone[0]}, ${bone[1]}, ${bone[2]}, ${dotAlpha})`;
      latticeCtx.beginPath();
      for (let row = 0; row <= rows; row += 1) {
        const y = row * cell;
        for (let col = 0; col <= cols; col += 1) {
          const x = col * cell;
          latticeCtx.rect(x - dot / 2, y - dot / 2, dot, dot);
        }
      }
      latticeCtx.fill();
    };

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = layer.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      cols = Math.ceil(width / cell);
      rows = Math.ceil(height / cell);

      for (const [canvas, ctx] of [
        [lattice, latticeCtx],
        [light, lightCtx],
      ] as const) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      paintLattice();
      lastStrength = -1;
    };

    /**
     * Cuts the fixed layer down to the region, in viewport coordinates. The
     * lattice belongs to the screen and this mask belongs to the page, so
     * scrolling walks the region's edge up through a still field and takes it
     * out gradually rather than switching it off on a line.
     */
    const applyMask = () => {
      const box = region.current?.getBoundingClientRect();
      if (!box) return;

      inRegion = box.bottom > 0 && box.top < window.innerHeight;

      const top = Math.max(0, box.top - topBleed);
      const bottom = Math.max(top, box.bottom);
      // Only fade in at the top if the region's top edge is actually on screen.
      // Once it has scrolled off, the field starts at the top of the screen and
      // a fade there would be a band of nothing under the header.
      const rise = top > 0 ? Math.min(bottom, top + fade) : top;
      const mask =
        `linear-gradient(to bottom, transparent ${top}px, #000 ${rise}px,` +
        ` #000 ${Math.max(rise, bottom - fade)}px, transparent ${bottom}px)`;

      if (mask === lastMask) return;
      layer.style.maskImage = mask;
      layer.style.webkitMaskImage = mask;
      lastMask = mask;
    };

    /**
     * Repaints only the block of dots the cursor can reach. Outside that box
     * the light contributes nothing, so the lattice underneath is already the
     * correct picture and the cheapest thing to do is leave it showing.
     */
    const paintLight = () => {
      lightCtx.clearRect(0, 0, width, height);
      if (strength <= 0.001) return;

      lightCtx.fillStyle = `rgb(${acid[0]}, ${acid[1]}, ${acid[2]})`;

      const minCol = Math.max(0, Math.floor((pointerX - radius) / cell));
      const maxCol = Math.min(cols, Math.ceil((pointerX + radius) / cell));
      const minRow = Math.max(0, Math.floor((pointerY - radius) / cell));
      const maxRow = Math.min(rows, Math.ceil((pointerY + radius) / cell));

      for (let row = minRow; row <= maxRow; row += 1) {
        const y = row * cell;
        for (let col = minCol; col <= maxCol; col += 1) {
          const x = col * cell;
          // `strength` scales the reach, so the light opens outward from the
          // pointer and closes back into it instead of cross-fading.
          const reach = radius * strength;
          const distance = Math.hypot(x - pointerX, y - pointerY);
          if (distance >= reach) continue;

          const step =
            steps[Math.min(steps.length - 1, Math.floor((1 - distance / reach) * steps.length))];
          lightCtx.globalAlpha = step.alpha;
          lightCtx.fillRect(x - step.size / 2, y - step.size / 2, step.size, step.size);
        }
      }
      lightCtx.globalAlpha = 1;
    };

    const tick = () => {
      active = hasPointer && inRegion;
      strength += ((active ? 1 : 0) - strength) * ease;
      if (strength < 0.002 && !active) strength = 0;

      // A pointer that has stopped inside the field is still a pointer, so the
      // test is on the light changing, not on the pointer moving.
      if (Math.abs(strength - lastStrength) > 0.001 || (active && strength > 0.001)) {
        paintLight();
        lastStrength = strength;
      }

      raf = requestAnimationFrame(tick);
    };

    const onPointerMove = (event: PointerEvent) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      hasPointer = true;
    };

    const onPointerLeave = () => {
      hasPointer = false;
    };

    readTheme();
    size();
    applyMask();

    const observer = new ResizeObserver(() => {
      size();
      applyMask();
    });
    observer.observe(layer);
    // The region's own height decides where the field ends, and it changes
    // with the column's reflow, not only with the window's.
    if (region.current) observer.observe(region.current);

    // The theme is an attribute on <html>, so the field follows it the same way
    // the pond grid does: watch the attribute, re-read the tokens, repaint.
    const themeObserver = new MutationObserver(() => {
      readTheme();
      paintLattice();
      lastStrength = -1;
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    // The mask is tied to the page and so has to be re-derived on every scroll,
    // reduced motion or not — it is the only thing keeping the field inside its
    // region. The cursor light is the part that stands down.
    window.addEventListener('scroll', applyMask, { passive: true });

    if (!reducedMotion) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.addEventListener('pointerleave', onPointerLeave);
      raf = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      themeObserver.disconnect();
      window.removeEventListener('scroll', applyMask);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [tuning, region, reducedMotion]);

  return (
    <div
      ref={layerRef}
      aria-hidden
      className={`pointer-events-none fixed inset-0 select-none ${className}`}
    >
      <canvas ref={latticeRef} className="absolute inset-0 h-full w-full" />
      <canvas ref={lightRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
