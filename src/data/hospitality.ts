import type { HospitalityDimension, HospitalityTouchpoint } from '../types/content';

export const HOSPITALITY_COPY = {
  tagline: 'Built for hospitality performance.',
  lead: 'Hospitality performance depends on more than media spend: pricing, demand, distribution, search visibility, guest sentiment, and seasonality all interact. Hospitality is not another vertical for DF. — it is one of our core areas of expertise.',
  whoWeServe: [
    'Hotels',
    'Resorts',
    'Serviced apartments',
    'Hospitality groups',
    'Destinations',
    'Travel brands',
  ],
  ecosystemMessage:
    'Every channel generates commercial signal. DF. connects them into one decision framework.',
  dimensionsCaption:
    'Bookings are rarely driven by a single channel. They reflect the entire hospitality ecosystem.',
  whyChooseLead: 'DF. pairs digital performance mastery with commercial hospitality acumen.',
  whyChooseClosing:
    'Moving beyond channel management so hospitality brands make sharper commercial decisions.',
  equationParts: [
    'Demand',
    'Visibility',
    'Distribution',
    'Guest Experience',
    'Commercial Strategy',
  ],
  equationResult: 'Revenue Growth',
};

export const HOSPITALITY_DIMENSIONS: HospitalityDimension[] = [
  {
    id: 'demand',
    title: 'DEMAND',
    summary: 'Reading traveller intent and market shifts before setting media bids.',
    metrics: [
      'Destination search demand',
      'Market trends',
      'Traveller intent',
      'Source market behaviour',
      'Competitor activity',
    ],
  },
  {
    id: 'distribution',
    title: 'DISTRIBUTION',
    summary: 'Balancing direct booking share against third-party reach and cost of sale.',
    metrics: [
      'Direct bookings',
      'OTA contribution',
      'Metasearch performance',
      'GDS effectiveness',
      'Channel profitability',
    ],
  },
  {
    id: 'commercial',
    title: 'COMMERCIAL',
    summary: 'Measuring every digital lever against core property commercial KPIs.',
    metrics: [
      'Occupancy',
      'ADR',
      'RevPAR',
      'Revenue contribution',
      'Acquisition costs',
      'Profitability',
    ],
  },
  {
    id: 'experience',
    title: 'CUSTOMER EXPERIENCE',
    summary: 'Turning pre-stay impression, booking ease, and guest reviews into repeat demand.',
    metrics: [
      'Guest reviews',
      'Reputation signals',
      'Website usability',
      'Booking experience',
      'Loyalty and retention',
    ],
  },
];

export const HOSPITALITY_TOUCHPOINTS: HospitalityTouchpoint[] = [
  {
    id: 'brand-website',
    name: 'Brand Website (brand.com)',
    dimension: 'commercial',
    contribution: 'Primary direct booking conversion hub, UX & UI performance, and ADR capture.',
  },
  {
    id: 'booking-engine',
    name: 'Booking Engine',
    dimension: 'distribution',
    contribution: 'Booking funnel efficiency, rate parity display, and AI booking agent readiness.',
  },
  {
    id: 'crm-loyalty',
    name: 'CRM & Loyalty Platforms',
    dimension: 'experience',
    contribution: 'Guest segmentation, repeat stays, retention programmes, and lifetime value growth.',
  },
  {
    id: 'google-hotel-ads',
    name: 'Google Hotel Ads',
    dimension: 'distribution',
    contribution: 'High-intent rate comparison and direct booking share on Google surfaces.',
  },
  {
    id: 'otas',
    name: 'Online Travel Agencies (OTAs)',
    dimension: 'distribution',
    contribution: 'OTA visibility, ranking strength, market share, and billboard demand capture.',
  },
  {
    id: 'gds',
    name: 'Global Distribution Systems (GDS)',
    dimension: 'distribution',
    contribution: 'Travel agent, corporate travel buyer, and TMC distribution reach.',
  },
  {
    id: 'metasearch',
    name: 'Metasearch Platforms',
    dimension: 'distribution',
    contribution: 'Competitive rate visibility at the booking stage while lowering distribution costs.',
  },
  {
    id: 'search-engines',
    name: 'Search Engines',
    dimension: 'demand',
    contribution: 'Destination search demand, organic visibility, and traveller intent capture.',
  },
  {
    id: 'ai-assistants-agents',
    name: 'AI Assistants & Booking Agents',
    dimension: 'demand',
    contribution: 'AI recommendations (GEO), accurate property facts (GAIO), and agent-ready booking (AXO).',
  },
  {
    id: 'social-media',
    name: 'Social Media',
    dimension: 'demand',
    contribution: 'Source market inspiration, audience signals, and demand generation.',
  },
  {
    id: 'content-visual-assets',
    name: 'Content & Visual Assets',
    dimension: 'experience',
    contribution: 'Property, room, and F&B imagery plus listing copy shaping pre-arrival conversion.',
  },
  {
    id: 'email-marketing',
    name: 'Email Marketing',
    dimension: 'experience',
    contribution: 'Pre-arrival upgrades, seasonal offers, and post-stay retention sequences.',
  },
  {
    id: 'reputation-reviews',
    name: 'Reputation & Reviews',
    dimension: 'experience',
    contribution: 'Guest sentiment signals influencing OTA conversion, AI perception, and brand strength.',
  },
  {
    id: 'revenue-management',
    name: 'Revenue Management Systems',
    dimension: 'commercial',
    contribution: 'Pricing competitiveness, occupancy targets, ADR, RevPAR, and channel profitability.',
  },
];

export const HOSPITALITY_OUTCOMES: string[] = [
  'Increase Direct Bookings',
  'Reduce Distribution Costs',
  'Improve Occupancy',
  'Increase ADR & RevPAR',
  'Improve OTA Visibility',
  'Grow Market Share',
  'Strengthen Brand Visibility',
  'Increase Guest Acquisition',
  'Improve Marketing Efficiency',
  'Maximise Revenue Contribution',
  'Be Found and Booked Through AI',
];
