import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { emptySnapshot, type Night, type Player, type Snapshot } from '@/domain/types';
import { resolveBoardGames, sameName } from '@/domain/pool';
import { repository, sync, type SyncState } from '@/storage';
import { newId } from '@/lib/id';
import { LoadingState } from '@/components/LoadingState';
import { LoadErrorState, SyncBanner } from '@/components/SyncStatus';

interface DataApi {
  snapshot: Snapshot;
  startNight(input: { name: string; location: string; playerNames: string[]; poolNames: string[] }): Promise<string>;
  addToPool(nightId: string, gameName: string): Promise<void>;
  removeFromPool(nightId: string, boardGameId: string): Promise<void>;
  addGame(nightId: string, gameName: string, scores: Record<string, number>): Promise<void>;
  finishNight(nightId: string): Promise<void>;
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
      (e: unknown) => setLoadError(e instanceof Error ? e.message : 'Loading failed'),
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

  const api: DataApi = {
    snapshot,
    async startNight({ name, location, playerNames, poolNames }) {
      const s = ref.current;
      const players = [...s.players];
      const playerIds: string[] = [];
      for (const n of playerNames) {
        let p = players.find((x) => sameName(x.name, n));
        if (!p) {
          p = { id: newId(), name: n.trim() } satisfies Player;
          players.push(p);
          await repository.savePlayer(p);
        }
        playerIds.push(p.id);
      }
      const { ids: gamePoolIds, created } = resolveBoardGames(s.boardGames, poolNames, newId);
      for (const bg of created) await repository.saveBoardGame(bg);
      const night: Night = { id: newId(), name: name.trim(), location: location.trim(), date: Date.now(), playerIds, gamePoolIds };
      await repository.saveNight(night);
      commit({ ...s, players, boardGames: [...s.boardGames, ...created], nights: [...s.nights, night] });
      return night.id;
    },
    async addGame(nightId, gameName, scores) {
      const s = ref.current;
      const { ids: [boardGameId], created } = resolveBoardGames(s.boardGames, [gameName], newId);
      for (const bg of created) await repository.saveBoardGame(bg);
      const game = { id: newId(), nightId, boardGameId, playedAt: Date.now(), scores };
      await repository.saveGame(game);
      commit({ ...s, boardGames: [...s.boardGames, ...created], games: [...s.games, game] });
    },
    async addToPool(nightId, gameName) {
      const { ids: [boardGameId], created } = resolveBoardGames(ref.current.boardGames, [gameName], newId);
      if (!boardGameId) return;
      await setPool(nightId, (ids) => (ids.includes(boardGameId) ? ids : [...ids, boardGameId]), created);
    },
    removeFromPool: (nightId, boardGameId) => setPool(nightId, (ids) => ids.filter((x) => x !== boardGameId)),
    async finishNight(nightId) {
      const s = ref.current;
      const n = s.nights.find((x) => x.id === nightId);
      if (!n) return;
      const done = { ...n, endedAt: Date.now() };
      await repository.saveNight(done);
      commit({ ...s, nights: s.nights.map((x) => (x.id === nightId ? done : x)) });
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
