interface ArchitecturalConnectorProps {
  index?: string;
  label?: string;
  className?: string;
}

/**
 * Minimal architectural section bridge: animated brushed-silver hairline rule
 * paired with a subtle orbital crosshair node that drifts smoothly on scroll.
 */
export function ArchitecturalConnector({
  index,
  label,
  className = '',
}: ArchitecturalConnectorProps) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center gap-4 pb-6 sm:pb-8 select-none ${className}`}
    >
      <div className="relative flex-1 h-px bg-[var(--border-subtle)] overflow-visible">
        <div
          data-gsap="line"
          className="h-px w-full bg-[linear-gradient(90deg,var(--electric-blue),var(--violet)_48%,var(--magenta)_76%,transparent)]"
        />
        <span
          data-gsap="connector-tick"
          className="absolute right-[18%] top-1/2 -translate-y-1/2 h-2 w-2 rounded-full border border-[var(--violet)] bg-[var(--bg-page)]"
        />
      </div>

      {(index || label) && (
        <div className="flex items-center gap-2 shrink-0 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-subtle)] tabular-nums">
          {index && <span>{index}</span>}
          {index && label && <span className="opacity-50">/</span>}
          {label && <span>{label}</span>}
        </div>
      )}
    </div>
  );
}
