import { useState, type KeyboardEvent } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useLanguage } from '../../i18n/useLanguage';

export interface BriefToResultSpatialProps {
  intro: string;
  steps: string[];
  closing: string;
}

interface StageContext {
  en: { role: string; detail: string; metric: string };
  ar: { role: string; detail: string; metric: string };
}

const STAGE_CONTEXTS: StageContext[] = [
  {
    en: {
      role: 'Commercial Input',
      detail:
        'Commercial revenue targets, Search Demand signals, and conversion bottlenecks define what the creative must change before anyone opens a camera or brief.',
      metric: 'Objective · Signal Anchor',
    },
    ar: {
      role: 'المدخل التجاري',
      detail:
        'أهداف الإيرادات وإشارات الطلب البحثي وفجوات التحويل تحدد ما يجب أن يحققه الإبداع قبل فتح أي كاميرا أو بدء أي تصميم.',
      metric: 'الهدف · مرجع الإشارات',
    },
  },
  {
    en: {
      role: 'Intelligence-Led Direction',
      detail:
        'Strategy translates signal diagnostics into exact channel specifications: format ratios, hook hierarchy, buyer objections, and language nuance (EN / AR).',
      metric: 'Signal-to-Brief Spec',
    },
    ar: {
      role: 'توجيه مبني على الذكاء',
      detail:
        'تترجم الاستراتيجية تشخيص الإشارات إلى مواصفات دقيقة: أبعاد المنصات، تسلسل الرسائل، ومعالجة تردد العميل باللغتين العربية والإنجليزية.',
      metric: 'تحويل الإشارة إلى موجز',
    },
  },
  {
    en: {
      role: 'Integrated Craft',
      detail:
        'Copywriting, photography, video, graphic design, motion, and governed AI content execute against one shared commercial brief without siloed hand-offs.',
      metric: '6 Disciplines · 1 Brief',
    },
    ar: {
      role: 'إنتاج إبداعي متكامل',
      detail:
        'الكتابة والتصوير والفيديو والتصميم والموشن وإنتاج الذكاء الاصطناعي المحوكم تُنفّذ ضمن موجز تجاري واحد مترابط.',
      metric: '6 تخصصات · موجز واحد',
    },
  },
  {
    en: {
      role: 'Channel Deployment',
      detail:
        'Modular masters and tested variations deploy simultaneously across search landing pages, paid acquisition, lifecycle CRM, and hospitality touchpoints.',
      metric: 'Omnichannel Assets',
    },
    ar: {
      role: 'النشر عبر القنوات',
      detail:
        'تنطلق النسخ المعيارية والتنويعات المختبرة بتناغم عبر صفحات الهبوط والوسائط المدفوعة وإدارة العملاء ونقاط اتصال الضيافة.',
      metric: 'أصول متعددة القنوات',
    },
  },
  {
    en: {
      role: 'Commercial Attribution',
      detail:
        'DF. Intelligence isolates creative lift on qualified leads, direct bookings, conversion rate, and revenue contribution—never stopping at surface engagement.',
      metric: 'Bookings · Leads · Revenue',
    },
    ar: {
      role: 'قياس الأثر التجاري',
      detail:
        'يعزل DF. Intelligence أثر كل مخرج إبداعي على الحجوزات المباشرة والطلبات المؤهلة ومعدلات التحويل والإيرادات الفعلية.',
      metric: 'الحجوزات · الطلبات · الإيرادات',
    },
  },
  {
    en: {
      role: 'Compounding Feedback Loop',
      detail:
        'Verified commercial performance feeds straight back into the Strategy Intelligence Layer so every successive brief opens from higher empirical conviction.',
      metric: 'Return Signal → Step 01',
    },
    ar: {
      role: 'حلقة التطوير المستمر',
      detail:
        'تعود النتائج التجارية المؤكدة مباشرة إلى طبقة الذكاء التجاري ليبدأ كل موجز قادم من مستوى أعلى من اليقين والفعالية.',
      metric: 'تغذية راجعة ← الخطوة 01',
    },
  },
];

