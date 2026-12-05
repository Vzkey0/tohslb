import { ExternalLink, Pencil } from 'lucide-react';
import type { RuleSection, SiteSettings } from '../types/leaderboard';

interface RulesViewProps {
  rules: RuleSection[];
  settings: SiteSettings;
  canEdit: boolean;
  onGoToRulesEditor: () => void;
}

export function RulesView({
  rules,
  settings,
  canEdit,
  onGoToRulesEditor,
}: RulesViewProps) {
  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <div className="glass-panel flex flex-wrap items-start justify-between gap-3 rounded-2xl p-5">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-white">
            {settings.shortTitle} Rules & Guidelines
          </h2>
          <p className="mt-1 max-w-xl text-sm text-slate-300">
            Official requirements, verification process, and stat criteria for the{' '}
            {settings.siteTitle}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canEdit && (
            <button
              type="button"
              onClick={onGoToRulesEditor}
              className="btn-surface inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
            >
              <Pencil className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              Edit Rules
            </button>
          )}
          <a
            href={settings.discordUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-cta inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
          >
            Join {settings.shortTitle} Discord
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="space-y-3">
        {rules.map((rule) => (
          <article key={rule.id} className="glass-panel rounded-2xl p-5">
            <h3 className="font-display text-base font-bold text-white">
              {rule.title}
            </h3>
            <p className="mt-2 max-w-[70ch] whitespace-pre-line text-sm leading-relaxed text-slate-300">
              {rule.body}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
