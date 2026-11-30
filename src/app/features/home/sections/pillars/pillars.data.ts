/** Content for the "four areas" section. Add an area's slides here and its tab switches on. */

import type { Pic } from '../../../../shared/ui/placed-pic/placed-pic';

export type PillarId = 'diet' | 'sleep' | 'movement' | 'stress';

export interface RichPart {
  text: string;
  bold: boolean;
}

/**
 * Big number, its caption, then short points that appear one by one.
 * `arts` holds one picture per step, in order: the first shows with the number,
 * then each point swaps in the next one (so give points.length + 1 pictures).
 * With fewer, the last picture simply stays for the remaining points.
 */
export interface HeadlineSlide {
  kind: 'headline';
  id: string;
  value: number;
  decimals: number;
  caption: string;
  points: RichPart[][];
  arts: Shot[];
}

/** A picture with its own size and position inside its picture box. `label` shows in the placeholder until the file exists. */
export type Shot = Pic & { label: string };
/** Just the size/position part of a `Pic` */
export type Placement = Omit<Pic, 'src' | 'width' | 'height'>;

/** One title, numbered reasons that replace each other */
export interface WaysSlide {
  kind: 'ways';
  id: string;
  title: string;
  ways: { title: string; body: string; art: Shot; circle: boolean }[];
}

/** Dot chart: each dot slides along its line to the value */
export interface FrictionSlide {
  kind: 'friction';
  id: string;
  title: string;
  columns: [string, string];
  rows: { label: string; value: number }[];
  art: {
    /** The red circle, in % of the picture box: width, gap from the left, gap from the bottom */
    circle: { w: number; left: number; bottom: number };
    person: Shot;
    /** One file holding the pillow and its shadow */
    flyer: Shot;
    /** Lifts the flyer's shadow, in % of the flyer's height (the pillow stays put) */
    shadowUp: number;
  };
}

/**
 * Table by group: each row has a picture (in a red circle), a head count, then one
 * ring chart per percentage. `columns` are the headings: group, count, then one per share.
 */
export interface GroupsSlide {
  kind: 'groups';
  id: string;
  title: string;
  columns: string[];
  rows: {
    group: string;
    /** Sits inside the red circle and is cropped to it: its %s are of the circle */
    art: Shot;
    count: string;
    /** Percentages, one ring each */
    shares: number[];
    /** '3d': the row's rings are drawn as solid, tilted rings with the number underneath (as in the report) */
    look?: '3d';
  }[];
}

/** Stand-in card for an area whose content isn't ready yet */
export interface SoonSlide {
  kind: 'soon';
  id: string;
  title: string;
  body: string;
}

export type Slide = HeadlineSlide | WaysSlide | FrictionSlide | GroupsSlide | SoonSlide;

export interface Pillar {
  id: PillarId;
  label: string;
  slides: Slide[];
}

/** "Only **3.2%** say" -> normal / bold / normal */
export function rich(text: string): RichPart[] {
  return text
    .split('**')
    .map((part, i) => ({ text: part, bold: i % 2 === 1 }))
    .filter((part) => part.text);
}

/*
 * ============================================================================
 *  EVERY PICTURE IN THIS SECTION:  shot(file, label, { size + position }, width, height)
 *
 *  file           in /public/images/tabs/ (or a full path starting with "/")
 *  label          shown in the placeholder until the file exists
 *  width, height  the file's real pixel size (keeps its shape). Default 850 x 1100.
 *
 *  Size and position, all in % of the picture box (the square on the right):
 *    w / h          shown width / height. Give one and the other follows the
 *                   drawing's shape; give both and it fits inside that box.
 *    top OR bottom  gap from that edge   (neither = centred vertically)
 *    left OR right  gap from that edge   (neither = centred horizontally)
 *    Negative values poke out of the box on that side; over 100 makes it bigger than the box.
 *
 *  e.g.  shot('sleep/13.png', 'Man in bed', { h: 90, bottom: 0, left: 5 })
 * ============================================================================
 */
const shot = (file: string, label: string, place: Placement, width = 850, height = 1100): Shot => ({
  src: file.startsWith('/') ? file : `/images/tabs/${file}`,
  width,
  height,
  label,
  ...place,
});

/** Replace with the area's real slides when its content arrives */
const soon = (id: PillarId, label: string): Slide => ({
  kind: 'soon',
  id: `${id}-soon`,
  title: label,
  body: `Findings for ${label.toLowerCase()} are coming soon.`,
});

