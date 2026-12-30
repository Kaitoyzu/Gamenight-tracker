import { copy } from '@/copy';
import { PencilLink } from './PencilLink';

/** Pencil that opens the edit screen of a night. Deleting a night also happens there. */
export function EditNightLink({ nightId, nightName, className }: { nightId: string; nightName: string; className?: string }) {
  return <PencilLink to={`/night/${nightId}/edit`} label={copy.common.editNight(nightName || copy.common.unnamedNight)} className={className} />;
}
