/** A feature toggle does not remove migrated columns or retained family data.
 * Fall back only when the DB itself confirms the filter column is absent.
 * A PostgREST schema-cache error alone is not proof: it might be stale after migration.
 */
export async function excludeTemporaryResources<T extends {error: {code?: string; message?: string} | null}>(
  filtered: () => PromiseLike<T>, absentColumn: () => PromiseLike<T>,
): Promise<T> {
  const result = await filtered();
  if (result.error?.code === '42703' && /(?:^|[.\s"'])trial_session_id(?:[\s"']|$)/i.test(result.error.message ?? '')) {
    return await absentColumn();
  }
  return result;
}

export function resourceVisibleInTrial(resource: {trial_session_id?: string | null; trial_generation?: number | null; trial_environment?:string|null},
    sessionId: string, generation: number, host: boolean, environment:string): boolean {
  return resource.trial_session_id === sessionId && resource.trial_generation === generation && resource.trial_environment===environment ||
    host && resource.trial_session_id === null && resource.trial_generation === null && resource.trial_environment===null;
}
