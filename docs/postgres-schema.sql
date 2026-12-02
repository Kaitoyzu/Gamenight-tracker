-- Sketch of the future Postgres schema. Mirrors src/domain/types.ts 1:1.
create table players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  avatar_url text
);
create table board_games (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);
create table nights (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  location text not null default '',
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
create table night_players (
  night_id uuid references nights on delete cascade,
  player_id uuid references players,
  primary key (night_id, player_id)
);
create table games_played (
  id uuid primary key default gen_random_uuid(),
  night_id uuid not null references nights on delete cascade,
  board_game_id uuid not null references board_games,
  played_at timestamptz not null default now()
);
create table game_scores (
  game_id uuid references games_played on delete cascade,
  player_id uuid references players,
  points integer not null default 0,
  primary key (game_id, player_id)
);
-- Later scoring models (placement, co-op, teams) likely add columns to games_played / game_scores.
