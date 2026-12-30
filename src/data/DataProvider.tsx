import { copy } from '@/copy';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { emptySnapshot, type BoardGame, type Night, type Player, type Snapshot } from '@/domain/types';
import { canRemoveFromPool, resolveBoardGames, sameName } from '@/domain/pool';
import { applyPlayerChange, canEditResults, reopen, runningNight } from '@/domain/nightEdit';
import { editGame, findBoardGame } from '@/domain/gameEdit';
import { repository, sync, type SyncState } from '@/storage';
import { newId } from '@/lib/id';
import { LoadingState } from '@/components/LoadingState';
import { LoadErrorState, SyncBanner } from '@/components/SyncStatus';

export interface NightInput {
  name: string;
  location: string;
  date: number;
  playerNames: string[];
}

interface DataApi {
  snapshot: Snapshot;
  startNight(input: { name: string; location: string; playerNames: string[]; poolNames: string[] }): Promise<string>;
  addToPool(nightId: string, gameName: string): Promise<void>;
  removeFromPool(nightId: string, boardGameId: string): Promise<void>;
  addGame(nightId: string, gameName: string, scores: Record<string, number>): Promise<void>;
  /** Corrects a result. A new game name points it to another board game; nothing is renamed. */
  updateGame(gameId: string, gameName: string, scores: Record<string, number>): Promise<void>;
  deleteGame(gameId: string): Promise<void>;
  finishNight(nightId: string): Promise<void>;
  /** Saves edited night details. Removed players lose their scores, added players get 0 in existing games. */
  updateNight(nightId: string, input: NightInput): Promise<void>;
  reopenNight(nightId: string): Promise<void>;
  /** Removes the night and its games. Players and board games are kept. */
  deleteNight(nightId: string): Promise<void>;
  exportJson(): Promise<string>;
}

