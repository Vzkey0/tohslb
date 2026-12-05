import { Trash2 } from 'lucide-react';
import { formatOrdinal } from '../data/countries';
import type { Player } from '../types/leaderboard';
import { Flag } from './Flag';
import { ModalDialog } from './ModalDialog';
import { TierBadge } from './TierBadge';

interface CompareModalProps {
  open: boolean;
  players: Player[];
  onClose: () => void;
  onRemovePlayer: (playerId: string) => void;
}

export function CompareModal({
  open,
  players,
  onClose,
  onRemovePlayer,
}: CompareModalProps) {
  const bestRank = Math.min(...players.map((p) => p.rankNo));
  const bestRating = Math.max(...players.map((p) => p.rating ?? -1));
  const bestSpeed = Math.max(...players.map((p) => p.speed ?? -1));
  const bestCons = Math.max(...players.map((p) => p.consistency ?? -1));
  const bestTrans = Math.max(...players.map((p) => p.transitioning ?? -1));
  const bestPeak = Math.min(
    ...players.map((p) => (p.peakNo !== null ? p.peakNo : Infinity))
  );

  const rows: {
    label: string;
    render: (p: Player) => React.ReactNode;
    isBest?: (p: Player) => boolean;
  }[] = [
    {
      label: 'Rank No.',
      render: (p) => <span className="font-mono font-bold">#{p.rankNo}</span>,
      isBest: (p) => players.length > 1 && p.rankNo === bestRank,
    },
    {
      label: 'Tier',
      render: (p) => <TierBadge tier={p.tier} />,
    },
    {
      label: 'Country',
      render: (p) => (
        <span className="inline-flex items-center gap-1.5">
          <Flag countryCode={p.countryCode} countryName={p.country} showTooltip={false} />
          {p.country}
        </span>
      ),
    },
    {
      label: 'Device',
      render: (p) => p.device,
    },
    {
      label: 'Peak No.',
      render: (p) => <span className="font-mono">{formatOrdinal(p.peakNo)}</span>,
      isBest: (p) =>
        players.length > 1 && p.peakNo !== null && p.peakNo === bestPeak,
    },
    {
      label: 'Speed Source',
      render: (p) => (
        <div className="flex flex-wrap gap-1">
          {p.speedSources.map((s) => (
            <span
              key={s}
              className="rounded border border-white/15 bg-white/[0.06] px-1.5 py-0.5 text-[11px] text-slate-200"
            >
              {s}
            </span>
          ))}
        </div>
      ),
    },
    {
      label: 'Rating /10',
      render: (p) => (
        <span className="font-mono font-bold">
          {p.rating !== null ? p.rating.toFixed(2) : '—'}
        </span>
      ),
      isBest: (p) =>
        players.length > 1 && p.rating !== null && p.rating === bestRating,
    },
    {
      label: 'Speed /10',
      render: (p) => (
        <span className="font-mono font-bold">
          {p.speed !== null ? p.speed : '—'}
        </span>
      ),
      isBest: (p) =>
        players.length > 1 && p.speed !== null && p.speed === bestSpeed,
    },
    {
      label: 'Consistency /10',
      render: (p) => (
        <span className="font-mono font-bold">
          {p.consistency !== null ? p.consistency : '—'}
        </span>
      ),
      isBest: (p) =>
        players.length > 1 &&
        p.consistency !== null &&
        p.consistency === bestCons,
    },
    {
      label: 'Transitioning /10',
      render: (p) => (
        <span className="font-mono font-bold">
          {p.transitioning !== null ? p.transitioning : '—'}
        </span>
      ),
      isBest: (p) =>
        players.length > 1 &&
        p.transitioning !== null &&
        p.transitioning === bestTrans,
    },
  ];

  return (
    <ModalDialog
      open={open && players.length > 0}
      onClose={onClose}
      title="Compare Players"
      subtitle={`Side-by-side stat comparison (${players.length} selected)`}
      lightDismiss
      maxWidthClass="max-w-4xl"
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-white/10">
              <th
                scope="col"
                className="w-36 py-2.5 pr-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400"
              >
                Metric
              </th>
              {players.map((p) => (
                <th
                  key={p.id}
                  scope="col"
                  className="min-w-44 px-3 py-2.5 text-left align-top"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Flag countryCode={p.countryCode} countryName={p.country} />
                      <div className="font-mono font-bold text-white">
                        @{p.username}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemovePlayer(p.id)}
                      aria-label={`Remove @${p.username} from comparison`}
                      className="btn-press rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-white/[0.06]">
                <th
                  scope="row"
                  className="py-2.5 pr-3 text-left text-xs font-medium text-slate-400"
                >
                  {row.label}
                </th>
                {players.map((p) => {
                  const highlight = row.isBest?.(p);
                  return (
                    <td
                      key={p.id}
                      className={`px-3 py-2.5 align-middle ${
                        highlight
                          ? 'bg-emerald-400/15 text-emerald-200'
                          : 'text-slate-200'
                      }`}
                    >
                      {row.render(p)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ModalDialog>
  );
}
