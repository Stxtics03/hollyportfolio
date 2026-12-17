import { useMemo } from 'react';
import { createRng } from '../../lib/rng';
import { HANDSHAKES, type FigureKind } from '../../data/projects';

/**
 * The drawings beside the projects.
 *
 * Each one is drawn to scale from the project's own result, on the same square
 * cell the tree and the grid are made of. They replaced generated "screenshots"
 * that were only texture: a picture that carries no information is worse than no
 * picture, because it asks to be looked at.
 *
 * Motion is a CSS transition per cell, switched on by `shown`. With `still` the
 * finished drawing renders straight away, delays included — the global
 * reduced-motion rule shortens durations but leaves delays alone.
 */
type DrawingProps = { shown: boolean; still: boolean };

const CELL = 10;
const GAP = 2;
const PITCH = CELL + GAP;

const ACID = 'rgb(var(--color-acid))';
const BONE = 'rgb(var(--color-bone))';

function Frame({ width, height, children }: { width: number; height: number; children: React.ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="block h-auto w-full"
      shapeRendering="crispEdges"
      aria-hidden
    >
      {children}
    </svg>
  );
}

/** 147 cells that empty out until one is left. */
function Compression({ shown, still }: DrawingProps) {
  const columns = 21;
  const rows = 7;
  const survivor = 3 * columns + 10;

  // Scattered rather than swept: weights are pruned by value, not by position.
  const delays = useMemo(() => {
    const rng = createRng(147);
    return Array.from({ length: columns * rows }, () => Math.round(rng() * 1500));
  }, []);

  return (
    <Frame width={columns * PITCH - GAP} height={rows * PITCH - GAP}>
      {delays.map((delay, index) => (
        <rect
          key={index}
          x={(index % columns) * PITCH}
          y={Math.floor(index / columns) * PITCH}
          width={CELL}
          height={CELL}
          style={{
            fill: ACID,
            opacity: index === survivor || !shown ? 1 : 0.13,
            transition: still ? undefined : `opacity 120ms linear ${350 + delay}ms`,
          }}
        />
      ))}
    </Frame>
  );
}

/** A ruler from 0 to 10% in steps of 0.1: the result, and where the goal was. */
function ErrorScale({ shown, still }: DrawingProps) {
  const ticks = 100;
  const pitch = 4;
  const result = 46;
  const goal = 87.2;

  return (
    <Frame width={ticks * pitch + 2} height={92}>
      {Array.from({ length: ticks + 1 }, (_, index) => {
        const major = index % 10 === 0;
        const lit = index <= result;
        return (
          <rect
            key={index}
            x={index * pitch}
            y={major ? 24 : 34}
            width={2}
            height={major ? 48 : 38}
            style={{
              fill: lit && shown ? ACID : BONE,
              opacity: lit && shown ? 1 : 0.24,
              transition: still
                ? undefined
                : `fill 80ms linear ${300 + index * 18}ms, opacity 80ms linear ${300 + index * 18}ms`,
            }}
          />
        );
      })}

      <rect x={goal * pitch} y={14} width={2} height={64} style={{ fill: BONE }} />
      <text
        x={goal * pitch - 5}
        y={12}
        textAnchor="end"
        style={{ fill: BONE, fontSize: 13, letterSpacing: '0.05em' }}
      >
        goal 8.72
      </text>
      <text x={0} y={90} style={{ fill: BONE, opacity: 0.75, fontSize: 13 }}>
        0%
      </text>
      <text
        x={ticks * pitch + 2}
        y={90}
        textAnchor="end"
        style={{ fill: BONE, opacity: 0.75, fontSize: 13 }}
      >
        10%
      </text>
    </Frame>
  );
}

/** A day in five-minute cells: 24 hours across, twelve sweeps down each. */
function Sweeps({ shown, still }: DrawingProps) {
  const hours = 24;
  const perHour = 12;
  // Half-height cells. 288 full squares outweighed everything else in the row.
  const cellHeight = 5;
  const rowPitch = cellHeight + GAP;

  return (
    <Frame width={hours * PITCH - GAP} height={perHour * rowPitch - GAP}>
      {Array.from({ length: hours * perHour }, (_, index) => {
        const hour = Math.floor(index / perHour);
        return (
          <rect
            key={index}
            x={hour * PITCH}
            y={(index % perHour) * rowPitch}
            width={CELL}
            height={cellHeight}
            style={{
              fill: ACID,
              opacity: shown ? (index % perHour === 0 ? 1 : 0.5) : 0.1,
              // In the order they happen: down the hour, then on to the next.
              transition: still ? undefined : `opacity 100ms linear ${250 + index * 6}ms`,
            }}
          />
        );
      })}
    </Frame>
  );
}

/**
 * The probe results themselves. HTML rather than SVG, because the version
 * numbers are the content: they have to stay readable, and wrap, on a phone.
 */
function Handshakes({ shown, still }: DrawingProps) {
  let order = 0;

  return (
    <dl className="border-rule m-0 flex flex-col border-t">
      {HANDSHAKES.map(({ product, versions }) => (
        <div key={product} className="border-rule flex gap-3 border-b py-2">
          <dt className="text-bone tracking-body text-micro w-[72px] shrink-0 py-0.5">
            {product}
          </dt>
          <dd className="m-0 flex flex-wrap gap-1.5">
            {versions.map(([version, passed]) => {
              const delay = 300 + order++ * 60;
              return (
                <span
                  key={version}
                  className={`text-micro border px-1.5 py-px tracking-normal ${
                    passed && shown
                      ? 'border-acid bg-acid text-ink'
                      : 'border-rule text-bone/75'
                  }`}
                  style={{
                    transition: still
                      ? undefined
                      : ['background-color', 'border-color', 'color']
                          .map((property) => `${property} 80ms linear ${delay}ms`)
                          .join(', '),
                  }}
                >
                  {version}
                  <span className="sr-only">{passed ? ' passed' : ' failed'}</span>
                </span>
              );
            })}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const DRAWINGS: Record<FigureKind, (props: DrawingProps) => JSX.Element> = {
  compression: Compression,
  'error-scale': ErrorScale,
  sweeps: Sweeps,
  handshakes: Handshakes,
};

export function ProjectFigure({ kind, ...props }: DrawingProps & { kind: FigureKind }) {
  const Drawing = DRAWINGS[kind];
  return <Drawing {...props} />;
}
