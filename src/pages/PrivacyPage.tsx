import { Link } from 'react-router-dom';
import { Container } from '../components/layout/Container';
import { Section } from '../components/layout/Section';
import { AccentWord } from '../components/ui/AccentWord';
import { Breadcrumbs } from '../components/ui/Breadcrumbs';
import { SectionHeading } from '../components/ui/SectionHeading';
import { SITE_CONFIG } from '../config/site';
import { PRIVACY_AR } from '../content/privacy.ar';
import { PRIVACY_EN } from '../content/privacy.en';
import { usePageMeta } from '../hooks/usePageMeta';
import { useLanguage, useT } from '../i18n/useLanguage';

interface PrivacyPageProps {
  lang?: 'en' | 'ar';
}

export default function PrivacyPage({ lang: propLang }: PrivacyPageProps) {
  const { lang: contextLang, localePath } = useLanguage();
  const effectiveLang = propLang ?? contextLang;
  const isArabicRoute = effectiveLang === 'ar';
  const routePath = isArabicRoute ? '/ar/privacy' : '/privacy';
  usePageMeta(routePath);
  const t = useT();

  const doc = isArabicRoute ? PRIVACY_AR : PRIVACY_EN;

  return (
    <>
      <Section surface="hero-adaptive" className="pt-12 pb-10 sm:pt-16 sm:pb-14">
        <Container className="space-y-5 max-w-4xl">
          <Breadcrumbs routePath={routePath} />
          <SectionHeading as="h1" size="display">
            {t.legal.privacyTitlePrefix} <AccentWord>{t.legal.privacyTitleAccent}</AccentWord>
          </SectionHeading>
          <p className="text-base sm:text-lg leading-relaxed text-[var(--text-muted)] max-w-[62ch]">
            {doc.intro}
          </p>
          {doc.lastUpdated && (
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
              {t.legal.lastUpdated} {doc.lastUpdated}
            </p>
          )}
        </Container>
      </Section>

      <Section surface="page" compact>
        <Container className="max-w-4xl space-y-8">
          {doc.sections.length > 0 ? (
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
              <div className="pt-4 border-t border-[var(--border-subtle)]">
                <Link
                  to={localePath('/cookies')}
                  className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--link-accent)] hover:underline"
                >
                  {t.legal.viewCookiePolicyCta}
                </Link>
              </div>
            </div>
          ) : (
            <div className="df-card-surface p-6 space-y-4">
              <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                {t.legal.forEnquiriesContact}{' '}
                <a
                  href={`mailto:${SITE_CONFIG.contact.generalEmail}`}
                  dir="ltr"
                  className="text-[var(--link-accent)] underline"
                >
                  {SITE_CONFIG.contact.generalEmail}
                </a>
                .
              </p>
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                {doc.aiChatDisclosureNote}
              </p>
              <div className="pt-2">
                <Link
                  to={localePath('/cookies')}
                  className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--link-accent)] hover:underline"
                >
                  {t.legal.viewCookiePolicyCta}
                </Link>
              </div>
            </div>
          )}
        </Container>
      </Section>
    </>
  );
}
