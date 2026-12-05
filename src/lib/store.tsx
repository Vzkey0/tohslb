import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  SEED_AUDIT_LOGS,
  SEED_MODERATORS,
  SEED_PLAYERS,
  SEED_RULES,
  SEED_SETTINGS,
} from '../data/seedData';
import type {
  AuditAction,
  AuditLogEntry,
  Moderator,
  ModeratorRole,
  PendingChange,
  Player,
  RuleSection,
  SiteSettings,
} from '../types/leaderboard';
import {
  computePendingChanges,
  playersEqual,
  revertSinglePendingChange,
  rulesEqual,
  settingsEqual,
} from './pendingChanges';
import { calculateRating } from './rating';
import { isSupabaseConfigured, supabase } from './supabase';

const STORAGE_KEYS = {
  players: 'tohslb_players_v6',
  rules: 'tohslb_rules_v6',
  settings: 'tohslb_settings_v6',
  moderators: 'tohslb_moderators_v6',
  auditLogs: 'tohslb_audit_logs_v6',
  demoSession: 'tohslb_demo_mod_v6',
} as const;

export interface ActiveModeratorSession {
  displayName: string;
  email: string;
  role: ModeratorRole;
  mode: 'demo' | 'supabase';
}

interface LeaderboardContextValue {
  isSupabaseMode: boolean;
  loading: boolean;
  publishing: boolean;
  hasRemoteUpdates: boolean;
  players: Player[];
  rules: RuleSection[];
  settings: SiteSettings;
  moderators: Moderator[];
  auditLogs: AuditLogEntry[];
  session: ActiveModeratorSession | null;
  pendingChanges: PendingChange[];
  // Auth (authorized moderator emails only)
  requestModEmailLogin: (
    email: string
  ) => Promise<{ error?: string; mode?: 'demo' | 'otp' }>;
  verifyModOtp: (email: string, token: string) => Promise<{ error?: string }>;
  signInWithPassword: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  // Staged draft mutations (preview locally until Publish Changes)
  savePlayer: (
    data: Omit<Player, 'id' | 'updatedAt' | 'updatedBy'> & { id?: string },
    modNote?: string
  ) => Promise<void>;
  deletePlayer: (playerId: string, modNote?: string) => Promise<void>;
  movePlayerRank: (playerId: string, direction: 'up' | 'down') => Promise<void>;
  saveRule: (rule: Omit<RuleSection, 'id'> & { id?: string }) => Promise<void>;
  deleteRule: (ruleId: string) => Promise<void>;
  updateSettings: (next: SiteSettings) => Promise<void>;
  // Staging controls (Review, Revert, Publish)
  revertPendingChange: (changeId: string) => void;
  discardAllChanges: () => void;
  publishChanges: (batchNote?: string) => Promise<{ error?: string; count?: number }>;
  refreshLiveData: () => Promise<void>;
  // Owner-only moderator access management (immediate security action)
  saveModerator: (
    mod: Omit<Moderator, 'id' | 'createdAt'> & { id?: string }
  ) => Promise<void>;
  toggleModeratorActive: (modId: string) => Promise<void>;
  deleteModerator: (modId: string) => Promise<void>;
  // Demo helper
  resetDemoData: () => void;
}

const LeaderboardContext = createContext<LeaderboardContextValue | null>(null);

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function sanitizeSpeedSources(sources: string[]): string[] {
  const hadStageExec = sources.some(
    (s) => s.trim().toLowerCase() === 'stage execution'
  );
  const filtered = sources.filter(
    (s) => s.trim().toLowerCase() !== 'stage execution'
  );
  if (hadStageExec && filtered.length === 0) {
    return ['Corner Cutting'];
  }
  return filtered;
}

