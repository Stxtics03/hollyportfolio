import type { ReactNode } from 'react';

/**
 * The site's one button-shaped link: a square block that inverts outright on
 * hover. No fade on purpose — on a bitmap page a soft transition is the thing
 * that looks out of place.
 */
export function BlockLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="border-bone/60 text-bone hover:border-acid hover:bg-acid hover:text-ink focus-ring tracking-body text-micro inline-flex items-center gap-2 border px-3 py-1.5 uppercase"
    >
      {children}
      <span aria-hidden>↗</span>
    </a>
  );
}
