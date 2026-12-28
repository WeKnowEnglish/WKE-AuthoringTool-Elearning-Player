import { resourceAccess } from '@/lib/classroom-resources/access';
import { ResourceLibrary } from '@/components/classroom-resources/ResourceLibrary';

export default async function ClassroomActivitiesPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  await resourceAccess();
  const { new: kind } = await searchParams;
  // An intentional Create entry preselects a type; no record exists until the
  // teacher confirms the existing titled creation form.
  const initialKind = kind === 'document' || kind === 'presentation' ? kind : null;
  return <ResourceLibrary initialKind={initialKind} />;
}
