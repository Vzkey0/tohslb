import { ArrowRight } from 'lucide-react';
import { TIERS, type Player, type Tier } from '../types/leaderboard';
import { Flag } from './Flag';
import { TIER_META, TierBadge } from './TierBadge';

interface TiersOverviewViewProps {
  players: Player[];
  onSelectTier: (tier: Tier) => void;
}

function avg(nums: (number | null)[]): string {
  const valid = nums.filter((n): n is number => n !== null);
  if (!valid.length) return '—';
  return (valid.reduce((s, n) => s + n, 0) / valid.length).toFixed(2);
}

export function TiersOverviewView({
  players,
  onSelectTier,
}: TiersOverviewViewProps) {
  return (
    <section className="space-y-4">
      <div className="glass-panel rounded-2xl p-5">
        <h2 className="font-display text-lg font-bold tracking-tight text-white">
          Tier Breakdown
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-slate-300">
          Distribution and average performance across all 7 ranks — Celestial (#1–5),
          Mythical (#6–10), Champion (#11–15), Diamond (#16–20), Gold (#21–25),
          Silver (#26–30), and Bronze (#31–100).
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {TIERS.map((tier) => {
          const list = players
            .filter((p) => p.tier === tier)
            .sort((a, b) => a.rankNo - b.rankNo);
          const meta = TIER_META[tier];
          const minRank = list[0]?.rankNo;
          const maxRank = list[list.length - 1]?.rankNo;

          return (
            <article
              key={tier}
              className={`glass-panel flex flex-col justify-between overflow-hidden rounded-2xl border ${meta.cardBorder}`}
            >
              <div>
                {/* Gradient Tier Header */}
                <div className={`px-5 py-4 ${meta.cardHeader}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <TierBadge tier={tier} size="md" />
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                        {meta.description}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono text-2xl font-bold text-white">
                        {list.length}
                      </div>
                      <div className="font-mono text-[11px] text-slate-400">
                        {minRank && maxRank ? `#${minRank}–#${maxRank}` : meta.rankRange}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 p-5">
                  {/* Tier Averages */}
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-slate-950/60 p-3 text-center">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Avg Speed
                      </div>
                      <div className="mt-0.5 font-mono text-sm font-bold text-white">
                        {avg(list.map((p) => p.speed))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Avg Cons.
                      </div>
                      <div className="mt-0.5 font-mono text-sm font-bold text-white">
                        {avg(list.map((p) => p.consistency))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Avg Trans.
                      </div>
                      <div className="mt-0.5 font-mono text-sm font-bold text-white">
                        {avg(list.map((p) => p.transitioning))}
                      </div>
                    </div>
                  </div>

                  {/* Top players in this tier */}
                  <div>
                    <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Top Players in {tier}
                    </div>
                    <ul className="divide-y divide-white/[0.06] rounded-xl border border-white/10 bg-slate-950/45">
                      {list.slice(0, 5).map((p) => (
                        <li
                          key={p.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={`w-7 font-mono font-bold ${meta.rankText}`}
                            >
                              #{p.rankNo}
                            </span>
                            <Flag countryCode={p.countryCode} countryName={p.country} />
                            <span className="truncate font-mono font-semibold text-slate-100">
                              @{p.username}
                            </span>
                          </div>
                          <span className="font-mono text-slate-300">
                            {p.rating !== null
                              ? `${p.rating.toFixed(2)} rtg`
                              : p.speed !== null
                              ? `${p.speed} spd`
                              : '—'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="px-5 pb-5">
                <button
                  type="button"
                  onClick={() => onSelectTier(tier)}
                  className={`tier-chip inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold ${meta.chipIdle}`}
                >
                  View {tier} in Leaderboard
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
