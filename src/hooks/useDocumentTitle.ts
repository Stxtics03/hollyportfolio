import { useEffect } from 'react';

/** Names the tab while a page is up, then puts the site's own title back. */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
