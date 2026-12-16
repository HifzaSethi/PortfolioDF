import { Container } from '../layout/Container';
import { Section } from '../layout/Section';
import { APPROVED_CLIENT_LOGOS, type ApprovedClientLogo } from '../../data/proof';
import { useT } from '../../i18n/useLanguage';

interface ProofStripProps {
  logos?: ApprovedClientLogo[];
  heading?: string;
}

export function ProofStrip({
  logos = APPROVED_CLIENT_LOGOS,
  heading,
}: ProofStripProps) {
  const t = useT();
  if (!logos || logos.length === 0) return null;

  return (
    <Section surface="page" compact>
      <Container className="space-y-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
          {heading ?? t.common.selectedClients}
        </p>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 items-center">
          {logos.map((logo) => (
            <li
              key={logo.id}
              className="df-card-surface df-ambient flex min-h-[72px] items-center justify-center p-4"
            >
              <img
                src={logo.logoSrc}
                alt={logo.alt || logo.name}
                loading="lazy"
                decoding="async"
                className="max-h-9 w-auto object-contain"
              />
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}
