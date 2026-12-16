import type { CoreValue, FieldMeaning } from '../types/content';

export const CORE_VALUES: CoreValue[] = [
  {
    id: 'see-the-whole-field',
    number: '01',
    title: 'See the Whole Field.',
    summary: 'Context before conclusions.',
    detail:
      'We look beyond individual campaigns to the commercial forces shaping performance across the ecosystem.',
  },
  {
    id: 'business-before-metrics',
    number: '02',
    title: 'Business Before Metrics.',
    summary: 'Objectives lead, channels follow.',
    detail:
      'We define commercial goals first, then build the connected system required to reach them.',
  },
  {
    id: 'ask-why',
    number: '03',
    title: 'Ask Why.',
    summary: 'Challenge assumptions, connect signals.',
    detail:
      'We interrogate every shift to isolate what drove the result, not just what moved on screen.',
  },
  {
    id: 'think-forward',
    number: '04',
    title: 'Think Forward.',
    summary: "Today's insight informs tomorrow's decision.",
    detail: 'We balance immediate commercial impact with sustainable, long-term growth.',
    timeline: [
      { stage: 'NOW', action: 'Optimise campaigns' },
      { stage: 'NEXT', action: 'Refine content and audiences' },
      { stage: 'THEN', action: 'Strengthen the value proposition' },
      { stage: 'FUTURE', action: 'Guide growth and investment' },
    ],
  },
  {
    id: 'connect-the-dots',
    number: '05',
    title: 'Connect the Dots.',
    summary: 'Nothing performs in isolation.',
    detail:
      'Every touchpoint leaves a signal; we connect them into actionable commercial intelligence.',
  },
];

export const FIELD_MEANINGS: FieldMeaning[] = [
  {
    aspect: 'Technical',
    title: 'A discrete unit of data',
    description:
      'In data, a field is one unit — a column, a value. Clicks, bookings, and search terms remain isolated until connected.',
  },
  {
    aspect: 'Vantage Point',
    title: 'Width, not narrowness',
    description:
      'You survey a field from above, taking in every interacting factor rather than isolating a single channel.',
  },
  {
    aspect: 'Physics',
    title: 'An invisible shaping force',
    description:
      'A field shapes everything inside it without being seen directly. The true driver of revenue rarely sits inside one dashboard.',
  },
];

export const THE_DOT_COPY = {
  eyebrow: 'THE DOT',
  headline: "It's not where the name ends; it's where the field begins.",
  body: 'Every click, search, and booking is a point floating in the field, meaningless alone. Pulled back to one fixed point — the business objective — it becomes intelligence. In the DF. mark, the dot sits as the pink block at the foot of the F.',
  closingLine: 'The name is the story, compressed to two words.',
};

export const DF_VALUE_LIST: string[] = [
  'Connect disconnected signals across the field',
  'Align digital spend with business objectives',
  'Improve conversion and revenue efficiency',
  'Build sustainable long-term growth',
];
