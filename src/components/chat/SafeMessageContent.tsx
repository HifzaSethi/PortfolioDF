import { Fragment, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage, useT } from '../../i18n/useLanguage';
import { ALLOWED_INTERNAL_ROUTES } from './chatApi';

function getLocalizedRouteLabel(
  route: string,
  t: ReturnType<typeof useT>
): string | undefined {
  switch (route) {
    case '/':
      return t.nav.home;
    case '/about':
      return t.nav.about;
    case '/services':
      return t.nav.services;
    case '/services/intelligence':
      return t.nav.intelligence;
    case '/services/performance-marketing':
      return t.nav.performanceMarketing;
    case '/services/search-intelligence':
      return t.nav.searchIntelligence;
    case '/services/growth-marketing':
      return t.nav.growthMarketing;
    case '/services/digital-transformation':
      return t.nav.digitalTransformation;
    case '/studio':
      return t.nav.studio;
    case '/industries':
      return t.nav.industries;
    case '/hospitality':
      return t.nav.hospitality;
    case '/contact':
      return t.nav.contact;
    default:
      return ALLOWED_INTERNAL_ROUTES.get(route);
  }
}

/**
 * Safely renders assistant text into structured React paragraphs, headings,
 * bullet lists, **bold** spans, and allowlisted locale-aware route links.
 */
function renderInlineSegments(
  text: string,
  localePath: (path: string) => string,
  t: ReturnType<typeof useT>,
  onNavigate?: () => void
): ReactNode[] {
  const tokenRegex =
    /\*\*([^*]+)\*\*|\[([^\]\n]+)\]\((\/[a-z0-9/-]*)\)|(?<![a-zA-Z0-9._-])(\/(?:about|services(?:\/[a-z-]+)?|studio|industries|hospitality|contact))(?![a-zA-Z0-9/_-])/gi;

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    if (match[1] !== undefined) {
      nodes.push(
        <strong key={`b-${keyCounter++}`} className="font-bold text-[var(--text-primary)]">
          {match[1]}
        </strong>
      );
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const route = match[3].toLowerCase();
      if (ALLOWED_INTERNAL_ROUTES.has(route)) {
        nodes.push(
          <Link
            key={`mdlink-${keyCounter++}`}
            to={localePath(route)}
            onClick={onNavigate}
            className="inline-flex items-center gap-0.5 font-semibold text-[var(--link-accent)] underline underline-offset-4 hover:opacity-80"
          >
            <span>{match[2]}</span>
            <ArrowUpRight aria-hidden="true" className="h-3 w-3 shrink-0 rtl:-scale-x-100" />
          </Link>
        );
      } else {
        nodes.push(`${match[2]} (${match[3]})`);
      }
    } else if (match[4] !== undefined) {
      const route = match[4].toLowerCase();
      const routeLabel = getLocalizedRouteLabel(route, t);
      if (routeLabel) {
        nodes.push(
          <Link
            key={`rt-${keyCounter++}`}
            to={localePath(route)}
            onClick={onNavigate}
            className="inline-flex items-center gap-0.5 font-semibold text-[var(--link-accent)] underline underline-offset-4 hover:opacity-80"
          >
            <span>{routeLabel}</span>
            <ArrowUpRight aria-hidden="true" className="h-3 w-3 shrink-0 rtl:-scale-x-100" />
          </Link>
        );
      } else {
        nodes.push(match[0]);
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function SafeMessageContent({
  content,
  onNavigate,
}: {
  content: string;
  onNavigate?: () => void;
}) {
  const { localePath } = useLanguage();
  const t = useT();
  const blocks = content.split(/\n{2,}/);

  return (
    <div className="space-y-2.5 text-[14.5px] leading-[1.65] text-[var(--text-primary)]">
      {blocks.map((block, bIdx) => {
        const lines = block
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);

        if (lines.length === 1 && /^#{2,4}\s+/.test(lines[0])) {
          const headingText = lines[0].replace(/^#{2,4}\s+/, '');
          return (
            <p
              key={`h-${bIdx}`}
              className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--eyebrow-accent)] pt-0.5"
            >
              {renderInlineSegments(headingText, localePath, t, onNavigate)}
            </p>
          );
        }

        const isList = lines.length > 0 && lines.every((l) => /^[-*]\s+/.test(l));
        if (isList) {
          return (
            <ul key={`ul-${bIdx}`} className="space-y-1.5 ps-4">
              {lines.map((line, lIdx) => {
                const body = line.replace(/^[-*]\s+/, '');
                return (
                  <li
                    key={`li-${bIdx}-${lIdx}`}
                    className="list-disc marker:text-[var(--eyebrow-accent)]"
                  >
                    {renderInlineSegments(body, localePath, t, onNavigate)}
                  </li>
                );
              })}
            </ul>
          );
        }

        return (
          <p key={`p-${bIdx}`}>
            {lines.map((line, lIdx) => (
              <Fragment key={`ln-${bIdx}-${lIdx}`}>
                {lIdx > 0 && <br />}
                {renderInlineSegments(line, localePath, t, onNavigate)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
