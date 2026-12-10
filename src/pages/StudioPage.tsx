import { useRef } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { CharacterSlot } from '../components/brand/CharacterSlot';
import { Container } from '../components/layout/Container';
import { Section } from '../components/layout/Section';
import { CtaBand } from '../components/sections/CtaBand';
import { PracticeHero } from '../components/sections/PracticeHero';
import { StudioCinema } from '../components/sections/StudioCinema';
import { ProjectPlate, ResponsiveImage } from '../components/ui/ResponsiveImage';
import { SectionHeading } from '../components/ui/SectionHeading';
import { SITE_CONFIG } from '../config/site';
import { useContent } from '../context/ContentContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { usePageChoreography } from '../lib/motion';
import { getPortfolioImageUrl } from '../lib/supabase';

export default function StudioPage() {
  usePageMeta('/studio');
  const { content, portfolioItems } = useContent();
  const { copy: studioCopy, disciplines } = content.studio;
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
        imageKey="studio-fine-dining"
        title={studioCopy.tagline}
        lead={studioCopy.lead}
        principle={studioCopy.keyMessage}
      />

      {/* Contrast + Brief to Result Loop */}
      <Section surface="tint">
        <Container className="space-y-12">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-center border-b border-[var(--border-strong)] pb-10">
            <p className="lg:col-span-5 text-xl text-[var(--text-muted)]">
              {studioCopy.contrastClaim}
            </p>
            <p className="lg:col-span-7 text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {studioCopy.contrastReframe}
            </p>
          </div>

          <div className="space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {studioCopy.loopIntro}
            </p>
            <ol data-gsap="stagger" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              {studioCopy.loopSteps.map((step, idx) => (
                <li
                  key={`${step}-${idx}`}
                  data-gsap-item=""
                  className="df-card-surface df-ambient p-4 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-center justify-end min-h-[16px]">
                    {idx < studioCopy.loopSteps.length - 1 && (
                      <ArrowRight
                        aria-hidden="true"
                        className="h-4 w-4 text-[var(--text-muted)]"
                      />
                    )}
                  </div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">{step}</p>
                </li>
              ))}
            </ol>
            <p className="max-w-[66ch] text-base font-semibold text-[var(--text-primary)]">
              {studioCopy.loopClosing}
            </p>
          </div>
        </Container>
      </Section>

      {/* Selected Work Gallery — Always showcases AI-generated sample alongside any CMS portfolio items */}
      <Section surface="off-white" className="pb-6">
        <Container className="space-y-10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-strong)] pb-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Selected Work
              </p>
              <SectionHeading as="h2" size="h1">
                Commercial creative in the field.
              </SectionHeading>
            </div>
            {hasPublishedWork && (
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)] tabular-nums">
                {portfolioItems.length} {portfolioItems.length === 1 ? 'Engagement' : 'Engagements'}
              </p>
            )}
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {portfolioItems.map((item) => {
              const imgUrl = getPortfolioImageUrl(item.imagePath);
              const disciplineName =
                disciplineLabelMap.get(item.discipline.toLowerCase()) ?? item.discipline;

              return (
                <article
                  key={item.id}
                  className="df-card-surface df-ambient flex flex-col overflow-hidden"
                >
                  {imgUrl && (
                    <ProjectPlate className="aspect-[4/3] w-full">
                      <img
                        src={imgUrl}
                        alt={item.client ? `${item.title} for ${item.client}` : item.title}
                        loading="lazy"
                        decoding="async"
                        className="df-project-plate-img h-full w-full object-cover"
                      />
                    </ProjectPlate>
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
                          <span>View Project</span>
                          <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}

            <article data-gsap="clip" className="df-card-surface df-ambient flex flex-col overflow-hidden">
              <ResponsiveImage
                imageKey="studio-chrome-product-ai"
                sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 100vw"
                overlayScrim="subtle"
                className="aspect-[4/3]"
              />

              <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                    AI Content Production · AI-generated sample
                  </p>
                  <h3 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                    Editorial Product Art Direction
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                    Governed AI visual direction engineered for high-contrast campaign launches,
                    art-directed around brand tone and commercial objectives.
                  </p>
                </div>
              </div>
            </article>
          </div>
        </Container>
      </Section>

      {/* Six Disciplines — Portfolio-Style Presentation */}
      <Section surface="off-white">
        <Container className="space-y-12">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-strong)] pb-8">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Six Production Disciplines
              </p>
              <SectionHeading as="h2" size="h1">
                Built to move bookings, leads, and revenue.
              </SectionHeading>
            </div>
            {!hasPublishedWork && (
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--text-muted)] rounded-[10px] border border-[var(--border-strong)] px-3.5 py-2">
                {studioCopy.portfolioNotice}
              </p>
            )}
          </div>

          <StudioCinema />

          <div className="space-y-16">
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

              return (
                <article
                  key={discipline.id}
                  className="grid gap-8 lg:grid-cols-12 lg:items-start border-b border-[var(--border-subtle)] pb-14 last:border-b-0 last:pb-0"
                >
                  {effectiveSrc && (
                    <div className="lg:col-span-5">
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

                  <div className={`${effectiveSrc ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-5`}>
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

                    <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 pt-2">
                      {discipline.subServices.map((item) => (
                        <li
                          key={item}
                          className="df-card-surface df-ambient px-3.5 py-2.5 text-sm font-semibold text-[var(--text-primary)]"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>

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

          <div className="df-card-surface df-ambient border-l-2 border-l-[var(--border-strong)] p-4 sm:p-6">
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">
              {studioCopy.brandDirectionNote}
            </p>
          </div>
        </Container>
      </Section>

      <CtaBand serviceParam="DF. Studio" />
    </div>
  );
}
