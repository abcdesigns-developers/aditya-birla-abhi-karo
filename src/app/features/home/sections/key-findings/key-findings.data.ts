/** One finding: a card with its title and picture, which opens to show the evidence */
export interface KeyFinding {
  num: string;
  title: string;
  /** Wrap words in **double stars** to make them bold */
  body: string;
  /** The card's picture: file in /public and its real pixel size (keeps its shape) */
  pic: { src: string; width: number; height: number };
}

/*
 * Until a picture's file exists the card shows a dashed placeholder with the expected path.
 * When you add a file, put its real width and height here.
 */
const pic = (file: string, width: number, height: number) => ({ src: `/images/founds/${file}`, width, height });

export const KEY_FINDINGS: KeyFinding[] = [
  {
    num: '01',
    title: 'Most people know what they want. They just do not keep it up.',
    body: 'Every respondent set their own health goal in all four areas. Only **13.3%** kept all four every day last week. On **55% of the week**, at least one goal slips.',
    pic: pic('10.png', 159, 142),
  },
  {
    num: '02',
    title: 'Managing stress gives way first, and few are working on it',
    body: 'Managing stress has the widest intent-action gap of the four areas (**34.3%**). It is the first to slip for 30.8% of people, more than any other. Yet only **8.1%** say it is what they most want to fix.',
    pic: pic('11.png', 113, 123),
  },
  {
    num: '03',
    title: 'Self-care is what people want. Caring for others is what fills the day.',
    body: 'Even among people who say their health comes first, **8 in 10** prioritise family needs over their own health. About **1 in 4** feel guilty taking time for themselves. Health is felt as care for self, in a life organised around care for others.',
    pic: pic('7.png', 226, 184),
  },
  {
    num: '04',
    title: 'What matters most is control over the shape of your day',
    body: 'Where people live makes little difference. Whether their day has a fixed shape does. The intent-action gap is **61.6%** for people whose work hours or place keep changing, against **53.4%** for others: **15% wider**. It is 64.5% for people whose food is decided by someone else, against 52.9% for others.',
    pic: pic('8.png', 198, 124),
  },
  {
    num: '05',
    title: '“Everything in moderation” sounds wise, but in practice it backfires',
    body: '“Moderation is key” is good advice in principle. In practice it turns every meal and every evening into a fresh decision, and the healthy choice often loses. People who prefer **a few fixed rules** have an intent-action gap about **9% smaller** than similar people who prefer moderation. And people who are hard on themselves after a slip have a gap about **9% wider**.',
    pic: pic('9.png', 167, 159),
  },
];

/*
 * ============================================================================
 *  HOW THE CARDS SIT in the desktop row (from the report's slides).
 *  Offsets are how far a card sits below the row's middle, as a share of a
 *  closed card's width (negative = higher).
 * ============================================================================
 */

/** A closed card is the open card shown at this size (the report: 230 px closed, 328 px open) */
export const CLOSED_SCALE = 0.7;

/** Before any card opens: the staggered row of the first slide */
export const INTRO_OFFSETS = [0.22, 0, 0.12, 0.16, 0.22];

/** Once a card is open: by distance from it (its neighbours sit a little lower, the next ones lower still) */
export const OPEN_OFFSETS = [0, 0.35, 0.53, 0.6, 0.65];

/** "a **b** c" -> [{a}, {b, bold}, {c}] */
export function toParts(text: string) {
  return text.split('**').map((t, i) => ({ text: t, bold: i % 2 === 1 }));
}