function normalizeRanks(list: Player[]): Player[] {
  return [...list]
    .sort((a, b) => a.rankNo - b.rankNo)
    .map((p, idx) => ({
      ...p,
      rankNo: idx + 1,
      speedSources: sanitizeSpeedSources(p.speedSources ?? []),
      rating: calculateRating(p.speed, p.consistency, p.transitioning),
    }));
}

function insertAtRank(list: Player[], target: Player, desiredRank: number): Player[] {
  const without = list
    .filter((p) => p.id !== target.id)
    .sort((a, b) => a.rankNo - b.rankNo);
  const clampedIndex = Math.max(0, Math.min(desiredRank - 1, without.length));
  const next = [...without];
  next.splice(clampedIndex, 0, target);
  return next.map((p, idx) => {
    const rankNo = idx + 1;
    // Automatically improve Peak No. if player reaches a higher rank (smaller number)
    const peakNo =
      p.id === target.id && p.peakNo !== null && rankNo < p.peakNo
        ? rankNo
        : p.peakNo;
    return { ...p, rankNo, peakNo };
  });
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function toDbPlayerRow(p: Player) {
  return {
    id: p.id,
    rank_no: p.rankNo,
    username: p.username,
    tier: p.tier,
    speed_sources: p.speedSources,
    device: p.device,
    country: p.country,
    country_code: p.countryCode,
    peak_no: p.peakNo,
    rating: p.rating,
    speed: p.speed,
    consistency: p.consistency,
    transitioning: p.transitioning,
    notes: p.notes ?? '',
    updated_at: p.updatedAt,
    updated_by: p.updatedBy,
  };
}

function auditActionForChange(change: PendingChange): AuditAction {
  switch (change.kind) {
    case 'player-create':
      return 'create';
    case 'player-delete':
      return 'delete';
    case 'player-update':
      return change.diffs.length === 1 && change.diffs[0].label === 'Rank'
        ? 'reorder'
        : 'update';
    case 'rule-create':
    case 'rule-update':
    case 'rule-delete':
      return 'rules';
    case 'settings-update':
      return 'settings';
  }
}

export function LeaderboardProvider({ children }: { children: React.ReactNode }) {
  const initialLocalPlayers = useMemo(
    () =>
      isSupabaseConfigured
        ? []
        : normalizeRanks(readStorage(STORAGE_KEYS.players, SEED_PLAYERS)),
    []
  );
  const initialLocalRules = useMemo(
    () => (isSupabaseConfigured ? [] : readStorage(STORAGE_KEYS.rules, SEED_RULES)),
    []
  );
  const initialLocalSettings = useMemo(
    () =>
      isSupabaseConfigured
        ? SEED_SETTINGS
        : readStorage(STORAGE_KEYS.settings, SEED_SETTINGS),
    []
  );

  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [publishing, setPublishing] = useState(false);
  const [hasRemoteUpdates, setHasRemoteUpdates] = useState(false);

  // Published baseline (what visitors & Supabase currently have)
  const [publishedPlayers, setPublishedPlayers] =
    useState<Player[]>(initialLocalPlayers);
  const [publishedRules, setPublishedRules] =
    useState<RuleSection[]>(initialLocalRules);
  const [publishedSettings, setPublishedSettings] =
    useState<SiteSettings>(initialLocalSettings);

  // Working draft (what the signed-in moderator previews live before publishing)
  const [players, setPlayers] = useState<Player[]>(initialLocalPlayers);
  const [rules, setRules] = useState<RuleSection[]>(initialLocalRules);
  const [settings, setSettings] = useState<SiteSettings>(initialLocalSettings);
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});

  const [moderators, setModerators] = useState<Moderator[]>(() =>
    isSupabaseConfigured
      ? []
      : readStorage(STORAGE_KEYS.moderators, SEED_MODERATORS)
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() =>
    isSupabaseConfigured
      ? []
      : readStorage(STORAGE_KEYS.auditLogs, SEED_AUDIT_LOGS)
  );
  const [session, setSession] = useState<ActiveModeratorSession | null>(() =>
    isSupabaseConfigured
      ? null
      : readStorage<ActiveModeratorSession | null>(STORAGE_KEYS.demoSession, null)
  );

  // Compute staged pending changes cleanly by diffing working draft vs published baseline
  const pendingChanges = useMemo(
    () =>
      computePendingChanges(
        {
          players: publishedPlayers,
          rules: publishedRules,
          settings: publishedSettings,
        },
        { players, rules, settings },
        draftNotes
      ),
    [
      publishedPlayers,
      publishedRules,
      publishedSettings,
      players,
      rules,
      settings,
      draftNotes,
    ]
  );

  const hasPendingRef = useRef(false);
  hasPendingRef.current = pendingChanges.length > 0;

  // Warn before closing tab if a mod has unpublished changes
  useEffect(() => {
    if (pendingChanges.length === 0) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [pendingChanges.length]);

  // Persist published state to localStorage in Local Preview Mode
  useEffect(() => {
    if (isSupabaseConfigured) return;
    localStorage.setItem(STORAGE_KEYS.players, JSON.stringify(publishedPlayers));
  }, [publishedPlayers]);

  useEffect(() => {
    if (isSupabaseConfigured) return;
    localStorage.setItem(STORAGE_KEYS.rules, JSON.stringify(publishedRules));
  }, [publishedRules]);

  useEffect(() => {
    if (isSupabaseConfigured) return;
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(publishedSettings));
  }, [publishedSettings]);

  useEffect(() => {
    if (isSupabaseConfigured) return;
    localStorage.setItem(STORAGE_KEYS.moderators, JSON.stringify(moderators));
  }, [moderators]);

  useEffect(() => {
    if (isSupabaseConfigured) return;
    localStorage.setItem(STORAGE_KEYS.auditLogs, JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    if (isSupabaseConfigured) return;
    localStorage.setItem(STORAGE_KEYS.demoSession, JSON.stringify(session));
  }, [session]);

  // Fetch latest live data from Supabase
  const fetchSupabaseData = useCallback(
    async (opts: { silent?: boolean; forceReplaceDraft?: boolean } = {}) => {
      if (!supabase) return;
      if (!opts.silent) setLoading(true);
      try {
        const [playersRes, rulesRes, settingsRes, logsRes] = await Promise.all([
          supabase.from('players').select('*').order('rank_no', { ascending: true }),
          supabase
            .from('rule_sections')
            .select('*')
            .order('sort_order', { ascending: true }),
          supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
          supabase
            .from('audit_logs')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100),
        ]);

        const shouldUpdateDraft = opts.forceReplaceDraft || !hasPendingRef.current;

        if (playersRes.data) {
          const mappedPlayers: Player[] = playersRes.data.map((row) => {
            const speed = row.speed !== null ? Number(row.speed) : null;
            const consistency =
              row.consistency !== null ? Number(row.consistency) : null;
            const transitioning =
              row.transitioning !== null ? Number(row.transitioning) : null;
            return {
              id: row.id,
              rankNo: row.rank_no,
              username: row.username,
              tier: row.tier === 'Mythril' ? 'Mythical' : row.tier,
              speedSources: sanitizeSpeedSources(row.speed_sources ?? []),
              device: row.device,
              country: row.country,
              countryCode: row.country_code,
              peakNo: row.peak_no,
              rating: calculateRating(speed, consistency, transitioning),
              speed,
              consistency,
              transitioning,
              notes: row.notes ?? '',
              updatedAt: row.updated_at,
              updatedBy: row.updated_by ?? 'System',
            };
          });
          setPublishedPlayers(mappedPlayers);
          if (shouldUpdateDraft) {
            setPlayers(mappedPlayers);
          }
        }

        if (rulesRes.data) {
          const mappedRules: RuleSection[] = rulesRes.data.map((r) => ({
            id: r.id,
            sortOrder: r.sort_order,
            title: r.title,
            body: r.body,
          }));
          setPublishedRules(mappedRules);
          if (shouldUpdateDraft) {
            setRules(mappedRules);
          }
        }

        if (settingsRes.data) {
          const mappedSettings: SiteSettings = {
            siteTitle: settingsRes.data.site_title,
            shortTitle: settingsRes.data.short_title,
            discordUrl: settingsRes.data.discord_url,
            announcement: settingsRes.data.announcement ?? '',
          };
          setPublishedSettings(mappedSettings);
          if (shouldUpdateDraft) {
            setSettings(mappedSettings);
          }
        }

        if (logsRes.data) {
          setAuditLogs(
            logsRes.data.map((l) => ({
              id: l.id,
              action: l.action,
              targetName: l.target_name,
              summary: l.summary,
              moderatorName: l.moderator_name,
              createdAt: l.created_at,
            }))
          );
        }

        if (shouldUpdateDraft) {
          setHasRemoteUpdates(false);
        } else if (opts.silent) {
          setHasRemoteUpdates(true);
        }
      } finally {
        if (!opts.silent) setLoading(false);
      }
    },
    []
  );

  // Initial fetch, Auth listener, Realtime subscription, and tab-focus sync
  useEffect(() => {
    if (!supabase) return;
    fetchSupabaseData();

    const syncAuth = async () => {
      const { data } = await supabase!.auth.getUser();
      const user = data.user;
      if (!user) {
        setSession(null);
        setModerators([]);
        return;
      }
      const { data: mods } = await supabase!
        .from('moderators')
        .select('*')
        .order('created_at', { ascending: true });

      if (mods && mods.length > 0) {
        const mapped: Moderator[] = mods.map((m) => ({
          id: m.id,
          displayName: m.display_name,
          email: m.email ?? '',
          discordUsername: m.discord_username ?? '',
          role: m.role,
          active: m.active,
          createdAt: m.created_at,
        }));
        setModerators(mapped);
        const me = mapped.find(
          (m) =>
            m.active &&
            m.email.trim().toLowerCase() === (user.email ?? '').trim().toLowerCase()
        );
        if (me) {
          setSession({
            displayName: me.displayName,
            email: me.email,
            role: me.role,
            mode: 'supabase',
          });
          return;
        }
      }

      // Authenticated user is not an active moderator — sign out immediately
      await supabase!.auth.signOut();
      setSession(null);
      setModerators([]);
    };

    syncAuth();
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      syncAuth();
    });

    // Supabase Realtime subscription (debounced so multi-row Publish refreshes once)
    let realtimeTimer: number | undefined;
    const scheduleRealtimeRefresh = () => {
      window.clearTimeout(realtimeTimer);
      realtimeTimer = window.setTimeout(() => {
        fetchSupabaseData({ silent: true });
      }, 300);
    };

    const channel = supabase
      .channel('tohslb-live-updates')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'players' },
        scheduleRealtimeRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rule_sections' },
        scheduleRealtimeRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_settings' },
        scheduleRealtimeRefresh
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'audit_logs' },
        scheduleRealtimeRefresh
      )
      .subscribe();

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchSupabaseData({ silent: true });
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearTimeout(realtimeTimer);
      listener.subscription.unsubscribe();
      supabase!.removeChannel(channel);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [fetchSupabaseData]);

  const appendLog = useCallback(
    async (action: AuditAction, targetName: string, summary: string) => {
      const entry: AuditLogEntry = {
        id: makeId('log'),
        action,
        targetName,
        summary,
        moderatorName: session?.displayName ?? 'Moderator',
        createdAt: new Date().toISOString(),
      };
      setAuditLogs((prev) => [entry, ...prev].slice(0, 150));

      if (supabase) {
        await supabase.from('audit_logs').insert({
          action: entry.action,
          target_name: entry.targetName,
          summary: entry.summary,
          moderator_name: entry.moderatorName,
        });
      }
    },
    [session]
  );

  // ============================================================================
  // Auth (Verified Moderator Emails Only)
  // ============================================================================

  const requestModEmailLogin = useCallback(
    async (email: string): Promise<{ error?: string; mode?: 'demo' | 'otp' }> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) {
        return { error: 'Please enter your email address.' };
      }

      if (!supabase) {
        const match = moderators.find(
          (m) => m.active && m.email.trim().toLowerCase() === cleanEmail
        );
        if (!match) {
          return {
            error:
              'Access denied. This email is not on the authorized ToHSLB moderators list.',
          };
        }
        setSession({
          displayName: match.displayName,
          email: match.email,
          role: match.role,
          mode: 'demo',
        });
        return { mode: 'demo' };
      }

      const { data: isAllowed, error: rpcError } = await supabase.rpc(
        'is_allowed_mod_email',
        { check_email: cleanEmail }
      );

      if (rpcError) {
        return { error: rpcError.message };
      }

      if (!isAllowed) {
        return {
          error:
            'Access denied. This email is not on the authorized ToHSLB moderators list.',
        };
      }

      const { error } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: window.location.origin + window.location.pathname,
        },
      });

      return error ? { error: error.message } : { mode: 'otp' };
    },
    [moderators]
  );

  const verifyModOtp = useCallback(async (email: string, token: string) => {
    if (!supabase) {
      return { error: 'Supabase is not configured.' };
    }
    const cleanEmail = email.trim().toLowerCase();
    const cleanToken = token.trim();
    if (!cleanToken) {
      return { error: 'Enter the 6-digit verification code from your email.' };
    }
    const { error } = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token: cleanToken,
      type: 'email',
    });
    return error ? { error: error.message } : {};
  }, []);

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!supabase) {
      return {
        error:
          'Password sign-in requires Supabase. Enter your authorized email above in local preview.',
      };
    }

    const { data: isAllowed, error: rpcError } = await supabase.rpc(
      'is_allowed_mod_email',
      { check_email: cleanEmail }
    );
    if (rpcError) {
      return { error: rpcError.message };
    }
    if (!isAllowed) {
      return {
        error:
          'Access denied. This email is not on the authorized ToHSLB moderators list.',
      };
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    return error ? { error: error.message } : {};
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    // Reset any unpublished draft when signing out
    setPlayers(publishedPlayers);
    setRules(publishedRules);
    setSettings(publishedSettings);
    setDraftNotes({});
  }, [publishedPlayers, publishedRules, publishedSettings]);

  // ============================================================================
  // Staged Draft Mutations (local preview only — pushed on "Publish Changes")
  // ============================================================================

  const savePlayer = useCallback(
    async (
      data: Omit<Player, 'id' | 'updatedAt' | 'updatedBy'> & { id?: string },
      modNote?: string
    ) => {
      const now = new Date().toISOString();
      const modName = session?.displayName ?? 'Moderator';
      const cleanUsername = data.username.replace(/^@+/, '').trim();
      const playerId = data.id ?? makeId('p');

      const nextPlayer: Player = {
        ...data,
        id: playerId,
        username: cleanUsername,
        speedSources: sanitizeSpeedSources(data.speedSources ?? []),
        rating: calculateRating(data.speed, data.consistency, data.transitioning),
        updatedAt: now,
        updatedBy: modName,
      };

      setPlayers((prev) => insertAtRank(prev, nextPlayer, nextPlayer.rankNo));

      if (modNote?.trim()) {
        setDraftNotes((prev) => ({ ...prev, [playerId]: modNote.trim() }));
      }
    },
    [session]
  );

  const deletePlayer = useCallback(
    async (playerId: string, modNote?: string) => {
      setPlayers((prev) => normalizeRanks(prev.filter((p) => p.id !== playerId)));
      if (modNote?.trim()) {
        setDraftNotes((prev) => ({ ...prev, [playerId]: modNote.trim() }));
      }
    },
    []
  );

  const movePlayerRank = useCallback(
    async (playerId: string, direction: 'up' | 'down') => {
      const now = new Date().toISOString();
      const modName = session?.displayName ?? 'Moderator';

      setPlayers((prev) => {
        const existing = prev.find((p) => p.id === playerId);
        if (!existing) return prev;
        const targetRank =
          direction === 'up' ? existing.rankNo - 1 : existing.rankNo + 1;
        if (targetRank < 1 || targetRank > prev.length) return prev;

        const updatedPlayer: Player = {
          ...existing,
          updatedAt: now,
          updatedBy: modName,
        };
        return insertAtRank(prev, updatedPlayer, targetRank);
      });
    },
    [session]
  );

  const saveRule = useCallback(
    async (rule: Omit<RuleSection, 'id'> & { id?: string }) => {
      const nextRule: RuleSection = {
        ...rule,
        id: rule.id ?? makeId('rule'),
      };
      setRules((prev) => {
        const filtered = prev.filter((r) => r.id !== nextRule.id);
        return [...filtered, nextRule].sort((a, b) => a.sortOrder - b.sortOrder);
      });
    },
    []
  );

  const deleteRule = useCallback(async (ruleId: string) => {
    setRules((prev) => prev.filter((r) => r.id !== ruleId));
  }, []);

  const updateSettings = useCallback(async (next: SiteSettings) => {
    setSettings(next);
  }, []);

  // ============================================================================
  // Staging Controls: Revert Single Change, Discard All, Publish Batch
  // ============================================================================

  const revertPendingChange = useCallback(
    (changeId: string) => {
      const target = pendingChanges.find((c) => c.id === changeId);
      if (!target) return;

      const nextDraft = revertSinglePendingChange(
        target,
        {
          players: publishedPlayers,
          rules: publishedRules,
          settings: publishedSettings,
        },
        { players, rules, settings }
      );

      setPlayers(nextDraft.players);
      setRules(nextDraft.rules);
      setSettings(nextDraft.settings);
      setDraftNotes((prev) => {
        if (!(target.entityId in prev)) return prev;
        const copy = { ...prev };
        delete copy[target.entityId];
        return copy;
      });
    },
    [
      pendingChanges,
      publishedPlayers,
      publishedRules,
      publishedSettings,
      players,
      rules,
      settings,
    ]
  );

  const discardAllChanges = useCallback(() => {
    setPlayers(publishedPlayers);
    setRules(publishedRules);
    setSettings(publishedSettings);
    setDraftNotes({});
    setHasRemoteUpdates(false);
  }, [publishedPlayers, publishedRules, publishedSettings]);

  const publishChanges = useCallback(
    async (batchNote?: string): Promise<{ error?: string; count?: number }> => {
      if (pendingChanges.length === 0) {
        return { count: 0 };
      }

      setPublishing(true);
      const now = new Date().toISOString();
      const modName = session?.displayName ?? 'Moderator';
      const cleanBatchNote = batchNote?.trim() ?? '';

      try {
        // Determine exact player, rule, and setting deltas vs published baseline
        const pubPlayerMap = new Map(publishedPlayers.map((p) => [p.id, p]));
        const draftPlayerIds = new Set(players.map((p) => p.id));
        const deletedPlayerIds = publishedPlayers
          .filter((p) => !draftPlayerIds.has(p.id))
          .map((p) => p.id);
        const changedPlayers = players
          .filter((p) => {
            const orig = pubPlayerMap.get(p.id);
            return !orig || !playersEqual(orig, p);
          })
          .map((p) => ({
            ...p,
            updatedAt: now,
            updatedBy: modName,
          }));

        const pubRuleMap = new Map(publishedRules.map((r) => [r.id, r]));
        const draftRuleIds = new Set(rules.map((r) => r.id));
        const deletedRuleIds = publishedRules
          .filter((r) => !draftRuleIds.has(r.id))
          .map((r) => r.id);
        const changedRules = rules.filter((r) => {
          const orig = pubRuleMap.get(r.id);
          return !orig || !rulesEqual(orig, r);
        });

        const settingsChanged = !settingsEqual(publishedSettings, settings);

        // Build transparent audit log entries for all published changes
        const newAuditEntries: AuditLogEntry[] = pendingChanges.map((change) => {
          const diffSummary = change.diffs
            .map((d) =>
              d.before === '—'
                ? `${d.label}: ${d.after}`
                : `${d.label}: ${d.before} → ${d.after}`
            )
            .join(' · ');
          const extraNotes = [change.note, cleanBatchNote].filter(Boolean).join(' · ');
          const noteSuffix = extraNotes ? ` — Note: ${extraNotes}` : '';
          return {
            id: makeId('log'),
            action: auditActionForChange(change),
            targetName: change.title,
            summary: `${diffSummary}${noteSuffix}`,
            moderatorName: modName,
            createdAt: now,
          };
        });

        if (supabase) {
          if (deletedPlayerIds.length > 0) {
            const { error } = await supabase
              .from('players')
              .delete()
              .in('id', deletedPlayerIds);
            if (error) return { error: `Failed removing players: ${error.message}` };
          }

          if (changedPlayers.length > 0) {
            const { error } = await supabase
              .from('players')
              .upsert(changedPlayers.map(toDbPlayerRow), { onConflict: 'id' });
            if (error) return { error: `Failed saving players: ${error.message}` };
          }

          if (deletedRuleIds.length > 0) {
            const { error } = await supabase
              .from('rule_sections')
              .delete()
              .in('id', deletedRuleIds);
            if (error) return { error: `Failed removing rules: ${error.message}` };
          }

          if (changedRules.length > 0) {
            const { error } = await supabase.from('rule_sections').upsert(
              changedRules.map((r) => ({
                id: r.id,
                sort_order: r.sortOrder,
                title: r.title,
                body: r.body,
                updated_at: now,
              })),
              { onConflict: 'id' }
            );
            if (error) return { error: `Failed saving rules: ${error.message}` };
          }

          if (settingsChanged) {
            const { error } = await supabase.from('site_settings').upsert(
              {
                id: 1,
                site_title: settings.siteTitle,
                short_title: settings.shortTitle,
                discord_url: settings.discordUrl,
                announcement: settings.announcement,
                updated_at: now,
              },
              { onConflict: 'id' }
            );
            if (error) return { error: `Failed saving settings: ${error.message}` };
          }

          if (newAuditEntries.length > 0) {
            const { error } = await supabase.from('audit_logs').insert(
              newAuditEntries.map((entry) => ({
                action: entry.action,
                target_name: entry.targetName,
                summary: entry.summary,
                moderator_name: entry.moderatorName,
              }))
            );
            if (error) return { error: `Published, but log failed: ${error.message}` };
          }
        }

        // Sync published baseline to the newly published draft
        const finalizedPlayers = players.map((p) => {
          const updated = changedPlayers.find((c) => c.id === p.id);
          return updated ?? p;
        });

        setPlayers(finalizedPlayers);
        setPublishedPlayers(finalizedPlayers);
        setPublishedRules(rules);
        setPublishedSettings(settings);
        setDraftNotes({});
        setHasRemoteUpdates(false);
        setAuditLogs((prev) => [...newAuditEntries, ...prev].slice(0, 150));

        return { count: pendingChanges.length };
      } finally {
        setPublishing(false);
      }
    },
    [
      pendingChanges,
      players,
      publishedPlayers,
      rules,
      publishedRules,
      settings,
      publishedSettings,
      session,
    ]
  );

  const refreshLiveData = useCallback(async () => {
    await fetchSupabaseData({ forceReplaceDraft: true });
    setDraftNotes({});
  }, [fetchSupabaseData]);

  // ============================================================================
  // Owner-Only Moderator Management (immediate security actions)
  // ============================================================================

  const saveModerator = useCallback(
    async (mod: Omit<Moderator, 'id' | 'createdAt'> & { id?: string }) => {
      const isEdit = Boolean(mod.id);
      const nextMod: Moderator = {
        ...mod,
        id: mod.id ?? makeId('mod'),
        email: mod.email.trim().toLowerCase(),
        createdAt: new Date().toISOString(),
      };
      setModerators((prev) => {
        const exists = prev.some((m) => m.id === nextMod.id);
        if (exists) {
          return prev.map((m) => (m.id === nextMod.id ? nextMod : m));
        }
        return [...prev, nextMod];
      });

      if (supabase) {
        await supabase.from('moderators').upsert({
          id: nextMod.id,
          display_name: nextMod.displayName,
          email: nextMod.email || null,
          discord_username: nextMod.discordUsername || null,
          role: nextMod.role,
          active: nextMod.active,
        });
      }

      await appendLog(
        'moderator',
        nextMod.displayName,
        `${isEdit ? 'Updated' : 'Added'} ${nextMod.role} (${nextMod.email || nextMod.discordUsername})`
      );
    },
    [appendLog]
  );

  const toggleModeratorActive = useCallback(
    async (modId: string) => {
      const target = moderators.find((m) => m.id === modId);
      if (!target) return;
      const nextActive = !target.active;
      setModerators((prev) =>
        prev.map((m) => (m.id === modId ? { ...m, active: nextActive } : m))
      );
      if (supabase) {
        await supabase
          .from('moderators')
          .update({ active: nextActive })
          .eq('id', modId);
      }
      await appendLog(
        'moderator',
        target.displayName,
        nextActive ? 'Activated moderator access.' : 'Suspended moderator access.'
      );
    },
    [appendLog, moderators]
  );

  const deleteModerator = useCallback(
    async (modId: string) => {
      const target = moderators.find((m) => m.id === modId);
      setModerators((prev) => prev.filter((m) => m.id !== modId));
      if (supabase) {
        await supabase.from('moderators').delete().eq('id', modId);
      }
      if (target) {
        await appendLog('moderator', target.displayName, 'Removed moderator.');
      }
    },
    [appendLog, moderators]
  );

  const resetDemoData = useCallback(() => {
    const freshPlayers = normalizeRanks(SEED_PLAYERS);
    setPlayers(freshPlayers);
    setPublishedPlayers(freshPlayers);
    setRules(SEED_RULES);
    setPublishedRules(SEED_RULES);
    setSettings(SEED_SETTINGS);
    setPublishedSettings(SEED_SETTINGS);
    setModerators(SEED_MODERATORS);
    setAuditLogs(SEED_AUDIT_LOGS);
    setDraftNotes({});
  }, []);

  return (
    <LeaderboardContext.Provider
      value={{
        isSupabaseMode: isSupabaseConfigured,
        loading,
        publishing,
        hasRemoteUpdates,
        players,
        rules,
        settings,
        moderators,
        auditLogs,
        session,
        pendingChanges,
        requestModEmailLogin,
        verifyModOtp,
        signInWithPassword,
        signOut,
        savePlayer,
        deletePlayer,
        movePlayerRank,
        saveRule,
        deleteRule,
        updateSettings,
        revertPendingChange,
        discardAllChanges,
        publishChanges,
        refreshLiveData,
        saveModerator,
        toggleModeratorActive,
        deleteModerator,
        resetDemoData,
      }}
    >
      {children}
    </LeaderboardContext.Provider>
  );
}

export function useLeaderboard(): LeaderboardContextValue {
  const ctx = useContext(LeaderboardContext);
  if (!ctx) {
    throw new Error('useLeaderboard must be used inside LeaderboardProvider');
  }
  return ctx;
}
