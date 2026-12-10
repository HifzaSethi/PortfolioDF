import { Link } from 'react-router-dom';
import { FOOTER_COMPANY_LINKS, FOOTER_PRACTICE_LINKS } from '../../config/nav';
import { SITE_CONFIG } from '../../config/site';
import { useContent } from '../../context/ContentContext';
import { Logo } from '../brand/Logo';
import { TridiMark } from '../brand/TridiMark';
import { Container } from './Container';

export function Footer() {
  const year = new Date().getFullYear();
  const { content } = useContent();
  const { email, phone, socialLinks } = content.siteSettings.contact;
  const hasDirectContact = Boolean(email || phone || socialLinks.length > 0);

  return (
    <footer className="relative z-20 overflow-hidden df-mesh-dark df-mesh-animate border-t border-[var(--border-dark)] text-[var(--soft-white)] py-16 sm:py-20">
      <Container className="relative z-20">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand Lockup, Positioning & Tridi Decorative Emblem */}
          <div className="lg:col-span-4 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <Link to="/" aria-label="Digital Field. Home" className="inline-flex min-h-[44px] items-center">
                <Logo variant="lockup-standard" theme="dark" size="lg" />
              </Link>
              <TridiMark size={44} tone="dark" className="opacity-85 shrink-0" />
            </div>

            <p className="max-w-sm text-sm leading-relaxed text-[var(--on-dark-muted)]">
              Digital Performance &amp; Intelligence Consultancy. Connecting brand, content, media,
              search, technology, customer experience, and data into measurable commercial growth.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-block rounded-[10px] border border-[var(--border-dark-strong)] bg-[var(--charcoal)] px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[var(--soft-white)]">
                See the Whole Field
              </span>
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--soft-white)]/80">
                Performance in Context.
              </span>
            </div>
          </div>

          {/* Sitemap Links */}
          <div className="sm:col-span-6 lg:col-span-2 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--on-dark-subtle)]">
              Navigation
            </h2>
            <ul className="space-y-1 text-sm">
              {FOOTER_COMPANY_LINKS.map((item) => (
                <li key={item.path} className="df-row">
                  <Link
                    to={item.path}
                    className="relative z-10 flex min-h-[44px] items-center justify-between py-2 px-2 text-[var(--soft-white)]/85 hover:text-[var(--soft-white)]"
                  >
                    <span className="df-row-title">{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Practices Links */}
          <div className="sm:col-span-6 lg:col-span-3 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--on-dark-subtle)]">
              Consultancy Practices
            </h2>
            <ul className="space-y-1 text-sm">
              {FOOTER_PRACTICE_LINKS.map((item) => (
                <li key={item.path} className="df-row">
                  <Link
                    to={item.path}
                    className="relative z-10 flex min-h-[44px] items-center justify-between py-2 px-2 text-[var(--soft-white)]/85 hover:text-[var(--soft-white)]"
                  >
                    <span className="df-row-title">{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Block */}
          <div className="lg:col-span-3 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--on-dark-subtle)]">
              Contact
            </h2>
            <dl className="space-y-2.5 text-xs leading-relaxed text-[var(--on-dark-muted)]">
              <div>
                <dt className="font-semibold text-[var(--off-white)]">Location</dt>
                <dd>
                  {SITE_CONFIG.location.city}, {SITE_CONFIG.location.country}
                </dd>
              </div>
              {email && (
                <div>
                  <dt className="font-semibold text-[var(--off-white)]">Email</dt>
                  <dd>
                    <a
                      href={`mailto:${email}`}
                      className="df-link-sweep inline-flex min-h-[44px] items-center text-[var(--off-white)]/90 hover:text-[var(--off-white)] break-all"
                    >
                      {email}
                    </a>
                  </dd>
                </div>
              )}
              {phone && (
                <div>
                  <dt className="font-semibold text-[var(--off-white)]">Phone</dt>
                  <dd>
                    <a
                      href={`tel:${phone.replace(/\s+/g, '')}`}
                      className="df-link-sweep inline-flex min-h-[44px] items-center text-[var(--off-white)]/90 hover:text-[var(--off-white)]"
                    >
                      {phone}
                    </a>
                  </dd>
                </div>
              )}
              {socialLinks.length > 0 && (
                <div>
                  <dt className="font-semibold text-[var(--off-white)]">Social</dt>
                  <dd className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                    {socialLinks.map((social) => (
                      <a
                        key={`${social.label}-${social.url}`}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="df-link-sweep inline-flex min-h-[44px] items-center text-[var(--off-white)]/90 hover:text-[var(--off-white)]"
                      >
                        {social.label}
                      </a>
                    ))}
                  </dd>
                </div>
              )}
              {!hasDirectContact && (
                <div>
                  <dt className="font-semibold text-[var(--soft-white)]">Inquiries</dt>
                  <dd className="mt-1">
                    <Link
                      to="/contact"
                      className="df-link-sweep inline-flex min-h-[44px] items-center font-semibold text-[var(--soft-white)] hover:text-[var(--metallic-silver)]"
                    >
                      Start a conversation
                    </Link>
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-[var(--border-dark)] pt-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[var(--on-dark-subtle)]">
            &copy; {year} {SITE_CONFIG.brandName} Founded {SITE_CONFIG.foundingYear} in Dubai,
            United Arab Emirates.
          </p>
          <p className="text-xs font-bold tracking-[0.22em] text-[var(--soft-white)]">
            {SITE_CONFIG.domainDisplay}
          </p>
        </div>
      </Container>
    </footer>
  );
}
