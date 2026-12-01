import { Fragment, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ALLOWED_INTERNAL_ROUTES } from './chatApi';

/**
 * Safely renders assistant text into structured React paragraphs, bullet lists,
 * **bold** spans, and allowlisted internal route chips. Never injects raw HTML or
 * untrusted external hrefs.
 */
function renderInlineSegments(text: string, onNavigate?: () => void): ReactNode[] {
  // Match **bold**, [label](/internal), or (/internal) / standalone /internal paths safely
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
            to={route}
            onClick={onNavigate}
            className="inline-flex items-center gap-0.5 font-semibold text-[var(--link-accent)] underline underline-offset-2 hover:text-[var(--eyebrow-magenta)]"
          >
            <span>{match[2]}</span>
            <ArrowUpRight aria-hidden="true" className="h-3 w-3 shrink-0" />
          </Link>
        );
      } else {
        nodes.push(`${match[2]} (${match[3]})`);
      }
    } else if (match[4] !== undefined) {
      const route = match[4].toLowerCase();
      const routeLabel = ALLOWED_INTERNAL_ROUTES.get(route);
      if (routeLabel) {
        nodes.push(
          <Link
            key={`rt-${keyCounter++}`}
            to={route}
            onClick={onNavigate}
            className="inline-flex items-center gap-0.5 font-semibold text-[var(--link-accent)] underline underline-offset-2 hover:text-[var(--eyebrow-magenta)]"
          >
            <span>{routeLabel}</span>
            <ArrowUpRight aria-hidden="true" className="h-3 w-3 shrink-0" />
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
  const blocks = content.split(/\n{2,}/);

  return (
    <div className="space-y-2 text-[13.5px] leading-relaxed text-[var(--text-primary)]">
      {blocks.map((block, bIdx) => {
        const lines = block
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);

        const isList = lines.length > 0 && lines.every((l) => /^[-*]\s+/.test(l));
        if (isList) {
          return (
            <ul key={`ul-${bIdx}`} className="space-y-1.5 pl-4">
              {lines.map((line, lIdx) => {
                const body = line.replace(/^[-*]\s+/, '');
                return (
                  <li key={`li-${bIdx}-${lIdx}`} className="list-disc marker:text-[var(--magenta)]">
                    {renderInlineSegments(body, onNavigate)}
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
                {renderInlineSegments(line, onNavigate)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
