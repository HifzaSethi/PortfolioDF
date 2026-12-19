import { useRef, useState } from 'react';
import { ArrowRight, Plus, Equal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HospitalityEcosystem } from '../components/diagrams/HospitalityEcosystem';
import { Container } from '../components/layout/Container';
import { Section } from '../components/layout/Section';
import { CaseStudyCards } from '../components/sections/CaseStudyCards';
import { CtaBand } from '../components/sections/CtaBand';
import { PracticeHero } from '../components/sections/PracticeHero';
import { Accordion } from '../components/ui/Accordion';
import { AccentWord } from '../components/ui/AccentWord';
import { SectionHeading } from '../components/ui/SectionHeading';
import { APPROVED_CASE_STUDIES, APPROVED_HOSPITALITY_PROOF } from '../data/proof';
import { usePageMeta } from '../hooks/usePageMeta';
import { useLocalizedData } from '../i18n/data.ar';
import { useLanguage } from '../i18n/useLanguage';
import { usePageChoreography } from '../lib/motion';

export default function HospitalityPage() {
  usePageMeta('/hospitality');
  const { localePath } = useLanguage();
  const {
    isAr,
    hospitalityCopy,
    hospitalityDimensions,
    hospitalityOutcomes,
  } = useLocalizedData();
  const [activeDimensionId, setActiveDimensionId] = useState(hospitalityDimensions[0].id);
  const pageRef = useRef<HTMLDivElement | null>(null);
  usePageChoreography(pageRef);

  const activeDim =
    hospitalityDimensions.find((d) => d.id === activeDimensionId) ?? hospitalityDimensions[0];

  const hasApprovedProof =
    APPROVED_HOSPITALITY_PROOF.length > 0 ||
    APPROVED_CASE_STUDIES.some((s) => s.sector.toLowerCase().includes('hospitality'));

  const connectedLinks = isAr
    ? [
        {
          label: 'الإعلان الرقمي المتخصص لقطاع الضيافة',
          path: '/services/performance-marketing',
        },
        {
          label: 'AXO: قابلية الحجز عبر وكلاء الذكاء الاصطناعي',
          path: '/services/search-intelligence?discipline=axo',
        },
        {
          label: 'GAIO: تشكيل ما تعرفه نماذج AI عن منشأتك',
          path: '/services/search-intelligence?discipline=gaio',
        },
        {
          label: 'ذكاء الضيافة ونماذج الإسناد',
          path: '/services/intelligence',
        },
      ]
    : [
        {
          label: 'Hospitality-Focused Digital Advertising',
          path: '/services/performance-marketing',
        },
        {
          label: 'AXO: Be Bookable by AI Agents',
          path: '/services/search-intelligence?discipline=axo',
        },
        {
          label: 'GAIO: Shape What AI Knows About You',
          path: '/services/search-intelligence?discipline=gaio',
        },
        {
          label: 'Hospitality Intelligence & Attribution',
          path: '/services/intelligence',
        },
      ];

  return (
    <div ref={pageRef}>
      {/* Hospitality Hero — Gradient Mesh Surface */}
      <PracticeHero
        routePath="/hospitality"
        surface="dark-mesh"
        title={
          isAr ? (
            <>
              مصمم لأداء قطاع <AccentWord>الضيافة.</AccentWord>
            </>
          ) : (
            <>
              Built for hospitality <AccentWord>performance.</AccentWord>
            </>
          )
        }
        lead={hospitalityCopy.lead}
        principle={`${isAr ? 'نخدم' : 'Serving'}: ${hospitalityCopy.whoWeServe.join(' · ')}`}
      />

      {/* Interactive 14-Touchpoint Hospitality Ecosystem */}
      <Section surface="dark-mesh">
        <Container className="space-y-8">
          <div className="max-w-3xl space-y-3">
            <p className="df-eyebrow df-eyebrow-dark">
              {isAr ? 'منظومة الضيافة (14 نقطة اتصال)' : 'The Hospitality Ecosystem (14 Touchpoints)'}
            </p>
            <SectionHeading as="h2" size="h2" tone="dark">
              {hospitalityCopy.ecosystemMessage}
            </SectionHeading>
          </div>
          <HospitalityEcosystem />
        </Container>
      </Section>

      {/* Four Interactive Hospitality Dimensions */}
      <Section surface="page">
        <Container className="space-y-8">
          <div data-gsap="headline" className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {isAr ? 'أداء الضيافة في سياقه' : 'Hospitality Performance in Context'}
            </p>
            <SectionHeading as="h2" size="h2">
              {hospitalityCopy.dimensionsCaption}
            </SectionHeading>
          </div>

          <div
            role="tablist"
            data-gsap="stagger"
            aria-label={isAr ? 'أبعاد أداء الضيافة' : 'Hospitality performance dimensions'}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            {hospitalityDimensions.map((dim) => {
              const selected = dim.id === activeDim.id;
              return (
                <button
                  key={dim.id}
                  role="tab"
                  type="button"
                  data-gsap-item=""
                  aria-selected={selected}
                  data-spotlight=""
                  onClick={() => {
                    setActiveDimensionId(dim.id);
                    const dimIdx = hospitalityDimensions.findIndex((d) => d.id === dim.id);
                    if (dimIdx >= 0 && typeof window !== 'undefined') {
                      window.dispatchEvent(
                        new CustomEvent('df:select-hospitality-node', {
                          detail: { dimension: dimIdx, index: dimIdx * 3 },
                        })
                      );
                    }
                  }}
                  className={`rounded-[12px] p-4 sm:p-5 text-start border min-h-[76px] df-interactive cursor-pointer ${
                    selected
                      ? 'bg-[var(--bg-card-active)] text-[var(--text-on-card-active)] border-[var(--pink)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--pink)]'
                  }`}
                >
                  <span className="text-xs font-extrabold tracking-[0.14em] uppercase">
                    {dim.title}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            aria-live="polite"
            className="df-card-surface df-panel-hairline rounded-[20px] p-6 sm:p-8 grid gap-6 lg:grid-cols-12 lg:items-center"
          >
            <div className="lg:col-span-5 space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {activeDim.title}
              </p>
              <p className="text-xl font-bold text-[var(--text-primary)]">{activeDim.summary}</p>
            </div>
            <ul className="lg:col-span-7 grid gap-2.5 sm:grid-cols-2">
              {activeDim.metrics.map((metric) => (
                <li
                  key={metric}
                  className="border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
                >
                  {metric}
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </Section>

      {/* Why Hospitality Brands Choose DF. — Commercial Equation */}
      <Section surface="tint">
        <Container className="space-y-10">
          <div data-gsap="headline" className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {isAr ? 'لماذا تختار علامات الضيافة DF.' : 'Why Hospitality Brands Choose DF.'}
            </p>
            <SectionHeading as="h2" size="h2">
              {hospitalityCopy.whyChooseLead}
            </SectionHeading>
          </div>

          <div className="df-card-surface df-panel-hairline rounded-[28px] p-6 sm:p-10 space-y-6">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {hospitalityCopy.equationParts.map((part, idx) => (
                <div key={part} className="flex items-center gap-2 sm:gap-3">
                  <span className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    {part}
                  </span>
                  {idx < hospitalityCopy.equationParts.length - 1 ? (
                    <Plus aria-hidden="true" className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[var(--text-muted)] shrink-0" />
                  ) : (
                    <Equal aria-hidden="true" className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[var(--text-primary)] shrink-0" />
                  )}
                </div>
              ))}
              <span className="rounded-[12px] bg-[var(--pink)] px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-extrabold uppercase tracking-[0.08em] text-[#07070A]">
                {hospitalityCopy.equationResult}
              </span>
            </div>
            <p className="text-base text-[var(--text-muted)] max-w-2xl">
              {hospitalityCopy.whyChooseClosing}
            </p>
          </div>
        </Container>
      </Section>

      {/* Outcomes (> 7 folded into Accordion) + Related Practices */}
      <Section surface="page">
        <Container className="space-y-14">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-5">
              <p className="df-eyebrow">
                {isAr ? 'النتائج التجارية' : 'Commercial Outcomes'}
              </p>
              <SectionHeading as="h2" size="h2">
                {isAr ? (
                  <>
                    ما نساعد علامات الضيافة على <AccentWord>تحقيقه.</AccentWord>
                  </>
                ) : (
                  <>
                    What we help hospitality brands <AccentWord>achieve.</AccentWord>
                  </>
                )}
              </SectionHeading>
              <div className="df-mesh rounded-[20px] border border-[var(--border-dark)] p-6 space-y-3">
                <p className="df-eyebrow df-eyebrow-dark">
                  {isAr ? 'المؤشرات الأساسية KPIs' : 'Core KPIs'}
                </p>
                <p className="text-sm leading-relaxed text-[var(--on-dark-muted)]">
                  {isAr
                    ? 'الإشغال، ومتوسط السعر اليومي ADR، والعائد لكل غرفة متاحة RevPAR، وحصة الحجز المباشر، وقابلية الحجز عبر وكلاء الذكاء الاصطناعي تُدار ضمن منظومة تجارية واحدة.'
                    : 'Occupancy, ADR, RevPAR, direct booking share, and AI agent bookability managed as one connected commercial ecosystem.'}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-8">
              <Accordion
                items={[
                  {
                    id: 'hospitality-outcomes',
                    title: isAr
                      ? `نتائج الضيافة التجارية (${hospitalityOutcomes.length})`
                      : `Hospitality Commercial Outcomes (${hospitalityOutcomes.length})`,
                    subtitle: isAr
                      ? 'اضغط لاستعراض كافة المستهدفات عبر الإشغال وADR وRevPAR وجاهزية AI'
                      : 'Expand to inspect every commercial target across Occupancy, ADR, RevPAR, and AI readiness',
                    content: (
                      <ul className="divide-y divide-[var(--border-strong)] border-t border-[var(--border-strong)] pt-2">
                        {hospitalityOutcomes.map((outcome) => (
                          <li
                            key={outcome}
                            className="py-3 text-base sm:text-lg font-extrabold tracking-tight text-[var(--text-primary)]"
                          >
                            {outcome}
                          </li>
                        ))}
                      </ul>
                    ),
                  },
                ]}
              />

              <div className="space-y-4 pt-2">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {isAr ? 'ممارسات مترابطة لقطاع الضيافة' : 'Connected Practices for Hospitality'}
                </p>
                <div data-gsap="stagger" className="grid gap-3 sm:grid-cols-2">
                  {connectedLinks.map((link) => (
                    <Link
                      key={link.path}
                      to={localePath(link.path)}
                      data-gsap-item=""
                      data-spotlight=""
                      className="flex min-h-[48px] items-center justify-between gap-3 df-card-surface df-interactive px-4 py-3 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--link-accent)] hover:text-[var(--link-accent)]"
                    >
                      <span>{link.label}</span>
                      <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 rtl:rotate-180" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* Conditional Hospitality Proof — Hidden until approved hotel logos/results exist */}
      {hasApprovedProof && (
        <>
          {APPROVED_HOSPITALITY_PROOF.length > 0 && (
            <Section surface="tint">
              <Container className="space-y-6">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {isAr ? 'شهادات ونتائج الضيافة المعتمدة' : 'Approved Hospitality Proof'}
                </p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {APPROVED_HOSPITALITY_PROOF.map((entry) => (
                    <div key={entry.id} className="df-card-surface df-ambient p-5 space-y-2">
                      {entry.logoSrc && (
                        <img
                          src={entry.logoSrc}
                          alt={entry.alt || entry.name}
                          loading="lazy"
                          decoding="async"
                          className="h-8 w-auto object-contain"
                        />
                      )}
                      <p className="text-base font-extrabold text-[var(--text-primary)]">
                        {entry.name}
                      </p>
                      <p className="text-sm text-[var(--text-muted)]">{entry.detail}</p>
                    </div>
                  ))}
                </div>
              </Container>
            </Section>
          )}
          <CaseStudyCards sectorFilter="Hospitality" />
        </>
      )}

      <CtaBand serviceParam="Performance Marketing" />
    </div>
  );
}
