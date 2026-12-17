import { motion } from 'framer-motion';
import { BlockLink } from '../layout/BlockLink';
import { ProjectFigure } from './ProjectFigure';
import { PROJECTS, type Project } from '../../data/projects';
import { useInViewOnce } from '../../hooks/useInViewOnce';
import { EASE_REVEAL } from '../../lib/easings';

/**
 * One project: what it is on the left, what came of it on the right.
 *
 * The rule runs the full width of the window while the content keeps to the
 * column, so the rows divide the page itself rather than sitting on it as cards.
 */
function ProjectRow({ project, still }: { project: Project; still: boolean }) {
  const { ref, inView } = useInViewOnce<HTMLElement>({ threshold: 0.2, disabled: still });

  return (
    <article ref={ref} className="border-rule border-t">
      <motion.div
        className="max-w-page mx-auto grid w-full grid-cols-1 gap-x-16 gap-y-10 px-6 py-12 md:grid-cols-[5fr_6fr] md:py-16"
        initial={still ? false : { opacity: 0, y: 16 }}
        animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
        transition={{ duration: 0.5, ease: EASE_REVEAL }}
      >
        <div className="flex flex-col items-start">
          {/* `normal-case`: the base stylesheet uppercases headings, which
              would rename projects that carry their own casing. */}
          <h3 className="text-bone tracking-body text-sub md:text-title normal-case">
            {project.title}
          </h3>
          <p className="text-bone/75 tracking-body text-body mt-5 max-w-[46ch]">
            {project.description}
          </p>
          <p className="text-bone/60 tracking-body text-micro mt-5">
            {project.year} · {project.tech.join(' · ')}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {project.live ? <BlockLink href={project.live}>Open it</BlockLink> : null}
            {project.github ? (
              <BlockLink href={project.github}>
                Code<span className="sr-only"> for {project.title}</span>
              </BlockLink>
            ) : (
              <span className="text-bone/60 tracking-body text-micro">
                Private repo. Ask me for a walkthrough.
              </span>
            )}
          </div>
        </div>

        <figure className="m-0">
          <div className="mb-7 flex flex-col gap-2">
            <span className="text-bone text-display lg:text-hero tracking-normal whitespace-nowrap">
              {project.result.value}
            </span>
            <span className="text-bone tracking-body text-body">
              {project.result.label}
            </span>
          </div>
          <ProjectFigure kind={project.figure} shown={inView} still={still} />
          <figcaption className="text-bone/60 tracking-body text-micro mt-4">
            {project.caption}
          </figcaption>
        </figure>
      </motion.div>
    </article>
  );
}

export function ProjectList({ still = false }: { still?: boolean }) {
  return (
    <div className="border-rule border-b">
      {PROJECTS.map((project) => (
        <ProjectRow key={project.slug} project={project} still={still} />
      ))}
    </div>
  );
}
