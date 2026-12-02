import { DachshundHead } from './art/Dachshund';

/** Sniffing dachshund. */
export function LoadingState() {
  return (
    <div className="grid place-items-center py-32 text-2xl font-bold">
      <DachshundHead className="sniff h-24 w-28" />
      Sniffing around…
    </div>
  );
}
