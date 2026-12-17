import { Link } from 'react-router-dom';
import { FOOTER_COMPANY_LINKS, FOOTER_PRACTICE_LINKS } from '../../config/nav';
import { SITE_CONFIG } from '../../config/site';
import { useConsent } from '../../context/ConsentContext';
import { useContent } from '../../context/ContentContext';
import { useLocalizedData } from '../../i18n/data.ar';
import { useLanguage, useT } from '../../i18n/useLanguage';
import { DfPattern } from '../brand/DfPattern';
import { Logo } from '../brand/Logo';
import { TridiMark } from '../brand/TridiMark';
import { Container } from './Container';

function getFooterLinkLabel(path: string, fallback: string, t: ReturnType<typeof useT>): string {
  switch (path) {
    case '/':
      return t.nav.home;
    case '/about':
      return t.nav.aboutLong;
    case '/services':
      return t.nav.servicesOverview;
    case '/services/intelligence':
      return t.nav.intelligenceCore;
    case '/services/performance-marketing':
      return t.nav.performanceMarketing;
    case '/services/search-intelligence':
      return t.nav.searchIntelligence;
    case '/services/growth-marketing':
      return t.nav.growthMarketing;
    case '/services/digital-transformation':
      return t.nav.digitalTransformation;
    case '/studio':
      return t.nav.studioFull;
    case '/industries':
      return t.nav.industries;
    case '/hospitality':
      return t.nav.hospitality;
    case '/contact':
      return t.nav.contact;
    default:
      return fallback;
  }
}

