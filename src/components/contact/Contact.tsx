import { useEffect, useRef, useState } from 'react';
import { BlockLink } from '../layout/BlockLink';
import { CONTACT } from '../../data/site';
import { LINKS } from '../../data/links';

/** How long the button reports what happened before it resets, ms. */
const NOTICE_MS = 2000;

/**
 * Where the page ends, at the foot of the tree.
 *
 * The address is written out rather than hidden behind a "contact me" button:
 * `mailto:` does nothing on a machine with no mail client set up, and then the
 * only useful thing left is being able to read it or copy it.
 */
export function Contact() {
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const mail = LINKS.find((link) => link.id === 'gmail')?.href ?? '';
  const address = mail.replace('mailto:', '');

  const copy = async () => {
    let result: string = CONTACT.copied;
    try {
      await navigator.clipboard.writeText(address);
    } catch {
      result = CONTACT.copyFailed;
    }
    setNotice(result);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(null), NOTICE_MS);
  };

  return (
    <div className="border-rule bg-ink max-w-[720px] border p-6 md:p-10">
      <p className="text-bone/75 tracking-body text-body max-w-[44ch]">{CONTACT.lead}</p>

      <a
        href={mail}
        className="bg-acid text-ink hover:bg-bone focus-ring text-body sm:text-sub md:text-title mt-7 block px-4 py-4 tracking-normal md:px-5"
      >
        {address}
      </a>

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={copy}
          className="border-bone/60 text-bone hover:border-acid hover:bg-acid hover:text-ink focus-ring tracking-body text-micro border px-3 py-1.5 uppercase"
        >
          <span aria-live="polite">{notice ?? CONTACT.copy}</span>
        </button>
        {LINKS.filter((link) => link.id !== 'gmail' && !link.internal && link.href).map((link) => (
          <BlockLink key={link.id} href={link.href as string}>
            {link.label}
          </BlockLink>
        ))}
      </div>
    </div>
  );
}
