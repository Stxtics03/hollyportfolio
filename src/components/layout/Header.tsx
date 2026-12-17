import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ThemeToggle } from './ThemeToggle';
import { NAV_LINKS, WORDMARK } from '../../data/site';
import { useActiveSection } from '../../hooks/useActiveSection';

/** In-page targets, for the "you are here" marker. */
const SECTION_IDS = NAV_LINKS.filter((link) => !link.isRoute)
  .map((link) => link.href.slice(1))
  .join(',');

/**
 * Fixed header: transparent over the page until you scroll, then a solid bar
 * with a rule under it.
 *
 * Every link goes through the router, section links included. They used to be
 * plain anchors, which from `/blog` meant a full page load — and a full page
 * load means sitting through the boot sequence to reach the projects.
 */
export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const inBlog = pathname.startsWith('/blog');
  const section = useActiveSection(inBlog ? '' : SECTION_IDS);
  const active = inBlog ? 'blog' : section;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-200 ${
        scrolled ? 'bg-ink border-rule' : 'border-transparent'
      }`}
    >
      <div className="max-w-page mx-auto flex h-14 w-full items-center justify-between gap-3 px-6">
        <Link
          to="/"
          // Solid, like the type in the hero, so the dot field stays behind it.
          className="bg-ink text-bone tracking-body text-micro focus-ring sm:tracking-label -mx-2 px-2 uppercase"
        >
          {/* Where the loader's wordmark lands. See `WordmarkFlight`. */}
          <span data-site-wordmark>{WORDMARK}</span>
        </Link>

        <nav aria-label="Main" className="bg-ink flex items-center gap-2 sm:gap-4">
          <ul className="flex items-center sm:gap-1">
            {NAV_LINKS.map((link) => {
              const current = link.isRoute
                ? pathname === link.href
                : active === link.href.slice(1);

              return (
                <li key={link.href} className={link.wideOnly ? 'hidden sm:block' : undefined}>
                  <Link
                    to={link.isRoute ? link.href : { pathname: '/', hash: link.href }}
                    aria-current={current ? (link.isRoute ? 'page' : 'true') : undefined}
                    className={`tracking-body text-micro focus-ring block px-2 py-1 uppercase max-[359px]:px-1 ${
                      current ? 'bg-bone text-ink' : 'text-bone/75 hover:bg-acid hover:text-ink'
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Owns its own theme state on purpose — see ThemeToggle. */}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
