import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  RotateCcw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useLeaderboard } from '../lib/store';
import type { PendingChangeKind } from '../types/leaderboard';
import { ModalDialog } from './ModalDialog';

interface PublishChangesModalProps {
  open: boolean;
  onClose: () => void;
  onPublished: (count: number) => void;
}

const KIND_BADGE: Record<
  PendingChangeKind,
  { label: string; className: string }
> = {
  'player-create': {
    label: 'Added',
    className: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
  },
  'player-update': {
    label: 'Edited',
    className: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
  },
  'player-delete': {
    label: 'Removed',
    className: 'border-rose-400/40 bg-rose-500/15 text-rose-200',
  },
  'rule-create': {
    label: 'Rule Added',
    className: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
  },
  'rule-update': {
    label: 'Rule Edited',
    className: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
  },
  'rule-delete': {
    label: 'Rule Removed',
    className: 'border-rose-400/40 bg-rose-500/15 text-rose-200',
  },
  'settings-update': {
    label: 'Settings',
    className: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
  },
};

export function PublishChangesModal({
  open,
  onClose,
  onPublished,
}: PublishChangesModalProps) {
  const {
    session,
    pendingChanges,
    publishing,
    hasRemoteUpdates,
    revertPendingChange,
    discardAllChanges,
    publishChanges,
  } = useLeaderboard();

  const [batchNote, setBatchNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) {
      setError('');
      setBatchNote('');
    }
  }, [open]);

  // Auto-close cleanly if the moderator reverts the last remaining change
  useEffect(() => {
    if (open && pendingChanges.length === 0) {
      onClose();
    }
  }, [open, pendingChanges.length, onClose]);

  const handlePublish = async () => {
    setError('');
    const res = await publishChanges(batchNote);
    if (res.error) {
      setError(res.error);
      return;
    }
    const publishedCount = res.count ?? pendingChanges.length;
    setBatchNote('');
    onClose();
    onPublished(publishedCount);
  };

  const handleDiscardAll = () => {
    discardAllChanges();
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Publish Changes"
      subtitle={`Review ${pendingChanges.length} staged ${
        pendingChanges.length === 1 ? 'change' : 'changes'
      } by ${session?.displayName ?? 'Moderator'} before pushing live to everyone.`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {hasRemoteUpdates && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-100">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
              aria-hidden="true"
            />
            <span>
              Another moderator published updates while you were editing. Only the items
              listed below will be overwritten when you publish.
            </span>
          </div>
        )}

        {/* List of individual staged changes with per-change Revert */}
        <div className="max-h-[46vh] space-y-2.5 overflow-y-auto pr-1">
          {pendingChanges.map((change) => {
            const badge = KIND_BADGE[change.kind];
            return (
              <div
                key={change.id}
                className="rounded-xl border border-white/12 bg-slate-950/70 p-3.5 transition-colors hover:border-white/20"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      <span className="font-display text-sm font-bold text-white">
                        {change.title}
                      </span>
                      <span className="text-xs text-slate-400">{change.subtitle}</span>
                    </div>

                    {/* Field-by-field before -> after diffs */}
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {change.diffs.map((diff) => (
                        <span
                          key={`${change.id}-${diff.label}`}
                          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px]"
                        >
                          <span className="font-semibold text-slate-400">
                            {diff.label}:
                          </span>
                          {diff.before !== '—' && (
                            <>
                              <span className="font-mono text-rose-300/85 line-through">
                                {diff.before}
                              </span>
                              <ArrowRight
                                className="h-3 w-3 text-slate-500"
                                aria-hidden="true"
                              />
                            </>
                          )}
                          <span className="font-mono font-semibold text-emerald-300">
                            {diff.after}
                          </span>
                        </span>
                      ))}
                    </div>

                    {change.note && (
                      <p className="mt-2 text-[11px] text-slate-400">
                        <span className="font-semibold text-slate-300">Note:</span>{' '}
                        {change.note}
                      </p>
                    )}
                  </div>

                  {/* Per-change Revert button */}
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => revertPendingChange(change.id)}
                    title={`Revert changes to ${change.title}`}
                    className="btn-surface inline-flex shrink-0 items-center gap-1.5 rounded-lg border-rose-400/25 px-2.5 py-1.5 text-xs font-semibold text-rose-200 hover:border-rose-400/50 hover:bg-rose-500/15 hover:text-rose-100 disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Revert
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Optional Changelog note for this publish batch */}
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-300">
            Changelog Note (optional — recorded for all published changes)
          </span>
          <input
            type="text"
            value={batchNote}
            onChange={(e) => setBatchNote(e.target.value)}
            placeholder="e.g. Weekly stat update & tier adjustments"
            disabled={publishing}
            className="h-9 w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/75 focus:outline-none disabled:opacity-50"
          />
        </label>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
          >
            {error}
          </p>
        )}

        {/* Footer: Discard All / Keep Editing on left, prominent Publish on bottom-right */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={publishing}
              onClick={handleDiscardAll}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Revert All
            </button>
            <button
              type="button"
              disabled={publishing}
              onClick={onClose}
              className="btn-surface rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
            >
              Keep Editing
            </button>
          </div>

          <button
            type="button"
            disabled={publishing || pendingChanges.length === 0}
            onClick={handlePublish}
            className="btn-cta inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold disabled:opacity-50"
          >
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            {publishing
              ? 'Publishing...'
              : `Publish (${pendingChanges.length})`}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
