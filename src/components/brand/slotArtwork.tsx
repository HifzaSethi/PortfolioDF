import { useId, type ReactNode } from 'react';
import type { DfTheme } from '../../hooks/useTheme';

function useSafeSvgId(prefix: string): string {
  const raw = useId();
  return `${prefix}-${raw.replace(/:/g, '')}`;
}

function SubtleNoise({ id }: { id: string }) {
  return (
    <>
      <defs>
        <filter id={id}>
          <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" stitchTiles="stitch" />
        </filter>
      </defs>
      <rect width="100%" height="100%" filter={`url(#${id})`} opacity="0.045" />
    </>
  );
}

/**
 * Bespoke abstract SVG geometric compositions for each of the 9 commercial sectors
 * using strictly approved Digital Field colors (#B34FFF, #E23389, #0057FF, #F4F1EA, #010102).
 */
export function IndustryArtwork({
  industryId,
  theme = 'night',
}: {
  industryId: string;
  theme?: DfTheme;
}) {
  const noiseId = useSafeSvgId('df-ind-noise');
  const strokePrimary = theme === 'day' ? '#F4F1EA' : '#F4F1EA';

  switch (industryId) {
    case 'hospitality':
      // Architectural welcome colonnade + slanted warm atrium planes
      return (
        <svg viewBox="0 0 640 800" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
          <g stroke={strokePrimary} strokeOpacity="0.16" fill="none" strokeWidth="1.2">
            <line x1="120" y1="80" x2="120" y2="720" />
            <line x1="250" y1="80" x2="250" y2="720" />
            <line x1="390" y1="80" x2="390" y2="720" />
            <line x1="520" y1="80" x2="520" y2="720" />
            <path d="M 120 420 Q 320 220 520 420" stroke="#B34FFF" strokeOpacity="0.5" strokeWidth="1.8" />
            <path d="M 185 455 Q 320 315 455 455" stroke="#E23389" strokeOpacity="0.45" strokeWidth="1.5" />
          </g>
          <g transform="skewX(-12)">
            <rect x="210" y="170" width="290" height="220" fill="#B34FFF" fillOpacity="0.18" stroke="#B34FFF" strokeOpacity="0.48" strokeWidth="1.5" />
            <rect x="330" y="250" width="220" height="190" fill="#E23389" fillOpacity="0.2" stroke="#E23389" strokeOpacity="0.52" strokeWidth="1.2" />
            <rect x="460" y="340" width="24" height="24" fill="#E23389" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );

    case 'travel-tourism':
      // Trajectory meridians + horizon route curves
      return (
        <svg viewBox="0 0 640 800" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
          <g fill="none">
            <ellipse cx="320" cy="400" rx="235" ry="125" transform="rotate(-14 320 400)" stroke="#0057FF" strokeOpacity="0.52" strokeWidth="1.6" />
            <ellipse cx="320" cy="400" rx="185" ry="260" transform="rotate(18 320 400)" stroke={strokePrimary} strokeOpacity="0.18" strokeWidth="1.2" strokeDasharray="4 6" />
            <path d="M 60 540 C 190 410, 410 340, 580 190" stroke="#B34FFF" strokeOpacity="0.65" strokeWidth="2.2" />
            <path d="M 60 585 C 220 470, 390 420, 580 265" stroke="#0057FF" strokeOpacity="0.48" strokeWidth="1.4" />
          </g>
          <g transform="skewX(-12)">
            <rect x="420" y="220" width="18" height="18" fill="#0057FF" />
            <rect x="520" y="175" width="22" height="22" fill="#B34FFF" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );

    case 'food-beverage':
      // Tactile concentric vessels + kinetic culinary table diagonals
      return (
        <svg viewBox="0 0 640 800" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
          <g fill="none">
            <circle cx="320" cy="360" r="190" stroke="#E23389" strokeOpacity="0.42" strokeWidth="1.6" />
            <circle cx="320" cy="360" r="130" stroke={strokePrimary} strokeOpacity="0.22" strokeWidth="1.2" />
            <circle cx="320" cy="360" r="68" fill="#E23389" fillOpacity="0.16" stroke="#B34FFF" strokeOpacity="0.55" strokeWidth="1.6" />
          </g>
          <g transform="skewX(-12)">
            <rect x="170" y="180" width="160" height="28" fill="#E23389" fillOpacity="0.34" />
            <rect x="290" y="450" width="260" height="22" fill="#B34FFF" fillOpacity="0.3" />
            <line x1="120" y1="530" x2="620" y2="530" stroke={strokePrimary} strokeOpacity="0.24" strokeWidth="1.2" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );

    case 'lifestyle-luxury':
      // Minimalist obsidian monolith planes & crisp magenta light seam
      return (
        <svg viewBox="0 0 640 800" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
          <g transform="skewX(-12)">
            <rect x="210" y="110" width="240" height="470" fill="#010102" fillOpacity="0.45" stroke={strokePrimary} strokeOpacity="0.22" strokeWidth="1.2" />
            <rect x="330" y="160" width="180" height="390" fill="#E23389" fillOpacity="0.12" stroke="#E23389" strokeOpacity="0.48" strokeWidth="1.6" />
            <line x1="330" y1="120" x2="330" y2="590" stroke="#0057FF" strokeOpacity="0.5" strokeWidth="1.5" />
            <rect x="488" y="152" width="18" height="18" fill="#E23389" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );

    case 'real-estate':
      // Architectural blueprint elevation grid & structural cantilevers
      return (
        <svg viewBox="0 0 640 800" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
          <g stroke={strokePrimary} strokeOpacity="0.14" strokeWidth="1">
            {Array.from({ length: 8 }).map((_, i) => (
              <line key={`v-${i}`} x1={80 + i * 70} y1="60" x2={80 + i * 70} y2="680" />
            ))}
            {Array.from({ length: 8 }).map((_, i) => (
              <line key={`h-${i}`} x1="60" y1={100 + i * 74} x2="580" y2={100 + i * 74} />
            ))}
          </g>
          <g transform="skewX(-12)">
            <rect x="210" y="170" width="170" height="340" fill="#0057FF" fillOpacity="0.2" stroke="#0057FF" strokeOpacity="0.62" strokeWidth="1.8" />
            <rect x="320" y="250" width="210" height="220" fill="#B34FFF" fillOpacity="0.18" stroke="#B34FFF" strokeOpacity="0.58" strokeWidth="1.6" />
            <line x1="160" y1="510" x2="620" y2="510" stroke="#F4F1EA" strokeOpacity="0.42" strokeWidth="2" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );

    case 'retail-ecommerce':
      // Omnichannel modular tiles & converging signal streams
      return (
        <svg viewBox="0 0 640 800" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
          <g transform="skewX(-12)">
            <rect x="160" y="140" width="150" height="150" fill="#0057FF" fillOpacity="0.22" stroke="#0057FF" strokeOpacity="0.55" strokeWidth="1.5" />
            <rect x="340" y="140" width="150" height="150" fill="#E23389" fillOpacity="0.22" stroke="#E23389" strokeOpacity="0.55" strokeWidth="1.5" />
            <rect x="250" y="320" width="150" height="150" fill="#B34FFF" fillOpacity="0.24" stroke="#B34FFF" strokeOpacity="0.62" strokeWidth="1.6" />
            <rect x="430" y="320" width="150" height="150" fill="none" stroke={strokePrimary} strokeOpacity="0.26" strokeWidth="1.2" strokeDasharray="4 4" />
            <path d="M 235 290 L 325 320 M 415 290 L 325 320" stroke="#F4F1EA" strokeOpacity="0.45" strokeWidth="1.4" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );

    case 'healthcare':
      // Precision acoustic wave contours & balanced clinical axis
      return (
        <svg viewBox="0 0 640 800" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
          <g fill="none">
            <path d="M 40 320 Q 190 210, 320 320 T 600 320" stroke="#0057FF" strokeOpacity="0.58" strokeWidth="2" />
            <path d="M 40 370 Q 190 260, 320 370 T 600 370" stroke="#B34FFF" strokeOpacity="0.48" strokeWidth="1.6" />
            <path d="M 40 420 Q 190 310, 320 420 T 600 420" stroke={strokePrimary} strokeOpacity="0.22" strokeWidth="1.2" />
            <circle cx="320" cy="370" r="145" stroke="#0057FF" strokeOpacity="0.32" strokeWidth="1.2" strokeDasharray="3 5" />
          </g>
          <g transform="skewX(-12)">
            <rect x="382" y="352" width="22" height="22" fill="#0057FF" />
            <rect x="414" y="352" width="12" height="22" fill="#B34FFF" fillOpacity="0.7" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );

    case 'financial-services':
      // Precision tabular vectors & calibrated lattice
      return (
        <svg viewBox="0 0 640 800" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
          <g stroke={strokePrimary} strokeOpacity="0.16" strokeWidth="1">
            <line x1="90" y1="520" x2="550" y2="520" />
            <line x1="90" y1="420" x2="550" y2="420" />
            <line x1="90" y1="320" x2="550" y2="320" />
            <line x1="90" y1="220" x2="550" y2="220" />
          </g>
          <g transform="skewX(-12)">
            <rect x="200" y="390" width="44" height="130" fill="#0057FF" fillOpacity="0.42" />
            <rect x="275" y="330" width="44" height="190" fill="#0057FF" fillOpacity="0.62" />
            <rect x="350" y="260" width="44" height="260" fill="#B34FFF" fillOpacity="0.58" />
            <rect x="425" y="190" width="44" height="330" fill="#E23389" fillOpacity="0.62" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );

    case 'government-public':
    default:
      // Civic geometric canopy & bilingual dual-signal bridge
      return (
        <svg viewBox="0 0 640 800" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
          <g fill="none">
            <polygon points="320,120 530,360 320,600 110,360" stroke="#B34FFF" strokeOpacity="0.48" strokeWidth="1.6" />
            <polygon points="320,190 465,360 320,530 175,360" stroke="#0057FF" strokeOpacity="0.56" strokeWidth="1.5" />
            <line x1="80" y1="360" x2="560" y2="360" stroke={strokePrimary} strokeOpacity="0.22" strokeWidth="1.2" />
            <line x1="320" y1="90" x2="320" y2="630" stroke={strokePrimary} strokeOpacity="0.22" strokeWidth="1.2" />
          </g>
          <g transform="skewX(-12)">
            <rect x="380" y="346" width="24" height="24" fill="#B34FFF" />
            <rect x="414" y="346" width="24" height="24" fill="#0057FF" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );
  }
}

