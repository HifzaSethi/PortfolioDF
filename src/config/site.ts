import iconLight from '../assets/brand/logo-icon-light.svg';
import iconDark from '../assets/brand/logo-icon-dark.svg';
import wordmarkLight from '../assets/brand/logo-wordmark-light.svg';
import wordmarkDark from '../assets/brand/logo-wordmark-dark.svg';
import lockupStandardLight from '../assets/brand/logo-lockup-standard-light.svg';
import lockupStandardDark from '../assets/brand/logo-lockup-standard-dark.svg';
import lockupItalicLight from '../assets/brand/logo-lockup-italic-light.svg';
import lockupItalicDark from '../assets/brand/logo-lockup-italic-dark.svg';
import tridiLight from '../assets/brand/tridi-mark-light.svg';
import tridiDark from '../assets/brand/tridi-mark-dark.svg';
import { BRAND_DOT, FOUNDING_YEAR, POSITIONING_LINE } from './brand';

export const SITE_CONFIG = {
  brandName: 'Digital Field.',
  abbreviation: 'DF.',
  domainDisplay: 'DIGITALFIELD.CO',
  siteUrl: 'https://digitalfield.co',
  ogImage: 'https://digitalfield.co/og-df.jpg',
  brandDot: BRAND_DOT,
  positioningLine: POSITIONING_LINE,
  // Hide internal placeholder badges and shot-brief captions in production builds
  showPlaceholderLabels: !import.meta.env.PROD && import.meta.env.MODE !== 'production',
  baseUrl: 'https://digitalfield.co',
  foundingYear: FOUNDING_YEAR,
  founder: 'Islam Helal',
  showreelVimeoId: '',
  socialProfiles: [] as string[],
  location: {
    city: 'Dubai',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    streetPlaceholder: 'Boulevard Plaza Tower 1, Downtown Dubai',
  },
  offices: [
    {
      city: 'Dubai',
      building: 'Boulevard Plaza Tower 1',
      district: 'Downtown Dubai',
      country: 'United Arab Emirates',
      countryCode: 'AE',
      addressLine: 'Boulevard Plaza Tower 1, Downtown Dubai, UAE',
    },
    {
      city: 'Riyadh',
      building: 'IBDAA Tower',
      district: 'Al Olaya',
      country: 'Saudi Arabia',
      countryCode: 'SA',
      addressLine: 'IBDAA Tower, Al Olaya, Riyadh, Saudi Arabia',
    },
  ],

  contact: {
    email: 'hello@digitalfield.co' as string | null,
    generalEmail: 'hello@digitalfield.co',
    businessEmail: 'business@digitalfield.co',
    phone: null as string | null,
    whatsappNumber: '',
    contactEndpoint: null as string | null,
    requirePrivacyConsent: false,
    privacyWordingPlaceholder: 'Privacy notice wording to be supplied by client.',
  },

  // Official Brand Vector Assets (Identity v1.1)
  assets: {
    logos: {
      wordmarkLight,
      wordmarkDark,
      iconLight,
      iconDark,
      lockupStandardLight,
      lockupStandardDark,
      lockupItalicLight,
      lockupItalicDark,
    },
    tridi: {
      light: tridiLight,
      dark: tridiDark,
    },
    characters: {
      Di: null as string | null,
      Fi: null as string | null,
    },
  },
} as const;

export function getWhatsAppUrl(customMessage?: string): string | null {
  const digits = SITE_CONFIG.contact.whatsappNumber.replace(/\D/g, '');
  if (!digits) return null;
  const params = new URLSearchParams({
    utm_source: 'website',
    utm_medium: 'whatsapp_button',
  });
  if (customMessage) {
    params.set('text', customMessage);
  }
  return `https://wa.me/${digits}?${params.toString()}`;
}
