import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/brand/Logo';
import { TridiMark } from '../components/brand/TridiMark';
import { EcosystemDiagram } from '../components/diagrams/EcosystemDiagram';
import { Container } from '../components/layout/Container';
import { Section, TextReveal } from '../components/layout/Section';
import { CtaBand } from '../components/sections/CtaBand';
import { PracticeHero } from '../components/sections/PracticeHero';
import { ReportingVsIntelligence } from '../components/sections/ReportingVsIntelligence';
import { ValueList } from '../components/sections/ValueList';
import { AccentWord } from '../components/ui/AccentWord';
import { ProjectPlate } from '../components/ui/ResponsiveImage';
import { SectionHeading } from '../components/ui/SectionHeading';
import { FOUNDING_YEAR, SHOW_TM } from '../config/brand';
import { SITE_CONFIG } from '../config/site';
import { LEADERSHIP_MEMBERS } from '../data/leadership';
import { usePageMeta } from '../hooks/usePageMeta';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTilt } from '../hooks/useTilt';
import { useLocalizedData } from '../i18n/data.ar';
import { useLanguage } from '../i18n/useLanguage';
import { usePageChoreography } from '../lib/motion';

const DfStudioStage = lazy(() => import('../components/three/DfStudioStage'));

const CYCLING_WORDS_EN = ['Connects', 'Explains', 'Directs', 'Grows'] as const;

