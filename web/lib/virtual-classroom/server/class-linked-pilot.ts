import "server-only";
const validId = (id: string) => /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id);
const allowed = (list: string | undefined,id: string) => validId(id)&&(list??"").split(",").some(v=>v.trim().toLowerCase()===id.toLowerCase());
/** Shared-database preview must remain scoped until production understands native transport. */
export function classLinkedNativeCreationEnabled(classId: string | null): boolean {
 return !!classId&&validId(classId)&&(process.env.CLASSROOM_NATIVE_ONLY_ALL_HOSTS === "true"||(process.env.CLASSROOM_REALTIME_CLASS_LINKED_NATIVE_PILOT === "true"&&allowed(process.env.CLASSROOM_REALTIME_NATIVE_CLASS_IDS,classId)));
}
export function standaloneNativeCreationEnabled(teacherId: string): boolean {
 return validId(teacherId)&&(process.env.CLASSROOM_NATIVE_ONLY_ALL_HOSTS === "true"||(process.env.CLASSROOM_REALTIME_STANDALONE_NATIVE_PILOT === "true"&&allowed(process.env.CLASSROOM_REALTIME_NATIVE_STANDALONE_HOST_IDS, teacherId)));
}
