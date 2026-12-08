-- Initial schema. Mirrors src/domain/types.ts.
-- `seq` preserves the order in which rows were first created (localStorage kept list order).
-- IDs are text (client-generated; older browsers produced non-UUID ids, see docs/adr/0001).
create table players (
  id text primary key,
  seq bigint generated always as identity, -- keeps insertion order stable
  name text not null,
  avatar_url text
);

create table board_games (
  id text primary key,
  seq bigint generated always as identity, -- keeps insertion order stable
  name text not null
);
create index board_games_name_idx on board_games (lower(name));

create table nights (
  id text primary key,
  seq bigint generated always as identity, -- keeps insertion order stable
  name text not null default '',
  location text not null default '',
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create table night_players (
  night_id text not null references nights on delete cascade,
  player_id text not null references players,
  position integer not null,
  primary key (night_id, player_id)
);

create table games_played (
  id text primary key,
  seq bigint generated always as identity, -- keeps insertion order stable
  night_id text not null references nights on delete cascade,
  board_game_id text not null references board_games,
  played_at timestamptz not null default now()
);
create index games_played_night_idx on games_played (night_id);

create table game_scores (
  game_id text not null references games_played on delete cascade,
  player_id text not null references players,
  points integer not null default 0,
  primary key (game_id, player_id)
);
-- Later scoring models (placement, co-op, teams) likely add columns to games_played / game_scores.
