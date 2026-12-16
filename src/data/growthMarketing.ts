import type { GrowthStage } from '../types/content';

export const GROWTH_MARKETING_COPY = {
  lead: 'Accelerate acquisition, engagement, retention, and lifetime value through continuous experimentation, automation, and customer-centric growth.',
  cxConnection: 'Customer experience drives acquisition efficiency and lifetime value.',
};

export const GROWTH_STAGES: GrowthStage[] = [
  {
    id: 'acquire',
    stage: 'ACQUIRE',
    groups: [
      {
        title: 'Strategy and acquisition',
        services: [
          'Growth Strategy & Go-to-Market Planning',
          'Customer Acquisition Programmes',
          'Audience Segmentation & Personas',
        ],
      },
      {
        title: 'Growth levers',
        services: [
          'Influencer & Partnership Growth',
          'Content-Led Growth Initiatives',
          'Product-Led Growth Strategies',
        ],
      },
    ],
  },
  {
    id: 'convert',
    stage: 'CONVERT',
    groups: [
      {
        title: 'Funnel and conversion',
        services: [
          'Funnel Design & Optimisation',
          'Customer Journey Mapping',
          'Landing Page & CRO Optimisation',
          'Lead Generation & Nurturing',
        ],
      },
    ],
  },
  {
    id: 'engage',
    stage: 'ENGAGE',
    groups: [
      {
        title: 'Engagement and lifecycle',
        services: [
          'CRM Strategy & Management',
          'Email Marketing & Automation',
          'SMS, WhatsApp & Push Messaging',
          'Product Onboarding Campaigns',
        ],
      },
    ],
  },
  {
    id: 'retain',
    stage: 'RETAIN',
    groups: [
      {
        title: 'Retention and loyalty',
        services: [
          'Retention & Win-Back Programmes',
          'Churn Reduction Strategies',
          'Loyalty & Referral Programmes',
          'Community Building',
        ],
      },
    ],
  },
  {
    id: 'learn',
    stage: 'LEARN',
    groups: [
      {
        title: 'Learning and value',
        services: [
          'Growth Experimentation & A/B Testing',
          'Customer Lifetime Value Optimisation',
          'Analytics & Growth Reporting',
        ],
      },
    ],
  },
];
