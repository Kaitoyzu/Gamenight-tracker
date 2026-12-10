-- Per-night game pool: the games that could be played that night.
create table night_games (
  night_id text not null references nights on delete cascade,
  board_game_id text not null references board_games,
  position integer not null,
  primary key (night_id, board_game_id)
);
