import type { PracticeSummary } from '../types/content';

export const PRACTICES: PracticeSummary[] = [
  {
    id: 'intelligence',
    slug: 'intelligence',
    path: '/services/intelligence',
    name: 'Intelligence',
    roleLabel: 'The Core',
    tagline: 'Data becomes intelligence only when it drives action.',
    summary:
      'The core of DF. Connects signals across media, search, brand, technology, and revenue into one commercial decision system.',
    keyServices: [
      'Business Intelligence & Dashboards',
      'Cross-Channel Performance Intelligence',
      'Unified Reporting & Attribution',
      'Customer & Revenue Intelligence',
    ],
    isCore: true,
    ar: undefined,
  },
  {
    id: 'performance-marketing',
    slug: 'performance-marketing',
    path: '/services/performance-marketing',
    name: 'Performance Marketing',
    roleLabel: 'How DF. Acts · Paid Activation',
    tagline: 'Channels are activation tools, not the strategy itself.',
    summary:
      'Objective-led paid media across search, social, programmatic, and hospitality distribution to maximise leads, bookings, and revenue.',
    keyServices: [
      'Paid Media Management',
      'Google Ads & Paid Social',
      'Hospitality Metasearch, OTAs & GDS',
      'Conversion & ROAS Optimisation',
    ],
  },
  {
    id: 'search-intelligence',
    slug: 'search-intelligence',
    path: '/services/search-intelligence',
    name: 'Search Intelligence',
    roleLabel: 'How DF. Acts · Discoverability',
    tagline: 'From ranking to recommendation to reservation.',
    summary:
      'Be found in search, cited by AI assistants, and bookable by AI agents through SEO, AEO, AIO, GEO, GAIO, and AXO.',
    keyServices: [
      'SEO & AEO Answer Optimisation',
      'AIO & GEO AI Citations',
      'GAIO Brand Perception',
      'AXO Agent Readiness',
    ],
  },
  {
    id: 'growth-marketing',
    slug: 'growth-marketing',
    path: '/services/growth-marketing',
    name: 'Growth Marketing',
    roleLabel: 'How DF. Acts · Lifecycle & LTV',
    tagline: 'Continuous experimentation across the customer journey.',
    summary:
      'Accelerate acquisition, funnel conversion, lifecycle engagement, retention, and lifetime value through structured experimentation.',
    keyServices: [
      'Go-to-Market & Acquisition Programmes',
      'Funnel Design & CRO',
      'CRM, Email, SMS & WhatsApp Lifecycle',
      'Retention, Loyalty & Experimentation',
    ],
  },
  {
    id: 'digital-transformation',
    slug: 'digital-transformation',
    path: '/services/digital-transformation',
    name: 'Digital Transformation',
    roleLabel: 'How DF. Acts · Connected Systems',
    tagline: 'Technology that connects the field.',
    summary:
      'Modernise operations, customer journeys, and MarTech infrastructure so every platform, data source, and department pulls toward one objective.',
    keyServices: [
      'Digital Strategy & Roadmaps',
      'CX, Web & E-Commerce Modernisation',
      'CRM, CDP & MarTech Integration',
      'AI Adoption & Workflow Automation',
    ],
  },
];

export const STUDIO_PRACTICE_SUMMARY: PracticeSummary = {
  id: 'studio',
  slug: 'studio',
  path: '/studio',
  name: 'DF. Studio',
  roleLabel: 'How DF. Shows Up · Creative & Production',
  tagline: 'Content in Context.',
  summary:
    'The creative and production arm of DF. Briefed from business objectives and intelligence signals, and judged on bookings, leads, and revenue.',
  keyServices: [
    'Copywriting & Brand Messaging',
    'Photography & Videography',
    'Graphic Design & Motion Graphics',
    'Governed AI Content Production',
  ],
  isCreativeArm: true,
};
