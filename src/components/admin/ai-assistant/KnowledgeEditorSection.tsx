import { useId } from 'react';
import { AlertTriangle, BookOpen, RotateCcw, Save, UploadCloud } from 'lucide-react';
import { ADMIN_INPUT_CLASS, type KnowledgeBundleDto } from './types';

interface KnowledgeEditorSectionProps {
  bundle: KnowledgeBundleDto;
  title: string;
  content: string;
  busy: boolean;
  onChangeTitle: (value: string) => void;
  onChangeContent: (value: string) => void;
  onSaveDraft: () => Promise<void>;
  onPublish: () => Promise<void>;
  onRestoreDefault: () => Promise<void>;
}

const LARGE_TOKEN_THRESHOLD = 4500;

export function KnowledgeEditorSection({
  bundle,
  title,
  content,
  busy,
  onChangeTitle,
  onChangeContent,
  onSaveDraft,
  onPublish,
  onRestoreDefault,
}: KnowledgeEditorSectionProps) {
  const uid = useId();
  const estimatedTokens = Math.ceil(content.length / 4);
  const isLarge = estimatedTokens > LARGE_TOKEN_THRESHOLD;

  const activeMeta = bundle.draft ?? bundle.published;
  const hasDraft = Boolean(bundle.draft);

  return (
    <section className="df-card-surface p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BookOpen aria-hidden="true" className="h-4 w-4 text-[var(--eyebrow-magenta)]" />
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              5. Approved Business Knowledge
            </h2>
            <span
              className={`border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${
                hasDraft
                  ? 'border-[var(--magenta)] bg-[var(--magenta-soft)] text-[var(--eyebrow-magenta)]'
                  : 'border-[var(--electric-blue)] bg-[var(--blue-soft)] text-[var(--eyebrow-blue)]'
              }`}
            >
              {hasDraft ? 'Draft ahead of Published' : bundle.published ? 'Published' : 'Default Seed'}
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            The public assistant answers strictly from published knowledge (admin preview tests your latest draft).
            {activeMeta && (
              <>
                {' '}
                Version {activeMeta.version} · Updated{' '}
                {new Date(activeMeta.updatedAt).toLocaleString()}
                {activeMeta.updatedBy ? ` by ${activeMeta.updatedBy}` : ''}.
              </>
            )}
          </p>
        </div>

        <div className="border border-[var(--border-strong)] bg-[var(--bg-tint)] px-3 py-1.5 text-xs tabular-nums">
          <span className="font-bold text-[var(--text-primary)]">
            ~{estimatedTokens.toLocaleString()} tokens
          </span>{' '}
          <span className="text-[var(--text-muted)]">({content.length.toLocaleString()} chars)</span>
        </div>
      </div>

      {isLarge && (
        <div
          role="status"
          className="flex items-start gap-2.5 border border-[var(--magenta)] bg-[var(--magenta-soft)] p-3 text-xs text-[var(--text-primary)]"
        >
          <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--eyebrow-magenta)]" />
          <span>
            This knowledge text is large (~{estimatedTokens.toLocaleString()} tokens). Remember that this text is sent with every question and affects cost and response latency.
          </span>
        </div>
      )}

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor={`${uid}-title`}
            className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
          >
            Knowledge Title
          </label>
          <input
            id={`${uid}-title`}
            type="text"
            maxLength={160}
            value={title}
            onChange={(e) => onChangeTitle(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`${uid}-content`}
            className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]"
          >
            Knowledge Base Content (Plain Text / Markdown Bullets)
          </label>
          <textarea
            id={`${uid}-content`}
            rows={14}
            maxLength={100000}
            value={content}
            onChange={(e) => onChangeContent(e.target.value)}
            className={`${ADMIN_INPUT_CLASS} font-mono text-xs leading-relaxed`}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void onSaveDraft()}
          disabled={busy || !content.trim()}
          className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-primary)] hover:border-[var(--link-accent)] cursor-pointer disabled:opacity-50"
        >
          <Save aria-hidden="true" className="h-4 w-4" />
          <span>Save Draft</span>
        </button>

        <button
          type="button"
          onClick={() => void onPublish()}
          disabled={busy || !content.trim()}
          className="inline-flex min-h-[44px] items-center gap-2 df-gradient-accent px-5 text-xs font-bold uppercase tracking-[0.08em] text-[var(--near-black)] cursor-pointer disabled:opacity-50"
        >
          <UploadCloud aria-hidden="true" className="h-4 w-4" />
          <span>Publish Knowledge</span>
        </button>

        <button
          type="button"
          onClick={() => void onRestoreDefault()}
          disabled={busy}
          className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-page)] px-4 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
        >
          <RotateCcw aria-hidden="true" className="h-4 w-4" />
          <span>Restore default (from site content)</span>
        </button>
      </div>
    </section>
  );
}
