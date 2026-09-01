import { useRef } from 'react';
import { ScaleDivider } from '../layout/ScaleDivider';
import { DotField } from './DotField';
import { Header } from '../layout/Header';
import { Section } from '../layout/Section';
import { ProfileCard } from '../hero/ProfileCard';
import { ProjectGrid } from '../projects/ProjectGrid';
import { ExperienceList } from '../experience/ExperienceList';
import { TechMarquee } from '../stack/TechMarquee';
import { TreeField } from '../tree/TreeField';
import { SECTIONS } from '../../data/site';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/**
 * Every tunable in the site shell, the same way `BOOT_CONFIG` works for the
 * loader. Nothing below hardcodes a measurement.
 *
 * STAGE 1 of 8: column, section + divider primitives, header, scaffolding.
 * Still to come: theme toggle, hero, tech marquee, pixel tree, playlist and
 * timeline, the responsive/a11y pass, and the optional cursor cat.
 */
export const SITE_CONFIG = {
  /** The spine. Everything lives in this column; only dividers break out. */
  columnWidth: 640,
  /** Vertical rhythm between blocks, px. */
  sectionGap: 72,
  /**
   * The heatmap tree and its grid field, behind the work sections. Ported
   * from Lakshya Kumar's portfolio with permission — see `components/tree/`.
   * The tree samples a silhouette into an 8px grid and grows outward from the
   * root; the grid fills the rest of the field with "empty" cells that
   * shimmer near the cursor and ripple on click.
   */
  tree: {
    /** Anchored bottom-right, as in the reference. */
    anchor: 'bottom-right' as const,
    /** Scale of the silhouette within the canvas. */
    fillFactor: 0.94,
    /**
     * Cursor response. 'illumination' is the one that does NOT move the tree:
     * cells near the pointer brighten and the rest dims slightly, so the
     * shape stays perfectly still and only the light travels.
     *
     * The other modes the original ships all displace cells — 'glide' leans
     * the whole tree, 'yaw' turns it, 'bend' arcs it, 'magnet' pulls nearby
     * cells, 'shimmer' jitters them.
     */
    mode: 'illumination' as const,
    /** Extra brightness at the cursor. */
    illumBoost: 1.6,
    /** How much the rest of the tree dims while hovering. */
    illumDim: 0.45,
    /**
     * Overall opacity of the whole field. 1 is exactly how the original
     * renders it — on its own full-bleed page, with nothing on top. Here the
     * copy sits over it, so it is dialled back until the type wins.
     */
    opacity: 0.5,
    /**
     * How far the field extends above its section. Sized to land in the clear
     * gap between the divider above and the first section — go past the
     * divider and the divider band ends up drawn on top of the grid, which is
     * the seam we removed at the bottom of the page.
     */
    topBleed: 56,
    /** Height of the fade at the field's top edge, so it dissolves. */
    topFade: 40,
  },
  /**
   * The dot field behind the top of the page — see `DotField`. It runs from
   * the very top through the tech stack and then dissolves, so the first half
   * of the page has a ground that answers the cursor and the second half
   * belongs to the tree. Two reactive fields overlapping would read as noise.
   */
  dots: {
    /** Coarser than the pond grid's 8px, so the two never read as one surface. */
    cell: 24,
    dot: 1.3,
    dotLit: 2.6,
    /** A ruled line every fourth dot — graph paper, not squared paper. */
    rule: 4,
    radius: 190,
    ease: 0.12,
    /** Both low enough that body copy always wins over the ground. */
    dotAlpha: 0.16,
    ruleAlpha: 0.05,
    /** Height of the fade at the region's edges, so the field ends by
     *  dissolving into the page rather than stopping on a line. */
    fade: 160,
    /** Reaches up behind the fixed header, which is `h-14` — 56px. */
    topBleed: 56,
  },
  /** Two rows, opposite directions, speeds that never divide into each other. */
  marquee: {
    topSeconds: 40,
    bottomSeconds: 48,
    /** Narrower container, so the fades come in tighter. */
    fade: 48,
  },
  /** The section divider: a measurement scale. See `ScaleDivider`. */
  scale: {
    height: 24,
    tick: 8,
    majorEvery: 5,
    minorHeight: 5,
    majorHeight: 13,
    weight: 1,
    /** Low-contrast on purpose — the band is a rule, not an element. */
    color: 'rgba(255,255,255,0.14)',
    majorColor: 'rgba(255,255,255,0.26)',
    railColor: 'rgba(255,255,255,0.07)',
    /**
     * One period — five ticks — every 4s. Slow enough that the band still
     * reads as a rule; fast enough to be obviously alive if you look at it.
     */
    driftSeconds: 4,
    /** A pulse every 11s, so it stays an event rather than a running light. */
    glintSeconds: 11,
  },
} as const;

