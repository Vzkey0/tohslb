import { useMemo, useState } from 'react';
import type { AuditAction, AuditLogEntry } from '../types/leaderboard';

interface ChangelogViewProps {
  logs: AuditLogEntry[];
}

const ACTION_BADGES: Record<AuditAction, string> = {
  create: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35',
  update: 'bg-sky-500/20 text-sky-200 border-sky-400/35',
  delete: 'bg-rose-500/20 text-rose-200 border-rose-400/35',
  reorder: 'bg-amber-500/20 text-amber-200 border-amber-400/35',
  rules: 'bg-slate-500/20 text-slate-200 border-slate-400/30',
  settings: 'bg-slate-500/20 text-slate-200 border-slate-400/30',
  moderator: 'bg-purple-500/20 text-purple-200 border-purple-400/35',
};

export function ChangelogView({ logs }: ChangelogViewProps) {
  const [filter, setFilter] = useState<AuditAction | 'ALL'>('ALL');

  const filtered = useMemo(
    () => (filter === 'ALL' ? logs : logs.filter((l) => l.action === filter)),
    [filter, logs]
  );

  return (
    <section className="mx-auto max-w-4xl space-y-4">
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-white">
            Leaderboard Changelog & Audit Log
          </h2>
          <p className="mt-0.5 text-sm text-slate-300">
            Every player addition, stat change, rank move, and rules update is recorded
            automatically.
          </p>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as AuditAction | 'ALL')}
          aria-label="Filter changelog by action type"
          className="h-9 rounded-xl border border-white/15 bg-slate-950/80 px-3 text-xs text-slate-100 focus:border-amber-400/70 focus:outline-none"
        >
          <option value="ALL">All Actions ({logs.length})</option>
          <option value="create">Added Players</option>
          <option value="update">Stat Edits</option>
          <option value="reorder">Rank Moves</option>
          <option value="delete">Removals</option>
          <option value="rules">Rules Updates</option>
          <option value="settings">Settings</option>
          <option value="moderator">Moderators</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl border-dashed border-white/20 p-8 text-center text-sm text-slate-400">
          No changelog entries match this filter yet.
        </div>
      ) : (
        <div className="glass-panel overflow-hidden rounded-2xl">
          <ul className="divide-y divide-white/[0.07]">
            {filtered.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5 transition-[background-color] duration-150 hover:bg-white/[0.03]"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${ACTION_BADGES[entry.action]}`}
                    >
                      {entry.action}
                    </span>
                    <span className="font-display text-sm font-semibold text-white">
                      {entry.targetName}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{entry.summary}</p>
                </div>
                <div className="shrink-0 text-right text-xs text-slate-400">
                  <div className="font-semibold text-slate-200">
                    {entry.moderatorName}
                  </div>
                  <time dateTime={entry.createdAt} className="font-mono text-[11px]">
                    {new Date(entry.createdAt).toLocaleString()}
                  </time>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
