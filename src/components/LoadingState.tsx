import { copy } from '@/copy';
import { DachshundHead } from './art/Dachshund';

/** Sniffing dachshund. */
export function LoadingState() {
  return (
    <div className="grid place-items-center py-32 text-2xl font-bold">
      <DachshundHead className="sniff mb-4 h-20" />
      {copy.common.loading}
    </div>
  );
}
