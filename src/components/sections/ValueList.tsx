import { DF_VALUE_LIST } from '../../data/values';

interface ValueListProps {
  title?: string;
}

export function ValueList({ title = 'The DF. Value' }: ValueListProps) {
  return (
    <div className="border-t border-[var(--border-subtle)] pt-10">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            {title}
          </h3>
        </div>

        <ul className="lg:col-span-8 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {DF_VALUE_LIST.map((item) => (
            <li
              key={item}
              className="border-b border-[var(--border-subtle)] pb-3 flex items-baseline gap-3"
            >
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 bg-[var(--text-primary)] translate-y-[-2px]" />
              <span className="text-sm font-semibold text-[var(--text-primary)]">{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
