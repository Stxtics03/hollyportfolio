export type Album = {
  title: string;
  artist: string;
  /** Anything an <img> can load: a data URL, or a path under /public. */
  cover: string;
};

// ---------------------------------------------------------------------------
// THE COVERS.
//
// Each file in `public/albums/` is a 96px square run through the same 8×8
// ordered (Bayer) kernel as the rest of the piece — see `lib/dither.ts` — and
// quantised to six levels a channel. They are deliberately tiny: the boot
// album sheet scales them back up with `image-rendering: pixelated`, so the
// pixels are the point and a larger source would only blur them.
//
// The untouched originals are kept in `assets/albums/` (outside `public/`, so
// they are archived rather than shipped) and the script that pixelates them is
// `scripts/dither-covers.ps1`. To change the look — coarser grid, fewer
// levels — re-run that against the originals rather than editing these PNGs.
//
// `useBootProgress` preloads every entry here and holds the progress bar until
// they have all decoded, so this list is load-bearing: adding a cover that
// 404s stalls the loader.
// ---------------------------------------------------------------------------
export const ALBUMS: Album[] = [
  {
    title: 'Living Things',
    artist: 'Linkin Park',
    cover: '/albums/linkin-park-living-things.png',
  },
  {
    title: 'Meteora',
    artist: 'Linkin Park',
    cover: '/albums/linkin-park-meteora.png',
  },
  {
    title: 'Random Access Memories',
    artist: 'Daft Punk',
    cover: '/albums/daft-punk-random-access-memories.png',
  },
  {
    title: 'Mixmag: The Cover Mix',
    artist: 'Fred again..',
    cover: '/albums/fred-again-cover-mix.png',
  },
  {
    title: 'Ten',
    artist: 'Pearl Jam',
    cover: '/albums/pearl-jam-ten.png',
  },
  {
    title: 'American Idiot',
    artist: 'Green Day',
    cover: '/albums/green-day-american-idiot.png',
  },
  {
    title: 'MTV Unplugged',
    artist: 'Alice in Chains',
    cover: '/albums/alice-in-chains-mtv-unplugged.png',
  },
  {
    title: 'Ride the Lightning',
    artist: 'Metallica',
    cover: '/albums/metallica-ride-the-lightning.png',
  },
];