export const PILLARS: Pillar[] = [
  { id: 'diet', label: 'Diet', slides: [soon('diet', 'Diet')] },
  {
    id: 'sleep',
    label: 'Sleep',
    slides: [
      {
        kind: 'headline',
        id: 'sleep-headline',
        value: 47.2,
        decimals: 1,
        caption: 'of people who lost sleep lost it to their phone, videos or other content',
        points: [
          rich('Sleep is rarely lost to insomnia.'),
          rich('**Only 3.2%** say they **could not fall asleep.**'),
          rich('It is lost in two ways.'),
        ],
        // One picture per step: with the number, then one per point above. They cross-fade.
        arts: [
          shot('sleep/13.png', 'Man awake in bed', { h: 160, left: 0 }),
          shot('sleep/14.png', 'Sleep is rarely lost to insomnia', { h: 160, left: 0 }),
          shot('sleep/12.png', 'Only 3.2% could not fall asleep', { h: 163, left: -2 }),
          shot('sleep/13.png', 'Sleep is lost in two ways', { h: 160, left: 0 }),
        ],
      },
      {
        kind: 'ways',
        id: 'sleep-ways',
        title: 'It is lost in two ways.',
        ways: [
          {
            title: 'The phone fills whatever time is left',
            body: 'Nearly half of those who lost sleep (47.2%) got caught up in their phone. It is the single biggest thief of sleep. Over a year, it costs them about 15 nights of good sleep compared with people who did not name it.',
            // Same artwork as in "Why this report now?". Sits INSIDE the red circle (circle: true) and is
            // cropped to it, so these %s are of the circle: the bottom runs past it and is cut off.
            art: shot('/images/why-now/8.png', 'Woman on her phone in bed', { w: 94, top: 12 }, 559, 581),
            circle: true,
          },
          {
            title: 'The day runs late',
            body: 'For 69.4%, the evening simply ran over: a longer commute (37.8%), an evening commitment (15.9%) or work that needed attention (15.6%). These are facts of life for most working people, not habits to break.',
            art: shot('/images/tabs/sleep/15.png', 'Clock with the day’s commitments', { w: 110, h: 110 }, 600, 600),
            circle: false,
          },
        ],
      },
      {
        kind: 'friction',
        id: 'sleep-friction',
        title: 'What gets in the way/Friction Areas',
        columns: ['Friction area', 'Share of those who missed sleep'],
        rows: [
          { label: 'Work', value: 48.6 },
          { label: 'Family and home', value: 47.7 },
          { label: 'Phone and screens', value: 47.2 },
          { label: 'Tiredness or stress', value: 29.0 },
          { label: 'Me-time squeeze', value: 27.1 },
          { label: 'Body and confidence', value: 17.5 },
          { label: 'Effort and access', value: 8.5 },
        ],
        // Laid out as in the report. All in % of the picture box (the square on the right).
        art: {
          // About half the card's height; its bottom dips just below the box
          circle: { w: 68, left: 6, bottom: -6 },
          // In front of the circle's left edge: head a fifth of the way down, feet just past its bottom
          person: shot('/images/tabs/sleep/16.png', 'Man pointing', { h: 70, top: 50, left: 5 }, 563, 798),
          // Pillow + its shadow in one file: the pillow sits on the circle's top right (wings from
          // mid-circle to past its right edge). The pillow flies in; the shadow grows in.
          flyer: shot('/images/tabs/sleep/17.png', 'Pillow with wings', { h: 151, top: -16, left: 8 }, 850, 1100),
          // The shadow sits a little higher than in the file: just under the circle's bottom right
          shadowUp: 7,
        },
      },
      {
        kind: 'groups',
        id: 'sleep-gender',
        title: 'Sleep by gender',
        columns: ['Group', 'No. of People', 'Follow-through', 'Every night', 'Weakest or joint weakest'],
        rows: [
          {
            group: 'Women',
            art: shot('/images/tabs/sleep/woman-asleep.png', 'Woman asleep', { w: 100, h:100, bottom: 0 }, 600, 600),
            count: '1,093',
            shares: [72.7, 39.7, 44.6],
          },
          {
            group: 'Men',
            art: shot('/images/tabs/sleep/man-asleep.png', 'Man asleep', { w: 100, h:100, bottom: 0 }, 600, 600),
            count: '1,541',
            shares: [71.5, 37.0, 41.8],
            look: '3d',
          },
        ],
      },
    ],
  },
  { id: 'movement', label: 'Movement', slides: [soon('movement', 'Movement')] },
  { id: 'stress', label: 'Managing Stress', slides: [soon('stress', 'Managing Stress')] },
];
