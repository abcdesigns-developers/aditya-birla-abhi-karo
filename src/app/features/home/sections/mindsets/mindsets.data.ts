/**
 * The four mindsets: their drawings, and the findings shown for each.
 *
 * All four drawings share one scale (as in the report), so each is shown at a
 * width in proportion to its file's pixel width: the people stay the same size.
 * Every number in `sign` and `sink` is in the FILE's pixels.
 */
export interface Mindset {
  id: string;
  /** Words on the sign (one entry per line) */
  lines: string[];
  src: string;
  width: number;
  height: number;
  /** The sign's box in the file: x, y of its top-left corner, then its width and height */
  sign: { x: number; y: number; w: number; h: number };
  /** Dark sign: white words */
  dark?: boolean;
  /** Words start from the left of the sign (as on the report's black sign) instead of centred */
  alignStart?: boolean;
  /** How far the feet reach below the ground line */
  sink: number;
  /** The findings. A mindset without them is only shown in the line-up. */
  detail?: MindsetDetail;
}

export interface MindsetDetail {
  /** Share of all people with this mindset */
  share: string;
  /** Their intent-action gap */
  gap: string;
  /** What they say, in their words */
  quote: string;
  who: {
    /** Each with its share, 0-100, for the slider */
    rows: { text: string; value: number }[];
    note: string;
    ages: { value: string; label: string }[];
  };
  action: {
    text: string;
    /** Follow-through, 0-100: the rest of the bar is the gap */
    follow: number;
    stats: { lead?: string; value: string; label: string }[];
  };
  frictions: { value: string; label: string; pic: { src: string; width: number; height: number } }[];
}

/** Widest drawing: on phones every figure is scaled against this one */
export const WIDEST = 567;

/** A friction picture: file name and its real pixel size (keeps its shape) */
const friction = (file: string, width: number, height: number) => ({ src: `/images/mindsets/frictions/${file}`, width, height });

export const MINDSETS: Mindset[] = [
  {
    id: 'willing',
    lines: ['Willing but', 'Unprepared'],
    src: '/images/mindsets/willing.png',
    width: 567,
    height: 794,
    sign: { x: 0, y: 0, w: 535, h: 242 },
    dark: true,
    alignStart: true,
    // The drawing is cut off at the legs: it stands right on the line
    sink: 0,
    detail: {
      share: '35.0%',
      gap: '61.9%',
      quote: '“I want to, I just haven’t worked out how”',
      who: {
        rows: [
          { text: 'Want to change but have no clear plan (23.4%),', value: 23.4 },
          { text: 'or plan to but have not started (11.6%).', value: 11.6 },
        ],
        note: 'The largest group, and growing with age.',
        ages: [
          { value: '31.5%', label: 'at 21 to 27 years' },
          { value: '40.8%', label: 'at 46 to 55 years' },
        ],
      },
      action: {
        text: 'Follow-through 38.1% (gap 61.9%), the lowest.',
        follow: 38.1,
        stats: [
          { lead: 'Only', value: '8.2%', label: 'keep all four arenas every day;' },
          { value: '56.3%', label: 'keep their weakest on 2 days or fewer.' },
        ],
      },
      frictions: [
        { value: '87.2%', label: 'Family and home', pic: friction('family-home.png', 267, 216) },
        { value: '71.1%', label: 'Phone', pic: friction('phone.png', 227, 218) },
        { value: '49.3%', label: 'Me-time squeeze', pic: friction('me-time.png', 236, 242) },
        { value: '46.7%', label: 'Not knowing how', pic: friction('not-knowing-how.png', 240, 219) },
      ],
    },
  },
  {
    id: 'knowing',
    lines: ['Knowing, but', 'Unmotivated'],
    src: '/images/mindsets/knowing.png',
    width: 415,
    height: 477,
    sign: { x: 20, y: 152, w: 373, h: 230 },
    sink: 33,
  },
  {
    id: 'stop-starters',
    lines: ['Stop-Starters'],
    src: '/images/mindsets/stop-starters.png',
    width: 473,
    height: 761,
    sign: { x: 3, y: 218, w: 412, h: 250 },
    sink: 33,
  },
  {
    id: 'steady',
    lines: ['Steady', 'Doers'],
    src: '/images/mindsets/steady.png',
    width: 434,
    height: 754,
    sign: { x: 22, y: 132, w: 252, h: 186 },
    sink: 33,
  },
];

/*
 * ============================================================================
 *  WHERE THE PEOPLE STAND in the desktop story (scaled from the report's slides).
 *
 *  The stage is STAGE units wide (the slide's width in its own pixels).
 *  Each layout gives every person's left edge and width in % of the stage.
 *  scale = stage units per drawing pixel.
 * ============================================================================
 */
const STAGE = 1060;

/** Line-up: everyone the same size, spread along the line */
const LINEUP = { scale: 0.44, from: 2, to: 1034 };
/** The person in focus: large, on the left */
const FOCUS = { scale: 0.59, left: 6 };
/** How much larger the words on the focused sign get (the report sets them bigger once it steps forward) */
export const FOCUS_SIGN_SCALE = 1.5;

/**
 * The others while the focus grows ('near'), then while its findings show ('far').
 * right: where the last one's right edge ends. drop: how far they stand below the
 * ground line, in stage units (on the findings slides the small people stand in
 * front of the line, so their heads stay clear of the findings above them).
 */
const OTHERS = {
  near: { scale: 0.378, gap: 40, right: 1038, drop: 0 },
  far: { scale: 0.21, gap: 26, right: 1038, drop: 20 },
};

/** The ground line's height above the stage's bottom, in % of the stage's height (500 units) */
export const GROUND = 4.6;
const STAGE_HEIGHT = 500;

export interface Spot {
  left: number;
  width: number;
  /** Gap from the stage's bottom to the person's feet line, % of the stage's height */
  bottom: number;
}

const pct = (units: number) => (units / STAGE) * 100;
const onLine = (drop = 0) => GROUND - (drop / STAGE_HEIGHT) * 100;

export function lineup(people: Mindset[]): Spot[] {
  const widths = people.map((p) => p.width * LINEUP.scale);
  const total = widths.reduce((a, b) => a + b, 0);
  const gap = (LINEUP.to - LINEUP.from - total) / (people.length - 1);
  let x = LINEUP.from;
  return widths.map((w) => {
    const spot = { left: pct(x), width: pct(w), bottom: onLine() };
    x += w + gap;
    return spot;
  });
}

export function focusOn(people: Mindset[], index: number, others: keyof typeof OTHERS): Spot[] {
  const o = OTHERS[others];
  const rest = people.filter((_, i) => i !== index);
  const total = rest.reduce((sum, p) => sum + p.width * o.scale, 0) + o.gap * (rest.length - 1);
  let x = o.right - total;
  const spots = new Map<Mindset, Spot>();
  for (const p of rest) {
    const w = p.width * o.scale;
    spots.set(p, { left: pct(x), width: pct(w), bottom: onLine(o.drop) });
    x += w + o.gap;
  }
  spots.set(people[index], { left: pct(FOCUS.left), width: pct(people[index].width * FOCUS.scale), bottom: onLine() });
  return people.map((p) => spots.get(p)!);
}
