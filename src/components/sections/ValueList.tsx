import { useLocalizedData } from '../../i18n/data.ar';

interface ValueListProps {
  title?: string;
}

export function ValueList({ title }: ValueListProps) {
  const { valueList, isAr } = useLocalizedData();
  const heading = title ?? (isAr ? 'قيمة Digital Field.' : 'The DF. Value');

  return (
    <div className="border-t border-[var(--border-subtle)] pt-10">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            {heading}
          </h3>
        </div>

        <ul className="lg:col-span-8 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {valueList.map((item) => (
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
