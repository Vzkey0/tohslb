export type Tier =
  | 'Celestial'
  | 'Mythical'
  | 'Champion'
  | 'Diamond'
  | 'Gold'
  | 'Silver'
  | 'Bronze';

export const TIERS: Tier[] = [
  'Celestial',
  'Mythical',
  'Champion',
  'Diamond',
  'Gold',
  'Silver',
  'Bronze',
];

export const SPEED_SOURCE_PRESETS = [
  'Bounces',
  'Corner Cutting',
  'Momentum',
  'Routes',
  'Transitions',
] as const;

export const DEVICE_PRESETS = ['PC', 'iPad', 'Mobile', 'Console'] as const;

export interface Player {
  id: string;
  rankNo: number;
  username: string; // Stored without leading '@'
  tier: Tier;
  speedSources: string[];
  device: string;
  country: string;
  countryCode: string; // ISO alpha-2 lowercase or subdivision like 'gb-sct'
  peakNo: number | null;
  rating: number | null; // Auto-computed out of 10
  speed: number | null; // Out of 10
  consistency: number | null; // Out of 10
  transitioning: number | null; // Out of 10
  notes?: string;
  updatedAt: string;
  updatedBy: string;
}

export interface RuleSection {
  id: string;
  sortOrder: number;
  title: string;
  body: string;
}

export interface SiteSettings {
  siteTitle: string;
  shortTitle: string;
  discordUrl: string;
  announcement: string;
}

export type ModeratorRole = 'owner' | 'moderator';

export interface Moderator {
  id: string;
  displayName: string;
  email: string;
  discordUsername: string;
  role: ModeratorRole;
  active: boolean;
  createdAt: string;
}

export type AuditAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'reorder'
  | 'settings'
  | 'rules'
  | 'moderator';

export interface AuditLogEntry {
  id: string;
  action: AuditAction;
  targetName: string;
  summary: string;
  moderatorName: string;
  createdAt: string;
}

export type ActiveTab = 'leaderboard' | 'tiers' | 'rules' | 'changelog' | 'mod';

export type SortColumn =
  | 'rankNo'
  | 'username'
  | 'tier'
  | 'device'
  | 'peakNo'
  | 'rating'
  | 'speed'
  | 'consistency'
  | 'transitioning';

export type SortDirection = 'ascending' | 'descending';

export type PendingChangeKind =
  | 'player-create'
  | 'player-update'
  | 'player-delete'
  | 'rule-create'
  | 'rule-update'
  | 'rule-delete'
  | 'settings-update';

export interface FieldDiff {
  label: string;
  before: string;
  after: string;
}

export interface PendingChange {
  id: string;
  kind: PendingChangeKind;
  entityId: string;
  title: string;
  subtitle: string;
  diffs: FieldDiff[];
  note?: string;
}
