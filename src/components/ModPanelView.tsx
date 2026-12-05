import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Database,
  FileText,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import { useLeaderboard } from '../lib/store';
import type { ModeratorRole, Player, RuleSection } from '../types/leaderboard';
import { Flag } from './Flag';
import { ModalDialog } from './ModalDialog';
import { TierBadge } from './TierBadge';

type ModSubTab = 'players' | 'rules' | 'settings' | 'moderators';

interface ModPanelViewProps {
  initialSubTab?: ModSubTab;
  onAddPlayer: () => void;
  onEditPlayer: (player: Player) => void;
}

const DARK_INPUT =
  'h-9 w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/75 focus:outline-none';

export function ModPanelView({
  initialSubTab = 'players',
  onAddPlayer,
  onEditPlayer,
}: ModPanelViewProps) {
  const {
    isSupabaseMode,
    players,
    rules,
    settings,
    moderators,
    session,
    deletePlayer,
    movePlayerRank,
    saveRule,
    deleteRule,
    updateSettings,
    saveModerator,
    toggleModeratorActive,
    deleteModerator,
    resetDemoData,
  } = useLeaderboard();

  const [subTab, setSubTab] = useState<ModSubTab>(initialSubTab);
  const [search, setSearch] = useState('');
  const [confirmDeletePlayer, setConfirmDeletePlayer] = useState<Player | null>(null);

  // Rules editor state
  const [editingRule, setEditingRule] = useState<RuleSection | null>(null);
  const [ruleTitle, setRuleTitle] = useState('');
  const [ruleBody, setRuleBody] = useState('');
  const [ruleOrder, setRuleOrder] = useState('1');

  // Settings editor state
  const [siteTitle, setSiteTitle] = useState(settings.siteTitle);
  const [shortTitle, setShortTitle] = useState(settings.shortTitle);
  const [discordUrl, setDiscordUrl] = useState(settings.discordUrl);
  const [announcement, setAnnouncement] = useState(settings.announcement);
  const [settingsSaved, setSettingsSaved] = useState(false);

  // New moderator form state
  const [modName, setModName] = useState('');
  const [modEmail, setModEmail] = useState('');
  const [modDiscord, setModDiscord] = useState('');
  const [modRole, setModRole] = useState<ModeratorRole>('moderator');

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    setSiteTitle(settings.siteTitle);
    setShortTitle(settings.shortTitle);
    setDiscordUrl(settings.discordUrl);
    setAnnouncement(settings.announcement);
  }, [settings]);

  const sortedPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...players]
      .sort((a, b) => a.rankNo - b.rankNo)
      .filter((p) => {
        if (!q) return true;
        return (
          p.username.toLowerCase().includes(q) ||
          p.tier.toLowerCase().includes(q) ||
          p.country.toLowerCase().includes(q) ||
          String(p.rankNo) === q
        );
      });
  }, [players, search]);

  const startNewRule = () => {
    setEditingRule(null);
    setRuleTitle('');
    setRuleBody('');
    setRuleOrder(String(rules.length + 1));
  };

  const startEditRule = (rule: RuleSection) => {
    setEditingRule(rule);
    setRuleTitle(rule.title);
    setRuleBody(rule.body);
    setRuleOrder(String(rule.sortOrder));
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleTitle.trim() || !ruleBody.trim()) return;
    await saveRule({
      id: editingRule?.id,
      sortOrder: Math.max(1, parseInt(ruleOrder, 10) || 1),
      title: ruleTitle.trim(),
      body: ruleBody.trim(),
    });
    startNewRule();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      siteTitle: siteTitle.trim() || 'Tower of Hell Skill Leaderboard',
      shortTitle: shortTitle.trim() || 'ToHSLB',
      discordUrl: discordUrl.trim() || 'https://discord.gg/',
      announcement: announcement.trim(),
    });
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 1800);
  };

  const handleAddModerator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modName.trim()) return;
    await saveModerator({
      displayName: modName.trim(),
      email: modEmail.trim(),
      discordUsername: modDiscord.trim(),
      role: modRole,
      active: true,
    });
    setModName('');
    setModEmail('');
    setModDiscord('');
    setModRole('moderator');
  };

  const isOwner = session?.role === 'owner';

  return (
    <section className="space-y-4">
      {/* Mod Panel Header + Sub-navigation */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-base font-bold text-white">
              Moderator Control Panel
            </h2>
            <span className="rounded-md border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-slate-200">
              {session?.role ?? 'mod'}
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                isSupabaseMode
                  ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                  : 'border-amber-400/35 bg-amber-500/15 text-amber-200'
              }`}
            >
              {isSupabaseMode ? 'Supabase Live' : 'Local Demo Mode'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Signed in as <strong className="text-slate-200">{session?.displayName}</strong>.
            Edit players, adjust ranks, update rules, and manage moderator access.
          </p>
        </div>

        <nav className="flex flex-wrap gap-1.5" aria-label="Moderator sections">
          {(
            [
              { id: 'players', label: 'Players', icon: Users },
              { id: 'rules', label: 'Rules', icon: FileText },
              { id: 'settings', label: 'Settings', icon: Settings },
              { id: 'moderators', label: 'Moderators & DB', icon: Shield },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`btn-press inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                subTab === id
                  ? 'border-amber-300/60 bg-amber-400/20 text-amber-100'
                  : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.09] hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* Sub-tab 1: Players Manager */}
      {subTab === 'players' && (
        <div className="glass-panel space-y-3 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative min-w-60 flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter players to edit or reorder..."
                className={`${DARK_INPUT} pl-9`}
              />
            </div>
            <button
              type="button"
              onClick={onAddPlayer}
              className="btn-cta inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-bold"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Player
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/10 bg-slate-950/60">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.03] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="px-3 py-2.5">Order</th>
                  <th className="px-3 py-2.5">No.</th>
                  <th className="px-3 py-2.5">Username</th>
                  <th className="px-3 py-2.5">Tier</th>
                  <th className="px-3 py-2.5 text-right">Rating</th>
                  <th className="px-3 py-2.5 text-right">Speed</th>
                  <th className="px-3 py-2.5 text-right">Cons. /10</th>
                  <th className="px-3 py-2.5 text-right">Trans. /10</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {sortedPlayers.map((p) => (
                  <tr
                    key={p.id}
                    className="transition-[background-color] duration-150 hover:bg-white/[0.04]"
                  >
                    <td className="px-3 py-2">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={p.rankNo <= 1}
                          onClick={() => movePlayerRank(p.id, 'up')}
                          title="Move up 1 rank"
                          aria-label={`Move @${p.username} up`}
                          className="btn-surface rounded-md p-1 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={p.rankNo >= players.length}
                          onClick={() => movePlayerRank(p.id, 'down')}
                          title="Move down 1 rank"
                          aria-label={`Move @${p.username} down`}
                          className="btn-surface rounded-md p-1 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                    <td className="px-3 py-2 font-mono font-bold text-slate-200">
                      #{p.rankNo}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <Flag countryCode={p.countryCode} countryName={p.country} />
                        <span className="font-mono font-semibold text-white">
                          @{p.username}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <TierBadge tier={p.tier} />
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-xs font-bold text-amber-300">
                      {p.rating !== null ? p.rating.toFixed(2) : '—'}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-xs font-semibold text-white">
                      {p.speed ?? '—'}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-xs text-slate-300">
                      {p.consistency ?? '—'}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-xs text-slate-300">
                      {p.transitioning ?? '—'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditPlayer(p)}
                          className="btn-surface inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold"
                        >
                          <Pencil className="h-3 w-3 text-amber-300" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePlayer(p)}
                          aria-label={`Delete @${p.username}`}
                          className="btn-press inline-flex items-center rounded-lg border border-rose-400/30 bg-rose-500/15 p-1.5 text-rose-200 hover:bg-rose-500/25"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-tab 2: Rules Editor */}
      {subTab === 'rules' && (
        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="glass-panel space-y-3 rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-white">
                Active Rule Sections ({rules.length})
              </h3>
              <button
                type="button"
                onClick={startNewRule}
                className="btn-surface inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                New Section
              </button>
            </div>
            <div className="space-y-2.5">
              {rules.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-white/10 bg-slate-950/55 p-3.5 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="mr-2 font-mono text-xs text-amber-300">
                        #{r.sortOrder}
                      </span>
                      <span className="font-display font-semibold text-white">
                        {r.title}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEditRule(r)}
                        className="btn-surface rounded-md px-2 py-1 text-xs font-medium"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteRule(r.id)}
                        aria-label={`Delete rule ${r.title}`}
                        className="btn-press rounded-md border border-rose-400/30 bg-rose-500/15 p-1 text-rose-200 hover:bg-rose-500/25"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{r.body}</p>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleSaveRule}
            className="glass-panel h-fit space-y-3 rounded-2xl p-4"
          >
            <h3 className="font-display text-sm font-bold text-white">
              {editingRule ? `Editing: ${editingRule.title}` : 'Add Rule Section'}
            </h3>
            <div className="grid grid-cols-[1fr_90px] gap-2.5">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-300">
                  Section Title *
                </span>
                <input
                  type="text"
                  required
                  value={ruleTitle}
                  onChange={(e) => setRuleTitle(e.target.value)}
                  placeholder="e.g. Submission Guidelines"
                  className={DARK_INPUT}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-300">
                  Order
                </span>
                <input
                  type="number"
                  min={1}
                  value={ruleOrder}
                  onChange={(e) => setRuleOrder(e.target.value)}
                  className={`${DARK_INPUT} font-mono`}
                />
              </label>
            </div>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-300">
                Rule Details *
              </span>
              <textarea
                required
                rows={5}
                value={ruleBody}
                onChange={(e) => setRuleBody(e.target.value)}
                placeholder="Write the rule text clearly..."
                className="w-full rounded-xl border border-white/15 bg-slate-950/80 p-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/75 focus:outline-none"
              />
            </label>
            <div className="flex justify-end gap-2">
              {editingRule && (
                <button
                  type="button"
                  onClick={startNewRule}
                  className="btn-surface rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="btn-cta rounded-xl px-4 py-1.5 text-xs font-bold"
              >
                {editingRule ? 'Update Rule' : 'Add Rule'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Sub-tab 3: Site Settings */}
      {subTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="glass-panel max-w-2xl space-y-4 rounded-2xl p-5"
        >
          <h3 className="font-display text-sm font-bold text-white">
            Leaderboard Settings & Links
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-300">
                Site Title
              </span>
              <input
                type="text"
                value={siteTitle}
                onChange={(e) => setSiteTitle(e.target.value)}
                className={DARK_INPUT}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-300">
                Short Acronym
              </span>
              <input
                type="text"
                value={shortTitle}
                onChange={(e) => setShortTitle(e.target.value)}
                className={DARK_INPUT}
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-300">
              Discord Invite URL
            </span>
            <input
              type="url"
              value={discordUrl}
              onChange={(e) => setDiscordUrl(e.target.value)}
              placeholder="https://discord.gg/..."
              className={DARK_INPUT}
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-300">
              Top Announcement Banner (leave empty to hide)
            </span>
            <input
              type="text"
              value={announcement}
              onChange={(e) => setAnnouncement(e.target.value)}
              placeholder="e.g. Season 2 rankings are now live!"
              className={DARK_INPUT}
            />
          </label>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-semibold text-emerald-300">
              {settingsSaved ? 'Staged — click Publish changes to go live.' : ''}
            </span>
            <button
              type="submit"
              className="btn-cta rounded-xl px-4 py-2 text-xs font-bold"
            >
              Save Settings
            </button>
          </div>
        </form>
      )}

      {/* Sub-tab 4: Moderators & Supabase Connection */}
      {subTab === 'moderators' && (
        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="glass-panel space-y-4 rounded-2xl p-5">
            <div>
              <h3 className="font-display text-sm font-bold text-white">
                Authorized Moderators ({moderators.length})
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Only active moderators in this list can edit stats when Supabase Row Level
                Security is enabled.
              </p>
            </div>

            <div className="divide-y divide-white/[0.06] rounded-xl border border-white/10 bg-slate-950/55">
              {moderators.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">{m.displayName}</span>
                      <span className="rounded border border-white/15 bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-slate-200">
                        {m.role}
                      </span>
                      {!m.active && (
                        <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-rose-200">
                          Suspended
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-slate-400">
                      {m.email || 'No email'}
                      {m.discordUsername ? ` · ${m.discordUsername}` : ''}
                    </div>
                  </div>
                  {isOwner && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleModeratorActive(m.id)}
                        className="btn-surface rounded-md px-2 py-1 text-[11px] font-semibold"
                      >
                        {m.active ? 'Suspend' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteModerator(m.id)}
                        aria-label={`Remove moderator ${m.displayName}`}
                        className="btn-press rounded-md border border-rose-400/30 bg-rose-500/15 p-1 text-rose-200 hover:bg-rose-500/25"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {isOwner ? (
              <form
                onSubmit={handleAddModerator}
                className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5"
              >
                <div className="text-xs font-semibold text-slate-200">
                  Grant Moderator Access
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={modName}
                    onChange={(e) => setModName(e.target.value)}
                    placeholder="Display name *"
                    className={`${DARK_INPUT} text-xs`}
                  />
                  <input
                    type="text"
                    value={modDiscord}
                    onChange={(e) => setModDiscord(e.target.value)}
                    placeholder="Discord handle (@user)"
                    className={`${DARK_INPUT} text-xs`}
                  />
                  <input
                    type="email"
                    required
                    value={modEmail}
                    onChange={(e) => setModEmail(e.target.value)}
                    placeholder="Authorized email * (for mod login)"
                    className={`${DARK_INPUT} text-xs`}
                  />
                  <select
                    value={modRole}
                    onChange={(e) => setModRole(e.target.value as ModeratorRole)}
                    className={`${DARK_INPUT} text-xs`}
                  >
                    <option value="moderator">Moderator (Edit Players & Rules)</option>
                    <option value="owner">Owner (Full Access)</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="btn-cta inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Moderator
                </button>
              </form>
            ) : (
              <p className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-slate-300">
                Only users with the <strong className="text-white">Owner</strong> role can
                add or suspend moderators.
              </p>
            )}
          </div>

          {/* Supabase Connection Card */}
          <div className="glass-panel h-fit space-y-4 rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <h3 className="font-display text-sm font-bold text-white">
                Supabase Backend Status
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              {isSupabaseMode
                ? 'Connected to Supabase. All reads and moderator edits are synced directly to PostgreSQL.'
                : 'Currently running in Local Preview Mode (saved in localStorage). To go live, run supabase/schema.sql and supabase/seed.sql in Supabase and add your keys to .env:'}
            </p>
            {!isSupabaseMode && (
              <>
                <pre className="overflow-x-auto rounded-xl border border-white/10 bg-slate-950 p-3 font-mono text-[11px] text-amber-200">
{`VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key`}
                </pre>
                <div className="border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={resetDemoData}
                    className="btn-surface inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset Local Demo Data to Default 25 Players
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Destructive Confirmation Modal */}
      <ModalDialog
        open={Boolean(confirmDeletePlayer)}
        onClose={() => setConfirmDeletePlayer(null)}
        title="Remove Player from Leaderboard?"
        subtitle={
          confirmDeletePlayer
            ? `#${confirmDeletePlayer.rankNo} @${confirmDeletePlayer.username}`
            : undefined
        }
        lightDismiss
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            This will remove the player and automatically shift all lower ranks up by 1. The
            removal will be recorded in the Changelog.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setConfirmDeletePlayer(null)}
              className="btn-surface rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                if (confirmDeletePlayer) {
                  await deletePlayer(confirmDeletePlayer.id);
                  setConfirmDeletePlayer(null);
                }
              }}
              className="btn-press rounded-xl border border-rose-400/50 bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
            >
              Remove Player
            </button>
          </div>
        </div>
      </ModalDialog>
    </section>
  );
}