export function Footer() {
  const year = new Date().getFullYear();
  const { content } = useContent();
  const { openPreferences } = useConsent();
  const { localePath } = useLanguage();
  const { offices } = useLocalizedData();
  const t = useT();
  const rawEmail = content.siteSettings.contact.email;
  const email = rawEmail && !rawEmail.includes('gmail.com') ? rawEmail : SITE_CONFIG.contact.generalEmail;
  const { phone, socialLinks } = content.siteSettings.contact;

  return (
    <footer className="relative overflow-hidden df-surface-dark-section border-t border-[var(--border-dark)] text-[var(--white)] py-12 sm:py-20">
      <DfPattern tone="dark" opacity={0.036} />
      <Container className="relative z-20">
        <div className="grid gap-8 sm:gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-6">
            <div className="flex items-center justify-between gap-4 border-b border-[var(--border-dark)] pb-5">
              <Link
                to={localePath('/')}
                aria-label={t.nav.homeAriaLabel}
                className="inline-flex min-h-[44px] items-center"
              >
                <Logo variant="lockup-standard" theme="dark" size="lg" />
              </Link>
              <TridiMark size={40} tone="dark" className="opacity-80 shrink-0" />
            </div>

            <p className="max-w-sm text-sm leading-relaxed text-[var(--on-dark-muted)]">
              {t.footer.descriptionLead}
            </p>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--white)]">
              <span>{t.footer.badgeWholeField}</span>
              <span aria-hidden="true" className="text-[var(--pink)]">·</span>
              <span className="text-[var(--on-dark-muted)]">{t.footer.badgePerformance}</span>
            </div>
          </div>

          <div className="sm:col-span-6 lg:col-span-2 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--on-dark-subtle)]">
              {t.footer.navigationHeading}
            </h2>
            <ul className="space-y-1 text-sm">
              {FOOTER_COMPANY_LINKS.map((item) => (
                <li key={item.path} className="df-row">
                  <Link
                    to={localePath(item.path)}
                    className="relative z-10 flex min-h-[44px] items-center justify-between py-2 px-2 text-[var(--white)]/85 hover:text-[var(--white)]"
                  >
                    <span className="df-row-title">{getFooterLinkLabel(item.path, item.label, t)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="sm:col-span-6 lg:col-span-3 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--on-dark-subtle)]">
              {t.footer.practicesHeading}
            </h2>
            <ul className="space-y-1 text-sm">
              {FOOTER_PRACTICE_LINKS.map((item) => (
                <li key={item.path} className="df-row">
                  <Link
                    to={localePath(item.path)}
                    className="relative z-10 flex min-h-[44px] items-center justify-between py-2 px-2 text-[var(--white)]/85 hover:text-[var(--white)]"
                  >
                    <span className="df-row-title">{getFooterLinkLabel(item.path, item.label, t)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--on-dark-subtle)]">
              {t.footer.officesEnquiriesHeading}
            </h2>
            <dl className="space-y-3 text-xs leading-relaxed text-[var(--on-dark-muted)]">
              <div>
                <dt className="font-semibold text-[var(--white)]">{t.footer.officesLabel}</dt>
                {offices.map((office) => (
                  <dd key={office.city}>{office.addressLine}</dd>
                ))}
              </div>
              <div>
                <dt className="font-semibold text-[var(--white)]">{t.footer.enquiriesLabel}</dt>
                <dd className="flex flex-col">
                  <a
                    href={`mailto:${email || SITE_CONFIG.contact.generalEmail}`}
                    className="df-link-sweep inline-flex min-h-[44px] items-center text-[var(--white)]/90 hover:text-[var(--white)] break-all"
                  >
                    <span dir="ltr">{email || SITE_CONFIG.contact.generalEmail}</span>{' '}
                    {t.footer.generalSuffix}
                  </a>
                  <a
                    href={`mailto:${SITE_CONFIG.contact.businessEmail}`}
                    className="df-link-sweep inline-flex min-h-[44px] items-center text-[var(--white)]/90 hover:text-[var(--white)] break-all"
                  >
                    <span dir="ltr">{SITE_CONFIG.contact.businessEmail}</span>{' '}
                    {t.footer.newBusinessSuffix}
                  </a>
                </dd>
              </div>
              {phone && (
                <div>
                  <dt className="font-semibold text-[var(--white)]">{t.footer.phoneLabel}</dt>
                  <dd>
                    <a
                      href={`tel:${phone.replace(/\s+/g, '')}`}
                      dir="ltr"
                      className="df-link-sweep inline-flex min-h-[44px] items-center text-[var(--white)]/90 hover:text-[var(--white)]"
                    >
                      {phone}
                    </a>
                  </dd>
                </div>
              )}
              {socialLinks.length > 0 && (
                <div>
                  <dt className="font-semibold text-[var(--white)]">{t.footer.socialLabel}</dt>
                  <dd className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                    {socialLinks.map((social) => (
                      <a
                        key={`${social.label}-${social.url}`}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="df-link-sweep inline-flex min-h-[44px] items-center text-[var(--white)]/90 hover:text-[var(--white)]"
                      >
                        {social.label}
                      </a>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        <div className="mt-10 sm:mt-14 flex flex-col gap-4 border-t border-[var(--border-dark)] pt-6 sm:pt-7 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <p className="text-xs text-[var(--on-dark-subtle)]">
            &copy; {year} {SITE_CONFIG.brandName} {t.footer.foundedLine}
          </p>

          <nav aria-label={t.nav.legalNavAriaLabel} className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
            <Link
              to={localePath('/privacy')}
              className="df-link-sweep inline-flex min-h-[44px] items-center text-[var(--on-dark-muted)] hover:text-[var(--white)]"
            >
              {t.footer.privacyPolicy}
            </Link>
            <Link
              to={localePath('/cookies')}
              className="df-link-sweep inline-flex min-h-[44px] items-center text-[var(--on-dark-muted)] hover:text-[var(--white)]"
            >
              {t.footer.cookiePolicy}
            </Link>
            <button
              type="button"
              onClick={openPreferences}
              className="df-link-sweep inline-flex min-h-[44px] items-center text-[var(--on-dark-muted)] hover:text-[var(--white)] cursor-pointer"
            >
              {t.footer.cookieSettings}
            </button>
          </nav>

          <p dir="ltr" className="text-xs font-bold tracking-[0.22em] text-[var(--white)]">
            {SITE_CONFIG.domainDisplay}
          </p>
        </div>
      </Container>
    </footer>
  );
}
