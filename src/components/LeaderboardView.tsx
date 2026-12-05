import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Filter,
  GitCompareArrows,
  Layers,
  List,
  Pencil,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { formatOrdinal } from '../data/countries';
import {
  SPEED_SOURCE_PRESETS,
  TIERS,
  type Player,
  type SortColumn,
  type SortDirection,
  type Tier,
} from '../types/leaderboard';
import { CompareModal } from './CompareModal';
import { Flag } from './Flag';
import { PlayerDetailModal } from './PlayerDetailModal';
import { TIER_META, TierBadge } from './TierBadge';

interface LeaderboardViewProps {
  players: Player[];
  canEdit: boolean;
  onEditPlayer: (player: Player) => void;
  initialTierFilter?: Tier | 'ALL';
}

const TIER_ORDER: Record<Tier, number> = {
  Celestial: 1,
  Mythical: 2,
  Champion: 3,
  Diamond: 4,
  Gold: 5,
  Silver: 6,
  Bronze: 7,
};

const textCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
});

function average(nums: (number | null)[]): string {
  const valid = nums.filter((n): n is number => n !== null);
  if (valid.length === 0) return '—';
  const avg = valid.reduce((sum, n) => sum + n, 0) / valid.length;
  return avg.toFixed(2);
}

function RankNumber({ rankNo, tier }: { rankNo: number; tier: Tier }) {
  if (rankNo === 1) {
    return (
      <span className="font-mono inline-flex h-6 min-w-7 items-center justify-center rounded-md bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-500 px-1.5 text-xs font-bold text-slate-950 shadow-[0_2px_10px_-2px_rgba(251,191,36,0.75)]">
        #1
      </span>
    );
  }
  if (rankNo === 2) {
    return (
      <span className="font-mono inline-flex h-6 min-w-7 items-center justify-center rounded-md bg-gradient-to-br from-slate-100 via-slate-300 to-slate-400 px-1.5 text-xs font-bold text-slate-950 shadow-[0_2px_10px_-2px_rgba(226,232,240,0.55)]">
        #2
      </span>
    );
  }
  if (rankNo === 3) {
    return (
      <span className="font-mono inline-flex h-6 min-w-7 items-center justify-center rounded-md bg-gradient-to-br from-orange-200 via-amber-500 to-orange-700 px-1.5 text-xs font-bold text-slate-950 shadow-[0_2px_10px_-2px_rgba(249,115,22,0.55)]">
        #3
      </span>
    );
  }
  return (
    <span className={`font-mono text-xs font-semibold ${TIER_META[tier].rankText}`}>
      #{rankNo}
    </span>
  );
}

function StatCell({
  value,
  max,
  floor,
  tier,
  emphasize,
  fixedDecimals,
}: {
  value: number | null;
  max: number;
  floor: number;
  tier: Tier;
  emphasize?: boolean;
  fixedDecimals?: number;
}) {
  if (value === null) {
    return <span className="font-mono text-slate-500">—</span>;
  }

  const normalized = Math.max(
    12,
    Math.min(100, ((value - floor) / (max - floor)) * 100)
  );

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <span
        className={`font-mono leading-none ${
          emphasize ? 'font-bold text-white' : 'font-semibold text-slate-200'
        }`}
      >
        {fixedDecimals !== undefined ? value.toFixed(fixedDecimals) : value}
      </span>
      <div
        aria-hidden="true"
        className="h-1 w-12 overflow-hidden rounded-full bg-white/10"
      >
        <div
          className={`h-full rounded-full bg-gradient-to-r ${TIER_META[tier].barGradient}`}
          style={{ width: `${normalized}%` }}
        />
      </div>
    </div>
  );
}

