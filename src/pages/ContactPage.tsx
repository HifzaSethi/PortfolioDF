import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, Copy, Download, MessageCircle } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Container } from '../components/layout/Container';
import { Section } from '../components/layout/Section';
import { PracticeHero } from '../components/sections/PracticeHero';
import { AccentWord } from '../components/ui/AccentWord';
import { Button } from '../components/ui/Button';
import { FormField } from '../components/ui/FormField';
import { InlineStatus } from '../components/ui/InlineStatus';
import { getWhatsAppUrl, SITE_CONFIG } from '../config/site';
import { useContent } from '../context/ContentContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { useLocalizedData } from '../i18n/data.ar';
import { useLanguage, useT } from '../i18n/useLanguage';
import { track } from '../lib/analytics';
import {
  MESSAGE_MAX_LENGTH,
  MESSAGE_MIN_LENGTH,
  composeContactPlaintext,
  validateContactField,
  validateContactForm,
  type ContactFormErrors,
  type ContactFormValues,
} from '../lib/validation';

declare global {
  interface Window {
    grecaptcha?: {
      ready?: (cb: () => void) => void;
      execute?: (siteKey: string, options: { action: string }) => Promise<string>;
    };
  }
}

const RECAPTCHA_SITE_KEY = (import.meta.env.VITE_RECAPTCHA_SITE_KEY as string | undefined)?.trim() ?? '';

const SERVICE_OPTIONS: Array<{ value: string; labelAr: string }> = [
  { value: 'Intelligence', labelAr: 'الذكاء التجاري' },
  { value: 'Performance Marketing', labelAr: 'تسويق الأداء' },
  { value: 'Search Intelligence', labelAr: 'ذكاء البحث' },
  { value: 'Growth Marketing', labelAr: 'تسويق النمو' },
  { value: 'Digital Transformation', labelAr: 'التحول الرقمي' },
  { value: 'DF. Studio', labelAr: 'DF. Studio' },
  { value: 'Not sure yet', labelAr: 'غير متأكد بعد' },
];

const FIELD_INPUT_CLASSES =
  'w-full min-h-[44px] rounded-[10px] border border-[var(--border-strong)] bg-[var(--input-bg)] px-3.5 py-2.5 text-sm text-[var(--input-text)] placeholder:text-[var(--text-subtle)] df-input-focus focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] focus-visible:outline-offset-2';

