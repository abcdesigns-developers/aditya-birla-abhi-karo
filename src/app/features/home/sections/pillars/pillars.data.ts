/** Content for the "four areas" section. Add an area's slides here and its tab switches on. */

export type PillarId = 'diet' | 'sleep' | 'movement' | 'stress';

export interface RichPart {
  text: string;
  bold: boolean;
}

export interface Art {
  src: string;
  width: number;
  height: number;
  /** Shown in the placeholder until the file exists */
  label: string;
}

/** Big number, its caption, then short points that appear one by one */
export interface HeadlineSlide {
  kind: 'headline';
  id: string;
  value: number;
  decimals: number;
  caption: string;
  points: RichPart[][];
  art: Art;
}

/** One title, numbered reasons that replace each other */
export interface WaysSlide {
  kind: 'ways';
  id: string;
  title: string;
  ways: { title: string; body: string; art: Art; circle: boolean }[];
}

/** Dot chart: each dot slides along its line to the value */
export interface FrictionSlide {
  kind: 'friction';
  id: string;
  title: string;
  columns: [string, string];
  rows: { label: string; value: number }[];
  art: { person: Art; flyer: Art };
}

/** Plain table */
export interface GroupsSlide {
  kind: 'groups';
  id: string;
  title: string;
  columns: string[];
  rows: { group: string; cells: string[] }[];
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

const art = (file: string, label: string, width = 600, height = 600): Art => ({
  src: `/images/pillars/${file}`,
  width,
  height,
  label,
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
        art: art('sleep/in-bed.png', 'Man awake in bed'),
      },
      {
        kind: 'ways',
        id: 'sleep-ways',
        title: 'It is lost in two ways.',
        ways: [
          {
            title: 'The phone fills whatever time is left',
            body: 'Nearly half of those who lost sleep (47.2%) got caught up in their phone. It is the single biggest thief of sleep. Over a year, it costs them about 15 nights of good sleep compared with people who did not name it.',
            // Same artwork as in "Why this report now?"
            art: { src: '/images/why-now/8.png', width: 600, height: 500, label: 'Woman on her phone in bed' },
            circle: true,
          },
          {
            title: 'The day runs late',
            body: 'For 69.4%, the evening simply ran over: a longer commute (37.8%), an evening commitment (15.9%) or work that needed attention (15.6%). These are facts of life for most working people, not habits to break.',
            art: art('sleep/clock.png', 'Clock with the day’s commitments'),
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
        art: {
          person: art('sleep/pointing.png', 'Man pointing', 500, 700),
          flyer: art('sleep/pillow.png', 'Pillow with wings', 600, 420),
        },
      },
      {
        kind: 'groups',
        id: 'sleep-gender',
        title: 'Sleep by gender',
        columns: ['Group', 'No. of People', 'Follow-through', 'Every night', 'Weakest or joint weakest'],
        rows: [
          { group: 'Women', cells: ['1,093', '72.7%', '39.7%', '44.6%'] },
          { group: 'Men', cells: ['1,541', '71.5%', '37.0%', '41.8%'] },
        ],
      },
    ],
  },
  { id: 'movement', label: 'Movement', slides: [soon('movement', 'Movement')] },
  { id: 'stress', label: 'Managing Stress', slides: [soon('stress', 'Managing Stress')] },
];
