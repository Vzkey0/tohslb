import { Award, Crown, Flame, Gem, Hexagon, Medal, Shield } from 'lucide-react';
import type { Tier } from '../types/leaderboard';

/**
 * High-contrast competitive tier visual tokens for all 7 tiers:
 * Celestial (#1–5), Mythical (#6–10), Champion (#11–15),
 * Diamond (#16–20), Gold (#21–25), Silver (#26–30), Bronze (#31–100).
 */
export const TIER_META: Record<
  Tier,
  {
    badge: string;
    chipIdle: string;
    chipActive: string;
    rowBg: string;
    cardBorder: string;
    cardHeader: string;
    barGradient: string;
    rankText: string;
    rankRange: string;
    description: string;
  }
> = {
  Celestial: {
    badge:
      'bg-gradient-to-r from-amber-100 via-yellow-200 to-amber-300 text-slate-950 border-amber-100/90 shadow-[0_0_18px_-4px_rgba(253,230,138,0.75)]',
    chipIdle:
      'border-amber-200/30 bg-amber-200/[0.08] text-amber-100 hover:border-amber-200/60 hover:bg-amber-200/[0.16]',
    chipActive:
      'bg-gradient-to-r from-amber-100 via-yellow-200 to-amber-300 text-slate-950 border-amber-100 shadow-[0_4px_18px_-4px_rgba(253,230,138,0.65)]',
    rowBg: 'bg-amber-200/[0.06] hover:bg-amber-200/[0.13]',
    cardBorder: 'border-amber-200/35',
    cardHeader:
      'bg-gradient-to-r from-amber-200/20 via-yellow-200/10 to-transparent border-b border-amber-200/20',
    barGradient: 'from-amber-100 to-amber-300',
    rankText: 'text-amber-200',
    rankRange: '#1–#5',
    description:
      'Top 5 pinnacle tier — unmatched speed, movement mastery, and consistency.',
  },
  Mythical: {
    badge:
      'bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-600 text-white border-rose-300/50 shadow-[0_0_16px_-4px_rgba(244,63,94,0.65)]',
    chipIdle:
      'border-rose-400/25 bg-rose-500/[0.09] text-rose-200 hover:border-rose-400/55 hover:bg-rose-500/[0.17]',
    chipActive:
      'bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-600 text-white border-rose-300/70 shadow-[0_4px_18px_-4px_rgba(244,63,94,0.6)]',
    rowBg: 'bg-rose-500/[0.055] hover:bg-rose-500/[0.12]',
    cardBorder: 'border-rose-400/30',
    cardHeader:
      'bg-gradient-to-r from-rose-500/20 via-pink-500/12 to-transparent border-b border-rose-400/20',
    barGradient: 'from-rose-400 to-pink-500',
    rankText: 'text-rose-300',
    rankRange: '#6–#10',
    description:
      'Top 6–10 elite specialists with razor-sharp routing and rapid transitions.',
  },
  Champion: {
    badge:
      'bg-gradient-to-r from-purple-400 via-violet-500 to-indigo-500 text-white border-purple-300/55 shadow-[0_0_16px_-4px_rgba(167,139,250,0.6)]',
    chipIdle:
      'border-purple-400/25 bg-purple-500/[0.09] text-purple-200 hover:border-purple-400/55 hover:bg-purple-500/[0.17]',
    chipActive:
      'bg-gradient-to-r from-purple-400 via-violet-500 to-indigo-500 text-white border-purple-300/70 shadow-[0_4px_18px_-4px_rgba(167,139,250,0.55)]',
    rowBg: 'bg-purple-500/[0.05] hover:bg-purple-500/[0.12]',
    cardBorder: 'border-purple-400/30',
    cardHeader:
      'bg-gradient-to-r from-purple-500/20 via-violet-500/12 to-transparent border-b border-purple-400/20',
    barGradient: 'from-purple-400 to-violet-500',
    rankText: 'text-purple-300',
    rankRange: '#11–#15',
    description:
      'Top 11–15 high-level contenders competing right beneath the top 10.',
  },
  Diamond: {
    badge:
      'bg-gradient-to-r from-cyan-300 via-sky-400 to-cyan-500 text-slate-950 border-cyan-200/80 shadow-[0_0_16px_-4px_rgba(34,211,238,0.65)]',
    chipIdle:
      'border-cyan-400/25 bg-cyan-400/[0.08] text-cyan-200 hover:border-cyan-300/55 hover:bg-cyan-400/[0.16]',
    chipActive:
      'bg-gradient-to-r from-cyan-300 via-sky-400 to-cyan-500 text-slate-950 border-cyan-200 shadow-[0_4px_18px_-4px_rgba(34,211,238,0.6)]',
    rowBg: 'bg-cyan-400/[0.05] hover:bg-cyan-400/[0.12]',
    cardBorder: 'border-cyan-400/30',
    cardHeader:
      'bg-gradient-to-r from-cyan-400/20 via-sky-500/12 to-transparent border-b border-cyan-400/20',
    barGradient: 'from-cyan-300 to-sky-400',
    rankText: 'text-cyan-300',
    rankRange: '#16–#20',
    description:
      'Top 16–20 precision climbers with strong corner cutting and route control.',
  },
  Gold: {
    badge:
      'bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 text-slate-950 border-yellow-200/80 shadow-[0_0_16px_-4px_rgba(250,204,21,0.65)]',
    chipIdle:
      'border-yellow-400/25 bg-yellow-400/[0.08] text-yellow-200 hover:border-yellow-300/55 hover:bg-yellow-400/[0.16]',
    chipActive:
      'bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 text-slate-950 border-yellow-200 shadow-[0_4px_18px_-4px_rgba(250,204,21,0.6)]',
    rowBg: 'bg-yellow-400/[0.05] hover:bg-yellow-400/[0.12]',
    cardBorder: 'border-yellow-400/30',
    cardHeader:
      'bg-gradient-to-r from-yellow-400/20 via-amber-500/12 to-transparent border-b border-yellow-400/20',
    barGradient: 'from-yellow-400 to-amber-500',
    rankText: 'text-yellow-300',
    rankRange: '#21–#25',
    description:
      'Top 21–25 verified competitive players holding spots inside the top 25.',
  },
  Silver: {
    badge:
      'bg-gradient-to-r from-slate-200 via-slate-300 to-zinc-400 text-slate-950 border-slate-200/80 shadow-[0_0_14px_-4px_rgba(203,213,225,0.55)]',
    chipIdle:
      'border-slate-300/25 bg-slate-300/[0.08] text-slate-200 hover:border-slate-200/55 hover:bg-slate-300/[0.16]',
    chipActive:
      'bg-gradient-to-r from-slate-200 via-slate-300 to-zinc-400 text-slate-950 border-slate-200 shadow-[0_4px_16px_-4px_rgba(203,213,225,0.5)]',
    rowBg: 'bg-slate-300/[0.045] hover:bg-slate-300/[0.11]',
    cardBorder: 'border-slate-300/30',
    cardHeader:
      'bg-gradient-to-r from-slate-300/20 via-zinc-400/10 to-transparent border-b border-slate-300/20',
    barGradient: 'from-slate-200 to-zinc-400',
    rankText: 'text-slate-300',
    rankRange: '#26–#30',
    description:
      'Top 26–30 rising contenders breaking into the upper leaderboard.',
  },
  Bronze: {
    badge:
      'bg-gradient-to-r from-amber-700 via-orange-700 to-amber-800 text-amber-50 border-amber-500/50 shadow-[0_0_14px_-4px_rgba(180,83,9,0.6)]',
    chipIdle:
      'border-amber-600/35 bg-amber-700/[0.12] text-amber-200/90 hover:border-amber-500/60 hover:bg-amber-700/[0.22]',
    chipActive:
      'bg-gradient-to-r from-amber-700 via-orange-700 to-amber-800 text-amber-50 border-amber-400/60 shadow-[0_4px_16px_-4px_rgba(180,83,9,0.55)]',
    rowBg: 'bg-amber-700/[0.06] hover:bg-amber-700/[0.13]',
    cardBorder: 'border-amber-600/35',
    cardHeader:
      'bg-gradient-to-r from-amber-700/25 via-orange-800/15 to-transparent border-b border-amber-600/25',
    barGradient: 'from-amber-600 to-orange-700',
    rankText: 'text-amber-500',
    rankRange: '#31–#100',
    description:
      'Top 31–100 ranked Tower of Hell players climbing the official skill ladder.',
  },
};

