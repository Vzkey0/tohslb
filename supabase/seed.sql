-- ============================================================================
-- Tower of Hell Skill Leaderboard (ToHSLB) — Initial Production Seed Data
-- Run this ONCE in Supabase SQL Editor right after running supabase/schema.sql.
-- ============================================================================

-- 1. Authorized Moderators (only active emails in this table can log in & edit)
insert into public.moderators (display_name, email, role, active)
values
  ('Vzkey', 'vzkeyyy@gmail.com', 'owner', true)
  -- Add the remaining 4 moderators below (or via the Owner Mod Panel):
  -- ,('Mod 2', 'mod2@gmail.com', 'moderator', true)
  -- ,('Mod 3', 'mod3@gmail.com', 'moderator', true)
  -- ,('Mod 4', 'mod4@gmail.com', 'moderator', true)
  -- ,('Mod 5', 'mod5@gmail.com', 'moderator', true)
on conflict (email) do update set
  display_name = excluded.display_name,
  role = excluded.role,
  active = excluded.active;

-- 2. Site Settings
insert into public.site_settings (id, site_title, short_title, discord_url, announcement)
values (
  1,
  'Tower of Hell Skill Leaderboard',
  'ToHSLB',
  'https://discord.gg/XNh5ZbWSNE',
  ''
)
on conflict (id) do update set
  site_title = excluded.site_title,
  short_title = excluded.short_title,
  discord_url = excluded.discord_url,
  announcement = excluded.announcement;

-- 3. Rules Sections (reset and seed cleanly)
truncate table public.rule_sections;

insert into public.rule_sections (sort_order, title, body)
values
  (
    1,
    'Eligibility & Verification',
    'Players must submit legitimate Tower of Hell gameplay footage or verified runs through the ToHSLB Discord server. Any form of exploiting, macros, or unauthorized physics modification results in immediate disqualification.'
  ),
  (
    2,
    'Tier Structure (Celestial, Mythical, Champion)',
    'Rankings are currently organized into three tiers: Celestial (top elite), Mythical (high-level specialists and all-rounders), and Champion (verified competitive leaderboard players). Tier boundaries are reviewed periodically by the moderation team.'
  ),
  (
    3,
    'Stat Categories & Rating Formula',
    'Each player is evaluated across three core dimensions: Speed (/10), Consistency (/10), and Transitioning (/10). Overall Rating (/10) is calculated automatically from all three stats using the official sigmoid formula.'
  ),
  (
    4,
    'Appeals & Stat Updates',
    'If your username, country, device, or skill profile has changed, open a ticket in the ToHSLB Discord so an active moderator can update your entry. All edits are recorded in the public Changelog.'
  );

-- 4. Players (25 ranked players — Speed /10, Consistency /10, Transitioning /10, Rating /10)
truncate table public.players;

