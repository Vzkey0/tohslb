import { useEffect, useId, useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { COUNTRIES, getCountryCode } from '../data/countries';
import { calculateRating } from '../lib/rating';
import {
  DEVICE_PRESETS,
  SPEED_SOURCE_PRESETS,
  TIERS,
  type Player,
  type Tier,
} from '../types/leaderboard';
import { Flag } from './Flag';
import { ModalDialog } from './ModalDialog';

interface PlayerEditorModalProps {
  open: boolean;
  player: Player | null;
  totalPlayers: number;
  onClose: () => void;
  onSave: (
    data: Omit<Player, 'id' | 'updatedAt' | 'updatedBy'> & { id?: string },
    modNote?: string
  ) => Promise<void>;
}

function parseNullableNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

const INPUT_CLASS =
  'h-9 w-full rounded-lg border border-white/15 bg-slate-950/80 px-3 text-sm text-white placeholder:text-slate-500 transition-[border-color] duration-150 focus:border-amber-400/75 focus:outline-none';

export function PlayerEditorModal({
  open,
  player,
  totalPlayers,
  onClose,
  onSave,
}: PlayerEditorModalProps) {
  const formId = useId();
  const [username, setUsername] = useState('');
  const [tier, setTier] = useState<Tier>('Champion');
  const [rankNo, setRankNo] = useState(String(totalPlayers + 1));
  const [peakNo, setPeakNo] = useState('');
  const [speedSources, setSpeedSources] = useState<string[]>([]);
  const [customSource, setCustomSource] = useState('');
  const [device, setDevice] = useState('PC');
  const [country, setCountry] = useState('USA');
  const [countryCode, setCountryCode] = useState('us');
  const [speed, setSpeed] = useState('');
  const [consistency, setConsistency] = useState('');
  const [transitioning, setTransitioning] = useState('');
  const [notes, setNotes] = useState('');
  const [modNote, setModNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (player) {
      setUsername(player.username);
      setTier(player.tier);
      setRankNo(String(player.rankNo));
      setPeakNo(player.peakNo !== null ? String(player.peakNo) : '');
      setSpeedSources(player.speedSources);
      setDevice(player.device);
      setCountry(player.country);
      setCountryCode(player.countryCode);
      setSpeed(player.speed !== null ? String(player.speed) : '');
      setConsistency(player.consistency !== null ? String(player.consistency) : '');
      setTransitioning(
        player.transitioning !== null ? String(player.transitioning) : ''
      );
      setNotes(player.notes ?? '');
      setModNote('');
    } else {
      setUsername('');
      setTier('Champion');
      setRankNo(String(totalPlayers + 1));
      setPeakNo('');
      setSpeedSources(['Corner Cutting']);
      setDevice('PC');
      setCountry('USA');
      setCountryCode('us');
      setSpeed('');
      setConsistency('');
      setTransitioning('');
      setNotes('');
      setModNote('');
    }
    setCustomSource('');
  }, [open, player, totalPlayers]);

  const liveRating = useMemo(
    () =>
      calculateRating(
        parseNullableNumber(speed),
        parseNullableNumber(consistency),
        parseNullableNumber(transitioning)
      ),
    [speed, consistency, transitioning]
  );

  const toggleSpeedSource = (src: string) => {
    setSpeedSources((prev) =>
      prev.includes(src) ? prev.filter((item) => item !== src) : [...prev, src]
    );
  };

  const addCustomSource = () => {
    const clean = customSource.trim();
    if (!clean) return;
    if (!speedSources.includes(clean)) {
      setSpeedSources((prev) => [...prev, clean]);
    }
    setCustomSource('');
  };

  const handleCountryChange = (nextCountry: string) => {
    setCountry(nextCountry);
    setCountryCode(getCountryCode(nextCountry));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    setSaving(true);
    try {
      const parsedRank = Math.max(1, parseInt(rankNo, 10) || totalPlayers + 1);
      const parsedSpeed = parseNullableNumber(speed);
      const parsedConsistency = parseNullableNumber(consistency);
      const parsedTransitioning = parseNullableNumber(transitioning);
      await onSave(
        {
          id: player?.id,
          rankNo: parsedRank,
          username: username.replace(/^@+/, '').trim(),
          tier,
          speedSources,
          device: device.trim() || 'PC',
          country: country.trim() || 'USA',
          countryCode: countryCode || getCountryCode(country),
          peakNo: parseNullableNumber(peakNo),
          rating: calculateRating(
            parsedSpeed,
            parsedConsistency,
            parsedTransitioning
          ),
          speed: parsedSpeed,
          consistency: parsedConsistency,
          transitioning: parsedTransitioning,
          notes: notes.trim(),
        },
        modNote
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={player ? `Edit Player: @${player.username}` : 'Add New Player'}
      subtitle="Changes update leaderboard ranks automatically and are recorded in the Changelog."
      lightDismiss={false}
      maxWidthClass="max-w-2xl"
      footer={
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="btn-surface rounded-xl px-4 py-2 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            form={formId}
            disabled={saving}
            className="btn-cta rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50"
          >
            {saving
              ? 'Saving...'
              : player
              ? 'Save Changes'
              : 'Add to Leaderboard'}
          </button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        {/* Identity */}
        <fieldset className="space-y-3 rounded-xl border border-white/10 bg-white/[0.025] p-4">
          <legend className="px-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Player Identity
          </legend>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-300">
              Roblox Username *
            </span>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                @
              </span>
              <input
                type="text"
                required
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/^@+/, ''))}
                placeholder="KingPiplupi"
                className={`${INPUT_CLASS} pl-7 font-mono`}
              />
            </div>
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-300">
                Country (Flag Tooltip)
              </span>
              <div className="flex items-center gap-2">
                <Flag
                  countryCode={countryCode}
                  countryName={country}
                  showTooltip={false}
                />
                <select
                  value={
                    COUNTRIES.some((c) => c.name === country) ? country : '__custom'
                  }
                  onChange={(e) => {
                    if (e.target.value !== '__custom') {
                      handleCountryChange(e.target.value);
                    }
                  }}
                  className="h-9 flex-1 rounded-lg border border-white/15 bg-slate-950/80 px-2.5 text-sm text-white focus:border-amber-400/75 focus:outline-none"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                  {!COUNTRIES.some((c) => c.name === country) && (
                    <option value="__custom">{country}</option>
                  )}
                </select>
              </div>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-300">
                Device
              </span>
              <input
                type="text"
                list="toh-device-list"
                value={device}
                onChange={(e) => setDevice(e.target.value)}
                className={INPUT_CLASS}
              />
              <datalist id="toh-device-list">
                {DEVICE_PRESETS.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </label>
          </div>
        </fieldset>

        {/* Rank, Tier & Speed Source */}
        <fieldset className="space-y-3 rounded-xl border border-white/10 bg-white/[0.025] p-4">
          <legend className="px-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Rank, Tier & Speed Source
          </legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-300">
                Current No. *
              </span>
              <input
                type="number"
                min={1}
                max={totalPlayers + 1}
                required
                value={rankNo}
                onChange={(e) => setRankNo(e.target.value)}
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-300">
                Tier (Rank) *
              </span>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as Tier)}
                className={INPUT_CLASS}
              >
                {TIERS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-300">
                Peak No. (optional)
              </span>
              <input
                type="number"
                min={1}
                value={peakNo}
                onChange={(e) => setPeakNo(e.target.value)}
                placeholder="e.g. 1"
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>
          </div>

          {/* Speed Source multi-tag selector */}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-300">
              Speed Source Tags
            </span>
            <div className="flex flex-wrap gap-1.5">
              {Array.from(new Set([...SPEED_SOURCE_PRESETS, ...speedSources])).map(
                (src) => {
                  const selected = speedSources.includes(src);
                  return (
                    <button
                      key={src}
                      type="button"
                      onClick={() => toggleSpeedSource(src)}
                      className={`btn-press inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                        selected
                          ? 'border-amber-300/80 bg-amber-400/20 text-amber-100'
                          : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {src}
                      {selected && <X className="h-3 w-3" aria-hidden="true" />}
                    </button>
                  );
                }
              )}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={customSource}
                onChange={(e) => setCustomSource(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomSource();
                  }
                }}
                placeholder="Add custom speed source tag..."
                className="h-8 flex-1 rounded-lg border border-white/15 bg-slate-950/80 px-2.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/75 focus:outline-none"
              />
              <button
                type="button"
                onClick={addCustomSource}
                className="btn-surface inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add
              </button>
            </div>
          </div>
        </fieldset>

        {/* Skill Stats */}
        <fieldset className="space-y-3 rounded-xl border border-white/10 bg-white/[0.025] p-4">
          <legend className="px-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Skill Stats
          </legend>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-300">
                Speed (/10)
              </span>
              <input
                type="number"
                step="0.01"
                min={0}
                max={10}
                value={speed}
                onChange={(e) => setSpeed(e.target.value)}
                placeholder="9.70"
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-300">
                Consistency (/10)
              </span>
              <input
                type="number"
                step="0.01"
                min={0}
                max={10}
                value={consistency}
                onChange={(e) => setConsistency(e.target.value)}
                placeholder="7.70"
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-300">
                Transitioning (/10)
              </span>
              <input
                type="number"
                step="0.01"
                min={0}
                max={10}
                value={transitioning}
                onChange={(e) => setTransitioning(e.target.value)}
                placeholder="8.00"
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>

            <div className="block">
              <span className="mb-1 block text-xs font-medium text-amber-300">
                Rating (/10 · Auto)
              </span>
              <div className="flex h-9 w-full items-center justify-between rounded-lg border border-amber-400/35 bg-amber-500/10 px-3 font-mono text-sm font-bold text-amber-200">
                <span>{liveRating !== null ? liveRating.toFixed(2) : '—'}</span>
                <span className="font-sans text-[10px] font-medium text-amber-300/70">
                  {liveRating !== null ? 'formula' : 'needs 3'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-300">
                Public Player Note (optional)
              </span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Visible on player profile modal..."
                className={`${INPUT_CLASS} text-xs`}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-300">
                Changelog Reason (optional)
              </span>
              <input
                type="text"
                value={modNote}
                onChange={(e) => setModNote(e.target.value)}
                placeholder="e.g. Updated after speed review"
                className={`${INPUT_CLASS} text-xs`}
              />
            </label>
          </div>
        </fieldset>
      </form>
    </ModalDialog>
  );
}