export function LeaderboardView({
  players,
  canEdit,
  onEditPlayer,
  initialTierFilter = 'ALL',
}: LeaderboardViewProps) {
  const captionId = useId();
  const searchRef = useRef<HTMLInputElement>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<Tier | 'ALL'>(initialTierFilter);
  const [deviceFilter, setDeviceFilter] = useState<string>('ALL');
  const [countryFilter, setCountryFilter] = useState<string>('ALL');
  const [peakFilter, setPeakFilter] = useState<'ALL' | 'PEAK_1' | 'TOP_3' | 'TOP_10'>('ALL');
  const [selectedSources, setSelectedSources] = useState<string[]>([]);
  const [sourceMatchMode, setSourceMatchMode] = useState<'ALL' | 'ANY'>('ALL');
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);

  useEffect(() => {
    setTierFilter(initialTierFilter);
  }, [initialTierFilter]);

  // Sorting
  const [sortCol, setSortCol] = useState<SortColumn>('rankNo');
  const [sortDir, setSortDir] = useState<SortDirection>('ascending');
  const [sortAnnouncement, setSortAnnouncement] = useState('');

  // View QoL options
  const [viewMode, setViewMode] = useState<'table' | 'grouped'>('table');

  // Selection & Modals
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Keyboard shortcut: "/" focuses global search (instant, zero animation)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filterOptions = useMemo(() => {
    const devices = Array.from(new Set(players.map((p) => p.device))).sort(
      textCollator.compare
    );
    const countries = Array.from(new Set(players.map((p) => p.country))).sort(
      textCollator.compare
    );
    const sources = Array.from(
      new Set([
        ...SPEED_SOURCE_PRESETS,
        ...players.flatMap((p) => p.speedSources),
      ])
    );
    return { devices, countries, sources };
  }, [players]);

  const tierCounts = useMemo(() => {
    const counts: Record<Tier, number> = {
      Celestial: 0,
      Mythical: 0,
      Champion: 0,
      Diamond: 0,
      Gold: 0,
      Silver: 0,
      Bronze: 0,
    };
    for (const p of players) counts[p.tier] += 1;
    return counts;
  }, [players]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = players.filter((p) => {
      if (tierFilter !== 'ALL' && p.tier !== tierFilter) return false;
      if (deviceFilter !== 'ALL' && p.device !== deviceFilter) return false;
      if (countryFilter !== 'ALL' && p.country !== countryFilter) return false;

      if (peakFilter === 'PEAK_1' && p.peakNo !== 1) return false;
      if (peakFilter === 'TOP_3' && (p.peakNo === null || p.peakNo > 3)) return false;
      if (peakFilter === 'TOP_10' && (p.peakNo === null || p.peakNo > 10)) return false;

      if (selectedSources.length > 0) {
        const lowerSet = new Set(p.speedSources.map((s) => s.toLowerCase()));
        if (sourceMatchMode === 'ALL') {
          if (!selectedSources.every((src) => lowerSet.has(src.toLowerCase()))) {
            return false;
          }
        } else if (!selectedSources.some((src) => lowerSet.has(src.toLowerCase()))) {
          return false;
        }
      }

      if (q) {
        const haystack = [
          `#${p.rankNo}`,
          `@${p.username}`,
          p.username,
          p.tier,
          p.speedSources.join(' '),
          p.device,
          p.country,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    const factor = sortDir === 'ascending' ? 1 : -1;

    const compareNullableNum = (a: number | null, b: number | null) => {
      if (a === null && b === null) return 0;
      if (a === null) return 1;
      if (b === null) return -1;
      return factor * (a - b);
    };

    return [...filtered].sort((a, b) => {
      let diff = 0;
      switch (sortCol) {
        case 'rankNo':
          diff = factor * (a.rankNo - b.rankNo);
          break;
        case 'username':
          diff = factor * textCollator.compare(a.username, b.username);
          break;
        case 'tier':
          diff = factor * (TIER_ORDER[a.tier] - TIER_ORDER[b.tier]);
          break;
        case 'device':
          diff = factor * textCollator.compare(a.device, b.device);
          break;
        case 'peakNo':
          diff = compareNullableNum(a.peakNo, b.peakNo);
          break;
        case 'rating':
          diff = compareNullableNum(a.rating, b.rating);
          break;
        case 'speed':
          diff = compareNullableNum(a.speed, b.speed);
          break;
        case 'consistency':
          diff = compareNullableNum(a.consistency, b.consistency);
          break;
        case 'transitioning':
          diff = compareNullableNum(a.transitioning, b.transitioning);
          break;
      }
      return diff !== 0 ? diff : a.rankNo - b.rankNo;
    });
  }, [
    players,
    search,
    tierFilter,
    deviceFilter,
    countryFilter,
    peakFilter,
    selectedSources,
    sourceMatchMode,
    sortCol,
    sortDir,
  ]);

  const activeFilterCount =
    (search.trim() ? 1 : 0) +
    (tierFilter !== 'ALL' ? 1 : 0) +
    (deviceFilter !== 'ALL' ? 1 : 0) +
    (countryFilter !== 'ALL' ? 1 : 0) +
    (peakFilter !== 'ALL' ? 1 : 0) +
    selectedSources.length;

  const resetFilters = () => {
    setSearch('');
    setTierFilter('ALL');
    setDeviceFilter('ALL');
    setCountryFilter('ALL');
    setPeakFilter('ALL');
    setSelectedSources([]);
    setSortCol('rankNo');
    setSortDir('ascending');
  };

  const toggleSource = (src: string) => {
    setSelectedSources((prev) =>
      prev.includes(src) ? prev.filter((item) => item !== src) : [...prev, src]
    );
  };

  const handleSort = (col: SortColumn, label: string) => {
    let nextDir: SortDirection;
    if (sortCol === col) {
      nextDir = sortDir === 'ascending' ? 'descending' : 'ascending';
    } else {
      nextDir =
        col === 'speed' ||
        col === 'consistency' ||
        col === 'transitioning' ||
        col === 'rating'
          ? 'descending'
          : 'ascending';
    }
    setSortCol(col);
    setSortDir(nextDir);
    setSortAnnouncement(
      `Sorted by ${label}, ${nextDir}, ${filteredAndSorted.length} rows`
    );
  };

  const toggleCompare = (playerId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(playerId)) return prev.filter((id) => id !== playerId);
      if (prev.length >= 3) return prev;
      return [...prev, playerId];
    });
  };

  const comparePlayers = useMemo(
    () =>
      compareIds
        .map((id) => players.find((p) => p.id === id))
        .filter((p): p is Player => Boolean(p)),
    [compareIds, players]
  );

  const handleQuickCopy = async (player: Player) => {
    try {
      await navigator.clipboard.writeText(`@${player.username}`);
      setCopiedId(player.id);
      setTimeout(() => setCopiedId((cur) => (cur === player.id ? null : cur)), 1400);
    } catch {
      // Ignore clipboard failures
    }
  };

  const cellPad = 'px-3 py-2.5 text-[13px]';

  const renderSortHeader = (
    col: SortColumn,
    label: string,
    align: 'left' | 'right' = 'left',
    sublabel?: string
  ) => {
    const isSorted = sortCol === col;
    return (
      <th
        scope="col"
        aria-sort={isSorted ? sortDir : undefined}
        className="border-b border-white/10 text-[11px] font-semibold uppercase tracking-wider text-slate-400"
      >
        <button
          type="button"
          aria-description="Sortable"
          onClick={() => handleSort(col, sublabel ? `${label} ${sublabel}` : label)}
          className={`flex min-h-10 w-full items-center gap-1 whitespace-nowrap px-3 py-2 text-[11px] font-semibold uppercase tracking-wider transition-[background-color,color] duration-150 hover:bg-white/[0.06] hover:text-white ${
            align === 'right' ? 'justify-end' : 'justify-start'
          } ${isSorted ? 'text-amber-300' : 'text-slate-400'}`}
        >
          <span>
            {label}
            {sublabel && (
              <span className="ml-0.5 font-normal text-slate-500">{sublabel}</span>
            )}
          </span>
          <span
            aria-hidden="true"
            className="inline-flex flex-col leading-none text-current"
          >
            <ChevronUp className="sort-icon-asc -mb-1 h-3 w-3" />
            <ChevronDown className="sort-icon-desc h-3 w-3" />
          </span>
        </button>
      </th>
    );
  };

  const renderPlayerRow = (p: Player) => {
    const isSelectedForCompare = compareIds.includes(p.id);
    const compareDisabled = !isSelectedForCompare && compareIds.length >= 3;
    const tierStyle = TIER_META[p.tier];

    return (
      <tr
        key={p.id}
        data-tier={p.tier}
        className={`group border-b border-white/[0.06] transition-[background-color] duration-150 ${
          isSelectedForCompare
            ? 'bg-sky-400/[0.15] hover:bg-sky-400/[0.22]'
            : tierStyle.rowBg
        }`}
      >
        {/* Compare checkbox */}
        <td data-label="Compare" className={`${cellPad} pl-3.5`}>
          <input
            type="checkbox"
            checked={isSelectedForCompare}
            disabled={compareDisabled}
            onChange={() => toggleCompare(p.id)}
            aria-label={`Select @${p.username} to compare`}
            className="h-4 w-4 cursor-pointer rounded border-white/25 bg-white/5 accent-amber-400 disabled:cursor-not-allowed disabled:opacity-35"
          />
        </td>

        {/* Rank No */}
        <td data-label="No." className={cellPad}>
          <RankNumber rankNo={p.rankNo} tier={p.tier} />
        </td>

        {/* Sticky Username Row Header with Country Flag Hover Tooltip */}
        <th scope="row" className={`${cellPad} text-left`}>
          <div className="inline-flex items-center gap-2">
            <Flag countryCode={p.countryCode} countryName={p.country} />
            <button
              type="button"
              onClick={() => setSelectedPlayer(p)}
              className="player-name-link max-w-[175px] truncate text-left font-mono text-[13px] font-semibold tracking-tight text-slate-50 hover:text-amber-200"
              title={`View @${p.username} profile`}
            >
              @{p.username}
            </button>
            <button
              type="button"
              onClick={() => handleQuickCopy(p)}
              title="Copy username"
              aria-label={`Copy @${p.username}`}
              className="btn-press rounded p-1 text-slate-400 opacity-65 hover:bg-white/10 hover:text-white group-hover:opacity-100"
            >
              {copiedId === p.id ? (
                <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="h-3 w-3" aria-hidden="true" />
              )}
            </button>
          </div>
        </th>

        {/* Tier */}
        <td data-label="Rank" className={cellPad}>
          <button
            type="button"
            onClick={() => setTierFilter((cur) => (cur === p.tier ? 'ALL' : p.tier))}
            title={`Filter by ${p.tier}`}
            className="btn-press"
          >
            <TierBadge tier={p.tier} />
          </button>
        </td>

        {/* Speed Source */}
        <td
          data-label="Speed Source"
          className={`${cellPad} min-w-[165px] max-w-[260px]`}
        >
          <div className="flex flex-wrap gap-1">
            {p.speedSources.map((src) => {
              const active = selectedSources.includes(src);
              return (
                <button
                  key={src}
                  type="button"
                  onClick={() => toggleSource(src)}
                  title={`Filter by ${src}`}
                  className={`btn-press rounded-md border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${
                    active
                      ? 'border-amber-300/80 bg-amber-400/20 text-amber-100'
                      : 'border-white/12 bg-white/[0.06] text-slate-200 hover:border-white/30 hover:bg-white/[0.12] hover:text-white'
                  }`}
                >
                  {src}
                </button>
              );
            })}
          </div>
        </td>

        {/* Device */}
        <td data-label="Device" className={`${cellPad} whitespace-nowrap`}>
          <span className="rounded-md border border-white/12 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-200">
            {p.device}
          </span>
        </td>

        {/* Peak No */}
        <td
          data-label="Peak No."
          className={`${cellPad} text-right font-mono ${
            p.peakNo === 1 ? 'font-bold text-amber-300' : 'text-slate-300'
          }`}
        >
          {formatOrdinal(p.peakNo)}
        </td>

        {/* Rating /10 */}
        <td data-label="Rating /10" className={`${cellPad} text-right`}>
          <StatCell
            value={p.rating}
            max={10}
            floor={9.0}
            tier={p.tier}
            emphasize
            fixedDecimals={2}
          />
        </td>

        {/* Speed /10 */}
        <td data-label="Speed /10" className={`${cellPad} text-right`}>
          <StatCell
            value={p.speed}
            max={10}
            floor={9.0}
            tier={p.tier}
          />
        </td>

        {/* Consistency /10 */}
        <td data-label="Consistency /10" className={`${cellPad} text-right`}>
          <StatCell
            value={p.consistency}
            max={10}
            floor={6.0}
            tier={p.tier}
          />
        </td>

        {/* Transitioning /10 */}
        <td data-label="Transitioning /10" className={`${cellPad} text-right`}>
          <StatCell
            value={p.transitioning}
            max={10}
            floor={6.0}
            tier={p.tier}
          />
        </td>

        {/* Mod Quick Edit */}
        {canEdit && (
          <td data-label="Mod Actions" className={`${cellPad} pr-3.5 text-right`}>
            <button
              type="button"
              onClick={() => onEditPlayer(p)}
              className="btn-surface inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold"
            >
              <Pencil className="h-3 w-3 text-amber-300" aria-hidden="true" />
              Edit
            </button>
          </td>
        )}
      </tr>
    );
  };

  const renderTable = (rows: Player[], groupTitle?: string) => (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={groupTitle ? undefined : captionId}
      aria-label={groupTitle ? `${groupTitle} tier leaderboard` : undefined}
      className={
        groupTitle
          ? 'leaderboard-table-wrapper rounded-none border-0 shadow-none'
          : 'leaderboard-table-wrapper rounded-2xl border border-white/16'
      }
    >
      <table className="leaderboard-table">
        <caption id={groupTitle ? undefined : captionId} className="sr-status">
          {groupTitle
            ? `${groupTitle} Tier — Tower of Hell Skill Leaderboard`
            : 'Tower of Hell Skill Leaderboard'}
        </caption>
        <thead>
          <tr>
            <th
              scope="col"
              className="w-10 border-b border-white/10 py-2 pl-3.5 pr-2 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400"
              title="Select up to 3 players to compare"
            >
              <span className="sr-status">Compare</span>
              <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
            </th>
            {renderSortHeader('rankNo', 'No.')}
            {renderSortHeader('username', 'Username')}
            {renderSortHeader('tier', 'Rank')}
            <th
              scope="col"
              className="border-b border-white/10 px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400"
            >
              Speed Source
            </th>
            {renderSortHeader('device', 'Device')}
            {renderSortHeader('peakNo', 'Peak', 'right')}
            {renderSortHeader('rating', 'Rating', 'right', '/10')}
            {renderSortHeader('speed', 'Speed', 'right', '/10')}
            {renderSortHeader('consistency', 'Cons.', 'right', '/10')}
            {renderSortHeader('transitioning', 'Trans.', 'right', '/10')}
            {canEdit && (
              <th
                scope="col"
                className="border-b border-white/10 py-2 pl-2 pr-3.5 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-400"
              >
                Mod
              </th>
            )}
          </tr>
        </thead>
        <tbody>{rows.map(renderPlayerRow)}</tbody>
      </table>
    </div>
  );

  return (
    <section className="space-y-3.5">
      {/* Visually hidden live sort status */}
      <div role="status" className="sr-status">
        {sortAnnouncement}
      </div>

      {/* Tier Quick-Filter Strip + Live Averages */}
      <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
        <div className="glass-panel flex flex-wrap items-center gap-2 rounded-2xl p-2.5">
          <button
            type="button"
            onClick={() => setTierFilter('ALL')}
            className={`tier-chip rounded-xl border px-3.5 py-1.5 text-xs font-bold ${
              tierFilter === 'ALL'
                ? 'border-white/30 bg-white text-slate-950 shadow-md'
                : 'border-white/12 bg-white/[0.05] text-slate-200 hover:border-white/25 hover:bg-white/[0.1]'
            }`}
          >
            All Tiers{' '}
            <span className={tierFilter === 'ALL' ? 'text-slate-600' : 'text-slate-400'}>
              {players.length}
            </span>
          </button>

          {TIERS.map((t) => {
            const active = tierFilter === t;
            const meta = TIER_META[t];
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTierFilter(active ? 'ALL' : t)}
                className={`tier-chip font-display inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold tracking-wide ${
                  active ? meta.chipActive : meta.chipIdle
                }`}
              >
                <span>{t}</span>
                <span className="font-mono text-[11px] opacity-80">{tierCounts[t]}</span>
              </button>
            );
          })}
        </div>

        {/* Live Filtered Stats Summary */}
        <div className="glass-panel flex flex-wrap items-center gap-4 rounded-2xl px-4 py-2 text-xs">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Showing
            </span>
            <span className="font-mono text-sm font-bold text-white">
              {filteredAndSorted.length}
              <span className="text-slate-500"> / {players.length}</span>
            </span>
          </div>
          <div className="h-6 w-px bg-white/10" aria-hidden="true" />
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Avg Rating
            </span>
            <span className="font-mono text-sm font-bold text-emerald-300">
              {average(filteredAndSorted.map((p) => p.rating))}
            </span>
          </div>
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Avg Speed
            </span>
            <span className="font-mono text-sm font-bold text-amber-300">
              {average(filteredAndSorted.map((p) => p.speed))}
            </span>
          </div>
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Avg Cons.
            </span>
            <span className="font-mono text-sm font-bold text-rose-300">
              {average(filteredAndSorted.map((p) => p.consistency))}
            </span>
          </div>
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Avg Trans.
            </span>
            <span className="font-mono text-sm font-bold text-violet-300">
              {average(filteredAndSorted.map((p) => p.transitioning))}
            </span>
          </div>
        </div>
      </div>

      {/* Main Search + QoL Controls Bar */}
      <div className="glass-panel rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Global Search Input */}
          <div className="relative min-w-60 flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              ref={searchRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search @username, country, speed source... (press /)"
              aria-label="Search leaderboard"
              className="h-9 w-full rounded-xl border border-white/12 bg-slate-950/60 pl-9 pr-8 text-sm text-white placeholder:text-slate-400 transition-[border-color,background-color] duration-150 focus:border-amber-400/70 focus:bg-slate-950/85 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Toggle Filters Drawer */}
          <button
            type="button"
            aria-expanded={showFiltersPanel}
            onClick={() => setShowFiltersPanel((v) => !v)}
            className={`btn-surface inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold ${
              showFiltersPanel ? 'border-amber-400/50 bg-amber-400/15 text-amber-200' : ''
            }`}
          >
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            Filters
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 py-0.2 font-mono text-[10px] font-bold text-slate-950">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* View Mode Switcher */}
          <div
            className="inline-flex h-9 rounded-xl border border-white/12 bg-slate-950/55 p-0.5"
            role="group"
            aria-label="Layout view mode"
          >
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`btn-press inline-flex items-center gap-1 rounded-lg px-2.5 text-xs font-semibold ${
                viewMode === 'table'
                  ? 'bg-white/15 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grouped')}
              className={`btn-press inline-flex items-center gap-1 rounded-lg px-2.5 text-xs font-semibold ${
                viewMode === 'grouped'
                  ? 'bg-white/15 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              By Tier
            </button>
          </div>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="btn-surface inline-flex h-9 items-center gap-1 rounded-xl border-rose-400/30 bg-rose-500/15 px-3 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>

        {/* Smoothly Animated Collapsible Filters Panel */}
        <div
          className="filter-drawer"
          data-open={showFiltersPanel}
          inert={!showFiltersPanel || undefined}
        >
          <div className="filter-drawer-inner">
            <div className="mt-3 space-y-3 border-t border-white/10 pt-3">
              <div className="grid gap-2.5 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Country
                  </span>
                  <select
                    value={countryFilter}
                    onChange={(e) => setCountryFilter(e.target.value)}
                    className="h-9 w-full rounded-xl border border-white/12 bg-slate-950/80 px-2.5 text-xs text-slate-100 focus:border-amber-400/70 focus:outline-none"
                  >
                    <option value="ALL">
                      All Countries ({filterOptions.countries.length})
                    </option>
                    {filterOptions.countries.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Device
                  </span>
                  <select
                    value={deviceFilter}
                    onChange={(e) => setDeviceFilter(e.target.value)}
                    className="h-9 w-full rounded-xl border border-white/12 bg-slate-950/80 px-2.5 text-xs text-slate-100 focus:border-amber-400/70 focus:outline-none"
                  >
                    <option value="ALL">All Devices</option>
                    {filterOptions.devices.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Peak Rank
                  </span>
                  <select
                    value={peakFilter}
                    onChange={(e) =>
                      setPeakFilter(
                        e.target.value as 'ALL' | 'PEAK_1' | 'TOP_3' | 'TOP_10'
                      )
                    }
                    className="h-9 w-full rounded-xl border border-white/12 bg-slate-950/80 px-2.5 text-xs text-slate-100 focus:border-amber-400/70 focus:outline-none"
                  >
                    <option value="ALL">Any Peak</option>
                    <option value="PEAK_1">Former #1 Only</option>
                    <option value="TOP_3">Peak Top 3</option>
                    <option value="TOP_10">Peak Top 10</option>
                  </select>
                </label>
              </div>

              {/* Speed Source Multi-Tag Filter */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Speed Source:
                </span>
                {filterOptions.sources.map((src) => {
                  const active = selectedSources.includes(src);
                  return (
                    <button
                      key={src}
                      type="button"
                      onClick={() => toggleSource(src)}
                      className={`btn-press rounded-lg border px-2.5 py-1 text-xs font-medium ${
                        active
                          ? 'border-amber-300/80 bg-amber-400/20 text-amber-100'
                          : 'border-white/12 bg-white/[0.05] text-slate-300 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {src}
                    </button>
                  );
                })}

                {selectedSources.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSourceMatchMode((m) => (m === 'ALL' ? 'ANY' : 'ALL'))
                    }
                    className="btn-surface ml-auto rounded-lg px-2.5 py-1 text-[11px] font-medium"
                  >
                    Match: <strong className="text-amber-300">{sourceMatchMode}</strong>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Compare Bar */}
      {comparePlayers.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/35 bg-sky-500/15 px-4 py-2.5 text-sm backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-2">
            <GitCompareArrows className="h-4 w-4 text-sky-300" aria-hidden="true" />
            <span className="font-semibold text-sky-100">
              Compare ({comparePlayers.length}/3):
            </span>
            {comparePlayers.map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-300/30 bg-slate-950/60 px-2.5 py-0.5 font-mono text-xs font-medium text-sky-100"
              >
                #{p.rankNo} @{p.username}
                <button
                  type="button"
                  onClick={() => toggleCompare(p.id)}
                  aria-label={`Remove @${p.username}`}
                  className="text-sky-300 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="btn-surface rounded-lg px-2.5 py-1.5 text-xs font-medium"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={comparePlayers.length < 2}
              onClick={() => setCompareOpen(true)}
              className="btn-cta rounded-lg px-3.5 py-1.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
            >
              Compare Side-by-Side
            </button>
          </div>
        </div>
      )}

      {/* Main Leaderboard Table (straight to table — no podium!) */}
      {filteredAndSorted.length === 0 ? (
        <div className="glass-panel rounded-2xl border-dashed border-white/20 px-6 py-12 text-center">
          <p className="font-display text-base font-semibold text-white">
            No players match the current filters.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Try removing a Speed Source tag or clearing your search query.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="btn-cta mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset all filters
          </button>
        </div>
      ) : viewMode === 'table' ? (
        renderTable(filteredAndSorted)
      ) : (
        <div className="space-y-5">
          {TIERS.map((tier) => {
            const tierRows = filteredAndSorted.filter((p) => p.tier === tier);
            if (tierRows.length === 0) return null;
            const meta = TIER_META[tier];
            return (
              <div
                key={tier}
                className={`overflow-hidden rounded-2xl border bg-slate-950/70 backdrop-blur-md ${meta.cardBorder}`}
              >
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 ${meta.cardHeader}`}
                >
                  <div className="flex items-center gap-3">
                    <TierBadge tier={tier} size="md" />
                    <span className="text-xs font-medium text-slate-300">
                      {tierRows.length} player{tierRows.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-300">
                    <span>
                      Avg Rating{' '}
                      <strong className="font-mono text-white">
                        {average(tierRows.map((r) => r.rating))}
                      </strong>
                    </span>
                    <span>
                      Avg Speed{' '}
                      <strong className="font-mono text-white">
                        {average(tierRows.map((r) => r.speed))}
                      </strong>
                    </span>
                    <span>
                      Avg Cons.{' '}
                      <strong className="font-mono text-white">
                        {average(tierRows.map((r) => r.consistency))}
                      </strong>
                    </span>
                  </div>
                </div>
                {renderTable(tierRows, tier)}
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <PlayerDetailModal
        player={selectedPlayer}
        onClose={() => setSelectedPlayer(null)}
        canEdit={canEdit}
        onEdit={onEditPlayer}
      />

      <CompareModal
        open={compareOpen}
        players={comparePlayers}
        onClose={() => setCompareOpen(false)}
        onRemovePlayer={toggleCompare}
      />
    </section>
  );
}
