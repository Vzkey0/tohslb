import { Crown, Flame, Shield } from 'lucide-react';
import type { Tier } from '../types/leaderboard';

/**
 * High-contrast competitive tier visual tokens for Celestial, Mythical, and Champion.
 * Each tier has its own luminous gradient pill, subtle full-row tinted wash,
 * active filter chip style, and stat-bar gradient so every rank stands out cleanly.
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
    description: string;
  }
> = {
  Celestial: {
    badge:
      'bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 text-slate-950 border-amber-200/80 shadow-[0_0_16px_-4px_rgba(251,191,36,0.65)]',
    chipIdle:
      'border-amber-400/25 bg-amber-400/[0.08] text-amber-200 hover:border-amber-300/55 hover:bg-amber-400/[0.15]',
    chipActive:
      'bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 text-slate-950 border-amber-200 shadow-[0_4px_18px_-4px_rgba(251,191,36,0.6)]',
    rowBg: 'bg-amber-400/[0.06] hover:bg-amber-400/[0.13]',
    cardBorder: 'border-amber-400/30',
    cardHeader:
      'bg-gradient-to-r from-amber-500/20 via-orange-500/12 to-transparent border-b border-amber-400/20',
    barGradient: 'from-amber-300 to-orange-400',
    rankText: 'text-amber-300',
    description:
      'Top elite tier — pinnacle movement mastery, peak speed, and unmatched control.',
  },
  Mythical: {
    badge:
      'bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-600 text-white border-rose-300/50 shadow-[0_0_16px_-4px_rgba(244,63,94,0.65)]',
    chipIdle:
      'border-rose-400/25 bg-rose-500/[0.09] text-rose-200 hover:border-rose-400/55 hover:bg-rose-500/[0.17]',
    chipActive:
      'bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-600 text-white border-rose-300/70 shadow-[0_4px_18px_-4px_rgba(244,63,94,0.6)]',
    rowBg: 'bg-rose-500/[0.05] hover:bg-rose-500/[0.12]',
    cardBorder: 'border-rose-400/30',
    cardHeader:
      'bg-gradient-to-r from-rose-500/20 via-pink-500/12 to-transparent border-b border-rose-400/20',
    barGradient: 'from-rose-400 to-pink-500',
    rankText: 'text-rose-300',
    description:
      'High-tier competitive specialists with elite execution and rapid transitions.',
  },
  Champion: {
    badge:
      'bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 text-white border-violet-300/50 shadow-[0_0_16px_-4px_rgba(139,92,246,0.6)]',
    chipIdle:
      'border-violet-400/25 bg-violet-500/[0.09] text-violet-200 hover:border-violet-400/55 hover:bg-violet-500/[0.17]',
    chipActive:
      'bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 text-white border-violet-300/70 shadow-[0_4px_18px_-4px_rgba(139,92,246,0.55)]',
    rowBg: 'bg-violet-500/[0.045] hover:bg-violet-500/[0.11]',
    cardBorder: 'border-violet-400/30',
    cardHeader:
      'bg-gradient-to-r from-violet-500/20 via-indigo-500/12 to-transparent border-b border-violet-400/20',
    barGradient: 'from-violet-400 to-indigo-400',
    rankText: 'text-violet-300',
    description:
      'Verified leaderboard contenders pushing top times across PC and mobile.',
  },
};

function TierIcon({ tier, className }: { tier: Tier; className?: string }) {
  if (tier === 'Celestial') return <Crown className={className} aria-hidden="true" />;
  if (tier === 'Mythical') return <Flame className={className} aria-hidden="true" />;
  return <Shield className={className} aria-hidden="true" />;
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
