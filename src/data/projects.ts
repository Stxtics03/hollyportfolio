/**
 * The work shown in the `projects` section.
 *
 * Every claim here was checked against the repository itself on 2026-12-17, not
 * only its README: InfraLock's README says PostgreSQL, while its code and
 * compose file run MySQL. Keep it that way when editing. The result is set at
 * 96px, so it is the one number on the page that has to be true.
 */

/** A brand mark. `slug` must exist in `BRAND_MARKS`. */
export type TechRef = {
  name: string;
  slug: string;
};

/**
 * The drawing beside a project. Each is specific to the fact it illustrates —
 * see `ProjectFigure` — so a new project needs either one of these or a new
 * drawing, never a generic stand-in.
 */
export type FigureKind = 'compression' | 'error-scale' | 'sweeps' | 'handshakes';

export type Project = {
  slug: string;
  title: string;
  year: string;
  /** What it is and what was done, in two or three sentences. */
  description: string;
  /** The headline result. Keep `value` to five characters: it is set huge. */
  result: { value: string; label: string };
  figure: FigureKind;
  /** How to read the drawing. */
  caption: string;
  tech: string[];
  /** Omitted when the repository is private; the card then says so. */
  github?: string;
  /** Omitted when nothing is deployed. */
  live?: string;
};

/**
 * PQ Atlas probe results: did the stock image of this version complete a hybrid
 * ML-KEM-768 key exchange? X25519MLKEM768 over TLS, mlkem768x25519 over SSH.
 * Read from the project's own GitHub Actions logs, 11 to 17 December 2026. Node
 * 23.11.1 is on its probe list but had no logged result, so it isn't here. A miss
 * means no ML-KEM, not "nothing post-quantum": OpenSSH 9.2p1 does offer sntrup761.
 */
export const HANDSHAKES: { product: string; versions: [version: string, passed: boolean][] }[] = [
  {
    product: 'nginx',
    versions: [
      ['1.26.3', false],
      ['1.28.3', true],
      ['1.29.8', true],
      ['1.30.9', true],
      ['1.31.11', true],
    ],
  },
  {
    product: 'Node.js',
    versions: [
      ['22.19.0', false],
      ['22.20.0', true],
      ['24.4.1', false],
      ['24.5.0', true],
      ['26.15.0', true],
    ],
  },
  {
    product: 'Go',
    versions: [
      ['1.23.12', false],
      ['1.24.13', true],
      ['1.26.12', true],
      ['1.27.5', true],
    ],
  },
  {
    product: 'curl',
    versions: [
      ['8.12.1', false],
      ['8.17.0', true],
      ['8.24.0', true],
    ],
  },
  {
    product: 'Traefik',
    versions: [
      ['2.11.66', true],
      ['3.7.22', true],
      ['3.8.2', true],
    ],
  },
  {
    product: 'Caddy',
    versions: [
      ['2.10.2', true],
      ['2.11.9', true],
    ],
  },
  {
    product: 'OpenSSH',
    versions: [
      ['9.2p1', false],
      ['10.0p1', true],
    ],
  },
];

export const PROJECTS: Project[] = [
  {
    slug: 'neural-network-compression',
    title: 'Neural Network Compression',
    year: '2026',
    description:
      'LeNet-5 on MNIST, cut from 241 KB to 1.6 KB by stacking learned sparsity with 4-bit quantization-aware training. I also measured whether it ran any faster. It didn’t, and the write-up says so.',
    result: { value: '147×', label: 'smaller, for 0.54 points of accuracy' },
    figure: 'compression',
    caption: '147 squares is the original model. The one still lit is what’s left.',
    tech: ['Python', 'PyTorch', 'NumPy'],
    github: 'https://github.com/Stxtics03/Neural-Network-Comp',
  },
  {
    slug: 'voice-to-voice-agent',
    title: 'Voice-to-Voice Agent',
    year: '2026',
    description:
      'You talk. It works out what you said and how you seem to feel, then answers out loud in a tone that fits. Speech recognition and emotion inference both run locally.',
    result: { value: '4.60%', label: 'word error rate, against a goal of 8.72%' },
    figure: 'error-scale',
    caption: 'Each tick is 0.1% of words misheard, so shorter is better.',
    tech: ['Python', 'PyTorch', 'Whisper', 'FastAPI'],
    github: 'https://github.com/Stxtics03/VTV-adaptive-conversational-agent-with-SAI',
  },
  {
    slug: 'infralock',
    title: 'InfraLock',
    year: '2026',
    description:
      'Data-centre management with the security built in. Racks, nodes, incidents and SLAs in one place, config files encrypted with AES-256-GCM, and an audit trail written by the database itself.',
    result: { value: '5 min', label: 'between anomaly sweeps of every active node' },
    figure: 'sweeps',
    caption: 'One day of sweeps. 288 squares, one every five minutes.',
    tech: ['React', 'Express', 'MySQL', 'Docker'],
    github: 'https://github.com/Stxtics03/infralock',
  },
  {
    slug: 'pq-atlas',
    title: 'PQ Atlas',
    year: '2026',
    description:
      'Which software is ready for quantum computers? A database that answers per version, with a source for every claim. Release notes aren’t enough, so GitHub Actions boots each version in Docker, attempts a post-quantum handshake and records what happened.',
    result: { value: '18/24', label: 'versions tested use ML-KEM out of the box' },
    figure: 'handshakes',
    caption: 'Every version here was booted and tested. Filled ones completed the ML-KEM handshake.',
    tech: ['Python', 'FastAPI', 'Docker', 'GitHub Actions', 'React'],
    // The repository is private, so there is deliberately no link to it here.
    // Add `github` if that ever changes and the button appears by itself.
  },
];
