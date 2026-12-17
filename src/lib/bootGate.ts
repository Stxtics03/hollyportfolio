/** How long a tab can go before a refresh plays the loader again. */
const REPLAY_AFTER_MS = 60 * 60 * 1000;

/** Per tab: `sessionStorage` survives a refresh, and a new tab starts empty. */
const KEY = 'shrestha-exe:opened-at';

/**
 * Ctrl+Shift+R, as far as a page can tell.
 *
 * Browsers don't report it, but it shows in the transfer: an ordinary refresh
 * asks whether the page changed and gets a few hundred bytes back, while a hard
 * one downloads it whole. So a refresh right after a deploy counts as well, as
 * does any refresh with "Disable cache" ticked in DevTools. Where the sizes
 * aren't reported this is false, and a refresh is just a refresh.
 */
function isHardRefresh(): boolean {
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  return (
    entry?.type === 'reload' &&
    entry.encodedBodySize > 0 &&
    entry.transferSize >= entry.encodedBodySize
  );
}

/** Whether this page load should open with the loader. */
export function shouldBoot(): boolean {
  try {
    const openedAt = Number(sessionStorage.getItem(KEY));
    if (!openedAt || Date.now() - openedAt > REPLAY_AFTER_MS) return true;
  } catch {
    // Storage is blocked, so every load looks like the first.
    return true;
  }
  return isHardRefresh();
}

/** Call once the site itself is on screen. Restarts the clock. */
export function markOpened(): void {
  try {
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Storage is blocked: the loader plays on each load, as it would anyway.
  }
}