export function SiteShell() {
  const reducedMotion = useReducedMotion();
  /** The stretch the dot field is allowed to cover — see `DotField`. */
  const dotRegion = useRef<HTMLDivElement>(null);
  const gap = { marginTop: SITE_CONFIG.sectionGap, marginBottom: SITE_CONFIG.sectionGap };

  return (
    <div id="top" className="bg-ink min-h-[100dvh] w-full">
      <Header />

      {/* The bottom padding lives on the tree's wrapper, not here — see the
          note there. `main` padding would sit outside it and unpin the tree. */}
      <main className="pt-14">
        {/* Everything down to the end of the stack sits on the dot field. The
            field itself is pinned to the viewport; this wrapper is the extent
            it is masked to, so the lattice holds still under these sections
            and then dissolves at the divider below the stack instead of
            following the reader down the rest of the page. The divider lands
            inside that fade, which keeps the two from reading as a seam
            stacked on a seam. */}
        <div ref={dotRegion} className="relative">
          <DotField tuning={SITE_CONFIG.dots} region={dotRegion} className="z-0" />

          <div className="relative z-10">
            <div style={{ height: SITE_CONFIG.sectionGap }} />

            <Section
              id={SECTIONS.about.id}
              label={SECTIONS.about.label}
              marker={SECTIONS.about.marker}
              still={reducedMotion}
            >
              <ProfileCard />
            </Section>

            {/* The two bands run opposite ways and pulse out of step — same rule,
                drawn twice, but never the same frame twice. */}
            <div style={gap}>
              <ScaleDivider tuning={SITE_CONFIG.scale} flow="right" delay={0} />
            </div>

            {/* Inside the column, not full-bleed: the rows belong to the same
                spine as everything else, and edge-to-edge they read as a separate
                band bolted onto the page. */}
            <Section
              id={SECTIONS.stack.id}
              label={SECTIONS.stack.label}
              marker={SECTIONS.stack.marker}
              still={reducedMotion}
            >
              <TechMarquee tuning={SITE_CONFIG.marquee} />
            </Section>

            <div style={gap}>
              <ScaleDivider tuning={SITE_CONFIG.scale} flow="left" delay={5.5} />
            </div>
          </div>
        </div>

        {/* The tree lives behind these two sections. It sticks to the viewport
            while they scroll past, so it grows in place rather than sliding
            up out of frame. STAGE 6 replaces the placeholders with the
            playlist and timeline, on translucent cards so it reads through.

            This wrapper has to run to the very bottom of the page, and that is
            what the trailing space below is doing inside it rather than after
            it. A sticky element only stays pinned while its container is still
            passing the viewport: give the container less height than the page
            has scroll left, and the tree comes unpinned and slides up for the
            last screenful — which is the one thing this layout is trying not
            to do. Anything added below the sections belongs in here too. */}
        <div className="relative pb-32">
          <TreeField tuning={SITE_CONFIG.tree} className="z-0" />

          <div className="relative z-10">
            <Section
              id={SECTIONS.projects.id}
              label={SECTIONS.projects.label}
              marker={SECTIONS.projects.marker}
              still={reducedMotion}
            >
              <ProjectGrid still={reducedMotion} />
            </Section>

            <div style={gap} />

            <Section
              id={SECTIONS.experience.id}
              label={SECTIONS.experience.label}
              marker={SECTIONS.experience.marker}
              still={reducedMotion}
            >
              <ExperienceList still={reducedMotion} />
            </Section>
          </div>

          {/* No closing divider here on purpose: it cut straight across the
              tree's grid field, which reads as a seam through the artwork
              rather than as a rule between sections. The field itself is the
              end of the page. */}
          <div style={{ height: SITE_CONFIG.sectionGap }} />
        </div>
      </main>
    </div>
  );
}
