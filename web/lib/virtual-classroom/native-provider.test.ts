import { afterEach, expect, it, vi } from "vitest";
import { classroomSessionUsesNativeRealtime } from "./native-provider";
import { classLinkedNativeCreationEnabled } from "./server/class-linked-pilot";

const classId = "10000000-0000-4000-8000-000000000010";
afterEach(() => vi.unstubAllEnvs());

it("only selects an exact explicitly allowed class on creation, never a wildcard", () => {
  vi.stubEnv("CLASSROOM_REALTIME_CLASS_LINKED_NATIVE_PILOT", "false");
  vi.stubEnv("CLASSROOM_REALTIME_NATIVE_CLASS_IDS", classId);
  expect(classLinkedNativeCreationEnabled(classId)).toBe(false);
  vi.stubEnv("CLASSROOM_REALTIME_CLASS_LINKED_NATIVE_PILOT", "true");
  expect(classLinkedNativeCreationEnabled(classId)).toBe(true);
  expect(classLinkedNativeCreationEnabled(null)).toBe(false);
  expect(classLinkedNativeCreationEnabled("10000000-0000-4000-8000-000000000011")).toBe(false);
  vi.stubEnv("CLASSROOM_REALTIME_NATIVE_CLASS_IDS", "*");
  expect(classLinkedNativeCreationEnabled(classId)).toBe(false);
});

it("the marker, not global or allowlist changes, chooses the transport for an existing room", () => {
  vi.stubEnv("CLASSROOM_REALTIME_CLASS_LINKED_NATIVE_PILOT", "true");
  vi.stubEnv("CLASSROOM_REALTIME_NATIVE_CLASS_IDS", classId);
  expect(classroomSessionUsesNativeRealtime({classId})).toBe(false);
  expect(classroomSessionUsesNativeRealtime({classId, classLinkedNativeRealtime:false})).toBe(false);
  vi.stubEnv("CLASSROOM_REALTIME_CLASS_LINKED_NATIVE_PILOT", "false");
  expect(classroomSessionUsesNativeRealtime({classId, classLinkedNativeRealtime:true})).toBe(true);
  expect(classroomSessionUsesNativeRealtime({classId:null, standaloneNativeRealtime:true})).toBe(true);
  expect(classroomSessionUsesNativeRealtime({classId:null, classLinkedNativeRealtime:true})).toBe(false);
});
