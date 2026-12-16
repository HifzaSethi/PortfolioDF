import { ARABIC_CONTENT_PROMISE_ENABLED } from '../config/brand';
import type { StudioDiscipline } from '../types/content';

export const STUDIO_COPY = {
  tagline: 'Content in Context.',
  contrastClaim: 'Most studios ask what will look good.',
  contrastReframe: 'DF. Studio asks what the content needs to achieve.',
  lead: 'DF. Studio is our creative and production arm across copywriting, photography, video, design, motion, and AI production. Every brief starts from commercial objectives and Intelligence signals, and every asset is measured on bookings, leads, and revenue.',
  keyMessage: 'Intelligence is how DF. knows what to do. DF. Studio is how it shows up.',
  loopIntro: 'Brief to Result',
  loopSteps: [
    'Business objective + Intelligence signals',
    'Brief',
    'Production',
    'Asset',
    'Measured result',
    'Next brief',
  ],
  loopClosing:
    'Every asset feeds back into the field. DF. Intelligence measures what it moved, shaping the next brief.',
  brandDirectionNote:
    "DF. Studio's own visual direction follows Digital Field., while client work adapts faithfully to each client's brand system.",
  portfolioNotice: '',
};

export const STUDIO_DISCIPLINES: StudioDiscipline[] = [
  {
    id: 'copywriting',
    title: 'Copywriting',
    tagline: ARABIC_CONTENT_PROMISE_ENABLED
      ? 'Words that carry the idea and move the reader to act, written natively in English and Arabic rather than translated.'
      : 'Words that carry the idea and move the reader to act, written natively rather than translated.',
    description:
      'Objective-led messaging across brand systems, search intent, lifecycle automation, and hospitality listings.',
    shotDescription: 'Editorial copywriting direction and brand messaging workshop',
    altText: 'DF. Studio copywriting creative direction',
    image: { src: null, alt: 'DF. Studio copywriting creative direction' },
    aspectRatio: '4/3',
    subServices: [
      'Brand Messaging & Tone of Voice',
      'Taglines, Slogans & Campaign Concepts',
      'Advertising Copy (search, social, display, OOH)',
      'Social Media Captions & Content Calendars',
      'SEO & AI Search Content (with Search Intelligence)',
      'Email, SMS & WhatsApp Copy (with Growth Marketing)',
      'Video Scripts & Storyboards',
      'Hotel & Room Descriptions, OTA Listing Copy',
      ...(ARABIC_CONTENT_PROMISE_ENABLED ? ['Arabic / English Transcreation & Localisation'] : []),
    ],
  },
  {
    id: 'photography',
    title: 'Photography',
    tagline: 'Imagery that sells the experience before the customer arrives.',
    description:
      'Considered visual production across hospitality spaces, culinary craft, talent, architecture, and product lines.',
    shotDescription: 'Hospitality suite and architectural daylight photography',
    altText: 'DF. Studio hospitality and architectural photography',
    image: { src: null, alt: 'DF. Studio hospitality and architectural photography' },
    aspectRatio: '4/3',
    subServices: [
      'Property, Rooms & Suites Photography',
      'Food & Beverage Photography',
      'Lifestyle & Talent Photography',
      'Product & E-commerce Photography',
      'Real Estate & Architectural Photography',
      'Event & Launch Coverage',
      'Corporate & Leadership Portraits',
      'Aerial & Drone Photography',
      'Social Media Photo Libraries',
    ],
  },
  {
    id: 'videography',
    title: 'Videography',
    tagline: "Films and short-form video built for the channel they'll run on.",
    description:
      'Structured production from hero destination films down to performance-tested short-form cut-downs.',
    shotDescription: 'Film production crew capturing modern hospitality and destination storytelling',
    altText: 'DF. Studio film and short-form videography production',
    image: { src: null, alt: 'DF. Studio film and short-form videography production' },
    aspectRatio: '16/9',
    subServices: [
      'Brand & Campaign Films',
      'Property & Destination Films',
      'Short-Form Social Video (Reels, TikTok, Shorts, Snapchat)',
      'Ad Cut-Downs & Variations (6s, 15s, 30s)',
      'Aerial & Drone Videography',
      'Virtual Tours & Walkthroughs',
    ],
  },
  {
    id: 'graphic-design',
    title: 'Graphic Design',
    tagline: 'Design that works the same way across every touchpoint, from feed to brochure.',
    description:
      'Cohesive campaign creative, landing visuals, lifecycle templates, and print collateral built for conversion clarity.',
    shotDescription: 'Cohesive digital campaign design and print collateral layout system',
    altText: 'DF. Studio graphic design system showcase',
    image: { src: null, alt: 'DF. Studio graphic design system showcase' },
    aspectRatio: '4/3',
    subServices: [
      'Campaign & Advertising Creative',
      'Social Media Design & Templates',
      'Website & Landing Page Visuals',
      'Email & CRM Design',
      'Print & Collateral (brochures, menus, signage)',
      'Infographics & Data Visualisation',
      'Seasonal Campaign Kits',
    ],
  },
  {
    id: 'motion-graphics',
    title: 'Motion Graphics',
    tagline: 'Movement that stops the scroll and explains the idea quickly.',
    description:
      'Kinetic typography, animated data stories, CGI sequences, and digital signage designed for fast comprehension.',
    shotDescription: 'Kinetic typography and sleek data visualisation motion frame',
    altText: 'DF. Studio motion graphics and kinetic typography',
    image: { src: null, alt: 'DF. Studio motion graphics and kinetic typography' },
    aspectRatio: '16/9',
    subServices: [
      'Animated Ads & Social Motion',
      'Animated Infographics & Data Stories',
      'Typography & Kinetic Text Animation',
      'Video Titles, Lower Thirds & Templates',
      '3D Animation & CGI',
      'Digital Signage & In-Room TV Loops',
    ],
  },
  {
    id: 'ai-content',
    title: 'AI Content',
    tagline: 'Faster, wider, and more testable content, produced within clear brand and rights guardrails.',
    description:
      'Governed visual and multilingual production integrated directly with Search Intelligence and performance testing.',
    shotDescription: 'Governed visual staging and seasonal creative variation workflow',
    altText: 'DF. Studio governed creative workflow',
    image: { src: null, alt: 'DF. Studio governed creative workflow' },
    aspectRatio: '4/3',
    subServices: [
      'AI Visual Concepts & Mood Boards',
      'Image Generation & Scene Variations',
      'Product & Seasonal Re-skins',
      'Video & Avatar Content',
      ...(ARABIC_CONTENT_PROMISE_ENABLED
        ? ['Multilingual Versioning & Dubbing (EN / AR and beyond)']
        : ['Multilingual Versioning & Adaptation']),
      'AI-Ready Content for AI Search (with Search Intelligence)',
      '3D Renders & Virtual Staging',
      'AI Content Governance (rights, disclosure, brand safety)',
    ],
    disclosureNote: 'Synthetically generated visuals are labelled where disclosure is required.',
  },
];
