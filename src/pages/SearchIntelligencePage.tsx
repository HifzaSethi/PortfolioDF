import { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { DisciplineSelector } from '../components/diagrams/DisciplineSelector';
import { Container } from '../components/layout/Container';
import { Section } from '../components/layout/Section';
import { CtaBand } from '../components/sections/CtaBand';
import { Accordion } from '../components/ui/Accordion';
import { AccentWord } from '../components/ui/AccentWord';
import { Breadcrumbs } from '../components/ui/Breadcrumbs';
import { SectionHeading } from '../components/ui/SectionHeading';
import { usePageMeta } from '../hooks/usePageMeta';
import { useLocalizedData } from '../i18n/data.ar';
import { useLanguage } from '../i18n/useLanguage';
import { buildSearchDisciplinesJsonLd } from '../lib/seo';
import type { SearchDiscipline } from '../types/content';

export default function SearchIntelligencePage() {
  const { lang, localePath } = useLanguage();
  const {
    isAr,
    searchPlainOutcomes,
    searchIntelligenceCopy: copy,
    searchMeasurementVocabulary: measurementVocabulary,
    searchDisciplines: disciplines,
  } = useLocalizedData();

  const extraJsonLd = useMemo(
    () => buildSearchDisciplinesJsonLd(disciplines, lang),
    [disciplines, lang]
  );
  usePageMeta('/services/search-intelligence', extraJsonLd);

  const [searchParams, setSearchParams] = useSearchParams();
  const paramVal = searchParams.get('discipline') as SearchDiscipline['id'] | null;
  const isValidParam = disciplines.some((d) => d.id === paramVal);
  const [activeDiscipline, setActiveDiscipline] = useState<SearchDiscipline['id'] | null>(
    isValidParam && paramVal ? paramVal : null
  );

  useEffect(() => {
    setActiveDiscipline(isValidParam && paramVal ? paramVal : null);
  }, [isValidParam, paramVal]);

  const handleSelectDiscipline = (id: SearchDiscipline['id']) => {
    setActiveDiscipline(id);
    setSearchParams({ discipline: id }, { replace: true });
  };

  return (
    <>
      {/* Page Hero with 3 Plain Outcomes + Search Surface Explorer */}
      <Section surface="hero-adaptive" className="pt-12 pb-14 sm:pt-16 sm:pb-20">
        <Container className="space-y-10">
          <Breadcrumbs routePath="/services/search-intelligence" />

          <div className="max-w-4xl space-y-5">
            <SectionHeading as="h1" size="display">
              {isAr ? (
                <>
                  ذكاء <AccentWord>البحث.</AccentWord>
                </>
              ) : (
                <>
                  Search <AccentWord>Intelligence.</AccentWord>
                </>
              )}
            </SectionHeading>
            <p className="max-w-[60ch] text-lg sm:text-xl leading-relaxed text-[var(--text-muted)]">
              {copy.lead}
            </p>
            <p className="text-sm font-semibold text-[var(--text-primary)]">{copy.impact}</p>
          </div>

          {/* 3 Plain Outcomes -> 6 Acronyms */}
          <div className="grid gap-x-8 gap-y-6 md:grid-cols-3">
            {searchPlainOutcomes.map((outcome, index) => (
              <div
                key={outcome.id}
                className="border-t border-[var(--border-strong)] pt-5 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-subtle)] tabular-nums">
                    0{index + 1} · {outcome.disciplines}
                  </p>
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                    {outcome.title}
                  </h2>
                </div>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  {outcome.description}
                </p>
              </div>
            ))}
          </div>

          {/* Search Surface Explorer Hero Stage */}
          <div className="pt-2 space-y-4">
            <p className="max-w-[66ch] text-base font-semibold text-[var(--text-primary)]">
              {copy.context}
            </p>
            <DisciplineSelector
              disciplines={disciplines}
              activeId={activeDiscipline}
              onSelect={handleSelectDiscipline}
            />
          </div>
        </Container>
      </Section>

      {/* Indexed Sections for All Six Disciplines (Deliverables > 7 items folded cleanly) */}
      <Section surface="page">
        <Container className="space-y-12">
          {disciplines.map((discipline) => (
            <section
              key={discipline.id}
              id={`discipline-${discipline.id}`}
              className="border-t border-[var(--border-strong)] pt-10 grid gap-8 lg:grid-cols-12"
            >
              <div className="lg:col-span-5 space-y-3">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {discipline.fullName}
                </p>
                <h2 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  {discipline.acronym}
                </h2>
                <p className="text-xl font-bold text-[var(--text-primary)]">
                  {discipline.tagline}
                </p>
                <p className="text-base leading-relaxed text-[var(--text-muted)]">
                  {discipline.explanation}
                </p>
                <div className="border-t border-[var(--border-subtle)] pt-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-primary)]">
                    {isAr ? 'أين يظهر الأثر' : 'Where it shows up'}
                  </p>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">
                    {discipline.whereItShowsUp}
                  </p>
                </div>

                {discipline.relatedLink && (
                  <div className="pt-2">
                    <Link
                      to={localePath(discipline.relatedLink.path)}
                      className="inline-flex min-h-[44px] py-2 items-center gap-2 text-sm font-bold text-[var(--link-accent)] df-link-sweep"
                    >
                      <span>{discipline.relatedLink.label}</span>
                      <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
                    </Link>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7">
                {discipline.deliverables.length > 7 ? (
                  <Accordion
                    items={[
                      {
                        id: `${discipline.id}-deliverables`,
                        title: isAr
                          ? `مخرجات ${discipline.acronym} (${discipline.deliverables.length})`
                          : `${discipline.acronym} Deliverables (${discipline.deliverables.length})`,
                        subtitle: isAr
                          ? 'اضغط لعرض نطاق المخرجات الكامل'
                          : 'Expand to inspect the full delivery scope',
                        content: (
                          <ul className="grid gap-x-6 sm:grid-cols-2 pt-2">
                            {discipline.deliverables.map((item) => (
                              <li
                                key={item}
                                className="border-b border-[var(--border-subtle)] py-2.5 text-sm font-semibold text-[var(--text-primary)]"
                              >
                                {item}
                              </li>
                            ))}
                          </ul>
                        ),
                      },
                    ]}
                  />
                ) : (
                  <>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)] mb-3">
                      {isAr ? 'المخرجات' : 'Deliverables'}
                    </p>
                    <ul className="grid gap-x-6 sm:grid-cols-2 border-t border-[var(--border-subtle)]">
                      {discipline.deliverables.map((item) => (
                        <li
                          key={item}
                          className="border-b border-[var(--border-subtle)] py-3 text-sm font-semibold text-[var(--text-primary)]"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </section>
          ))}
        </Container>
      </Section>

      {/* Measurement Vocabulary (> 7 items folded) & Closing Statement */}
      <Section surface="tint">
        <Container className="space-y-10">
          <div className="space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {isAr ? 'إشارات منظومة البحث' : 'Search Ecosystem Signals'}
            </p>
            <SectionHeading as="h2" size="h2">
              {isAr ? (
                <>
                  قاموس القياس عبر محركات البحث وإجابات الذكاء الاصطناعي ووكلاء <AccentWord>الحجز.</AccentWord>
                </>
              ) : (
                <>
                  Measurement vocabulary across search, AI answers, and booking <AccentWord>agents.</AccentWord>
                </>
              )}
            </SectionHeading>
            <Accordion
              items={[
                {
                  id: 'measurement-vocabulary',
                  title: isAr
                    ? `مؤشرات قياس البحث والذكاء الاصطناعي (${measurementVocabulary.length} إشارات)`
                    : `Search & AI Measurement Vocabulary (${measurementVocabulary.length} signals)`,
                  subtitle: isAr
                    ? 'اضغط لعرض جميع مؤشرات الظهور وحصة الصوت'
                    : 'Expand to inspect all visibility and share-of-voice metrics',
                  content: (
                    <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3 pt-2">
                      {measurementVocabulary.map((item) => (
                        <li
                          key={item}
                          className="border-b border-[var(--border-subtle)] py-2.5 text-sm font-semibold text-[var(--text-primary)]"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  ),
                },
              ]}
            />
          </div>

          <div className="border-t border-[var(--border-strong)] pt-8 space-y-4">
            <p className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)] max-w-4xl">
              {copy.closingLine}
            </p>
            <p className="text-xs leading-relaxed text-[var(--text-muted)] max-w-3xl">
              {copy.note}
            </p>
            <div>
              <Link
                to={localePath('/hospitality')}
                className="inline-flex min-h-[44px] py-2 items-center gap-2 text-sm font-bold text-[var(--link-accent)] df-link-sweep"
              >
                <span>
                  {isAr
                    ? 'قطاع الضيافة: كن مكتشفاً وقابلاً للحجز عبر الذكاء الاصطناعي'
                    : 'Hospitality: Be Found and Booked Through AI'}
                </span>
                <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
              </Link>
            </div>
          </div>
        </Container>
      </Section>

      <CtaBand serviceParam="Search Intelligence" />
    </>
  );
}
