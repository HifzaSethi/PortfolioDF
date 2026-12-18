import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CharacterSlot } from '../components/brand/CharacterSlot';
import { TridiMark } from '../components/brand/TridiMark';
import { Container } from '../components/layout/Container';
import { Section } from '../components/layout/Section';
import { BriefToResultSpatial } from '../components/sections/BriefToResultSpatial';
import { CtaBand } from '../components/sections/CtaBand';
import { PracticeHero } from '../components/sections/PracticeHero';
import { ShowreelBlock } from '../components/sections/ShowreelBlock';
import { StudioCinema } from '../components/sections/StudioCinema';
import { WorksCarousel } from '../components/sections/WorksCarousel';
import { Accordion } from '../components/ui/Accordion';
import { AccentWord } from '../components/ui/AccentWord';
import { ProjectPlate } from '../components/ui/ResponsiveImage';
import { SectionHeading } from '../components/ui/SectionHeading';
import { SITE_CONFIG } from '../config/site';
import { useContent } from '../context/ContentContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { useLocalizedData } from '../i18n/data.ar';
import { useT } from '../i18n/useLanguage';
import { usePageChoreography } from '../lib/motion';
import { getPortfolioImageUrl } from '../lib/supabase';

export default function StudioPage() {
  usePageMeta('/studio');
  const { portfolioItems } = useContent();
  const { isAr, studioCopy, studioDisciplines: disciplines } = useLocalizedData();
  const t = useT();
  const hasPublishedWork = portfolioItems.length > 0;
  const pageRef = useRef<HTMLDivElement | null>(null);
  usePageChoreography(pageRef);

  const hasCharacterAssets = Boolean(
    SITE_CONFIG.assets.characters.Di || SITE_CONFIG.assets.characters.Fi
  );

  const disciplineLabelMap = new Map(disciplines.map((d) => [d.id.toLowerCase(), d.title]));

  return (
    <div ref={pageRef}>
      <PracticeHero
        routePath="/studio"
        surface="dark-mesh"
        title={
          isAr ? (
            <>
              المحتوى في <AccentWord>سياقه.</AccentWord>
            </>
          ) : (
            <>
              Content in <AccentWord>Context.</AccentWord>
            </>
          )
        }
        lead={studioCopy.lead}
        principle={studioCopy.keyMessage}
      />

      {/* Contrast + Brief to Result Loop */}
      <Section surface="tint">
        <Container className="space-y-9">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-center pb-4">
            <p className="lg:col-span-5 text-xl text-[var(--text-muted)]">
              {studioCopy.contrastClaim}
            </p>
            <p className="lg:col-span-7 text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {studioCopy.contrastReframe}
            </p>
          </div>

          <BriefToResultSpatial
            intro={studioCopy.loopIntro}
            steps={studioCopy.loopSteps}
            closing={studioCopy.loopClosing}
          />

          {/* Lazy Vimeo Showreel Facade (hidden unless showreelVimeoId is configured) */}
          <ShowreelBlock />
        </Container>
      </Section>

      {/* Selected Work Showcase & WorksCarousel — Hidden until published portfolio items exist */}
      {hasPublishedWork && (
        <Section surface="page" className="pb-6">
          <Container className="space-y-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {isAr ? 'أعمال مختارة' : 'Selected Work'}
                </p>
                <SectionHeading as="h2" size="h2">
                  {isAr ? (
                    <>
                      إبداع تجاري في <AccentWord>الميدان.</AccentWord>
                    </>
                  ) : (
                    <>
                      Commercial creative in the <AccentWord>field.</AccentWord>
                    </>
                  )}
                </SectionHeading>
              </div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)] tabular-nums">
                {portfolioItems.length}{' '}
                {isAr
                  ? portfolioItems.length === 1
                    ? 'عمل'
                    : 'أعمال'
                  : portfolioItems.length === 1
                    ? 'Engagement'
                    : 'Engagements'}
              </p>
            </div>

            <WorksCarousel items={portfolioItems} disciplineLabelMap={disciplineLabelMap} />

            <div data-gsap="stagger" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {portfolioItems.map((item) => {
                const imgUrl = getPortfolioImageUrl(item.imagePath);
                const disciplineName =
                  disciplineLabelMap.get(item.discipline.toLowerCase()) ?? item.discipline;

                return (
                  <article
                    key={item.id}
                    data-gsap-item=""
                    className="df-card-surface df-ambient flex flex-col overflow-hidden"
                  >
                    {imgUrl && (
                      <div data-gsap="clip" className="overflow-hidden">
                        <ProjectPlate className="aspect-[4/3] w-full">
                          <img
                            src={imgUrl}
                            alt={item.client ? `${item.title} — ${item.client}` : item.title}
                            loading="lazy"
                            decoding="async"
                            className="df-project-plate-img h-full w-full object-cover"
                          />
                        </ProjectPlate>
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                      <div className="space-y-2">
                        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                          <span>{disciplineName}</span>
                          {item.client && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="text-[var(--text-muted)]">{item.client}</span>
                            </>
                          )}
                        </p>
                        <h3 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                          {item.title}
                        </h3>
                        {item.description && (
                          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                            {item.description}
                          </p>
                        )}
                      </div>

                      {item.externalUrl && (
                        <div className="pt-2 border-t border-[var(--border-subtle)]">
                          <a
                            href={item.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--link-accent)] df-link-sweep"
                          >
                            <span>{t.common.viewProject}</span>
                            <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 rtl:-scale-x-100" />
                          </a>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </Container>
        </Section>
      )}

      {/* Six Disciplines (lists > 7 items fold into Accordion) */}
      <Section surface="page">
        <Container className="space-y-9">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {isAr ? 'ستة تخصصات إنتاجية' : 'Six Production Disciplines'}
            </p>
            <SectionHeading as="h2" size="h2">
              {isAr ? (
                <>
                  محتوى مصمم لتحريك الحجوزات والطلبات و<AccentWord>الإيرادات.</AccentWord>
                </>
              ) : (
                <>
                  Built to move bookings, leads, and <AccentWord>revenue.</AccentWord>
                </>
              )}
            </SectionHeading>
          </div>

          <StudioCinema />

          <div className="space-y-10 sm:space-y-14">
            {disciplines.map((discipline) => {
              const matchingWork = portfolioItems.find(
                (item) =>
                  item.discipline.toLowerCase() === discipline.id.toLowerCase() ||
                  item.discipline.toLowerCase() === discipline.title.toLowerCase()
              );
              const matchedImageUrl = matchingWork
                ? getPortfolioImageUrl(matchingWork.imagePath)
                : null;
              const effectiveSrc = getPortfolioImageUrl(discipline.image?.src) || matchedImageUrl;
              const effectiveAlt =
                matchedImageUrl && matchingWork
                  ? matchingWork.client
                    ? `${matchingWork.title} — ${matchingWork.client}`
                    : matchingWork.title
                  : discipline.image?.alt ?? discipline.altText;

              const foldSubServices = discipline.subServices.length > 7;

              return (
                <article
                  key={discipline.id}
                  className="grid gap-6 sm:gap-8 lg:grid-cols-12 lg:items-start border-b border-[var(--border-subtle)] pb-8 sm:pb-12 last:border-b-0 last:pb-0"
                >
                  {effectiveSrc && (
                    <div data-gsap="clip" className="lg:col-span-5 overflow-hidden rounded-[var(--radius-panel)]">
                      <ProjectPlate className="aspect-[4/3] w-full">
                        <img
                          src={effectiveSrc}
                          srcSet={discipline.image?.srcSet}
                          sizes={discipline.image?.sizes}
                          alt={effectiveAlt}
                          loading="lazy"
                          decoding="async"
                          className="df-project-plate-img h-full w-full object-cover"
                        />
                      </ProjectPlate>
                    </div>
                  )}

                  <div data-gsap="body" className={`${effectiveSrc ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-5`}>
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                        {discipline.title}
                      </p>
                      <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                        {discipline.tagline}
                      </h3>
                      <p className="text-base leading-relaxed text-[var(--text-muted)]">
                        {discipline.description}
                      </p>
                    </div>

                    {foldSubServices ? (
                      <Accordion
                        items={[
                          {
                            id: `${discipline.id}-scope`,
                            title: isAr
                              ? `قدرات ${discipline.title} (${discipline.subServices.length})`
                              : `${discipline.title} Capabilities (${discipline.subServices.length})`,
                            subtitle: isAr
                              ? 'اضغط لعرض كامل مخرجات الإنتاج'
                              : 'Expand to view full production deliverables',
                            content: (
                              <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3 pt-2">
                                {discipline.subServices.map((item) => (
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
                      <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3 pt-2">
                        {discipline.subServices.map((item) => (
                          <li
                            key={item}
                            className="border-b border-[var(--border-subtle)] py-2.5 text-sm font-semibold text-[var(--text-primary)]"
                          >
                            {item}
                          </li>
                        ))}
                      </ul>
                    )}

                    {discipline.disclosureNote && (
                      <p className="text-xs font-semibold text-[var(--text-muted)] pt-1">
                        {discipline.disclosureNote}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {hasCharacterAssets && (
            <div className="grid gap-6 sm:grid-cols-2 border-t border-[var(--border-strong)] pt-10">
              <CharacterSlot name="Di" />
              <CharacterSlot name="Fi" />
            </div>
          )}

          <div className="border-t border-[var(--border-strong)] pt-6 flex items-start gap-4">
            <TridiMark size={22} tone="auto" className="opacity-70 shrink-0 mt-0.5" />
            <p className="text-sm leading-relaxed text-[var(--text-muted)]">
              {studioCopy.brandDirectionNote}
            </p>
          </div>
        </Container>
      </Section>

      <CtaBand serviceParam="DF. Studio" />
    </div>
  );
}
