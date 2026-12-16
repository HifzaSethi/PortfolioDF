import { useState } from 'react';
import { useLocalizedData } from '../../i18n/data.ar';
import { useT } from '../../i18n/useLanguage';
import type { HospitalityDimensionId } from '../../types/content';
import { Accordion } from '../ui/Accordion';

export function HospitalityEcosystem() {
  const { hospitalityDimensions, hospitalityTouchpoints, isAr } = useLocalizedData();
  const t = useT();
  const [selectedDimension, setSelectedDimension] = useState<HospitalityDimensionId | 'all'>('all');
  const [selectedTouchpointId, setSelectedTouchpointId] = useState<string>(
    hospitalityTouchpoints[0].id
  );

  const selectedTouchpoint =
    hospitalityTouchpoints.find((tp) => tp.id === selectedTouchpointId) ??
    hospitalityTouchpoints[0];

  const dimensionTitleMap = t.diagrams.hospitalityDimensions;

  return (
    <div className="space-y-8">
      {/* Dimension Filter Controls */}
      <div
        className="flex flex-wrap items-center gap-2.5"
        role="group"
        aria-label={t.diagrams.hospitalityFilterAria}
      >
        <button
          type="button"
          aria-pressed={selectedDimension === 'all'}
          onClick={() => setSelectedDimension('all')}
          className={`min-h-[44px] px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] border df-interactive cursor-pointer ${
            selectedDimension === 'all'
              ? 'df-gradient-accent text-[var(--white)] border-transparent'
              : 'border-[var(--border-dark-strong)] text-[var(--white)]/85 hover:border-[var(--purple-soft)]'
          }`}
        >
          <span>{t.diagrams.hospitalityAll14}</span>
        </button>
        {hospitalityDimensions.map((dim) => (
          <button
            key={dim.id}
            type="button"
            aria-pressed={selectedDimension === dim.id}
            onClick={() => {
              setSelectedDimension(dim.id);
              const firstMatch = hospitalityTouchpoints.find((tp) => tp.dimension === dim.id);
              if (firstMatch) setSelectedTouchpointId(firstMatch.id);
            }}
            className={`min-h-[44px] px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] border df-interactive cursor-pointer ${
              selectedDimension === dim.id
                ? 'df-gradient-accent text-[var(--white)] border-transparent'
                : 'border-[var(--border-dark-strong)] text-[var(--white)]/85 hover:border-[var(--purple-soft)]'
            }`}
          >
            <span>{dim.title}</span>
          </button>
        ))}
      </div>

      {/* Desktop Map */}
      <div className="hidden lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start">
        <div className="lg:col-span-8 df-glass-dark p-6 space-y-5">
          {/* Core Banner */}
          <div className="flex items-center justify-between border-b border-[var(--border-dark)] pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--eyebrow-accent)]">
                {t.diagrams.hospitalityCentralCore}
              </p>
              <p className="text-lg font-extrabold text-[var(--white)]">
                {t.diagrams.hospitalityCommercialPerformance}
              </p>
            </div>
            <p className="text-xs text-[var(--on-dark-muted)]">
              {t.diagrams.hospitalityCoreKpisLine}
            </p>
          </div>

          {/* 14 Touchpoints */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {hospitalityTouchpoints.map((tp) => {
              const isSelected = tp.id === selectedTouchpoint.id;
              const matchesDimension =
                selectedDimension === 'all' || tp.dimension === selectedDimension;
              return (
                <button
                  key={tp.id}
                  type="button"
                  onClick={() => setSelectedTouchpointId(tp.id)}
                  onMouseEnter={() => setSelectedTouchpointId(tp.id)}
                  onFocus={() => setSelectedTouchpointId(tp.id)}
                  data-spotlight=""
                  className={`p-3.5 text-start border min-h-[76px] flex flex-col justify-between df-interactive ${
                    isSelected
                      ? 'border-[var(--purple)] bg-[rgba(179,79,255,0.14)] text-[var(--white)]'
                      : matchesDimension
                        ? 'border-[var(--border-dark-strong)] bg-[var(--black)]/65 text-[var(--white)] hover:border-[var(--purple-soft)]'
                        : 'border-[var(--border-dark)] bg-[var(--black)]/35 text-[var(--white)]/40'
                  }`}
                >
                  <span
                    className={`text-[12px] font-semibold uppercase tracking-[0.14em] ${
                      isSelected ? 'text-[var(--eyebrow-accent)]' : 'text-[var(--eyebrow-blue)]'
                    }`}
                  >
                    {dimensionTitleMap[tp.dimension]}
                  </span>
                  <span className="mt-1.5 text-xs font-bold leading-snug">{tp.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Touchpoint Contribution Panel */}
        <div
          aria-live="polite"
          className="lg:col-span-4 df-glass-dark p-6 sm:p-7 space-y-4"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--eyebrow-accent)]">
            {isAr
              ? `${t.diagrams.hospitalityDimensionSuffix} ${dimensionTitleMap[selectedTouchpoint.dimension]}`
              : `${dimensionTitleMap[selectedTouchpoint.dimension]} ${t.diagrams.hospitalityDimensionSuffix}`}
          </p>
          <h3 className="text-2xl font-extrabold text-[var(--white)]">
            {selectedTouchpoint.name}
          </h3>
          <p className="text-sm leading-relaxed text-[var(--on-dark-muted)]">
            {selectedTouchpoint.contribution}
          </p>
          <div className="border-t border-[var(--border-dark)] pt-4">
            <p className="text-xs font-semibold text-[var(--white)]">
              {t.diagrams.hospitalityFeedsInto}
            </p>
          </div>
        </div>
      </div>

      {/* Mobile Grouped Accordion */}
      <div className="lg:hidden">
        <Accordion
          tone="dark"
          defaultOpenIds={['demand']}
          items={hospitalityDimensions.map((dim) => ({
            id: dim.id,
            title: dim.title,
            subtitle: dim.summary,
            content: (
              <ul className="space-y-3">
                {hospitalityTouchpoints
                  .filter((tp) => tp.dimension === dim.id)
                  .map((tp) => (
                    <li
                      key={tp.id}
                      className="border border-[var(--border-dark)] bg-[var(--black)]/60 p-3.5"
                    >
                      <p className="text-sm font-bold text-[var(--white)]">{tp.name}</p>
                      <p className="mt-1 text-xs text-[var(--on-dark-muted)]">{tp.contribution}</p>
                    </li>
                  ))}
              </ul>
            ),
          }))}
        />
      </div>
    </div>
  );
}