export function renderIndustryArtwork(industryId: string, theme: DfTheme = 'night'): ReactNode {
  return <IndustryArtwork industryId={industryId} theme={theme} />;
}

/**
 * Bespoke abstract SVG compositions for DF. Studio's 6 disciplines,
 * Home Studio preview grid cards, and Home Hospitality slot.
 */
export function StudioSlotArtwork({
  slotId,
  theme = 'night',
}: {
  slotId: string;
  theme?: DfTheme;
}) {
  const noiseId = useSafeSvgId('df-studio-noise');
  const lineTone = theme === 'day' ? 'var(--text-primary)' : 'var(--off-white)';

  switch (slotId) {
    case 'copywriting':
      return (
        <svg viewBox="0 0 800 340" className="h-full w-full opacity-55" aria-hidden="true">
          <g transform="skewX(-12)" fill="none" stroke={lineTone} strokeOpacity="0.28">
            <rect x="110" y="64" width="240" height="18" fill="var(--violet)" fillOpacity="0.34" stroke="none" />
            <rect x="110" y="96" width="380" height="12" fill={lineTone} fillOpacity="0.22" stroke="none" />
            <rect x="110" y="120" width="310" height="12" fill="var(--magenta)" fillOpacity="0.38" stroke="none" />
            <line x1="110" y1="168" x2="640" y2="168" strokeWidth="1" />
            <rect x="490" y="54" width="160" height="74" strokeWidth="1.5" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );

    case 'photography':
      return (
        <svg viewBox="0 0 800 340" className="h-full w-full opacity-60" aria-hidden="true">
          <g stroke={lineTone} strokeOpacity="0.3" fill="none" strokeWidth="1.25">
            <line x1="266" y1="0" x2="266" y2="340" />
            <line x1="533" y1="0" x2="533" y2="340" />
            <line x1="0" y1="113" x2="800" y2="113" />
            <line x1="0" y1="226" x2="800" y2="226" />
            <circle cx="400" cy="170" r="88" stroke="var(--violet)" strokeOpacity="0.58" />
            <circle cx="400" cy="170" r="44" stroke="var(--magenta)" strokeOpacity="0.68" />
            <path d="M 180 78 H 208 M 180 78 V 106 M 620 78 H 592 M 620 78 V 106 M 180 262 H 208 M 180 262 V 234 M 620 262 H 592 M 620 262 V 234" strokeWidth="2" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );

    case 'videography':
      return (
        <svg viewBox="0 0 800 340" className="h-full w-full opacity-55" aria-hidden="true">
          <g fill={lineTone} fillOpacity="0.22">
            {Array.from({ length: 16 }).map((_, i) => (
              <g key={i}>
                <rect x={32 + i * 48} y="16" width="24" height="14" rx="2" />
                <rect x={32 + i * 48} y="310" width="24" height="14" rx="2" />
              </g>
            ))}
          </g>
          <g stroke="var(--magenta)" strokeOpacity="0.5" fill="none" strokeWidth="1.5">
            <rect x="140" y="54" width="520" height="232" />
            <line x1="400" y1="138" x2="400" y2="202" />
            <line x1="368" y1="170" x2="432" y2="170" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );

    case 'graphic-design':
      return (
        <svg viewBox="0 0 800 340" className="h-full w-full opacity-60" aria-hidden="true">
          <g transform="skewX(-12)">
            <rect x="190" y="52" width="140" height="190" fill="none" stroke="var(--violet)" strokeOpacity="0.58" strokeWidth="2" />
            <rect x="290" y="96" width="180" height="120" fill="var(--electric-blue)" fillOpacity="0.24" stroke={lineTone} strokeOpacity="0.3" strokeWidth="1" />
            <rect x="440" y="64" width="120" height="164" fill="var(--magenta)" fillOpacity="0.24" stroke="none" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );

    case 'motion-graphics':
      return (
        <svg viewBox="0 0 800 340" className="h-full w-full opacity-60" aria-hidden="true">
          <g transform="skewX(-12)" fill="none" strokeLinecap="square">
            <line x1="80" y1="92" x2="620" y2="92" stroke="var(--violet)" strokeOpacity="0.58" strokeWidth="3" />
            <line x1="160" y1="142" x2="720" y2="142" stroke={lineTone} strokeOpacity="0.3" strokeWidth="1.5" />
            <line x1="120" y1="192" x2="660" y2="192" stroke="var(--magenta)" strokeOpacity="0.68" strokeWidth="4" />
            <line x1="210" y1="242" x2="580" y2="242" stroke="var(--electric-blue)" strokeOpacity="0.58" strokeWidth="2" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );

    case 'studio-collaboration':
      return (
        <svg viewBox="0 0 480 360" className="h-full w-full opacity-55" aria-hidden="true">
          <g transform="skewX(-12)" fill="none">
            <rect x="95" y="70" width="170" height="170" fill="var(--violet)" fillOpacity="0.16" stroke="var(--violet)" strokeOpacity="0.5" strokeWidth="1.5" />
            <rect x="220" y="120" width="170" height="170" fill="var(--electric-blue)" fillOpacity="0.14" stroke="var(--electric-blue)" strokeOpacity="0.52" strokeWidth="1.5" />
            <rect x="275" y="168" width="18" height="18" fill="var(--magenta)" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );

    case 'studio-bilingual':
      return (
        <svg viewBox="0 0 840 360" className="h-full w-full opacity-55" aria-hidden="true">
          <g transform="skewX(-12)" fill="none" stroke={lineTone} strokeOpacity="0.22">
            <rect x="90" y="64" width="290" height="230" strokeWidth="1.2" />
            <rect x="460" y="64" width="290" height="230" stroke="var(--magenta)" strokeOpacity="0.48" strokeWidth="1.5" />
            <line x1="130" y1="128" x2="330" y2="128" stroke="var(--violet)" strokeOpacity="0.6" strokeWidth="4" />
            <line x1="130" y1="168" x2="290" y2="168" strokeWidth="2" />
            <line x1="510" y1="128" x2="710" y2="128" stroke="var(--magenta)" strokeOpacity="0.6" strokeWidth="4" />
            <line x1="550" y1="168" x2="710" y2="168" strokeWidth="2" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );

    case 'home-hospitality':
      return <IndustryArtwork industryId="hospitality" theme={theme} />;

    case 'ai-content':
    default:
      return (
        <svg viewBox="0 0 800 340" className="h-full w-full opacity-60" aria-hidden="true">
          <g stroke={lineTone} strokeOpacity="0.24" strokeWidth="1">
            <line x1="170" y1="88" x2="400" y2="170" />
            <line x1="290" y1="248" x2="400" y2="170" />
            <line x1="520" y1="74" x2="400" y2="170" />
            <line x1="630" y1="224" x2="400" y2="170" />
            <line x1="170" y1="88" x2="520" y2="74" />
            <line x1="290" y1="248" x2="630" y2="224" />
          </g>
          <g transform="skewX(-12)">
            <rect x="424" y="156" width="22" height="22" fill="var(--magenta)" />
            <rect x="180" y="80" width="12" height="12" fill="var(--violet)" />
            <rect x="330" y="242" width="12" height="12" fill="var(--electric-blue)" />
            <rect x="530" y="68" width="12" height="12" fill={lineTone} />
            <rect x="664" y="218" width="12" height="12" fill="var(--violet)" />
          </g>
          <SubtleNoise id={noiseId} />
        </svg>
      );
  }
}

export function renderStudioArtwork(slotId: string, theme: DfTheme = 'night'): ReactNode {
  return <StudioSlotArtwork slotId={slotId} theme={theme} />;
}
