/**
 * Who you are, in one place. Nothing in the hero hardcodes copy — edit here.
 */

export const PROFILE = {
  name: 'Shrestha.',
  handle: '@Stxtics03',

  /**
   * Your photo — a square 512px crop of `assets/avatar-original.png`, which is
   * the full-resolution frame kept in the repo so the crop can be redone from
   * it. Swap `public/avatar.jpg` to change the portrait; if the file ever goes
   * missing the card falls back to a generated pixel portrait rather than a
   * broken image.
   */
  avatar: '/avatar.jpg',
  avatarAlt: 'Shrestha Chandra',

  /**
   * The headline. `lead` is the loud half — it renders in acid — and the rest
   * carries on around it, so the emphasis is a data decision rather than
   * markup buried in a component.
   */
  headline: {
    before: 'A backend-leaning',
    lead: 'DevOps AI Engineer',
    after: ',',
  },

  bio: 'Building meaningful convenience — the kind that cracks stereotypes and makes $$ bills.',

  availability: {
    available: true,
    label: 'Available for work',
    /** Your timezone, for the live clock in the card footer. */
    timeZone: 'Asia/Kolkata',
  },

  /** Rotates in the card footer. Add or cut freely. */
  quotes: [
    'it works on my machine',
    'just one more terraform apply',
    'who deleted the staging cluster',
    'the logs said it was fine',
    'rollback is also a deploy',
  ],
} as const;
