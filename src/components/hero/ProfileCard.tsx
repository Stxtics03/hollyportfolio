import { useEffect, useMemo, useState } from 'react';
import { LinksRow } from './LinksRow';
import { Terminal } from './Terminal';
import { PROFILE } from '../../data/profile';
import { createRng } from '../../lib/rng';
import { bayerThreshold } from '../../lib/dither';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/** Cells per side of the generated fallback portrait. */
const AVATAR_CELLS = 24;
/** Seconds each footer quote holds before the next one. */
const QUOTE_SECONDS = 6;

/**
 * Stand-in portrait, generated so a missing photo never leaves a broken image
 * in the card. Same ordered dither as everything else in the piece.
 */
function paintFallbackAvatar(seed: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_CELLS;
  canvas.height = AVATAR_CELLS;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const rng = createRng(seed);
  const image = ctx.createImageData(AVATAR_CELLS, AVATAR_CELLS);
  const data = image.data;

  for (let y = 0; y < AVATAR_CELLS; y += 1) {
    for (let x = 0; x < AVATAR_CELLS; x += 1) {
      const nx = x / AVATAR_CELLS - 0.5;
      const ny = y / AVATAR_CELLS - 0.5;
      // A soft blob, brightest off-centre, so it reads as a portrait mass.
      const value = Math.max(0, 0.95 - Math.hypot(nx * 1.1, ny * 1.25) * 1.9) + rng() * 0.06;
      const on = value > bayerThreshold(x, y);
      const index = (y * AVATAR_CELLS + x) * 4;
      const tone = on ? 150 : 24;
      data[index] = tone;
      data[index + 1] = tone;
      data[index + 2] = tone;
      data[index + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

function Avatar() {
  const [failed, setFailed] = useState(false);
  const fallback = useMemo(() => (failed ? paintFallbackAvatar(20260816) : ''), [failed]);

  return (
    <img
      src={failed ? fallback : PROFILE.avatar}
      onError={() => setFailed(true)}
      alt={PROFILE.avatarAlt}
      width={128}
      height={128}
      // A photo, not pixel art: the site-wide nearest-neighbour scaling would
      // chew its edges. The generated fallback is pixel art, so it keeps it.
      style={failed ? undefined : { imageRendering: 'auto' }}
      className="border-rule h-24 w-24 shrink-0 rounded-3xl border object-cover md:h-32 md:w-32"
    />
  );
}

/** Live local time in your timezone, ticking once a second. */
function LocalClock() {
  const formatter = useMemo(
    () =>
      new Intl.DateTimeFormat('en-GB', {
        timeZone: PROFILE.availability.timeZone,
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }),
    [],
  );

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <time className="text-bone/60 tracking-body text-micro tabular-nums">
      {formatter.format(now)}
    </time>
  );
}

/** Cycles the footer quotes. Holds still under reduced motion. */
function RotatingQuote({ still }: { still: boolean }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (still) return;
    const id = window.setInterval(
      () => setIndex((current) => (current + 1) % PROFILE.quotes.length),
      QUOTE_SECONDS * 1000,
    );
    return () => window.clearInterval(id);
  }, [still]);

  return (
    <p className="bg-ink text-bone/60 tracking-body text-micro -mx-3 min-h-[40px] w-fit max-w-[284px] px-3">
      “{PROFILE.quotes[index]}”
    </p>
  );
}

/** Solid ground under a block of type. Pulled out so the text stays aligned. */
const PLATE = 'bg-ink -mx-3 w-fit px-3';

/**
 * The opening: who this is, said at full size, and a working terminal.
 *
 * Set onto the grid rather than inside a card. The terminal is the one boxed
 * thing here, because it is the one thing you can use. Each block of type sits
 * on a plate of the page colour, so the dot field runs around the words and
 * never through them.
 */
export function ProfileCard() {
  const reducedMotion = useReducedMotion();

  return (
    <div>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className={`${PLATE} flex items-center gap-5 md:gap-7`}>
          <Avatar />
          <div className="flex min-w-0 flex-col">
            <p className="text-bone text-title max-[359px]:text-sub md:text-display-sm tracking-normal">{PROFILE.name}</p>
            <p className="text-bone/60 tracking-body text-body md:text-lead md:mt-1">{PROFILE.handle}</p>
          </div>
        </div>

        <LinksRow className="shrink-0" />
      </div>

      <h1
        className={`${PLATE} text-bone text-title md:text-display-sm lg:text-display mt-10 pt-2 pb-3 tracking-normal normal-case md:mt-12`}
      >
        {PROFILE.headline.before}{' '}
        <span className="text-acid lg:block">
          {PROFILE.headline.lead}
          <span className="text-bone">{PROFILE.headline.after}</span>
        </span>
      </h1>

      <p className={`${PLATE} text-bone/75 tracking-body text-body md:text-lead pt-3 pb-2 max-w-[54ch]`}>
        {PROFILE.bio}
      </p>

      <div className="mt-12 grid grid-cols-1 gap-x-12 gap-y-6 md:grid-cols-[2fr_1fr]">
        <Terminal />

        <div className="flex flex-col justify-between gap-6">
          <div className={`${PLATE} flex flex-col`}>
            <p className="text-bone tracking-body text-body flex items-center gap-3">
              <span className="relative flex h-2 w-2" aria-hidden>
                {PROFILE.availability.available && !reducedMotion ? (
                  <span className="bg-acid absolute inline-flex h-full w-full animate-ping opacity-60" />
                ) : null}
                <span
                  className={`relative inline-flex h-2 w-2 ${
                    PROFILE.availability.available ? 'bg-acid' : 'bg-bone/40'
                  }`}
                />
              </span>
              {PROFILE.availability.label}
            </p>
            <LocalClock />
          </div>
          <RotatingQuote still={reducedMotion} />
        </div>
      </div>
    </div>
  );
}
