import "server-only";

/** Explicitly selected classes only; evaluated at room creation. */
export function classLinkedNativeCreationEnabled(classId: string | null): boolean {
  if (!classId || process.env.CLASSROOM_REALTIME_CLASS_LINKED_NATIVE_PILOT !== "true") return false;
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(classId)) return false;
  return (process.env.CLASSROOM_REALTIME_NATIVE_CLASS_IDS ?? "")
    .split(",").some(id => id.trim().toLowerCase() === classId.toLowerCase());
}
