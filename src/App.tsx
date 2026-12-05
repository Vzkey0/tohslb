import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  History,
  Layers,
  LogIn,
  LogOut,
  Plus,
  ShieldCheck,
  Trophy,
  UploadCloud,
} from 'lucide-react';
import { ChangelogView } from './components/ChangelogView';
import { LeaderboardView } from './components/LeaderboardView';
import { ModLoginModal } from './components/ModLoginModal';
import { ModPanelView } from './components/ModPanelView';
import { PlayerEditorModal } from './components/PlayerEditorModal';
import { PublishChangesModal } from './components/PublishChangesModal';
import { RulesView } from './components/RulesView';
import { TiersOverviewView } from './components/TiersOverviewView';
import { LeaderboardProvider, useLeaderboard } from './lib/store';
import type { ActiveTab, Player, Tier } from './types/leaderboard';

function AppShell() {
  const {
    loading,
    players,
    rules,
    settings,
    auditLogs,
    session,
    pendingChanges,
    signOut,
    savePlayer,
  } = useLeaderboard();

  const [activeTab, setActiveTab] = useState<ActiveTab>('leaderboard');
  const [tierJump, setTierJump] = useState<Tier | 'ALL'>('ALL');
  const [modSubTab, setModSubTab] = useState<
    'players' | 'rules' | 'settings' | 'moderators'
  >('players');

  const [loginOpen, setLoginOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [publishedToast, setPublishedToast] = useState<string | null>(null);

  const canEdit = Boolean(session);

  useEffect(() => {
    if (!publishedToast) return;
    const timer = window.setTimeout(() => setPublishedToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [publishedToast]);

  const openAddPlayer = () => {
    setEditingPlayer(null);
    setEditorOpen(true);
  };

  const openEditPlayer = (player: Player) => {
    setEditingPlayer(player);
    setEditorOpen(true);
  };

  const handleTierJump = (tier: Tier) => {
    setTierJump(tier);
    setActiveTab('leaderboard');
  };

  const handleGoToRulesEditor = () => {
    setModSubTab('rules');
    setActiveTab('mod');
  };

  const navItems: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    modOnly?: boolean;
  }[] = [
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
    { id: 'tiers', label: 'Tiers', icon: Layers },
    { id: 'rules', label: 'Rules', icon: BookOpen },
    { id: 'changelog', label: 'Changelog', icon: History },
    { id: 'mod', label: 'Mod Panel', icon: ShieldCheck, modOnly: true },
  ];

  return (
    <div className="relative min-h-dvh text-slate-100">
      {/* Static Blurred Tower of Hell Atmospheric Backdrop */}
      <div className="tower-backdrop" aria-hidden="true">
        <img
          src={`${import.meta.env.BASE_URL}tower-bg.jpg`}
          alt=""
          className="tower-backdrop-img"
        />
        <div className="tower-backdrop-vignette" />
      </div>

      {/* Foreground Application Layer */}
      <div className="relative z-10 flex min-h-dvh flex-col">
        {/* Optional Announcement Strip */}
        {settings.announcement && (
          <div className="border-b border-amber-400/20 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-purple-500/15 px-4 py-2 text-center text-xs font-medium text-amber-100/95 backdrop-blur-md">
            <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-amber-400 align-middle" />
            {settings.announcement}
          </div>
        )}

        {/* Sticky Competitive Header */}
        <header className="glass-header sticky top-0 z-30">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            {/* Brand Identity */}
            <button
              type="button"
              onClick={() => {
                setTierJump('ALL');
                setActiveTab('leaderboard');
              }}
              className="btn-press flex items-center gap-3 text-left"
            >
              <img
                src={`${import.meta.env.BASE_URL}toh-logo.jpg`}
                alt={`${settings.shortTitle} logo`}
                className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-white/20 shadow-[0_6px_18px_-4px_rgba(0,0,0,0.75)]"
              />
              <div>
                <div className="font-display text-sm font-bold leading-tight tracking-tight text-white sm:text-base">
                  {settings.siteTitle}
                </div>
                <div className="text-[11px] font-medium text-slate-400">
                  {players.length} ranked players · Celestial · Mythical · Champion
                </div>
              </div>
            </button>

            {/* Primary Navigation */}
            <nav
              aria-label="Primary sections"
              className="order-3 flex w-full items-center gap-1 overflow-x-auto rounded-xl border border-white/10 bg-white/[0.04] p-1 md:order-2 md:w-auto"
            >
              {navItems
                .filter((item) => !item.modOnly || canEdit)
                .map(({ id, label, icon: Icon }) => {
                  const active = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setActiveTab(id)}
                      className={`btn-press inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        active
                          ? 'bg-gradient-to-r from-amber-400/95 via-orange-400/95 to-rose-400/95 text-slate-950 shadow-[0_4px_14px_-4px_rgba(251,191,36,0.65)]'
                          : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {label}
                    </button>
                  );
                })}
            </nav>

            {/* Right Actions */}
            <div className="order-2 flex items-center gap-2 md:order-3">
              <a
                href={settings.discordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-surface inline-flex h-8.5 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold"
              >
                Discord
                <ExternalLink className="h-3 w-3 text-slate-400" aria-hidden="true" />
              </a>

              {canEdit ? (
                <>
                  {pendingChanges.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setPublishOpen(true)}
                      className="btn-press inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-emerald-300/60 bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 px-3 text-xs font-bold text-slate-950 shadow-[0_6px_20px_-4px_rgba(52,211,153,0.75)] hover:brightness-105"
                    >
                      <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Publish changes</span>
                      <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-slate-950/20 px-1.5 py-0.2 font-mono text-[11px] font-bold">
                        {pendingChanges.length}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openAddPlayer}
                    className="btn-cta inline-flex h-8.5 items-center gap-1.5 rounded-lg px-3 text-xs font-bold"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Add Player</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await signOut();
                      if (activeTab === 'mod') setActiveTab('leaderboard');
                    }}
                    title={`Signed in as ${session?.displayName} — click to sign out`}
                    className="btn-surface inline-flex h-8.5 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold"
                  >
                    <LogOut className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <span className="hidden sm:inline">Sign Out</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setLoginOpen(true)}
                  className="btn-cta inline-flex h-8.5 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  Mod Login
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Unstaged / Pending Changes Banner (visible whenever a mod has unsaved edits) */}
        {canEdit && pendingChanges.length > 0 && (
          <div className="border-b border-emerald-400/25 bg-emerald-950/75 backdrop-blur-md">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6">
              <div className="flex items-center gap-2 text-emerald-100">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                <span>
                  You have{' '}
                  <strong className="font-mono text-white">
                    {pendingChanges.length}
                  </strong>{' '}
                  unpublished{' '}
                  {pendingChanges.length === 1 ? 'change' : 'changes'}. Visitors will
                  not see them until you publish.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPublishOpen(true)}
                className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-emerald-300/60 bg-emerald-400 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-emerald-300"
              >
                <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                Publish changes ({pendingChanges.length})
              </button>
            </div>
          </div>
        )}

        {/* Publish Success Toast */}
        {publishedToast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-400/45 bg-slate-950/95 px-4 py-2.5 text-xs font-semibold text-emerald-200 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.85)] backdrop-blur-md"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            {publishedToast}
          </div>
        )}

        {/* Main Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6">
          {loading ? (
            <div className="glass-panel rounded-2xl p-12 text-center text-sm text-slate-300">
              Loading leaderboard data...
            </div>
          ) : (
            <div key={activeTab} className="section-enter">
              {activeTab === 'leaderboard' && (
                <LeaderboardView
                  players={players}
                  canEdit={canEdit}
                  onEditPlayer={openEditPlayer}
                  initialTierFilter={tierJump}
                />
              )}

              {activeTab === 'tiers' && (
                <TiersOverviewView players={players} onSelectTier={handleTierJump} />
              )}

              {activeTab === 'rules' && (
                <RulesView
                  rules={rules}
                  settings={settings}
                  canEdit={canEdit}
                  onGoToRulesEditor={handleGoToRulesEditor}
                />
              )}

              {activeTab === 'changelog' && <ChangelogView logs={auditLogs} />}

              {activeTab === 'mod' && canEdit && (
                <ModPanelView
                  initialSubTab={modSubTab}
                  onAddPlayer={openAddPlayer}
                  onEditPlayer={openEditPlayer}
                />
              )}
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="mt-10 border-t border-white/10 bg-[#070a14]/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-slate-400 sm:px-6">
            <span className="font-medium text-slate-300">
              {settings.siteTitle} ({settings.shortTitle})
            </span>
            <span>
              Press{' '}
              <kbd className="rounded border border-white/15 bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                /
              </kbd>{' '}
              to search · Click any player for full profile
            </span>
          </div>
        </footer>
      </div>

      {/* Global Modals */}
      <ModLoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={() => setActiveTab('mod')}
      />

      <PlayerEditorModal
        open={editorOpen}
        player={editingPlayer}
        totalPlayers={players.length}
        onClose={() => setEditorOpen(false)}
        onSave={savePlayer}
      />

      <PublishChangesModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        onPublished={(count) =>
          setPublishedToast(
            `Published ${count} ${count === 1 ? 'change' : 'changes'} live to all visitors!`
          )
        }
      />
    </div>
  );
}

export default function App() {
  return (
    <LeaderboardProvider>
      <AppShell />
    </LeaderboardProvider>
  );
}
