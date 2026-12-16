import type { PerformanceSection } from '../types/content';

export const PERFORMANCE_MARKETING_LEAD = {
  lead: 'Objective-led paid media engineered to maximise visibility, leads, bookings, and revenue across every paid digital surface.',
  principle: 'Channels are activation tools, not the strategy itself.',
  closingNote: 'The right mix depends on objectives, audience, and commercial outcomes.',
  disclaimer:
    'Platform and network names listed on this page are descriptive references to media channels DF. manages, without implied official partnership or certification.',
};

export const PERFORMANCE_SECTIONS: PerformanceSection[] = [
  {
    id: 'paid-media-management',
    title: 'Paid Media Management',
    summary:
      'Reach the right audience at every stage of the customer journey across search, social, programmatic, and digital media through continuous optimisation.',
    items: [
      'Objective-Led Media Architecture',
      'Full-Funnel Audience Planning',
      'Dynamic Budget Allocation',
      'Commercial ROAS & Revenue Pacing',
    ],
  },
  {
    id: 'google-ads',
    title: 'Google Ads',
    summary:
      "Capture high-intent audiences across Google's ecosystem to drive qualified traffic, conversions, and Return on Ad Spend (ROAS).",
    items: [
      'Search Ads',
      'Performance Max',
      'Display Ads',
      'YouTube Ads',
      'Shopping Ads',
      'Demand Gen Campaigns',
      'App Campaigns',
      'Local Campaigns',
      'Remarketing Campaigns',
    ],
  },
  {
    id: 'paid-social',
    title: 'Paid Social',
    summary:
      'Advertising built on audience signals rather than assumptions, driving awareness, engagement, leads, and sales.',
    items: [
      'Meta (Facebook & Instagram)',
      'TikTok',
      'Snapchat',
      'X (Formerly Twitter)',
      'LinkedIn',
      'Pinterest',
      'Influencer & Creator Amplification',
    ],
  },
  {
    id: 'hospitality-digital-advertising',
    title: 'Hospitality-Focused Digital Advertising',
    summary:
      'Specialist distribution channels across metasearch, OTAs, and GDS to lift direct bookings, occupancy, and overall property revenue.',
    subBlocks: [
      {
        id: 'metasearch',
        title: 'Metasearch',
        summary:
          'Capture high-intent travellers at the booking decision stage to optimise rate competitiveness and direct booking share.',
        items: [
          'Google Hotel Ads',
          'Tripadvisor Sponsored Placements',
          'Trivago Ads',
          'Kayak Advertising',
          'Skyscanner Advertising',
          'Wego Advertising',
        ],
      },
      {
        id: 'otas',
        title: 'Online Travel Agencies (OTAs)',
        summary:
          'Strengthen rankings, sponsored placements, and promotional performance across leading global booking marketplaces.',
        items: [
          'Booking Holdings Sponsored Listings',
          'Expedia TravelAds',
          'Expedia Co-Op Campaigns',
          'Agoda Sponsored Ads',
          'Hotels.com Advertising',
          'Hotelbeds Marketing Solutions',
          'Ctrip / Trip.com Advertising',
        ],
      },
      {
        id: 'gds',
        title: 'GDS & Travel Trade Distribution',
        summary:
          'Expand visibility across global distribution systems serving travel agents, corporate travel buyers, and TMCs.',
        items: [
          'Amadeus Media Solutions',
          'Sabre Travel Network',
          'Travelport Advertising',
          'GDS Display Advertising',
          'Travel Agent Marketing Programmes',
          'Corporate Travel Network Advertising',
          'Consortia & TMC Marketing Programmes',
        ],
      },
    ],
  },
  {
    id: 'additional-media-channels',
    title: 'Additional Media Channels',
    summary:
      'Programmatic, marketplace, retail media, audio, and connected TV selected and optimised by commercial fit.',
    items: [
      'Microsoft Advertising (Bing)',
      'Amazon Ads',
      'Apple Search Ads',
      'Programmatic Advertising',
      'Native Advertising (Taboola & Outbrain)',
      'CTV & OTT Advertising',
      'Spotify & Podcast Advertising',
      'DOOH Advertising',
      'Affiliate Marketing',
      'Retail Media Networks',
      'Marketplace Advertising',
    ],
  },
  {
    id: 'performance-optimisation',
    title: 'Performance Optimisation',
    summary:
      'Continuous testing, conversion tracking, and optimisation guided by ecosystem context rather than isolated metrics.',
    items: [
      'Audience Research & Targeting',
      'Media Planning & Budget Allocation',
      'Campaign Management',
      'Creative Strategy & Ad Development',
      'Landing Page Optimisation',
      'Conversion Rate Optimisation (CRO)',
      'A/B Testing',
      'Retargeting Strategies',
      'Tracking & Attribution Setup',
      'Performance Reporting & Insights',
      'ROAS, CPA & Revenue Optimisation',
    ],
  },
];
