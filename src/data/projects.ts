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
export type FigureKind = 'compression' | 'error-scale' | 'sweeps' | 'statement';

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
  github: string;
  /** Omitted when nothing is deployed. */
  live?: string;
};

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
    slug: 'paper-trail',
    title: 'Paper Trail',
    year: '2026',
    description:
      'Drop in a PDF bank statement and get every transaction pulled out, sorted into spending categories and ready to export. The parsing all happens in your browser.',
    result: { value: '0', label: 'files leave your machine' },
    figure: 'statement',
    caption: 'A statement going in. The lit rows have found their category.',
    tech: ['React', 'TypeScript', 'pdf.js', 'Chart.js'],
    github: 'https://github.com/Stxtics03/paper-trail-tool',
    live: 'https://paper-trail-tool.vercel.app',
  },
];
