import type { IntelligenceServiceItem, IntelligenceStage } from '../types/content';

export const INTELLIGENCE_STAGES: IntelligenceStage[] = [
  {
    id: 'data',
    label: 'DATA',
    question: 'What happened?',
    explanation:
      'Unifying signals across analytics, CRM, media, search intelligence, business activity, and revenue into one baseline.',
  },
  {
    id: 'context',
    label: 'CONTEXT',
    question: 'What influenced it?',
    explanation:
      'Assessing pricing shifts, seasonality, PR, search demand, content changes, guest sentiment, and offline market forces.',
  },
  {
    id: 'intelligence',
    label: 'INTELLIGENCE',
    question: 'Why did it happen?',
    explanation:
      'Connecting disparate metrics across departments and touchpoints to isolate the real commercial drivers behind each movement.',
  },
  {
    id: 'action',
    label: 'ACTION',
    question: 'What should happen next?',
    explanation:
      'Translating insight into prioritised media, search, creative, technology, and commercial decisions.',
  },
];

export const REPORTING_VS_INTELLIGENCE = {
  lead: 'Reporting shows what moved. Intelligence explains why.',
  metricsNote:
    'Metrics like clicks, impressions, CPC, CTR, and conversions show past activity. They rarely explain commercial cause.',
  reporting: {
    title: 'Reporting',
    subtitle: 'Describes past activity',
    points: [
      'Tells you what happened',
      'Shows which campaign generated clicks',
      'Ranks channels in isolation',
      'Tracks where budget went',
    ],
  },
  intelligence: {
    title: 'Intelligence',
    subtitle: 'Guides commercial decisions',
    points: [
      'Explains why performance changed',
      'Isolates external and brand drivers',
      'Surfaces commercial opportunities',
      'Defines what action follows next',
    ],
  },
};

export const MODEL_COMPARISON = {
  traditional: {
    label: 'Conventional Campaign Model',
    steps: ['Campaign', 'Metrics', 'Report'],
  },
  dfModel: {
    label: 'DF. Intelligence Model',
    steps: [
      'Business Objective',
      'Digital Ecosystem',
      'Data',
      'Context',
      'Intelligence',
      'Action',
      'Commercial Growth',
    ],
  },
};

export const DASHBOARD_CONTEXT_DATA = {
  title: 'Never Stop at the Dashboard',
  illustrativeLabel: 'Illustrative example',
  metricLabel: 'CTR',
  metricDelta: '↑ 12%',
  caption: 'Accurate. But incomplete.',
  supportingText:
    'A campaign rises, yet was it targeting, stronger creative, rising demand, pricing, PR coverage, or seasonality? Without context, optimisation is guesswork.',
  questions: [
    'What changed around the campaign?',
    'Was there PR coverage?',
    'Did search demand shift?',
    'Did the content mix change?',
    'Was seasonality a factor?',
    'Did pricing change?',
    'Were offline activities active?',
  ],
};

export const INTELLIGENCE_SERVICES: IntelligenceServiceItem[] = [
  {
    id: 'bi-dashboards',
    title: 'Business Intelligence & Dashboards',
    outcome: 'Executive views linking commercial, media, and operational performance.',
  },
  {
    id: 'data-strategy-governance',
    title: 'Data Strategy & Governance',
    outcome: 'Clean taxonomy, tracking standards, and clear measurement ownership.',
  },
  {
    id: 'cross-channel-intelligence',
    title: 'Cross-Channel Intelligence',
    outcome: 'See how search, paid media, pricing, and brand perception interact.',
  },
  {
    id: 'unified-reporting-attribution',
    title: 'Unified Reporting & Attribution',
    outcome: 'Connected contribution reporting anchored to commercial revenue.',
  },
  {
    id: 'predictive-trend-analysis',
    title: 'Predictive & Trend Analysis',
    outcome: 'Spot demand, booking-window, and consumer behaviour shifts early.',
  },
  {
    id: 'competitive-market-intelligence',
    title: 'Competitive & Market Intelligence',
    outcome: 'Track share of voice and positioning across search and AI surfaces.',
  },
  {
    id: 'customer-revenue-intelligence',
    title: 'Customer & Revenue Intelligence',
    outcome: 'Tie acquisition cohorts, retention, and LTV directly to spend.',
  },
  {
    id: 'ai-powered-insights',
    title: 'AI Insights & Automation',
    outcome: 'Surface anomalies and signal correlations without manual reconciliation.',
  },
  {
    id: 'recurring-intelligence-reviews',
    title: 'Recurring Intelligence Reviews',
    outcome: 'Executive reviews focused on what changed, why, and what follows next.',
  },
];

export const DATA_SOURCES_SINGLE_TRUTH = [
  'Analytics Platforms',
  'CRM Data',
  'Media Data',
  'Search Intelligence',
  'Business Data',
  'Revenue Data',
];
