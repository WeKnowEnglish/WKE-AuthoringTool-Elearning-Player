import { defineConfig } from "vitest/config";
import base from "./vitest.config";
// Separate measurement scope; release discovery and configuration stay unchanged.
export default defineConfig({
  ...base,
  test: {
    ...base.test,
    include: [
      "lib/homework-local/completion-recovery.ui.test.ts",
      "lib/homework-collections/scoring-boundaries.test.ts",
      "lib/actions/critical-attempt.integration.test.ts",
      "lib/virtual-classroom/critical-reconnect.ui.test.ts",
      "lib/homework-local/confirmed-receipt-replay.regression.test.ts",
    ],
    maxWorkers: 2,
    minWorkers: 1,
    coverage: {
      provider: "v8",
      reportOnFailure: true,
      include: [
        "components/primary/HomeworkClozeOpenPlayer.tsx",
        "lib/homework-local/use-homework-answer-draft.tsx",
        "lib/homework-collections/scoring.ts",
        "lib/actions/homework-collection-attempt.ts",
        "components/virtual-classroom/useClassroomRealtimeShadowPresence.ts",
        "lib/classroom-realtime/events.ts",
      ],
      reporter: ["json-summary"],
      reportsDirectory: "../.local-checks/pass-b/coverage",
    },
  },
});
