import { useRef } from 'react';
import { ScaleDivider } from '../layout/ScaleDivider';
import { DotField } from './DotField';
import { Header } from '../layout/Header';
import { Section } from '../layout/Section';
import { ProfileCard } from '../hero/ProfileCard';
import { ProjectList } from '../projects/ProjectList';
import { ExperienceList } from '../experience/ExperienceList';
import { BlogSection } from '../blog/BlogSection';
import { Contact } from '../contact/Contact';
import { TechMarquee } from '../stack/TechMarquee';
import { TreeField } from '../tree/TreeField';
import { SECTIONS } from '../../data/site';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/**
 * Every tunable in the site shell, the same way `BOOT_CONFIG` works for the
 * loader. Nothing below hardcodes a measurement.
 */
export const SITE_CONFIG = {
  /** Vertical rhythm between blocks, px. */
  sectionGap: 88,
  /**
   * The heatmap tree and its grid field, behind experience and contact. Ported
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
  },
  /** Two rows, opposite directions, speeds that never divide into each other. */
  marquee: {
    topSeconds: 40,
    bottomSeconds: 48,
    fade: 72,
  },
  /** The section divider: a measurement scale. See `ScaleDivider`. */
  scale: {
    height: 24,
    tick: 8,
    majorEvery: 5,
    minorHeight: 5,
    majorHeight: 13,
    weight: 1,
    /** Through the palette, so the band survives light mode. Low-contrast on purpose — the band is a rule, not an element. */
    color: 'rgb(var(--color-bone) / 0.2)',
    majorColor: 'rgb(var(--color-bone) / 0.36)',
    railColor: 'rgb(var(--color-bone) / 0.1)',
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

  return (
    <div id="top" className="bg-ink min-h-[100dvh] w-full">
      <Header />

      <main className="pt-14">
        {/* First half: who, what was built, and with what. It sits on the dot
            field, which is pinned to the viewport and masked to this wrapper,
            so the lattice holds still under these sections and dissolves at the
            divider after the stack. */}
        <div ref={dotRegion} className="relative">
          <DotField tuning={SITE_CONFIG.dots} region={dotRegion} className="z-0" />

          <div className="relative z-10">
            <section
              id="about"
              aria-label="About"
              className="max-w-page mx-auto w-full px-6 pt-12 md:pt-16"
            >
              <ProfileCard />
            </section>

            {/* The two bands run opposite ways and pulse out of step — same rule,
                drawn twice, but never the same frame twice. */}
            <div style={{ marginTop: SITE_CONFIG.sectionGap }}>
              <ScaleDivider tuning={SITE_CONFIG.scale} flow="right" delay={0} />
            </div>

            {/* From here the column is solid and the dot field plays in the
                margins either side of it. The drawings are made of small marks
                themselves, and over live dots neither could be read. */}
            <div className="relative" style={{ paddingBlock: SITE_CONFIG.sectionGap }}>
              <div
                aria-hidden
                className="bg-ink border-rule max-w-page absolute inset-0 mx-auto min-[1152px]:border-x"
              />
              <div className="relative">
                <Section
                  id={SECTIONS.projects.id}
                  label={SECTIONS.projects.label}
                  marker={SECTIONS.projects.marker}
                  still={reducedMotion}
                  bleed={<ProjectList still={reducedMotion} />}
                />

                <div style={{ height: SITE_CONFIG.sectionGap }} />

                {/* After the work, not before it: a list of tools means more once
                    you have seen them used. It is also the breather between the two
                    dense halves of the page. */}
                <Section
                  id={SECTIONS.stack.id}
                  label={SECTIONS.stack.label}
                  marker={SECTIONS.stack.marker}
                  still={reducedMotion}
                >
                  <TechMarquee tuning={SITE_CONFIG.marquee} />
                </Section>
              </div>
            </div>

            <div style={{ marginBottom: SITE_CONFIG.sectionGap }}>
              <ScaleDivider tuning={SITE_CONFIG.scale} flow="left" delay={5.5} />
            </div>
          </div>
        </div>

        {/* Second half: the tree. It sticks to the viewport while these sections
            scroll past, so it grows in place rather than sliding out of frame.

            This wrapper has to run to the very bottom of the page. A sticky
            element only stays pinned while its container is still passing the
            viewport: end the container early and the tree comes unpinned for the
            last screenful. Anything added below belongs in here too. */}
        <div className="relative pb-24">
          <TreeField tuning={SITE_CONFIG.tree} className="z-0" />

          <div className="relative z-10">
            <Section
              id={SECTIONS.experience.id}
              label={SECTIONS.experience.label}
              marker={SECTIONS.experience.marker}
              plate
              still={reducedMotion}
            >
              <ExperienceList still={reducedMotion} />
            </Section>

            <div style={{ height: SITE_CONFIG.sectionGap * 2 }} />

            <Section
              id={SECTIONS.blog.id}
              label={SECTIONS.blog.label}
              marker={SECTIONS.blog.marker}
              plate
              still={reducedMotion}
            >
              <BlogSection />
            </Section>

            <div style={{ height: SITE_CONFIG.sectionGap * 2 }} />

            <Section
              id={SECTIONS.contact.id}
              label={SECTIONS.contact.label}
              marker={SECTIONS.contact.marker}
              plate
              still={reducedMotion}
            >
              <Contact />
            </Section>
          </div>
        </div>
      </main>
    </div>
  );
}
