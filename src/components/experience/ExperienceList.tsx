import { ExperienceCard } from './ExperienceCard';
import { EXPERIENCE } from '../../data/experience';

/**
 * The work history: one card per job, stacked, newest first.
 *
 * A single column rather than the projects grid — these entries are read top
 * to bottom as a timeline, and their info lists make them too tall to sit
 * side by side. It stops short of the column's right edge so the tree has
 * somewhere to stand.
 */
export function ExperienceList({ still = false }: { still?: boolean }) {
  return (
    <div className="flex max-w-[720px] flex-col gap-5">
      {EXPERIENCE.map((item, index) => (
        <ExperienceCard key={item.slug} item={item} index={index} still={still} />
      ))}
    </div>
  );
}
