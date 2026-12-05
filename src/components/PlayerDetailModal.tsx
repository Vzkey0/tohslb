import { useState } from 'react';
import { Check, Copy, ExternalLink, Pencil } from 'lucide-react';
import { formatOrdinal } from '../data/countries';
import type { Player, Tier } from '../types/leaderboard';
import { Flag } from './Flag';
import { ModalDialog } from './ModalDialog';
import { TIER_META, TierBadge } from './TierBadge';

interface PlayerDetailModalProps {
  player: Player | null;
  onClose: () => void;
  canEdit: boolean;
  onEdit: (player: Player) => void;
}

function StatBar({
  label,
  value,
  max,
  tier,
  emptyHint,
}: {
  label: string;
  value: number | null;
  max: number;
  tier: Tier;
  emptyHint?: string;
}) {
  const pct = value !== null ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {label}
        </span>
        <span className="font-mono text-sm font-bold text-white">
          {value !== null ? (
            <>
              {value}
              <span className="font-normal text-slate-400"> / {max}</span>
            </>
          ) : (
            <span className="font-sans text-xs font-medium text-slate-500">
              {emptyHint ?? '—'}
            </span>
          )}
        </span>
      </div>
      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
        {value !== null && (
          <div
            className={`stat-bar-fill h-full rounded-full bg-gradient-to-r ${TIER_META[tier].barGradient}`}
            style={{ width: `${pct}%` }}
          />
        )}
      </div>
    </div>
  );
}

export function PlayerDetailModal({
  player,
  onClose,
  canEdit,
  onEdit,
}: PlayerDetailModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (username: string) => {
    try {
      await navigator.clipboard.writeText(`@${username}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <ModalDialog
      open={Boolean(player)}
      onClose={onClose}
      title={player ? `#${player.rankNo} — @${player.username}` : 'Player Profile'}
      subtitle={player ? `${player.tier} Tier · ${player.country}` : undefined}
      lightDismiss
      maxWidthClass="max-w-xl"
    >
      {player && (
        <div className="space-y-5">
          {/* Top identity bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <TierBadge tier={player.tier} size="md" />
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-slate-950/60 px-2.5 py-1 text-xs font-medium text-slate-200">
                <Flag
                  countryCode={player.countryCode}
                  countryName={player.country}
                  showTooltip={false}
                />
                {player.country}
              </span>
              <span className="rounded-lg border border-white/12 bg-slate-950/60 px-2.5 py-1 text-xs font-medium text-slate-200">
                {player.device}
              </span>
              <span className="rounded-lg border border-white/12 bg-slate-950/60 px-2.5 py-1 font-mono text-xs font-semibold text-amber-300">
                Peak {formatOrdinal(player.peakNo)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(player.username)}
                className="btn-surface inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    Copy @
                  </>
                )}
              </button>
              <a
                href={`https://www.roblox.com/search/users?keyword=${encodeURIComponent(
                  player.username
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-surface inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
              >
                Roblox
                <ExternalLink className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Speed Sources */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Speed Source
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {player.speedSources.length > 0 ? (
                player.speedSources.map((src) => (
                  <span
                    key={src}
                    className="rounded-md border border-white/15 bg-white/[0.07] px-2 py-0.5 text-xs font-medium text-slate-100"
                  >
                    {src}
                  </span>
                ))
              ) : (
                <span className="text-sm text-slate-500">—</span>
              )}
            </div>
          </div>

          {/* Stats Grid */}
          <div>
            <h2 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Skill Stats
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <StatBar
                label="Rating (/10)"
                value={player.rating}
                max={10}
                tier={player.tier}
                emptyHint="Needs all 3 stats"
              />
              <StatBar
                label="Speed (/10)"
                value={player.speed}
                max={10}
                tier={player.tier}
              />
              <StatBar
                label="Consistency (/10)"
                value={player.consistency}
                max={10}
                tier={player.tier}
              />
              <StatBar
                label="Transitioning (/10)"
                value={player.transitioning}
                max={10}
                tier={player.tier}
              />
            </div>
          </div>

          {player.notes && (
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 text-sm text-slate-200">
              <span className="font-semibold text-white">Notes: </span>
              {player.notes}
            </div>
          )}

          {/* Footer metadata + Mod shortcut */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs text-slate-400">
            <span>
              Last updated by <strong className="text-slate-200">{player.updatedBy}</strong>{' '}
              on {new Date(player.updatedAt).toLocaleDateString()}
            </span>
            {canEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(player);
                }}
                className="btn-cta inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Player
              </button>
            )}
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
