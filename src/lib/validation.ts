export interface ContactFormValues {
  name: string;
  email: string;
  company: string;
  industry: string;
  service: string;
  message: string;
  consent: boolean;
  websiteHoneypot: string; // Spam trap
}

export type ContactFormErrors = Partial<Record<keyof ContactFormValues, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MESSAGE_MIN_LENGTH = 20;
export const MESSAGE_MAX_LENGTH = 2000;

export function validateContactField(
  field: keyof ContactFormValues,
  values: ContactFormValues,
  requireConsent: boolean,
  lang: 'en' | 'ar' = 'en'
): string | undefined {
  const isAr = lang === 'ar';

  switch (field) {
    case 'name':
      if (!values.name.trim()) {
        return isAr ? 'يرجى إدخال الاسم الكامل.' : 'Please enter your name.';
      }
      if (values.name.trim().length < 2) {
        return isAr ? 'يجب أن يكون الاسم مكوناً من حرفين على الأقل.' : 'Name must be at least 2 characters.';
      }
      return undefined;

    case 'email':
      if (!values.email.trim()) {
        return isAr ? 'يرجى إدخال البريد الإلكتروني للعمل.' : 'Please enter your business email.';
      }
      if (!EMAIL_PATTERN.test(values.email.trim())) {
        return isAr
          ? 'يرجى إدخال بريد إلكتروني صحيح (مثال: name@company.com).'
          : 'Please enter a valid email address (for example, name@company.com).';
      }
      return undefined;

    case 'company':
      if (!values.company.trim()) {
        return isAr
          ? 'يرجى إدخال اسم الشركة أو المؤسسة.'
          : 'Please enter your company or organization name.';
      }
      return undefined;

    case 'message': {
      const len = values.message.trim().length;
      if (!len) {
        return isAr
          ? 'يرجى توضيح الهدف التجاري الذي تسعى الشركة لتحقيقه.'
          : 'Please tell us what the business is trying to achieve.';
      }
      if (len < MESSAGE_MIN_LENGTH) {
        return isAr
          ? `يرجى مشاركة ما لا يقل عن ${MESSAGE_MIN_LENGTH} حرفاً (متبقٍ ${MESSAGE_MIN_LENGTH - len} حرفاً).`
          : `Please share at least ${MESSAGE_MIN_LENGTH} characters of context (${MESSAGE_MIN_LENGTH - len} more needed).`;
      }
      if (len > MESSAGE_MAX_LENGTH) {
        return isAr
          ? `يجب ألا تتجاوز الرسالة ${MESSAGE_MAX_LENGTH} حرفاً.`
          : `Message must be under ${MESSAGE_MAX_LENGTH} characters.`;
      }
      return undefined;
    }

    case 'consent':
      if (requireConsent && !values.consent) {
        return isAr
          ? 'يرجى تأكيد الموافقة على إشعار الخصوصية قبل المتابعة.'
          : 'Please confirm the privacy acknowledgement before continuing.';
      }
      return undefined;

    default:
      return undefined;
  }
}

export function validateContactForm(
  values: ContactFormValues,
  requireConsent: boolean,
  lang: 'en' | 'ar' = 'en'
): ContactFormErrors {
  const errors: ContactFormErrors = {};
  const fields: Array<keyof ContactFormValues> = ['name', 'email', 'company', 'message', 'consent'];

  for (const field of fields) {
    const err = validateContactField(field, values, requireConsent, lang);
    if (err) errors[field] = err;
  }

  return errors;
}

export function composeContactPlaintext(
  values: ContactFormValues,
  lang: 'en' | 'ar' = 'en'
): string {
  if (lang === 'ar') {
    return [
      'DIGITAL FIELD. — طلب محادثة واستشارة جديد',
      '========================================',
      `الاسم: ${values.name.trim()}`,
      `البريد الإلكتروني للعمل: ${values.email.trim()}`,
      `الشركة أو المؤسسة: ${values.company.trim()}`,
      `القطاع: ${values.industry || 'غير محدد'}`,
      `الخدمة المطلوبة: ${values.service || 'غير محددة بعد'}`,
      '',
      'الهدف التجاري وسياق الأعمال:',
      values.message.trim(),
    ].join('\n');
  }

  return [
    'DIGITAL FIELD. — NEW CONVERSATION INQUIRY',
    '========================================',
    `Name: ${values.name.trim()}`,
    `Business Email: ${values.email.trim()}`,
    `Company: ${values.company.trim()}`,
    `Industry: ${values.industry || 'Not specified'}`,
    `Service of Interest: ${values.service || 'Not sure yet'}`,
    '',
    'Business Objective & Context:',
    values.message.trim(),
  ].join('\n');
}