function TierIcon({ tier, className }: { tier: Tier; className?: string }) {
  switch (tier) {
    case 'Celestial':
      return <Crown className={className} aria-hidden="true" />;
    case 'Mythical':
      return <Flame className={className} aria-hidden="true" />;
    case 'Champion':
      return <Shield className={className} aria-hidden="true" />;
    case 'Diamond':
      return <Gem className={className} aria-hidden="true" />;
    case 'Gold':
      return <Medal className={className} aria-hidden="true" />;
    case 'Silver':
      return <Award className={className} aria-hidden="true" />;
    case 'Bronze':
      return <Hexagon className={className} aria-hidden="true" />;
  }
}

interface TierBadgeProps {
  tier: Tier;
  size?: 'sm' | 'md';
}

export function TierBadge({ tier, size = 'sm' }: TierBadgeProps) {
  const styles = TIER_META[tier];
  const sizing =
    size === 'sm'
      ? 'px-2.5 py-0.5 text-[11px] gap-1'
      : 'px-3 py-1 text-xs gap-1.5';

  return (
    <span
      className={`font-display inline-flex items-center rounded-md border font-bold tracking-wide whitespace-nowrap ${styles.badge} ${sizing}`}
    >
      <TierIcon tier={tier} className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      {tier}
    </span>
  );
}
