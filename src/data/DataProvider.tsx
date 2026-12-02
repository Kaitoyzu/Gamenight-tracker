import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { emptySnapshot, type BoardGame, type Night, type Player, type Snapshot } from '@/domain/types';
import { repository } from '@/storage';
import { newId } from '@/lib/id';
import { LoadingState } from '@/components/LoadingState';

interface DataApi {
  snapshot: Snapshot;
  startNight(input: { name: string; location: string; playerNames: string[] }): Promise<string>;
  addGame(nightId: string, gameName: string, scores: Record<string, number>): Promise<void>;
  finishNight(nightId: string): Promise<void>;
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

  const api: DataApi = {
    snapshot,
    async startNight({ name, location, playerNames }) {
      const s = ref.current;
      const players = [...s.players];
      const playerIds: string[] = [];
      for (const n of playerNames) {
        let p = players.find((x) => same(x.name, n));
        if (!p) {
          p = { id: newId(), name: n.trim() } satisfies Player;
          players.push(p);
          await repository.savePlayer(p);
        }
        playerIds.push(p.id);
      }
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
    exportJson: () => repository.exportJson(),
  };

  return <Ctx.Provider value={api}>{ready ? children : <LoadingState />}</Ctx.Provider>;
}

export function useData(): DataApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useData must be used inside <DataProvider>');
  return v;
}
