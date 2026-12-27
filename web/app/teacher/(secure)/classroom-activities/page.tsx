import { resourceAccess } from '@/lib/classroom-resources/access';
import { ResourceLibrary } from '@/components/classroom-resources/ResourceLibrary';

export default async function ClassroomActivitiesPage() {
  await resourceAccess();
  return <ResourceLibrary />;
}
