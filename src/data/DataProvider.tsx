import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { emptySnapshot, type BoardGame, type Night, type Player, type Snapshot } from '@/domain/types';
import { repository } from '@/storage';
import { applyPlayerChange, reopen } from '@/domain/nightEdit';
import { newId } from '@/lib/id';
import { LoadingState } from '@/components/LoadingState';

export interface NightInput {
  name: string;
  location: string;
  date: number;
  playerNames: string[];
}

interface DataApi {
  snapshot: Snapshot;
  startNight(input: { name: string; location: string; playerNames: string[] }): Promise<string>;
  addGame(nightId: string, gameName: string, scores: Record<string, number>): Promise<void>;
  finishNight(nightId: string): Promise<void>;
  /** Saves edited night details. Removed players lose their scores, added players get 0 in existing games. */
  updateNight(nightId: string, input: NightInput): Promise<void>;
  reopenNight(nightId: string): Promise<void>;
  /** Removes the night and its games. Players and board games are kept. */
  deleteNight(nightId: string): Promise<void>;
  exportJson(): Promise<string>;
}

const Ctx = createContext<DataApi | null>(null);
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function DataProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<Snapshot>(emptySnapshot);
  const [ready, setReady] = useState(false);
  const ref = useRef(snapshot);
  const commit = (s: Snapshot) => { ref.current = s; setSnapshot(s); };

  useEffect(() => {
    repository.load().then((s) => { commit(s); setReady(true); });
  }, []);

  /** Maps names to known players (case-insensitive), creating new players for unknown names. */
  const resolvePlayers = async (names: string[]) => {
    const players = [...ref.current.players];
    const playerIds: string[] = [];
    for (const n of names) {
      let p = players.find((x) => same(x.name, n));
      if (!p) {
        p = { id: newId(), name: n.trim() } satisfies Player;
        players.push(p);
        await repository.savePlayer(p);
      }
      if (!playerIds.includes(p.id)) playerIds.push(p.id);
    }
    return { players, playerIds };
  };

  const api: DataApi = {
    snapshot,
    async startNight({ name, location, playerNames }) {
      const { players, playerIds } = await resolvePlayers(playerNames);
      const s = ref.current;
      const night: Night = { id: newId(), name: name.trim(), location: location.trim(), date: Date.now(), playerIds };
      await repository.saveNight(night);
      commit({ ...s, players, nights: [...s.nights, night] });
      return night.id;
    },
    async addGame(nightId, gameName, scores) {
      const s = ref.current;
      let bg = s.boardGames.find((b) => same(b.name, gameName));
      const boardGames = [...s.boardGames];
      if (!bg) {
        bg = { id: newId(), name: gameName.trim() } satisfies BoardGame;
        boardGames.push(bg);
        await repository.saveBoardGame(bg);
      }
      const game = { id: newId(), nightId, boardGameId: bg.id, playedAt: Date.now(), scores };
      await repository.saveGame(game);
      commit({ ...s, boardGames, games: [...s.games, game] });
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
      const open = reopen(n);
      await repository.saveNight(open);
      commit({ ...s, nights: s.nights.map((x) => (x.id === nightId ? open : x)) });
    },
    async deleteNight(nightId) {
      await repository.deleteNight(nightId);
      const s = ref.current;
      commit({ ...s, nights: s.nights.filter((x) => x.id !== nightId), games: s.games.filter((g) => g.nightId !== nightId) });
    },
    exportJson: () => repository.exportJson(),
  };

  return <Ctx.Provider value={api}>{ready ? children : <LoadingState />}</Ctx.Provider>;
}

export function useData(): DataApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useData must be used inside <DataProvider>');
  return v;
}