insert into public.players (
  rank_no, username, tier, speed_sources, device, country, country_code,
  peak_no, rating, speed, consistency, transitioning, updated_by
)
values
  (1,  'KingPiplupi',        'Celestial', array['Bounces', 'Corner Cutting', 'Momentum'],           'PC',   'USA',         'us',     1,    9.79, 9.70, 8.30, 7.80, 'Vzkey'),
  (2,  'c2duy',              'Celestial', array['Routes', 'Bounces', 'Corner Cutting'],             'PC',   'Vietnam',     'vn',     2,    9.75, 9.67, 7.80, 8.00, 'Vzkey'),
  (3,  'scatpac392',         'Celestial', array['Routes', 'Bounces', 'Corner Cutting', 'Momentum'], 'PC',   'Scotland',    'gb-sct', 3,    9.76, 9.72, 7.60, 8.20, 'Vzkey'),
  (4,  'Th4nderStrike',      'Mythical',  array['Routes', 'Corner Cutting', 'Transitions'],         'PC',   'Cambodia',    'kh',     1,    9.75, 9.70, 7.50, 8.60, 'Vzkey'),
  (5,  'Chesnq',             'Mythical',  array['Routes', 'Transitions', 'Corner Cutting'],         'PC',   'Sweden',      'se',     3,    9.75, 9.67, 7.66, 8.60, 'Vzkey'),
  (6,  '1tzFuze',            'Mythical',  array['Corner Cutting'],                                  'PC',   'Lithuania',   'lt',     1,    9.72, 9.65, 7.60, 7.80, 'Vzkey'),
  (7,  'WlwLoverYuri',       'Mythical',  array['Corner Cutting'],                                  'PC',   'Vietnam',     'vn',     1,    9.71, 9.63, 7.60, 7.90, 'Vzkey'),
  (8,  'IIllIIIlllIIl',      'Mythical',  array['Routes', 'Bounces'],                               'PC',   'Germany',     'de',     8,    9.71, 9.65, 7.50, 8.00, 'Vzkey'),
  (9,  'ChampionLegend500',  'Mythical',  array['Bounces'],                                         'PC',   'Philippines', 'ph',     3,    9.71, 9.67, 7.40, 8.00, 'Vzkey'),
  (10, 'avangelics',         'Mythical',  array['Bounces', 'Corner Cutting'],                       'PC',   'USA',         'us',     1,    9.70, 9.70, 7.30, 7.90, 'Vzkey'),
  (11, 'Cookeizu',           'Mythical',  array['Corner Cutting'],                                  'PC',   'India',       'in',     7,    9.65, 9.63, 7.30, 7.40, 'Vzkey'),
  (12, 'poikljuhyqtyq',      'Champion',  array['Corner Cutting', 'Bounces'],                       'PC',   'Russia',      'ru',     null, 9.69, 9.63, 7.40, 8.00, 'Vzkey'),
  (13, 'Issketou',           'Champion',  array['Corner Cutting', 'Routes'],                        'PC',   'Finland',     'fi',     10,   9.68, 9.63, 7.50, 7.40, 'Vzkey'),
  (14, '0vxxr',              'Champion',  array['Corner Cutting'],                                  'PC',   'UAE',         'ae',     13,   9.64, 9.60, 7.40, 7.20, 'Vzkey'),
  (15, 'TV_toNew',           'Champion',  array['Corner Cutting'],                                  'PC',   'Russia',      'ru',     null, 9.65, 9.63, 7.20, 7.70, 'Vzkey'),
  (16, 'Vzkey',              'Champion',  array['Corner Cutting'],                                  'PC',   'Venezuela',   've',     4,    9.59, 9.58, 7.10, 7.30, 'Vzkey'),
  (17, 'vish4k',             'Champion',  array['Corner Cutting', 'Routes'],                        'PC',   'India',       'in',     4,    9.65, 9.58, 7.40, 7.70, 'Vzkey'),
  (18, 'MeProAtEverything5', 'Champion',  array['Corner Cutting'],                                  'iPad', 'Lebanon',     'lb',     1,    9.67, 9.60, 7.40, 7.80, 'Vzkey'),
  (19, 'pkstight',           'Champion',  array['Corner Cutting'],                                  'PC',   'Lebanon',     'lb',     2,    9.61, 9.55, 7.50, 7.00, 'Vzkey'),
  (20, 'Pipetas23',          'Champion',  array['Routes'],                                          'PC',   'Chile',       'cl',     null, 9.51, 9.55, 6.90, 7.10, 'Vzkey'),
  (21, 'dr7ccco',            'Champion',  array['Routes'],                                          'PC',   'Turkey',      'tr',     null, 9.57, 9.60, 7.00, 7.30, 'Vzkey'),
  (22, 'kjugaioio2',         'Champion',  array['Routes', 'Corner Cutting'],                        'PC',   'Brazil',      'br',     null, 9.57, 9.53, 7.20, 7.20, 'Vzkey'),
  (23, 'Josep574',           'Champion',  array['Corner Cutting', 'Routes'],                        'PC',   'Spain',       'es',     null, 9.49, 9.50, 6.80, 7.50, 'Vzkey'),
  (24, 'BoscoMM',            'Champion',  array['Corner Cutting'],                                  'PC',   'Hong Kong',   'hk',     null, 9.52, 9.53, 6.90, 7.30, 'Vzkey'),
  (25, 'beat4chater',        'Champion',  array['Corner Cutting'],                                  'PC',   'India',       'in',     null, 9.48, 9.48, 7.00, 6.90, 'Vzkey');

-- 5. Initial Audit Log Entry
insert into public.audit_logs (action, target_name, summary, moderator_name)
values (
  'settings',
  'ToHSLB Launch',
  'Initial 25 ranked players imported with /10 stats and live Rating formula enabled.',
  'Vzkey'
);
