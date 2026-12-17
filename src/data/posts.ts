/**
 * Blog posts, read from the Markdown files in `src/content/blog/`.
 *
 * To publish one, copy `_template.md`, rename it and write. The file name is
 * the URL. Nothing here needs editing: date order and reading time are worked
 * out from the file itself.
 *
 * A leading `_` marks a draft. The two globs below are separate on purpose.
 * Filtering drafts out at render would still ship their text inside the
 * JavaScript bundle; leaving them out of the production glob means they are
 * never in the build at all.
 */
export type Post = {
  slug: string;
  title: string;
  /** ISO date from the front matter, `YYYY-MM-DD`. Empty if it was missing. */
  date: string;
  summary: string;
  tags: string[];
  /** Minutes, from the word count. */
  readingMinutes: number;
  draft: boolean;
  /** Markdown, without the front matter. */
  body: string;
};

const FILES: Record<string, string> = import.meta.env.DEV
  ? import.meta.glob<string>('../content/blog/*.md', {
      query: '?raw',
      import: 'default',
      eager: true,
    })
  : import.meta.glob<string>(['../content/blog/*.md', '!../content/blog/_*.md'], {
      query: '?raw',
      import: 'default',
      eager: true,
    });

const WORDS_PER_MINUTE = 220;

/** `key: value` lines between two `---` rules. All a post needs; not YAML. */
function splitFrontMatter(source: string): { meta: Record<string, string>; body: string } {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(source);
  if (!match) return { meta: {}, body: source };

  const meta: Record<string, string> = {};
  for (const line of match[1].split('\n')) {
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const value = line.slice(colon + 1).trim();
    meta[line.slice(0, colon).trim().toLowerCase()] = value.replace(/^(["'])(.*)\1$/, '$2');
  }
  return { meta, body: source.slice(match[0].length) };
}

function toPost(path: string, raw: string): Post {
  const name = (path.split('/').pop() ?? '').replace(/\.md$/, '');
  const draft = name.startsWith('_');
  const slug = name.replace(/^_+/, '');
  const { meta, body } = splitFrontMatter(raw.replace(/^﻿/, '').replace(/\r\n/g, '\n'));

  // A typo in one post must not take the site down, so a bad date is dropped
  // and reported rather than thrown.
  const validDate = !Number.isNaN(Date.parse(meta.date ?? ''));
  if (!meta.title || !validDate) {
    console.warn(`[blog] ${name}.md needs a title and a date like 2026-12-17 at the top.`);
  }

  return {
    slug,
    title: meta.title || slug,
    date: validDate ? meta.date : '',
    summary: meta.summary ?? '',
    tags: (meta.tags ?? '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean),
    readingMinutes: Math.max(1, Math.round(body.split(/\s+/).length / WORDS_PER_MINUTE)),
    draft,
    body,
  };
}

/** Newest first. */
export const POSTS: Post[] = Object.entries(FILES)
  .map(([path, raw]) => toPost(path, raw))
  .sort((a, b) => b.date.localeCompare(a.date));

// UTC, because a bare `YYYY-MM-DD` parses as UTC midnight: formatted in local
// time it would read as the day before anywhere west of Greenwich.
const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatPostDate(date: string): string {
  return date ? DATE_FORMAT.format(new Date(date)) : 'No date';
}