const Ctx = createContext<DataApi | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<Snapshot>(emptySnapshot);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<SyncState | null>(() => sync?.getState() ?? null);
  const ref = useRef(snapshot);
  const commit = (s: Snapshot) => { ref.current = s; setSnapshot(s); };

  const load = () => {
    setLoadError(null);
    repository.load().then(
      (s) => { commit(s); setReady(true); },
      (e: unknown) => setLoadError(e instanceof Error ? e.message : copy.errors.loadFailed),
    );
  };
  useEffect(load, []);
  useEffect(() => sync?.subscribe(setSyncState), []);

  /** Pool edits apply to running nights only. State is updated first so quick clicks build on each other. */
  const setPool = async (nightId: string, change: (ids: string[]) => string[], created: Snapshot['boardGames'] = []) => {
    const s = ref.current;
    const n = s.nights.find((x) => x.id === nightId);
    if (!n || n.endedAt) return;
    const next = { ...n, gamePoolIds: change(n.gamePoolIds) };
    commit({ ...s, boardGames: [...s.boardGames, ...created], nights: s.nights.map((x) => (x.id === nightId ? next : x)) });
    for (const bg of created) await repository.saveBoardGame(bg);
    await repository.saveNight(next);
  };

  /** Maps names to known players (case-insensitive), creating new players for unknown names. */
  const resolvePlayers = async (names: string[]) => {
    const players = [...ref.current.players];
    const playerIds: string[] = [];
    for (const n of names) {
      let p = players.find((x) => sameName(x.name, n));
      if (!p) {
        p = { id: newId(), name: n.trim() } satisfies Player;
        players.push(p);
        await repository.savePlayer(p);
      }
      if (!playerIds.includes(p.id)) playerIds.push(p.id);
    }
    return { players, playerIds };
  };

  /** The screens send finished nights to their summary; this keeps the rule even if one of them does not. */
  const assertResultsEditable = (nightId: string) => {
    const n = ref.current.nights.find((x) => x.id === nightId);
    if (n && !canEditResults(n)) throw new Error('Results of a finished night cannot be changed; reopen the night first');
  };

  /** The board game for a typed name, created if unknown. */
  const resolveBoardGame = async (name: string, currentId?: string) => {
    const known = findBoardGame(ref.current.boardGames, name, currentId);
    if (known) return { boardGame: known, boardGames: ref.current.boardGames };
    const boardGame: BoardGame = { id: newId(), name: name.trim() };
    await repository.saveBoardGame(boardGame);
    return { boardGame, boardGames: [...ref.current.boardGames, boardGame] };
  };

  const api: DataApi = {
    snapshot,
    async startNight({ name, location, playerNames, poolNames }) {
      // The screens block this already; this keeps the rule even if one of them does not.
      if (runningNight(ref.current.nights)) throw new Error('There is still a night in progress');
      const { players, playerIds } = await resolvePlayers(playerNames);
      const s = ref.current;
      const { ids: gamePoolIds, created } = resolveBoardGames(s.boardGames, poolNames, newId);
      for (const bg of created) await repository.saveBoardGame(bg);
      const night: Night = { id: newId(), name: name.trim(), location: location.trim(), date: Date.now(), playerIds, gamePoolIds };
      await repository.saveNight(night);
      commit({ ...s, players, boardGames: [...s.boardGames, ...created], nights: [...s.nights, night] });
      return night.id;
    },
    async addGame(nightId, gameName, scores) {
      assertResultsEditable(nightId);
      const s = ref.current;
      const { ids: [boardGameId], created } = resolveBoardGames(s.boardGames, [gameName], newId);
      for (const bg of created) await repository.saveBoardGame(bg);
      const game = { id: newId(), nightId, boardGameId, playedAt: Date.now(), scores };
      await repository.saveGame(game);
      commit({ ...s, boardGames: [...s.boardGames, ...created], games: [...s.games, game] });
    },
    async updateGame(gameId, gameName, scores) {
      const old = ref.current.games.find((g) => g.id === gameId);
      if (!old) return;
      assertResultsEditable(old.nightId);
      const { boardGame, boardGames } = await resolveBoardGame(gameName, old.boardGameId);
      const game = editGame(old, boardGame.id, scores);
      await repository.saveGame(game);
      const s = ref.current;
      commit({ ...s, boardGames, games: s.games.map((g) => (g.id === gameId ? game : g)) });
    },
    async deleteGame(gameId) {
      const old = ref.current.games.find((g) => g.id === gameId);
      if (old) assertResultsEditable(old.nightId);
      await repository.deleteGame(gameId);
      const s = ref.current;
      commit({ ...s, games: s.games.filter((g) => g.id !== gameId) });
    },
    async addToPool(nightId, gameName) {
      const { ids: [boardGameId], created } = resolveBoardGames(ref.current.boardGames, [gameName], newId);
      if (!boardGameId) return;
      await setPool(nightId, (ids) => (ids.includes(boardGameId) ? ids : [...ids, boardGameId]), created);
    },
    async removeFromPool(nightId, boardGameId) {
      // The night screen hides × on played games; this keeps the rule even if a screen does not.
      const s = ref.current;
      if (!canRemoveFromPool(boardGameId, s.games.filter((g) => g.nightId === nightId), s.boardGames)) {
        throw new Error('A game that was played this night cannot be removed from the pool');
      }
      await setPool(nightId, (ids) => ids.filter((x) => x !== boardGameId));
    },
    async finishNight(nightId) {
      const s = ref.current;
      const n = s.nights.find((x) => x.id === nightId);
      if (!n) return;
      const done = { ...n, endedAt: Date.now() };
      await repository.saveNight(done);
      commit({ ...s, nights: s.nights.map((x) => (x.id === nightId ? done : x)) });
    },
    async updateNight(nightId, { name, location, date, playerNames }) {
      const n = ref.current.nights.find((x) => x.id === nightId);
      if (!n) return;
      const { players, playerIds } = await resolvePlayers(playerNames);
      const s = ref.current;
      const night: Night = { ...n, name: name.trim(), location: location.trim(), date, playerIds };
      const changed = applyPlayerChange(s.games.filter((g) => g.nightId === nightId), n.playerIds, playerIds);
      await repository.saveNight(night);
      for (const g of changed) await repository.saveGame(g);
      const byId = new Map(changed.map((g) => [g.id, g]));
      commit({
        ...s,
        players,
        nights: s.nights.map((x) => (x.id === nightId ? night : x)),
        games: s.games.map((g) => byId.get(g.id) ?? g),
      });
    },
    async reopenNight(nightId) {
      const s = ref.current;
      const n = s.nights.find((x) => x.id === nightId);
      if (!n?.endedAt) return;
      if (runningNight(s.nights, nightId)) throw new Error('There is still a night in progress');
      const open = reopen(n);
      await repository.saveNight(open);
      commit({ ...s, nights: s.nights.map((x) => (x.id === nightId ? open : x)) });
    },
    async deleteNight(nightId) {
      await repository.deleteNight(nightId);
      const s = ref.current;
      commit({ ...s, nights: s.nights.filter((x) => x.id !== nightId), games: s.games.filter((g) => g.nightId !== nightId) });
    },
    // If the server is unreachable, export what is on screen (includes unsaved changes).
    exportJson: () => repository.exportJson().catch(() => JSON.stringify(ref.current, null, 2)),
  };

  const retrySync = () => void sync?.retryNow();
  // Without the discarded change the screen should show the server's version again.
  const discard = (key: string) => {
    sync?.discardRejected(key);
    repository.load().then(commit, () => { /* offline: the next load shows it */ });
  };
  return (
    <Ctx.Provider value={api}>
      {ready ? children : loadError ? <LoadErrorState message={loadError} onRetry={load} /> : <LoadingState />}
      {syncState && <SyncBanner state={syncState} snapshot={snapshot} onRetry={retrySync} onDiscard={discard} />}
    </Ctx.Provider>
  );
}

export function useData(): DataApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useData must be used inside <DataProvider>');
  return v;
}