export default function ContactPage() {
  usePageMeta('/contact');
  const [searchParams] = useSearchParams();
  const { content } = useContent();
  const { lang } = useLanguage();
  const t = useT();
  const { isAr, offices, industries: localizedIndustries } = useLocalizedData();
  const { email: storedEmail, phone: effectivePhone, socialLinks } = content.siteSettings.contact;

  // Guard against accidental personal Gmail seeded in CMS settings; fall back to DF. address
  const generalEmail =
    storedEmail && !storedEmail.toLowerCase().includes('@gmail.')
      ? storedEmail
      : SITE_CONFIG.contact.generalEmail;
  const businessEmail = SITE_CONFIG.contact.businessEmail;
  const whatsappUrl = getWhatsAppUrl();

  const industryOptions = [
    ...content.industries.items.map((enItem) => {
      const arMatch = localizedIndustries.find((loc) => loc.id === enItem.id);
      return {
        value: enItem.name,
        label: isAr && arMatch ? arMatch.name : enItem.name,
      };
    }),
    { value: 'Other', label: t.contact.otherIndustry },
  ];

  const [values, setValues] = useState<ContactFormValues>({
    name: '',
    email: '',
    company: '',
    industry: searchParams.get('industry') ?? '',
    service: searchParams.get('service') ?? '',
    message: '',
    consent: false,
    websiteHoneypot: '',
  });

  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'fallback' | 'error'>(
    'idle'
  );
  const [statusMessage, setStatusMessage] = useState('');
  const [composedText, setComposedText] = useState('');
  const [copied, setCopied] = useState(false);
  const recaptchaRequestedRef = useRef(false);

  const ensureRecaptchaLoaded = () => {
    if (!RECAPTCHA_SITE_KEY || recaptchaRequestedRef.current || typeof document === 'undefined') {
      return;
    }
    recaptchaRequestedRef.current = true;
    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(RECAPTCHA_SITE_KEY)}`;
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
  };

  useEffect(() => {
    const preIndustry = searchParams.get('industry');
    const preService = searchParams.get('service');
    setValues((prev) => ({
      ...prev,
      industry: preIndustry ?? prev.industry,
      service: preService ?? prev.service,
    }));
  }, [searchParams]);

  // Clear or translate active validation messages when switching language
  useEffect(() => {
    setErrors((prev) => {
      const next: ContactFormErrors = {};
      (Object.keys(prev) as Array<keyof ContactFormValues>).forEach((key) => {
        if (prev[key]) {
          const translated = validateContactField(
            key,
            values,
            SITE_CONFIG.contact.requirePrivacyConsent,
            lang
          );
          if (translated) next[key] = translated;
        }
      });
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const handleFieldChange = (field: keyof ContactFormValues, value: string | boolean) => {
    const next = { ...values, [field]: value };
    setValues(next);
    if (errors[field]) {
      const err = validateContactField(
        field,
        next,
        SITE_CONFIG.contact.requirePrivacyConsent,
        lang
      );
      setErrors((prev) => ({ ...prev, [field]: err }));
    }
  };

  const handleBlur = (field: keyof ContactFormValues) => {
    const err = validateContactField(
      field,
      values,
      SITE_CONFIG.contact.requirePrivacyConsent,
      lang
    );
    setErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (values.websiteHoneypot.trim()) {
      return;
    }

    const formErrors = validateContactForm(
      values,
      SITE_CONFIG.contact.requirePrivacyConsent,
      lang
    );
    setErrors(formErrors);

    const firstErrorField = (
      ['name', 'email', 'company', 'message', 'consent'] as Array<keyof ContactFormValues>
    ).find((key) => Boolean(formErrors[key]));

    if (firstErrorField) {
      document.getElementById(`contact-${firstErrorField}`)?.focus();
      setStatus('error');
      setStatusMessage(t.contact.errorReviewFields);
      return;
    }

    const displayIndustry =
      industryOptions.find((o) => o.value === values.industry)?.label ?? values.industry;
    const matchedService = SERVICE_OPTIONS.find((o) => o.value === values.service);
    const displayService =
      matchedService ? (isAr ? matchedService.labelAr : matchedService.value) : values.service;

    const endpoint = SITE_CONFIG.contact.contactEndpoint;
    const plaintext = composeContactPlaintext(
      { ...values, industry: displayIndustry, service: displayService },
      lang
    );
    setComposedText(plaintext);

    if (endpoint) {
      setStatus('submitting');
      try {
        let recaptchaToken: string | undefined;
        if (RECAPTCHA_SITE_KEY && typeof window.grecaptcha?.execute === 'function') {
          try {
            recaptchaToken = await window.grecaptcha.execute(RECAPTCHA_SITE_KEY, {
              action: 'contact_submit',
            });
          } catch {
            // Continue gracefully if reCAPTCHA script was blocked
          }
        }

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(recaptchaToken ? { ...values, recaptchaToken } : values),
        });
        if (!res.ok) throw new Error('Request failed');
        track('generate_lead', {
          service: values.service || 'unspecified',
          industry: values.industry || 'unspecified',
        });
        setStatus('success');
        setStatusMessage(t.contact.successSubmitted);
      } catch {
        setStatus('error');
        setStatusMessage(t.contact.errorEndpointFailed);
      }
      return;
    }

    const targetEmail = businessEmail || generalEmail;
    if (targetEmail) {
      const subject = encodeURIComponent(
        `${t.contact.emailSubjectPrefix} ${values.company.trim()}`
      );
      const body = encodeURIComponent(plaintext);
      track('generate_lead', {
        service: values.service || 'unspecified',
        industry: values.industry || 'unspecified',
      });
      window.location.href = `mailto:${targetEmail}?subject=${subject}&body=${body}`;
      setStatus('success');
      setStatusMessage(t.contact.successEmailClient);
      return;
    }

    setStatus('fallback');
    setStatusMessage(t.contact.fallbackReady);
  };

  const handleCopy = async () => {
    if (!composedText) return;
    try {
      await navigator.clipboard.writeText(composedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard fallback ignored safely
    }
  };

  const handleDownloadTxt = () => {
    if (!composedText) return;
    const blob = new Blob([composedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `digital-field-enquiry-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const privacyWording = isAr
    ? 'أوافق على قيام Digital Field. بمراجعة هذا الاستفسار والتواصل معي بشأنه.'
    : SITE_CONFIG.contact.privacyWordingPlaceholder;

  return (
    <>
      <PracticeHero
        routePath="/contact"
        surface="dark-mesh"
        title={
          <>
            {t.contact.heroTitlePrefix} <AccentWord>{t.contact.heroTitleAccent}</AccentWord>
          </>
        }
        lead={t.contact.heroLead}
      />

      <Section surface="page">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
            {/* Left: What happens next + Both Offices + Emails + Conditional WhatsApp */}
            <div className="lg:col-span-5 space-y-8">
              <div className="space-y-4">
                <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  {t.contact.whatHappensNext}
                </h2>
                <p className="text-base leading-relaxed text-[var(--text-muted)]">
                  {t.contact.whatHappensNextDesc}
                </p>
                <ol className="space-y-3 border-t border-[var(--border-subtle)] pt-4 text-sm text-[var(--text-primary)]">
                  {t.contact.nextSteps.map((step) => (
                    <li key={step} className="flex gap-3">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 bg-[var(--text-primary)] shrink-0"
                      />
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="df-card-surface df-ambient p-4 sm:p-6 space-y-5">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {t.contact.officesEnquiries}
                </p>
                <dl className="space-y-4 text-sm">
                  <div>
                    <dt className="font-bold text-[var(--text-primary)]">{t.contact.offices}</dt>
                    <dd className="mt-1 space-y-1.5 text-[var(--text-muted)]">
                      {offices.map((office) => (
                        <p key={office.city}>
                          <span className="font-semibold text-[var(--text-primary)]">
                            {office.city}:
                          </span>{' '}
                          {office.addressLine}
                        </p>
                      ))}
                    </dd>
                  </div>

                  <div>
                    <dt className="font-bold text-[var(--text-primary)]">{t.contact.generalEnquiries}</dt>
                    <dd className="text-[var(--text-muted)]">
                      <a
                        href={`mailto:${generalEmail}`}
                        dir="ltr"
                        className="df-link-sweep inline-flex min-h-[44px] items-center text-[var(--link-accent)] break-all"
                      >
                        {generalEmail}
                      </a>
                    </dd>
                  </div>

                  <div>
                    <dt className="font-bold text-[var(--text-primary)]">{t.contact.newBusiness}</dt>
                    <dd className="text-[var(--text-muted)]">
                      <a
                        href={`mailto:${businessEmail}`}
                        dir="ltr"
                        className="df-link-sweep inline-flex min-h-[44px] items-center text-[var(--link-accent)] break-all"
                      >
                        {businessEmail}
                      </a>
                    </dd>
                  </div>

                  {whatsappUrl && (
                    <div>
                      <dt className="font-bold text-[var(--text-primary)]">{t.contact.whatsapp}</dt>
                      <dd className="mt-1.5">
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--text-primary)] hover:border-[var(--link-accent)]"
                        >
                          <MessageCircle aria-hidden="true" className="h-4 w-4" />
                          <span>{t.contact.messageWhatsApp}</span>
                        </a>
                      </dd>
                    </div>
                  )}

                  {effectivePhone && (
                    <div>
                      <dt className="font-bold text-[var(--text-primary)]">{t.contact.phone}</dt>
                      <dd className="text-[var(--text-muted)]">
                        <a
                          href={`tel:${effectivePhone.replace(/\s+/g, '')}`}
                          dir="ltr"
                          className="df-link-sweep inline-flex min-h-[44px] items-center text-[var(--link-accent)]"
                        >
                          {effectivePhone}
                        </a>
                      </dd>
                    </div>
                  )}

                  {socialLinks.length > 0 && (
                    <div>
                      <dt className="font-bold text-[var(--text-primary)]">{t.contact.social}</dt>
                      <dd className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[var(--text-muted)]">
                        {socialLinks.map((social) => (
                          <a
                            key={`${social.label}-${social.url}`}
                            href={social.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="df-link-sweep inline-flex min-h-[44px] items-center text-[var(--link-accent)]"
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

            {/* Right: Accessible Form + Honest Success/Fallback States */}
            <div className="lg:col-span-7 df-card-surface p-4 sm:p-10 space-y-6">
              <form
                onSubmit={handleSubmit}
                onFocusCapture={ensureRecaptchaLoaded}
                noValidate
                className="space-y-5"
              >
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="contact-website">Website</label>
                  <input
                    id="contact-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={values.websiteHoneypot}
                    onChange={(e) => handleFieldChange('websiteHoneypot', e.target.value)}
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField id="contact-name" label={t.contact.name} required error={errors.name}>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      required
                      value={values.name}
                      onChange={(e) => handleFieldChange('name', e.target.value)}
                      onBlur={() => handleBlur('name')}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'contact-name-error' : undefined}
                      className={FIELD_INPUT_CLASSES}
                    />
                  </FormField>

                  <FormField
                    id="contact-email"
                    label={t.contact.businessEmail}
                    required
                    error={errors.email}
                  >
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      dir="ltr"
                      required
                      value={values.email}
                      onChange={(e) => handleFieldChange('email', e.target.value)}
                      onBlur={() => handleBlur('email')}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'contact-email-error' : undefined}
                      className={FIELD_INPUT_CLASSES}
                    />
                  </FormField>
                </div>

                <FormField id="contact-company" label={t.contact.company} required error={errors.company}>
                  <input
                    id="contact-company"
                    name="company"
                    type="text"
                    required
                    value={values.company}
                    onChange={(e) => handleFieldChange('company', e.target.value)}
                    onBlur={() => handleBlur('company')}
                    aria-invalid={Boolean(errors.company)}
                    aria-describedby={errors.company ? 'contact-company-error' : undefined}
                    className={FIELD_INPUT_CLASSES}
                  />
                </FormField>

                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField id="contact-industry" label={t.contact.industry}>
                    <select
                      id="contact-industry"
                      name="industry"
                      value={values.industry}
                      onChange={(e) => handleFieldChange('industry', e.target.value)}
                      className={FIELD_INPUT_CLASSES}
                    >
                      <option value="">{t.contact.selectIndustry}</option>
                      {industryOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField id="contact-service" label={t.contact.serviceOfInterest}>
                    <select
                      id="contact-service"
                      name="service"
                      value={values.service}
                      onChange={(e) => handleFieldChange('service', e.target.value)}
                      className={FIELD_INPUT_CLASSES}
                    >
                      <option value="">{t.contact.selectPractice}</option>
                      {SERVICE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {isAr ? opt.labelAr : opt.value}
                        </option>
                      ))}
                    </select>
                  </FormField>
                </div>

                <FormField
                  id="contact-message"
                  label={t.contact.objectiveQuestion}
                  required
                  error={errors.message}
                  hint={isAr ? t.contact.minCharsHint : `Minimum ${MESSAGE_MIN_LENGTH} characters.`}
                  counter={`${values.message.trim().length} / ${MESSAGE_MAX_LENGTH}`}
                >
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={5}
                    required
                    maxLength={MESSAGE_MAX_LENGTH}
                    value={values.message}
                    onChange={(e) => handleFieldChange('message', e.target.value)}
                    onBlur={() => handleBlur('message')}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={
                      errors.message ? 'contact-message-error' : 'contact-message-hint'
                    }
                    className="w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--input-bg)] px-3.5 py-3 text-sm text-[var(--input-text)] placeholder:text-[var(--text-subtle)] df-input-focus focus-visible:outline-2 focus-visible:outline-[var(--focus-color)] focus-visible:outline-offset-2"
                  />
                </FormField>

                {SITE_CONFIG.contact.requirePrivacyConsent && (
                  <FormField id="contact-consent" label={t.contact.privacyConsentLabel} required error={errors.consent}>
                    <label className="flex min-h-[44px] items-center gap-3 py-1 text-sm text-[var(--text-primary)] cursor-pointer">
                      <input
                        id="contact-consent"
                        type="checkbox"
                        checked={values.consent}
                        onChange={(e) => handleFieldChange('consent', e.target.checked)}
                        className="h-5 w-5 shrink-0 accent-[var(--text-primary)]"
                      />
                      <span>{privacyWording}</span>
                    </label>
                  </FormField>
                )}

                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={status === 'submitting'}
                    ctaLabel={t.actions.startTheConversation}
                    ctaLocation="contact_form"
                    className="w-full sm:w-auto"
                  >
                    {status === 'submitting' ? t.contact.submitting : t.actions.startTheConversation}
                  </Button>
                </div>
              </form>

              {status === 'error' && (
                <InlineStatus variant="error" title={t.contact.errorTitle}>
                  {statusMessage}
                </InlineStatus>
              )}

              {status === 'success' && (
                <InlineStatus variant="success" title={t.contact.successTitle}>
                  {statusMessage}
                </InlineStatus>
              )}

              {status === 'fallback' && (
                <InlineStatus variant="info" title={statusMessage}>
                  <p className="mb-3">{t.contact.fallbackExplanation}</p>
                  <textarea
                    readOnly
                    aria-label={t.contact.composedEnquiryLabel}
                    rows={8}
                    value={composedText}
                    className="w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--input-bg)] p-3 font-mono text-xs text-[var(--input-text)]"
                  />
                  <div className="mt-3 flex flex-wrap gap-3">
                    <Button type="button" variant="primary" onClick={handleCopy}>
                      {copied ? (
                        <>
                          <Check aria-hidden="true" className="h-4 w-4" />
                          <span>{t.contact.copiedMessage}</span>
                        </>
                      ) : (
                        <>
                          <Copy aria-hidden="true" className="h-4 w-4" />
                          <span>{t.contact.copyMessage}</span>
                        </>
                      )}
                    </Button>
                    <Button type="button" variant="secondary" onClick={handleDownloadTxt}>
                      <Download aria-hidden="true" className="h-4 w-4" />
                      <span>{t.contact.downloadTxt}</span>
                    </Button>
                  </div>
                </InlineStatus>
              )}
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
