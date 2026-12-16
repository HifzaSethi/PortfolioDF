import type { IndustryItem } from '../types/content';

export const INDUSTRIES_COPY = {
  eyebrow: 'INDUSTRIES',
  headline: 'Nine sectors. One connected perspective.',
  lead: 'Each sector has distinct demand cycles, buying journeys, and commercial pressures. DF. aligns objective, data, intelligence, and action across every ecosystem.',
  philosophyNote: 'Business outcomes always take priority over vanity metrics.',
  caseStudiesPlaceholderTitle: '',
  caseStudiesPlaceholderBody: '',
};

export const INDUSTRIES: IndustryItem[] = [
  {
    id: 'hospitality',
    name: 'Hospitality: Hotels & Resorts',
    approachNote:
      'Connects demand signals, direct booking funnels, OTA and metasearch distribution, guest reviews, and revenue strategy.',
    path: '/hospitality',
    isDedicatedPage: true,
    shotDescription: 'Modern hotel lobby with natural light and considered composition.',
    gradientVariant: 0,
    image: { src: null, alt: 'Hospitality: Hotels and Resorts' },
  },
  {
    id: 'travel-tourism',
    name: 'Travel & Tourism',
    approachNote:
      'Aligns destination search demand, seasonal booking windows, AI discovery, and multi-market acquisition around traveller bookings.',
    path: '/contact?industry=Travel+%26+Tourism',
    shotDescription: 'Sunlit airport departure concourse with unhurried travellers.',
    gradientVariant: 1,
    image: { src: null, alt: 'Travel and Tourism' },
  },
  {
    id: 'food-beverage',
    name: 'Food & Beverage',
    approachNote:
      'Links local search visibility, visual storytelling, delivery marketplace presence, and guest retention to drive repeat visits.',
    path: '/contact?industry=Food+%26+Beverage',
    shotDescription: 'Contemporary dining room counter with warm timber textures.',
    gradientVariant: 2,
    image: { src: null, alt: 'Food and Beverage' },
  },
  {
    id: 'lifestyle-luxury',
    name: 'Lifestyle & Luxury Brands',
    approachNote:
      'Protects brand perception across AI summaries, editorial creative, and high-intent search while driving commercial value.',
    path: '/contact?industry=Lifestyle+%26+Luxury+Brands',
    shotDescription: 'Minimalist flagship boutique interior in soft diffused daylight.',
    gradientVariant: 3,
    image: { src: null, alt: 'Lifestyle and Luxury Brands' },
  },
  {
    id: 'real-estate',
    name: 'Real Estate',
    approachNote:
      'Connects high-intent search demand, qualified lead nurturing, CRM intelligence, and architectural content to shorten sales cycles.',
    path: '/contact?industry=Real+Estate',
    shotDescription: 'Residential development courtyard at golden hour.',
    gradientVariant: 4,
    image: { src: null, alt: 'Real Estate' },
  },
  {
    id: 'retail-ecommerce',
    name: 'Retail & E-commerce',
    approachNote:
      'Unifies marketplace feeds, paid acquisition, agent-ready product data, conversion UX, and lifecycle CRM to grow margin and LTV.',
    path: '/contact?industry=Retail+%26+E-commerce',
    shotDescription: 'Omnichannel merchandising studio and tactile packaging materials.',
    gradientVariant: 5,
    image: { src: null, alt: 'Retail and E-commerce' },
  },
  {
    id: 'healthcare',
    name: 'Healthcare',
    approachNote:
      'Builds accurate entity presence, answer-first discovery, and trusted patient booking journeys guided by strict governance.',
    path: '/contact?industry=Healthcare',
    shotDescription: 'Modern specialist clinic reception with indirect daylight.',
    gradientVariant: 6,
    image: { src: null, alt: 'Healthcare' },
  },
  {
    id: 'financial-services',
    name: 'Financial Services',
    approachNote:
      'Connects high-consideration search intent, compliant content architecture, digital onboarding, and attribution intelligence.',
    path: '/contact?industry=Financial+Services',
    shotDescription: 'Private advisory meeting room overlooking the skyline.',
    gradientVariant: 7,
    image: { src: null, alt: 'Financial Services' },
  },
  {
    id: 'government-public',
    name: 'Government & Public Sector',
    approachNote:
      'Unifies public discoverability across search and AI surfaces with modernised digital experiences and connected service ecosystems.',
    path: '/contact?industry=Government+%26+Public+Sector',
    shotDescription: 'Civic cultural pavilion and public plaza in clear daylight.',
    gradientVariant: 8,
    image: { src: null, alt: 'Government and Public Sector' },
  },
];
