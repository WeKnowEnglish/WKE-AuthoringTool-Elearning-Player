import releasedMedia from "../../content/released-media/digital-library-v1.json";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { exportQuizSession, sessionFromAuthoring } from "@/lib/activity-builder/games/quiz-builder-session";
import { validateStudioActivityPack } from "@/lib/studio-activities/validate";
import { freezeStudioActivityHomeworkPayload } from "@/lib/class-homework/freeze-studio-activity";
import { isAssignableStudioHomeworkFormat } from "@/lib/class-homework/assignable-studio-formats";
import { spacePackToLessonScreens } from "@/lib/teacher-space/pack-to-screens";
import { ROUTINES_LISTENING, ROUTINES_TEMPLATE, makeDailyRoutinesListeningDraft, pickDailyRoutinesTemplate, storyTranscript } from "./daily-routines-listening";

describe("Daily Routines listening companion", () => {
  it("changes the middle and last actions so the task depends on listening", () => {
    const [alex, sam] = ROUTINES_LISTENING.stories;
    expect(alex!.order).toEqual(["wake-up", "brush-my-teeth", "eat-breakfast"]);
    expect(sam!.order).toEqual(["wake-up", "eat-breakfast", "brush-my-teeth"]);
    expect(storyTranscript(alex!)).toContain("Then, I brush my teeth. Finally, I eat breakfast.");
    expect(storyTranscript(sam!)).toContain("Then, I eat breakfast. Finally, I brush my teeth.");
  });

  it("uses an explicit built-in template only, without overriding existing bank items", () => {
    expect(pickDailyRoutinesTemplate(ROUTINES_TEMPLATE, undefined)?.name).toBe(ROUTINES_LISTENING.title);
    expect(pickDailyRoutinesTemplate(ROUTINES_TEMPLATE, "private-saved-id")).toBeNull();
    expect(pickDailyRoutinesTemplate(["daily-routines-listening"], undefined)).toBeNull();
    expect(pickDailyRoutinesTemplate("unknown", undefined)).toBeNull();
  });

  it("exports, validates, freezes and loads all six existing-format homework screens", () => {
    const session = sessionFromAuthoring("listen_and_choose", makeDailyRoutinesListeningDraft());
    const draft = exportQuizSession(session);
    const validated = validateStudioActivityPack(draft.format, draft.pack, draft.authoring);
    expect(isAssignableStudioHomeworkFormat(draft.format)).toBe(true);
    const homework = freezeStudioActivityHomeworkPayload({
      activityId: "synthetic-bank-item",
      format: draft.format,
      pack: validated.pack,
      titleHint: draft.title,
    });
    expect(homework.format).toBe("listen_and_choose");
    expect(homework.screenCount).toBe(6);
    expect(homework.title).toBe(ROUTINES_LISTENING.title);
    const studentView = spacePackToLessonScreens(homework.format, homework.pack, homework.activityId);
    const screens = studentView.screens.map((row) => row.payload as {
      correct_choice_id: string;
      prompt_audio_url: string;
      auto_play: boolean;
      choices: {image_url: string; label?: string}[];
    });
    expect(screens.map((p) => p.correct_choice_id)).toEqual(ROUTINES_LISTENING.stories.flatMap(s => s.order));
    for (const [i, screen] of screens.entries()) {
      expect(screen.prompt_audio_url).toBe(ROUTINES_LISTENING.stories[Math.floor(i / 3)]?.audio);
      expect(screen.auto_play).toBe(false);
      expect(screen.choices.map((c) => ({ image: c.image_url, label: c.label }))).toEqual(ROUTINES_LISTENING.cards.map(({image,label}) => ({image,label})));
      for (const path of [screen.prompt_audio_url, ...screen.choices.map(c => c.image_url)]) {
        if (path === screen.prompt_audio_url) {
          const audio = releasedMedia.files.find(file => file.path === path);
          expect(audio?.contentType).toBe("audio/mpeg");
          expect(audio?.bytes).toBeGreaterThan(1000);
          expect(audio?.sha256).toMatch(/^[a-f0-9]{64}$/);
          continue;
        }
        expect(readFileSync(join(process.cwd(), "public", path)).length).toBeGreaterThan(1000);
      }
    }
  });
});
