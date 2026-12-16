import type { SearchDiscipline } from '../types/content';

export const SEARCH_PLAIN_OUTCOMES = [
  {
    id: 'found',
    title: 'Be found in search',
    disciplines: 'SEO · AEO',
    description:
      'Capture high-intent demand across organic rankings, local map packs, featured answers, and voice assistants.',
  },
  {
    id: 'cited',
    title: 'Be cited by AI',
    disciplines: 'AIO · GEO · GAIO',
    description:
      'Ensure Google AI Overviews and AI assistants recommend and describe your brand accurately.',
  },
  {
    id: 'bookable',
    title: 'Be bookable by AI agents',
    disciplines: 'AXO',
    description:
      'Structure feeds, rates, and checkout flows so autonomous AI agents can compare and transact.',
  },
] as const;

export const SEARCH_INTELLIGENCE_COPY = {
  lead: 'Be found in search, cited by AI assistants, and bookable by AI agents through SEO, AEO, AIO, GEO, GAIO, and AXO.',
  context:
    'Customers search with highest intent on search engines, inside AI assistants, and through AI agents acting on their behalf.',
  impact: 'Visibility wherever customers decide directly drives commercial revenue.',
  closingLine: 'From ranking to recommendation to reservation: visibility wherever the decision is made.',
  note: 'AI platforms and assistant names (Google, ChatGPT, Gemini, Claude, Perplexity, Copilot, Siri, Alexa, Google Assistant) are referenced descriptively as discovery surfaces, without implied partnership.',
};

export const SEARCH_MEASUREMENT_VOCABULARY: string[] = [
  'Search Demand Trends',
  'Brand Search Volume',
  'SEO Performance',
  'Answer & Featured Snippet Visibility (AEO)',
  'Google AI Overviews Presence (AIO)',
  'AI Platform Citations & Recommendations (GEO)',
  'AI Brand Accuracy & Sentiment (GAIO)',
  'AI Agent Readiness (AXO)',
  'Competitor Share of Voice',
];

export const SEARCH_DISCIPLINES: SearchDiscipline[] = [
  {
    id: 'seo',
    acronym: 'SEO',
    fullName: 'Search Engine Optimisation',
    tagline: 'Rank where customers search.',
    explanation:
      'Strengthen organic visibility, qualified traffic, and search rankings through technical, content, and authority optimisation.',
    whereItShowsUp: 'Organic search results, map packs, and Google Business Profiles.',
    deliverables: [
      'Technical SEO Audits & Optimisation',
      'Keyword & Search Demand Research',
      'Search Intent Analysis',
      'On-Page SEO Optimisation',
      'Content Strategy & Gap Analysis',
      'Local SEO & Google Business Profile Optimisation',
      'Schema & Structured Data Implementation',
      'Competitor Search Analysis',
      'Link Building & Digital PR',
      'Organic Performance Monitoring',
      'SEO Reporting & Insights',
    ],
  },
  {
    id: 'aeo',
    acronym: 'AEO',
    fullName: 'Answer Engine Optimisation',
    tagline: 'Be the answer, not just a result.',
    explanation:
      'Structure content so search engines and voice assistants deliver your answer directly.',
    whereItShowsUp:
      'Featured Snippets, People Also Ask panels, and voice assistants (Siri, Alexa, Google Assistant).',
    deliverables: [
      'Featured Snippet Optimisation',
      'People Also Ask Targeting',
      'Conversational Query Research',
      'FAQ & Knowledge Content Creation',
      'Voice Search Optimisation',
      'Answer-First Content Structuring',
      'Zero-Click Visibility Measurement',
    ],
  },
  {
    id: 'aio',
    acronym: 'AIO',
    fullName: 'AI Overviews Optimisation',
    tagline: "Be in Google's AI summary.",
    explanation:
      'Optimise for Google AI Overviews and AI Mode, where Google summarises the answer before any link is clicked.',
    whereItShowsUp: 'Google AI Overviews and Google AI Mode summaries above organic links.',
    deliverables: [
      'AI Overviews Visibility Tracking',
      'AI Mode Presence Analysis',
      'Citation Eligibility Optimisation',
      'Topical Authority & Depth',
      'Structured Data for AI Summaries',
      'AI Overview Traffic Impact Measurement',
    ],
  },
  {
    id: 'geo',
    acronym: 'GEO',
    fullName: 'Generative Engine Optimisation',
    tagline: 'Be cited and recommended by AI.',
    explanation:
      'Increase brand visibility across ChatGPT, Gemini, Claude, Perplexity, and Copilot when buyers ask for recommendations.',
    whereItShowsUp:
      'Conversational recommendations and cited answers in ChatGPT, Gemini, Claude, Perplexity, and Copilot.',
    deliverables: [
      'AI Search Visibility Strategy',
      'AI Prompt & Recommendation Research',
      'AI Citation & Mention Monitoring',
      'Competitor Benchmarking in AI Answers',
      'AI-Ready Content Development',
      'Third-Party Source & Publisher Strategy',
      'Reputation & Review Optimisation',
      'AI Share of Voice Measurement',
    ],
  },
  {
    id: 'gaio',
    acronym: 'GAIO',
    fullName: 'Generative AI Optimisation',
    tagline: 'Shape what AI knows about you.',
    explanation:
      'Ensure AI models describe the brand accurately, completely, and favourably across facts, offers, and reputation.',
    whereItShowsUp:
      'Model brand summaries, entity knowledge graphs, Arabic and English AI narratives, and cited fact bases.',
    deliverables: [
      'AI Brand Perception Audits',
      'Entity & Knowledge Graph Presence',
      'Brand Fact Accuracy (Wikipedia, Wikidata, listings)',
      'Authoritative First-Party Sources',
      'AI Sentiment & Narrative Monitoring',
      'Misinformation & Hallucination Correction',
      'Arabic & English AI Brand Presence',
    ],
  },
  {
    id: 'axo',
    acronym: 'AXO',
    fullName: 'Agent Experience Optimisation',
    tagline: 'Be bookable by AI agents.',
    explanation:
      'Prepare the site, booking engine, and data feeds so AI agents can find, compare, and transact on a customer’s behalf.',
    whereItShowsUp:
      'Autonomous AI booking and commerce agents reading structured feeds, llms.txt, rates, availability, and checkout flows.',
    deliverables: [
      'Agent-Readable Site Architecture',
      'Structured Product, Room, Rate & Availability Data',
      'Booking & Checkout Agent Readiness',
      'llms.txt & AI Crawler Management',
      'API & Feed Readiness for AI Platforms',
      'Agentic Commerce Testing',
      'AI Agent Traffic & Conversion Measurement',
    ],
    relatedLink: {
      label: 'See Hospitality AI Booking Readiness',
      path: '/hospitality',
    },
  },
];
