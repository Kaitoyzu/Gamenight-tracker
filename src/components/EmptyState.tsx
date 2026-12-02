import { SleepingDachshund } from './art/Dachshund';

export function EmptyState({ text = 'No games yet. Time to play.' }: { text?: string }) {
  return (
    <div className="py-6 text-center">
      <SleepingDachshund className="mx-auto w-[340px] max-w-full" />
      <p className="mt-2 text-2xl font-bold">{text}</p>
    </div>
  );
}
