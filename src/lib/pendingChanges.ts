import type {
  FieldDiff,
  PendingChange,
  Player,
  RuleSection,
  SiteSettings,
} from '../types/leaderboard';

export interface LeaderboardSnapshot {
  players: Player[];
  rules: RuleSection[];
  settings: SiteSettings;
}

function fmtNum(val: number | null): string {
  return val === null ? '—' : Number(val.toFixed(2)).toString();
}

function fmtPeak(val: number | null): string {
  return val === null ? '—' : `#${val}`;
}

function fmtSources(sources: string[]): string {
  return sources.length > 0 ? sources.join(', ') : 'None';
}

function truncateText(text: string, max = 64): string {
  const clean = text.trim();
  if (!clean) return '(empty)';
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

export function playersEqual(a: Player, b: Player): boolean {
  return (
    a.rankNo === b.rankNo &&
    a.username === b.username &&
    a.tier === b.tier &&
    a.device === b.device &&
    a.country === b.country &&
    a.countryCode === b.countryCode &&
    a.peakNo === b.peakNo &&
    a.speed === b.speed &&
    a.consistency === b.consistency &&
    a.transitioning === b.transitioning &&
    a.rating === b.rating &&
    (a.notes ?? '') === (b.notes ?? '') &&
    a.speedSources.length === b.speedSources.length &&
    a.speedSources.every((s, idx) => s === b.speedSources[idx])
  );
}

export function rulesEqual(a: RuleSection, b: RuleSection): boolean {
  return (
    a.sortOrder === b.sortOrder &&
    a.title === b.title &&
    a.body === b.body
  );
}

export function settingsEqual(a: SiteSettings, b: SiteSettings): boolean {
  return (
    a.siteTitle === b.siteTitle &&
    a.shortTitle === b.shortTitle &&
    a.discordUrl === b.discordUrl &&
    a.announcement === b.announcement
  );
}

function diffPlayerFields(before: Player, after: Player): FieldDiff[] {
  const diffs: FieldDiff[] = [];

  if (before.rankNo !== after.rankNo) {
    diffs.push({ label: 'Rank', before: `#${before.rankNo}`, after: `#${after.rankNo}` });
  }
  if (before.username !== after.username) {
    diffs.push({
      label: 'Username',
      before: `@${before.username}`,
      after: `@${after.username}`,
    });
  }
  if (before.tier !== after.tier) {
    diffs.push({ label: 'Tier', before: before.tier, after: after.tier });
  }
  if (before.rating !== after.rating) {
    diffs.push({
      label: 'Rating',
      before: fmtNum(before.rating),
      after: fmtNum(after.rating),
    });
  }
  if (before.speed !== after.speed) {
    diffs.push({
      label: 'Speed',
      before: fmtNum(before.speed),
      after: fmtNum(after.speed),
    });
  }
  if (before.consistency !== after.consistency) {
    diffs.push({
      label: 'Consistency',
      before: fmtNum(before.consistency),
      after: fmtNum(after.consistency),
    });
  }
  if (before.transitioning !== after.transitioning) {
    diffs.push({
      label: 'Transitioning',
      before: fmtNum(before.transitioning),
      after: fmtNum(after.transitioning),
    });
  }
  if (before.peakNo !== after.peakNo) {
    diffs.push({
      label: 'Peak',
      before: fmtPeak(before.peakNo),
      after: fmtPeak(after.peakNo),
    });
  }
  if (before.device !== after.device) {
    diffs.push({ label: 'Device', before: before.device, after: after.device });
  }
  if (before.country !== after.country) {
    diffs.push({ label: 'Country', before: before.country, after: after.country });
  }
  if (fmtSources(before.speedSources) !== fmtSources(after.speedSources)) {
    diffs.push({
      label: 'Speed Source',
      before: fmtSources(before.speedSources),
      after: fmtSources(after.speedSources),
    });
  }
  if ((before.notes ?? '') !== (after.notes ?? '')) {
    diffs.push({
      label: 'Notes',
      before: truncateText(before.notes ?? '', 40),
      after: truncateText(after.notes ?? '', 40),
    });
  }

  return diffs;
}

export function computePendingChanges(
  published: LeaderboardSnapshot,
  draft: LeaderboardSnapshot,
  draftNotes: Record<string, string>
): PendingChange[] {
  const changes: PendingChange[] = [];

  // 1. Player changes
  const pubPlayerMap = new Map(published.players.map((p) => [p.id, p]));
  const draftPlayerMap = new Map(draft.players.map((p) => [p.id, p]));

  for (const p of draft.players) {
    const orig = pubPlayerMap.get(p.id);
    if (!orig) {
      changes.push({
        id: `player:${p.id}`,
        kind: 'player-create',
        entityId: p.id,
        title: `#${p.rankNo} @${p.username}`,
        subtitle: `${p.tier} · New ranked player`,
        diffs: [
          {
            label: 'Stats',
            before: '—',
            after: `Rating ${fmtNum(p.rating)} · Spd ${fmtNum(p.speed)} · Cons ${fmtNum(p.consistency)} · Trans ${fmtNum(p.transitioning)}`,
          },
          {
            label: 'Profile',
            before: '—',
            after: `${p.country} · ${p.device} · ${fmtSources(p.speedSources)}`,
          },
        ],
        note: draftNotes[p.id],
      });
    } else if (!playersEqual(orig, p)) {
      const diffs = diffPlayerFields(orig, p);
      if (diffs.length > 0) {
        changes.push({
          id: `player:${p.id}`,
          kind: 'player-update',
          entityId: p.id,
          title: `#${p.rankNo} @${p.username}`,
          subtitle: p.tier,
          diffs,
          note: draftNotes[p.id],
        });
      }
    }
  }

  for (const orig of published.players) {
    if (!draftPlayerMap.has(orig.id)) {
      changes.push({
        id: `player:${orig.id}`,
        kind: 'player-delete',
        entityId: orig.id,
        title: `#${orig.rankNo} @${orig.username}`,
        subtitle: `${orig.tier} · Removed from leaderboard`,
        diffs: [
          {
            label: 'Entry',
            before: `Rank #${orig.rankNo} (Rating ${fmtNum(orig.rating)})`,
            after: 'Removed',
          },
        ],
        note: draftNotes[orig.id],
      });
    }
  }

  // 2. Rule section changes
  const pubRuleMap = new Map(published.rules.map((r) => [r.id, r]));
  const draftRuleMap = new Map(draft.rules.map((r) => [r.id, r]));

  for (const r of draft.rules) {
    const orig = pubRuleMap.get(r.id);
    if (!orig) {
      changes.push({
        id: `rule:${r.id}`,
        kind: 'rule-create',
        entityId: r.id,
        title: `Rule: ${r.title}`,
        subtitle: `Order #${r.sortOrder} · New section`,
        diffs: [{ label: 'Content', before: '—', after: truncateText(r.body) }],
      });
    } else if (!rulesEqual(orig, r)) {
      const diffs: FieldDiff[] = [];
      if (orig.sortOrder !== r.sortOrder) {
        diffs.push({
          label: 'Order',
          before: `#${orig.sortOrder}`,
          after: `#${r.sortOrder}`,
        });
      }
      if (orig.title !== r.title) {
        diffs.push({ label: 'Title', before: orig.title, after: r.title });
      }
      if (orig.body !== r.body) {
        diffs.push({
          label: 'Body',
          before: truncateText(orig.body),
          after: truncateText(r.body),
        });
      }
      if (diffs.length > 0) {
        changes.push({
          id: `rule:${r.id}`,
          kind: 'rule-update',
          entityId: r.id,
          title: `Rule: ${r.title}`,
          subtitle: `Order #${r.sortOrder}`,
          diffs,
        });
      }
    }
  }

  for (const orig of published.rules) {
    if (!draftRuleMap.has(orig.id)) {
      changes.push({
        id: `rule:${orig.id}`,
        kind: 'rule-delete',
        entityId: orig.id,
        title: `Rule: ${orig.title}`,
        subtitle: 'Removed rule section',
        diffs: [{ label: 'Section', before: orig.title, after: 'Removed' }],
      });
    }
  }

  // 3. Site settings changes (per-field so each setting can be reverted independently)
  const settingMeta: { key: keyof SiteSettings; label: string }[] = [
    { key: 'siteTitle', label: 'Site Title' },
    { key: 'shortTitle', label: 'Short Title' },
    { key: 'discordUrl', label: 'Discord URL' },
    { key: 'announcement', label: 'Announcement Banner' },
  ];

  for (const { key, label } of settingMeta) {
    const beforeVal = published.settings[key];
    const afterVal = draft.settings[key];
    if (beforeVal !== afterVal) {
      changes.push({
        id: `setting:${key}`,
        kind: 'settings-update',
        entityId: key,
        title: `Setting: ${label}`,
        subtitle: 'Site configuration',
        diffs: [
          {
            label,
            before: truncateText(beforeVal, 56),
            after: truncateText(afterVal, 56),
          },
        ],
      });
    }
  }

  return changes;
}

function placePlayerAtRankPreservingFields(
  list: Player[],
  target: Player,
  desiredRank: number
): Player[] {
  const without = list
    .filter((p) => p.id !== target.id)
    .sort((a, b) => a.rankNo - b.rankNo);
  const idx = Math.max(0, Math.min(desiredRank - 1, without.length));
  const next = [...without];
  next.splice(idx, 0, target);
  return next.map((p, i) => ({ ...p, rankNo: i + 1 }));
}

export function revertSinglePendingChange(
  change: PendingChange,
  published: LeaderboardSnapshot,
  draft: LeaderboardSnapshot
): LeaderboardSnapshot {
  switch (change.kind) {
    case 'player-create': {
      const nextPlayers = draft.players
        .filter((p) => p.id !== change.entityId)
        .sort((a, b) => a.rankNo - b.rankNo)
        .map((p, idx) => ({ ...p, rankNo: idx + 1 }));
      return { ...draft, players: nextPlayers };
    }

    case 'player-delete': {
      const orig = published.players.find((p) => p.id === change.entityId);
      if (!orig) return draft;
      const nextPlayers = placePlayerAtRankPreservingFields(
        draft.players,
        orig,
        orig.rankNo
      );
      return { ...draft, players: nextPlayers };
    }

    case 'player-update': {
      const orig = published.players.find((p) => p.id === change.entityId);
      if (!orig) return draft;
      const current = draft.players.find((p) => p.id === change.entityId);
      const rankChanged = current ? current.rankNo !== orig.rankNo : true;
      const nextPlayers = rankChanged
        ? placePlayerAtRankPreservingFields(draft.players, orig, orig.rankNo)
        : draft.players.map((p) => (p.id === orig.id ? orig : p));
      return { ...draft, players: nextPlayers };
    }

    case 'rule-create': {
      return {
        ...draft,
        rules: draft.rules.filter((r) => r.id !== change.entityId),
      };
    }

    case 'rule-delete': {
      const orig = published.rules.find((r) => r.id === change.entityId);
      if (!orig) return draft;
      return {
        ...draft,
        rules: [...draft.rules, orig].sort((a, b) => a.sortOrder - b.sortOrder),
      };
    }

    case 'rule-update': {
      const orig = published.rules.find((r) => r.id === change.entityId);
      if (!orig) return draft;
      return {
        ...draft,
        rules: draft.rules
          .map((r) => (r.id === orig.id ? orig : r))
          .sort((a, b) => a.sortOrder - b.sortOrder),
      };
    }

    case 'settings-update': {
      const key = change.entityId as keyof SiteSettings;
      return {
        ...draft,
        settings: {
          ...draft.settings,
          [key]: published.settings[key],
        },
      };
    }
  }
}