export function BriefToResultSpatial({
  intro,
  steps,
  closing,
}: BriefToResultSpatialProps) {
  const { isRtl } = useLanguage();
  const reducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);

  const safeSteps = steps.slice(0, 6);
  const total = Math.max(1, safeSteps.length);
  const activeContext = STAGE_CONTEXTS[activeIndex] ?? STAGE_CONTEXTS[0];
  const localeCtx = isRtl ? activeContext.ar : activeContext.en;

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const nextKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const prevKey = isRtl ? 'ArrowRight' : 'ArrowLeft';

    if (event.key === nextKey || event.key === 'ArrowDown') {
      event.preventDefault();
      const next = (index + 1) % total;
      setActiveIndex(next);
      document.getElementById(`df-brief-step-${next}`)?.focus();
    } else if (event.key === prevKey || event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = (index - 1 + total) % total;
      setActiveIndex(prev);
      document.getElementById(`df-brief-step-${prev}`)?.focus();
    }
  };

  // Spatial progress along SVG loop rail (6 equidistant points from x=70 to x=730)
  const stepX = (idx: number) => (total > 1 ? 70 + (idx / (total - 1)) * 660 : 400);
  const activeX = stepX(activeIndex);
  const isFeedbackStep = activeIndex === total - 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
          {intro}
        </p>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--link-accent)] tabular-nums">
          0{activeIndex + 1} / 0{total} · {localeCtx.role}
        </p>
      </div>

      {/* Spatial SVG Return Loop Trajectory (Desktop/Tablet) */}
      <div className="hidden md:block px-2" aria-hidden="true">
        <svg
          viewBox="0 0 800 54"
          className="w-full h-12 overflow-visible rtl:-scale-x-100"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="df-brief-rail-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--text-subtle)" />
              <stop offset="55%" stopColor="var(--pink)" />
              <stop offset="100%" stopColor="var(--pink-hi)" />
            </linearGradient>
          </defs>

          {/* Base straight trajectory */}
          <line
            x1="70"
            y1="16"
            x2="730"
            y2="16"
            stroke="var(--text-primary)"
            strokeOpacity="0.16"
            strokeWidth="1.5"
          />

          {/* Active forward progress beam */}
          <line
            x1="70"
            y1="16"
            x2={activeX}
            y2="16"
            stroke="url(#df-brief-rail-grad)"
            strokeWidth="2.5"
            className="transition-[x2] duration-[var(--dur-base)] ease-[var(--ease-out)]"
          />

          {/* Closed feedback loop return arc from Next Brief (06) -> Objectives (01) */}
          <path
            d="M 730 16 C 730 48, 70 48, 70 16"
            fill="none"
            stroke={isFeedbackStep ? 'var(--pink)' : 'var(--link-accent)'}
            strokeOpacity={isFeedbackStep ? 0.92 : 0.28}
            strokeWidth={isFeedbackStep ? 2.25 : 1.25}
            strokeDasharray="5 5"
          />

          {safeSteps.map((_, idx) => {
            const cx = stepX(idx);
            const isCurr = idx === activeIndex;
            const isLit = idx <= activeIndex;
            return (
              <circle
                key={idx}
                cx={cx}
                cy="16"
                r={isCurr ? 5.5 : 3.5}
                fill={isCurr ? 'var(--pink)' : isLit ? 'var(--link-accent)' : 'var(--text-primary)'}
                fillOpacity={isCurr ? 1 : isLit ? 0.78 : 0.3}
              />
            );
          })}
        </svg>
      </div>

      {/* 6 Spatial Perspective Step Stations */}
      <ol
        data-gsap="stagger"
        className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-6 [perspective:1400px]"
        role="listbox"
        aria-label={intro}
      >
        {safeSteps.map((step, idx) => {
          const isCurrent = idx === activeIndex;
          const isLit = idx <= activeIndex;
          const dist = idx - activeIndex;
          const tiltDeg = reducedMotion ? 0 : Math.max(-6, Math.min(6, dist * 1.8));
          const translateZPx = reducedMotion ? 0 : isCurrent ? 14 : Math.max(-18, -Math.abs(dist) * 4);

          return (
            <li key={`${step}-${idx}`} data-gsap-item="">
              <button
                id={`df-brief-step-${idx}`}
                type="button"
                role="option"
                aria-selected={isCurrent}
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                style={{
                  transform: `translate3d(0, ${isCurrent && !reducedMotion ? '-4px' : '0px'}, ${translateZPx}px) rotateY(${tiltDeg}deg)`,
                  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className={`w-full h-full min-h-[126px] text-start p-4 rounded-[12px] border flex flex-col justify-between gap-3 transition-[transform,border-color,background-color,box-shadow] duration-[var(--dur-base)] cursor-pointer ${
                  isCurrent
                    ? 'border-[var(--pink)] bg-[var(--bg-card-active)] text-[var(--text-on-card-active)] shadow-[var(--shadow-lift)]'
                    : isLit
                      ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--link-accent)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span
                    className={`text-xs font-bold tabular-nums tracking-[0.14em] ${
                      isCurrent ? 'text-[var(--pink)]' : 'text-[var(--text-subtle)]'
                    }`}
                  >
                    0{idx + 1}
                  </span>
                  {idx === total - 1 ? (
                    <RotateCcw
                      aria-hidden="true"
                      className={`h-3.5 w-3.5 transition-transform duration-[var(--dur-base)] ${
                        isCurrent ? 'text-[var(--pink)] -rotate-45' : 'text-[var(--text-muted)]'
                      }`}
                    />
                  ) : (
                    <ArrowRight
                      aria-hidden="true"
                      className={`h-3.5 w-3.5 rtl:rotate-180 transition-transform duration-[var(--dur-base)] ${
                        isCurrent
                          ? 'text-[var(--pink)] translate-x-0.5 rtl:-translate-x-0.5'
                          : 'text-[var(--text-muted)]'
                      }`}
                    />
                  )}
                </div>

                <span className="text-sm font-bold leading-snug">{step}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* Active Stage Spatial Context Drawer */}
      <div
        aria-live="polite"
        className="df-card-surface df-ambient df-panel-hairline p-5 sm:p-6 grid gap-4 lg:grid-cols-12 lg:items-center"
      >
        <div key={activeIndex} className="df-panel-crossfade lg:col-span-8 space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--link-accent)]">
            0{activeIndex + 1} · {safeSteps[activeIndex]} — {localeCtx.role}
          </p>
          <p className="text-sm sm:text-base leading-relaxed text-[var(--text-primary)]">
            {localeCtx.detail}
          </p>
        </div>

        <div className="lg:col-span-4 lg:border-s lg:border-[var(--border-subtle)] lg:ps-6 space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--pink)]">
            {localeCtx.metric}
          </p>
          <p className="text-xs leading-relaxed text-[var(--text-muted)]">{closing}</p>
        </div>
      </div>
    </div>
  );
}
