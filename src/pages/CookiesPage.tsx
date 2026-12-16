import { SlidersHorizontal } from 'lucide-react';
import { Container } from '../components/layout/Container';
import { Section } from '../components/layout/Section';
import { AccentWord } from '../components/ui/AccentWord';
import { Breadcrumbs } from '../components/ui/Breadcrumbs';
import { Button } from '../components/ui/Button';
import { SectionHeading } from '../components/ui/SectionHeading';
import { COOKIES_AR } from '../content/cookies.ar';
import { COOKIES_EN } from '../content/cookies.en';
import { useConsent } from '../context/ConsentContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { useLanguage, useT } from '../i18n/useLanguage';

interface CookiesPageProps {
  lang?: 'en' | 'ar';
}

export default function CookiesPage({ lang: propLang }: CookiesPageProps) {
  const { lang: contextLang } = useLanguage();
  const effectiveLang = propLang ?? contextLang;
  const isArabicRoute = effectiveLang === 'ar';
  const routePath = isArabicRoute ? '/ar/cookies' : '/cookies';
  usePageMeta(routePath);

  const t = useT();
  const { openPreferences, consent, hasDecided } = useConsent();
  const doc = isArabicRoute ? COOKIES_AR : COOKIES_EN;

  return (
    <>
      <Section surface="hero-adaptive" className="pt-12 pb-10 sm:pt-16 sm:pb-14">
        <Container className="space-y-5 max-w-4xl">
          <Breadcrumbs routePath={routePath} />
          <SectionHeading as="h1" size="display">
            {t.legal.cookiesTitlePrefix} <AccentWord>{t.legal.cookiesTitleAccent}</AccentWord>
          </SectionHeading>
          <p className="text-base sm:text-lg leading-relaxed text-[var(--text-muted)] max-w-[62ch]">
            {doc.intro}
          </p>
          {doc.lastUpdated && (
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
              {t.legal.lastUpdated} {doc.lastUpdated}
            </p>
          )}
          <div className="pt-2">
            <Button type="button" variant="primary" onClick={openPreferences}>
              <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
              <span>{t.legal.openCookieSettings}</span>
            </Button>
          </div>
        </Container>
      </Section>

      <Section surface="page" compact>
        <Container className="max-w-4xl space-y-8">
          {/* Live Consent Summary Table */}
          <div className="df-card-surface p-6 space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">
              {t.legal.consentStateHeading} ({hasDecided ? t.legal.consentSaved : t.legal.consentDefault})
            </p>
            <dl className="grid gap-3 sm:grid-cols-2 text-sm">
              <div className="border border-[var(--border-subtle)] p-3 rounded-[10px]">
                <dt className="font-bold text-[var(--text-primary)]">
                  {t.consent.strictlyNecessaryTitle}
                </dt>
                <dd className="text-xs text-[var(--text-muted)]">
                  {t.legal.strictlyNecessaryDescShort}
                </dd>
              </div>
              <div className="border border-[var(--border-subtle)] p-3 rounded-[10px]">
                <dt className="font-bold text-[var(--text-primary)]">{t.consent.analyticsTitle}</dt>
                <dd className="text-xs text-[var(--text-muted)]">
                  {consent.analytics ? t.legal.granted : t.legal.denied}
                </dd>
              </div>
              <div className="border border-[var(--border-subtle)] p-3 rounded-[10px]">
                <dt className="font-bold text-[var(--text-primary)]">
                  {t.consent.advertisingTitle}
                </dt>
                <dd className="text-xs text-[var(--text-muted)]">
                  {consent.advertising ? t.legal.granted : t.legal.denied}
                </dd>
              </div>
              <div className="border border-[var(--border-subtle)] p-3 rounded-[10px]">
                <dt className="font-bold text-[var(--text-primary)]">
                  {t.legal.functionalWithAi}
                </dt>
                <dd className="text-xs text-[var(--text-muted)]">
                  {consent.functional ? t.legal.granted : t.legal.denied}
                </dd>
              </div>
            </dl>
          </div>

          {doc.sections.length > 0 && (
            <div className="space-y-8">
              {doc.sections.map((section) => (
                <section
                  key={section.id}
                  className="border-t border-[var(--border-subtle)] pt-6 space-y-3"
                >
                  <h2 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                    {section.heading}
                  </h2>
                  {section.paragraphs.map((p, idx) => (
                    <p
                      key={idx}
                      className="text-sm sm:text-base leading-relaxed text-[var(--text-muted)]"
                    >
                      {p}
                    </p>
                  ))}
                </section>
              ))}
            </div>
          )}
        </Container>
      </Section>
    </>
  );
}