export default function AboutPage() {
  usePageMeta('/about');
  const pageRef = useRef<HTMLDivElement | null>(null);
  const originTiltRef = useTilt<HTMLDListElement>(true);
  const reducedMotion = useReducedMotion();
  usePageChoreography(pageRef);

  const { localePath } = useLanguage();
  const {
    isAr,
    positioningLine,
    offices,
    coreValues,
    fieldMeanings,
    theDotCopy,
    intelligenceStages,
  } = useLocalizedData();

  const [cycleIndex, setCycleIndex] = useState(0);
  useEffect(() => {
    if (isAr || reducedMotion) return;
    const timer = window.setInterval(() => {
      setCycleIndex((prev) => (prev + 1) % CYCLING_WORDS_EN.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [isAr, reducedMotion]);

  return (
    <div ref={pageRef}>
      <PracticeHero
        routePath="/about"
        number="01"
        eyebrow={isAr ? 'من نحن / منهجيتنا' : 'About / Our Approach'}
        title={
          isAr ? (
            <>
              الأداء لا يُصنع في قناة <AccentWord>واحدة.</AccentWord>
            </>
          ) : (
            <>
              Performance is never one <AccentWord>channel.</AccentWord>
            </>
          )
        }
        lead={
          isAr
            ? `Digital Field. (DF.) شركة ${positioningLine} تربط الأهداف التجارية وسلوك العملاء وذكاء البحث والوسائط والتقنية والبيانات في منظومة نمو متكاملة.`
            : `Digital Field. (DF.) is a ${positioningLine} connecting objectives, customer behaviour, search intelligence, media, technology, and data into one growth system.`
        }
        principle={
          isAr
            ? 'ما الذي تسعى الأعمال إلى تحقيقه؟'
            : 'What is the business trying to achieve?'
        }
      />

      {/* Why We Exist & Positioning */}
      <Section surface="tint">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-4">
              <p className="df-eyebrow">
                {isAr ? 'لماذا نوجد' : 'Why We Exist'}
              </p>
              <SectionHeading as="h2" size="h2">
                {isAr ? (
                  <>
                    الأداء الرقمي ليس مجرد وسائط <AccentWord>مدفوعة.</AccentWord>
                  </>
                ) : (
                  <>
                    Digital performance is never just paid <AccentWord>media.</AccentWord>
                  </>
                )}
              </SectionHeading>
              <p className="text-base leading-relaxed text-[var(--text-muted)]">
                {isAr
                  ? 'كل نتيجة تعكس منظومة أوسع بأكملها. وعندما تعمل الوكالات في جزر متخصصة معزولة، تتلقى القيادات نصائح متفرقة تغفل المحركات الفعلية للإيرادات.'
                  : 'Every result reflects a wider ecosystem. When agencies work in specialised silos, leadership receives disconnected advice that misses the real drivers of revenue.'}
              </p>
            </div>

            <div className="lg:col-span-6 space-y-4 border-s border-[var(--border-subtle)] ps-5 sm:ps-6 pt-4 lg:pt-0 lg:ps-10">
              <p className="df-eyebrow">
                {isAr ? 'تموضعنا' : 'Our Positioning'}
              </p>
              <p className="text-xl font-bold text-[var(--text-primary)]">
                {isAr ? (
                  <>
                    ذكاء تجاري <AccentWord>يربط</AccentWord> ويفسّر ويوجّه النمو.
                  </>
                ) : (
                  <>
                    Intelligence that{' '}
                    <span
                      key={CYCLING_WORDS_EN[cycleIndex]}
                      className="font-extrabold text-[var(--pink)] inline-block transition-opacity duration-300"
                    >
                      {reducedMotion ? 'Connects' : CYCLING_WORDS_EN[cycleIndex]}
                    </span>
                  </>
                )}
              </p>
              <p className="text-lg font-bold text-[var(--text-primary)]">
                {isAr
                  ? 'التسويق الرقمي تخصصنا. والميدان الرقمي بأكمله هو زاوية رؤيتنا.'
                  : 'Digital marketing is our expertise. The entire digital field is our perspective.'}
              </p>
              <p className="text-base leading-relaxed text-[var(--text-muted)]">
                {isAr
                  ? 'النتائج التجارية تتقدم دائماً على المؤشرات الشكلية.'
                  : 'Business outcomes always take priority over vanity metrics.'}
              </p>
            </div>
          </div>
        </Container>
      </Section>

      {/* Origin & Both Offices */}
      <Section surface="page">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <TextReveal className="lg:col-span-7 space-y-5">
              <p className="df-eyebrow">
                {isAr ? 'النشأة والحضور الإقليمي' : 'Origin & Presence'}
              </p>
              <SectionHeading as="h2" size="h2">
                {isAr ? (
                  <>
                    تأسست عام {FOUNDING_YEAR} على يد إسلام هلال في{' '}
                    <AccentWord>دبي.</AccentWord>
                  </>
                ) : (
                  <>
                    Founded in {FOUNDING_YEAR} by {SITE_CONFIG.founder} in{' '}
                    <AccentWord>Dubai.</AccentWord>
                  </>
                )}
              </SectionHeading>
              <p className="max-w-[56ch] text-base leading-relaxed text-[var(--text-muted)]">
                {isAr
                  ? 'تأسست لاستبدال إدارة القنوات المنفصلة بذكاء رقمي مترابط عبر مكتبي دبي والرياض.'
                  : 'Built to replace siloed channel management with connected digital intelligence across Dubai and Riyadh.'}
              </p>
            </TextReveal>

            <div className="lg:col-span-5 df-tilt-scene">
              <dl
                ref={originTiltRef}
                className="df-card-surface df-tilt rounded-[20px] p-6 sm:p-8 space-y-5 border border-[var(--border-subtle)]"
              >
                <div className="df-tilt-clip" aria-hidden="true">
                  <div className="df-tilt-glare" />
                </div>
                <div className="relative z-10 grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                      {isAr ? 'المؤسس' : 'Founder'}
                    </dt>
                    <dd className="mt-1 text-lg font-extrabold text-[var(--text-primary)]">
                      {isAr ? 'إسلام هلال' : SITE_CONFIG.founder}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                      {isAr ? 'سنة التأسيس' : 'Established'}
                    </dt>
                    <dd
                      data-countup={String(FOUNDING_YEAR)}
                      data-countup-start={String(Math.max(2000, (Number(FOUNDING_YEAR) || 2024) - 12))}
                      className="mt-1 text-lg font-bold text-[var(--text-primary)] tabular-nums"
                    >
                      {FOUNDING_YEAR}
                    </dd>
                  </div>
                </div>
                <div className="relative z-10 border-t border-[var(--border-subtle)] pt-4 space-y-2.5">
                  <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                    {isAr ? 'المكاتب' : 'Offices'}
                  </dt>
                  {offices.map((office) => (
                    <dd key={office.city} className="text-sm font-semibold text-[var(--text-primary)]">
                      <span className="font-extrabold">{office.city}:</span>{' '}
                      <span className="font-normal text-[var(--text-muted)]">
                        {office.building}, {office.district}
                      </span>
                    </dd>
                  ))}
                </div>
              </dl>
            </div>
          </div>
        </Container>
      </Section>

      {/* The Name & The Dot */}
      <Section surface="dark-mesh" className="relative overflow-hidden">
        <Container className="relative z-[1] space-y-12">
          <div data-gsap="headline" className="max-w-3xl space-y-3">
            <p className="df-eyebrow df-eyebrow-dark">
              {isAr ? 'الاسم "Digital Field."' : 'The Name “Digital Field.”'}
            </p>
            <SectionHeading as="h2" size="h2" tone="dark">
              {isAr ? (
                <>
                  كلمتان. منظومة <AccentWord>واحدة.</AccentWord>
                </>
              ) : (
                <>
                  Two words. One <AccentWord>system.</AccentWord>
                </>
              )}
            </SectionHeading>
          </div>

          <div data-gsap="stagger" className="grid gap-x-8 gap-y-8 md:grid-cols-3">
            {fieldMeanings.map((meaning, idx) => (
              <div
                key={meaning.aspect}
                data-gsap-item=""
                className="border-t border-[var(--border-dark-strong)] pt-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="df-eyebrow df-eyebrow-dark">
                    {meaning.aspect}
                  </p>
                  <span className="text-xs font-bold tabular-nums text-[var(--on-dark-subtle)]">
                    0{idx + 1}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-[var(--white)]">{meaning.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--on-dark-muted)]">
                  {meaning.description}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-[28px] border border-[rgba(255,255,255,0.08)] bg-[#14141B] overflow-hidden grid lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <Suspense
                fallback={
                  <div className="flex h-[260px] sm:h-[300px] items-center justify-center bg-[#07070A]">
                    <Logo variant="icon" theme="dark" size="md" />
                  </div>
                }
              >
                <DfStudioStage
                  variant="dot-snap"
                  className="h-[260px] sm:h-[300px] w-full border-b lg:border-b-0 lg:border-e border-[rgba(255,255,255,0.08)]"
                />
              </Suspense>
            </div>
            <div data-gsap="body" className="lg:col-span-7 p-6 sm:p-12 space-y-4">
              <div className="flex items-center gap-3">
                <Logo variant="icon" theme="dark" size="sm" />
                <span className="df-eyebrow df-eyebrow-dark">
                  {theDotCopy.eyebrow}
                </span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-[var(--white)]">
                {theDotCopy.headline}
              </h3>
              <p className="text-base leading-relaxed text-[var(--on-dark-muted)] max-w-[54ch]">
                {theDotCopy.body}
              </p>
            </div>
          </div>
        </Container>
      </Section>

      {/* Five Core Values */}
      <Section surface="page">
        <Container className="space-y-8">
          <TextReveal className="max-w-3xl space-y-3">
            <p className="df-eyebrow">
              {isAr ? 'القيم الخمس الأساسية' : 'Five Core Values'}
            </p>
            <SectionHeading as="h2" size="h2">
              {isAr ? (
                <>
                  كيف تفكر DF. <AccentWord>وتعمل.</AccentWord>
                </>
              ) : (
                <>
                  How DF. thinks and <AccentWord>operates.</AccentWord>
                </>
              )}
            </SectionHeading>
          </TextReveal>

          <ol className="divide-y divide-[var(--border-strong)] border-y border-[var(--border-strong)]">
            {coreValues.map((val) => (
              <li key={val.id} className="py-8 grid gap-6 lg:grid-cols-12 lg:items-start">
                <div className="lg:col-span-4">
                  <h3 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                    {val.title}
                  </h3>
                </div>
                <div className="lg:col-span-8 space-y-4">
                  <p className="text-lg font-bold text-[var(--text-primary)]">{val.summary}</p>
                  <p className="text-base leading-relaxed text-[var(--text-muted)]">{val.detail}</p>

                  {val.timeline && (
                    <div className="grid gap-x-6 gap-y-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-2 lg:grid-cols-4">
                      {val.timeline.map((item, tIdx) => (
                        <div key={item.stage} className="space-y-1">
                          <p className="text-xs font-extrabold tracking-[0.14em] text-[var(--link-accent)] tabular-nums">
                            0{tIdx + 1} · {item.stage}
                          </p>
                          <p className="text-xs font-semibold leading-relaxed text-[var(--text-primary)]">
                            {item.action}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      {/* Digital Ecosystem Framework (Compact) */}
      <Section surface="tint">
        <Container className="space-y-8">
          <div className="space-y-2">
            <p className="df-eyebrow">
              {isAr ? 'إطار المنظومة الرقمية' : 'Digital Ecosystem Framework'}
            </p>
            <SectionHeading as="h2" size="h2">
              {isAr ? (
                <>
                  عشر عقد متصلة من الهدف إلى <AccentWord>النمو.</AccentWord>
                </>
              ) : (
                <>
                  Ten nodes from objective to <AccentWord>growth.</AccentWord>
                </>
              )}
            </SectionHeading>
          </div>
          <EcosystemDiagram compact />
        </Container>
      </Section>

      {/* Short Teaser: Intelligence Framework & Reporting vs Intelligence */}
      <Section surface="dark-mesh">
        <Container className="space-y-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <TridiMark size={20} tone="dark" className="opacity-75 shrink-0" />
                <p className="df-eyebrow df-eyebrow-dark">
                  {isAr
                    ? 'إطار الذكاء التجاري من DF.'
                    : SHOW_TM
                      ? 'DF. Intelligence Framework™'
                      : 'DF. Intelligence Framework'}
                </p>
              </div>
              <SectionHeading as="h2" size="h2" tone="dark">
                {isAr ? (
                  <>
                    من البيانات إلى <AccentWord>الإجراء.</AccentWord>
                  </>
                ) : (
                  <>
                    Data to <AccentWord>Action.</AccentWord>
                  </>
                )}
              </SectionHeading>
            </div>
            <Link
              to={localePath('/services/intelligence')}
              className="inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-[var(--white)] df-link-sweep"
            >
              <span>
                {isAr ? 'استكشف إطار الذكاء التجاري الكامل' : 'Explore full Intelligence Framework'}
              </span>
              <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </div>

          <div data-gsap="stagger" className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {intelligenceStages.map((stage, idx) => (
              <div
                key={stage.id}
                data-gsap-item=""
                className="border-t border-[var(--border-dark-strong)] pt-4 space-y-2"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--on-dark-subtle)] tabular-nums">
                  0{idx + 1} · {stage.label}
                </p>
                <p className="text-lg font-extrabold text-[var(--white)]">{stage.question}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* Compact Reporting vs Intelligence + 4 Outcomes */}
      <Section surface="page">
        <Container className="space-y-12">
          <ReportingVsIntelligence />
          <ValueList />
        </Container>
      </Section>

      {/* Leadership — Renders only when approved leadership data exists */}
      {LEADERSHIP_MEMBERS.length > 0 && (
        <Section surface="tint">
          <Container className="space-y-8">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {isAr ? 'القيادة' : 'Leadership'}
              </p>
              <SectionHeading as="h2" size="h2">
                {isAr ? (
                  <>
                    القيادات التي تقود <AccentWord>الميدان.</AccentWord>
                  </>
                ) : (
                  <>
                    Principals leading the <AccentWord>field.</AccentWord>
                  </>
                )}
              </SectionHeading>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {LEADERSHIP_MEMBERS.map((member) => (
                <article key={member.id} className="df-card-surface df-ambient overflow-hidden">
                  {member.imageSrc && (
                    <ProjectPlate className="aspect-[4/3] w-full">
                      <img
                        src={member.imageSrc}
                        alt={member.imageAlt || `${member.name} — ${member.role}`}
                        loading="lazy"
                        decoding="async"
                        className="df-project-plate-img h-full w-full object-cover"
                      />
                    </ProjectPlate>
                  )}
                  <div className="p-5 space-y-2">
                    <h3 className="text-xl font-extrabold text-[var(--text-primary)]">{member.name}</h3>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--link-accent)]">
                      {member.role}
                    </p>
                    <p className="text-sm leading-relaxed text-[var(--text-muted)]">{member.bio}</p>
                  </div>
                </article>
              ))}
            </div>
          </Container>
        </Section>
      )}

      <CtaBand />
    </div>
  );
}
