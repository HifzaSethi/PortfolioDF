export type DfImageKey =
  | 'hero-interlocking-rings'
  | 'intelligence-wave-sphere'
  | 'performance-hotel-lobby'
  | 'search-geodesic-sphere'
  | 'growth-spiral-rings'
  | 'transformation-glass-cubes'
  | 'hospitality-tower-pool'
  | 'studio-fine-dining'
  | 'studio-chrome-product-ai'
  | 'cta-network-graph';

export interface DfImageMeta {
  base: string;
  width: number;
  height: number;
  widths: readonly [number, number];
  focalDesktop: string;
  focalMobile: string;
  alt: string;
  aiGenerated?: boolean;
}

export const DF_IMAGES: Record<DfImageKey, DfImageMeta> = {
  'hero-interlocking-rings': {
    base: '/images/home-hero-chrome-rings',
    width: 1024,
    height: 1024,
    widths: [640, 1024],
    focalDesktop: '50% 50%',
    focalMobile: '50% 45%',
    alt: 'Sculptural interlocking brushed chrome rings suspended against deep obsidian',
  },
  'intelligence-wave-sphere': {
    base: '/images/intelligence-data-sphere',
    width: 1024,
    height: 1024,
    widths: [640, 1024],
    focalDesktop: '50% 50%',
    focalMobile: '50% 50%',
    alt: 'Acoustic metallic wave sphere representing unified marketing intelligence',
  },
  'performance-hotel-lobby': {
    base: '/images/hospitality-lobby-marble',
    width: 1024,
    height: 1024,
    widths: [640, 1024],
    focalDesktop: '50% 50%',
    focalMobile: '50% 50%',
    alt: 'Architectural black marble luxury hotel lobby with brushed steel columns',
  },
  'search-geodesic-sphere': {
    base: '/images/search-intelligence-orb',
    width: 896,
    height: 1200,
    widths: [640, 896],
    focalDesktop: '50% 50%',
    focalMobile: '50% 50%',
    alt: 'Illuminated geodesic metallic lattice sphere emerging from dark space',
  },
  'growth-spiral-rings': {
    base: '/images/cta-chrome-coil',
    width: 1024,
    height: 1024,
    widths: [640, 1024],
    focalDesktop: '50% 50%',
    focalMobile: '50% 50%',
    alt: 'Precision chrome concentric spiral rings lit in high-contrast studio shadow',
  },
  'transformation-glass-cubes': {
    base: '/images/digital-transformation-glass-cubes',
    width: 896,
    height: 1200,
    widths: [640, 896],
    focalDesktop: '50% 50%',
    focalMobile: '50% 50%',
    alt: 'Interlocking smoked glass architectural cubes catching platinum edge light',
  },
  'hospitality-tower-pool': {
    base: '/images/hospitality-hotel-dusk',
    width: 1024,
    height: 1024,
    widths: [640, 1024],
    focalDesktop: '50% 45%',
    focalMobile: '45% 45%',
    alt: 'Curved architectural glass hotel tower overlooking an infinity pool at dusk',
  },
  'studio-fine-dining': {
    base: '/images/performance-dining-campaign',
    width: 1024,
    height: 1024,
    widths: [640, 1024],
    focalDesktop: '50% 50%',
    focalMobile: '50% 50%',
    alt: 'Editorial fine dining campaign photography in low-key architectural light',
  },
  'studio-chrome-product-ai': {
    base: '/images/studio-perfume-foil',
    width: 896,
    height: 1200,
    widths: [640, 896],
    focalDesktop: '50% 50%',
    focalMobile: '50% 50%',
    alt: 'Sculptural chrome and metallic foil fragrance vessel in chiaroscuro lighting',
    aiGenerated: true,
  },
  'cta-network-graph': {
    base: '/images/growth-marketing-network',
    width: 1200,
    height: 896,
    widths: [640, 1200],
    focalDesktop: '25% 50%',
    focalMobile: '15% 50%',
    alt: 'Interconnected metallic network nodes and silver vectors across deep black space',
  },
};
