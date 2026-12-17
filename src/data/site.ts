import { POSTS } from './posts';

/**
 * Everything the shell says out loud. No copy is hardcoded inside components —
 * edit the site's words here.
 */

export type NavLink = {
  label: string;
  /**
   * Either an in-page anchor (`#about`) or a route (`/blog`). Anchors resolve
   * against the home route, so they still work when clicked from another page.
   */
  href: string;
  /** True when this is a route change rather than a jump within the page. */
  isRoute?: boolean;
  /** Dropped below `sm`, where the bar has no room for it. */
  wideOnly?: boolean;
};

export const WORDMARK = 'SHRESTHA.EXE';

export const NAV_LINKS: NavLink[] = [
  { label: 'Projects', href: '#projects' },
  { label: 'Stack', href: '#stack', wideOnly: true },
  { label: 'Experience', href: '#experience', wideOnly: true },
  // Appears by itself with the first entry in `data/posts.ts`. Until then the
  // link only led to an apology.
  ...(POSTS.length > 0 ? [{ label: 'Blog', href: '/blog', isRoute: true }] : []),
  { label: 'Contact', href: '#contact' },
];

export type SectionMeta = {
  id: string;
  /** Small mono label above the block. */
  label: string;
  /**
   * The glyph before the label, drawn in the accent. `*` throughout: the
   * numbered variant implied a running order the page does not actually have,
   * and left `tech stack` looking like an aside between two numbered blocks
   * rather than a section in its own right.
   */
  marker: string;
};

/** Blog lives on its own route, so it is not a section of the home page. */
export const SECTIONS = {
  stack: { id: 'stack', label: 'tech stack', marker: '*' },
  projects: { id: 'projects', label: 'projects', marker: '*' },
  experience: { id: 'experience', label: 'experience', marker: '*' },
  contact: { id: 'contact', label: 'contact', marker: '*' },
} as const satisfies Record<string, SectionMeta>;

export const CONTACT = {
  lead: 'Got something that only works on your machine? I’m available for work, and email is the fastest way to reach me.',
  copy: 'Copy address',
  copied: 'Copied',
  copyFailed: 'Couldn’t copy, select it above',
} as const;

export const BLOG_META = {
  label: 'blog',
  marker: '*',
  title: 'Writing',
  intro: 'Notes on infrastructure, backend work, and whatever broke recently.',
  /** Shown when there are no posts yet. */
  empty: 'Nothing published yet. The first post is being written.',
} as const;
