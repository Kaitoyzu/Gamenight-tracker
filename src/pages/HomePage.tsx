import { copy } from '@/copy';
import { useData } from '@/data/DataProvider';
import { DachshundBar } from '@/components/art/Dachshund';
import { ButtonLink } from '@/components/ButtonLink';
import { EmptyState } from '@/components/EmptyState';
import { StartNightLink } from '@/components/StartNightLink';
import { HistoryTable } from '@/components/HistoryTable';
import { downloadText } from '@/lib/download';
import { nightHistory } from '@/domain/history';

export default function HomePage() {
  const { snapshot, exportJson } = useData();
  const history = nightHistory(snapshot);
  const active = history.find((e) => !e.night.endedAt)?.night;

  return (
    <>
      {/* Fills the window exactly: the title of the history shows at its lower edge that there is more, the list
          itself starts right below, so no cut-off rows are visible. Sizes scale with the window (--u). */}
      <div className="-mt-10 flex min-h-screen flex-col items-center pt-8 pb-12 text-center">
        <div className="flex flex-1 flex-col items-center justify-center pb-8">
          <div className="mb-[calc(14*var(--u))] w-[calc(260*var(--u))] [--dog-h:calc(89*var(--u))]"><DachshundBar pct={100} /></div>
          <h1 className="text-[length:calc(104*var(--u))] leading-none tracking-[-0.035em]">{copy.app.name}</h1>
          <p className="mt-[calc(20*var(--u))] text-[length:calc(28*var(--u))] leading-[1.35]">{copy.home.subtitle}</p>
          <div className="mt-[calc(56*var(--u))] flex flex-col items-center gap-[calc(22*var(--u))]">
            <StartNightLink blocked={!!active} />
            {active && <ButtonLink to={`/night/${active.id}`} className="btn btn-alt">{copy.home.resume}</ButtonLink>}
          </div>
        </div>
        <h2 id="past-nights" className="text-2xl font-bold">{copy.home.historyTitle}</h2>
      </div>
      <section aria-labelledby="past-nights" className="mx-auto max-w-[1000px] pt-1">
        {history.length === 0 ? <EmptyState text={copy.home.historyEmpty} /> : <HistoryTable entries={history} />}
        {history.length > 0 && (
          <div className="mt-7 text-center">
            <button className="cursor-pointer text-base underline" onClick={async () => downloadText('boards-and-burrows.json', await exportJson())}>
              {copy.home.export}
            </button>
          </div>
        )}
      </section>
    </>
  );
}
