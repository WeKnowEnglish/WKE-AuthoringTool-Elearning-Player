// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
vi.mock("next/link", () => ({ default: ({ children, ...props }: Record<string, unknown>) => createElement("a", props, children as never) }));
vi.mock("@/lib/audio/tts", () => ({ speakText: vi.fn(), speakTextAndWait: vi.fn(), stopSpeaking: vi.fn() }));
vi.mock("@/lib/audio/sfx", () => ({ playSfx: vi.fn() }));
const feedback = vi.hoisted(() => vi.fn());
vi.mock("@/lib/actions/teacher-beta-feedback", () => ({ submitTeacherBetaFeedback: feedback }));
import { BetaSampleClass } from "@/components/teacher/beta/BetaSampleClass";
import { BetaQuickQuizEditor } from "@/components/teacher/beta/BetaQuickQuizEditor";
import { BetaFeedbackForm } from "@/components/teacher/beta/BetaFeedbackForm";

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div"); document.body.append(container);
  root = createRoot(container);
  vi.clearAllMocks();
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.unstubAllGlobals(); });
function button(text: string) {
  const found = Array.from(container.querySelectorAll("button")).find((item) => item.textContent?.trim() === text || item.getAttribute("aria-label") === text);
  if (!found) throw new Error("Button not found: " + text);
  return found;
}
async function click(text: string) { await act(async () => button(text).click()); }
async function type(element: HTMLTextAreaElement, value: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(element, value);
    element.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
describe("teacher beta interactive workflows", () => {
  it("rehearses assigning and reviewing fictional results without persistence", async () => {
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    await act(async () => root.render(createElement(BetaSampleClass)));
    expect(button("Show fictional responses").disabled).toBe(true);
    await click("Assign sample activity"); await click("Show fictional responses");
    expect(container.textContent).toContain("3 of 5 words");
    expect(container.textContent).toContain("No response yet");
    await click("Reset the rehearsal");
    expect(container.textContent).not.toContain("3 of 5 words");
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("previews an example through the actual lesson interaction, then saves and updates one bank activity", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, id: "saved-quiz", bankPath: "/teacher/classes?bank=1&activity=saved-quiz", playPath: "/pilots/games-mc-quiz?activity=saved-quiz" }),
    });
    vi.stubGlobal("fetch", fetchMock);
    await act(async () => root.render(createElement(BetaQuickQuizEditor)));
    await click("Start with the food-word example"); await click("Preview as a student");
    expect(container.textContent).toContain("question 1 of 5");
    await click("banana");
    // The answer shows explicit feedback and a labelled advance button (not a tiny icon).
    expect(container.querySelector('[data-testid="mc-quiz-feedback"]')?.textContent).toContain("Correct!");
    expect(container.querySelector('[data-answer-state="correct"]')?.textContent).toContain("banana");
    await click("Next question →");
    expect(container.textContent).toContain("question 2 of 5");
    expect(fetchMock).not.toHaveBeenCalled();
    await click("Save to my activities");
    expect(container.textContent).toContain("Saved to your private activities.");
    expect(Array.from(container.querySelectorAll("a")).map((link) => link.getAttribute("href"))).toContain("/teacher/classes?bank=1&activity=saved-quiz");
    await click("Save changes");
    const first = JSON.parse(fetchMock.mock.calls[0][1].body), second = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(first.format).toBe("multiple_choice"); expect(first.pack.screens).toHaveLength(5);
    expect(second.id).toBe("saved-quiz");
  });
  it("shows a durable feedback receipt and links to the support conversation", async () => {
    feedback.mockResolvedValue({ ok: true, reference: "receipt-id", conversationId: "support-thread" });
    await act(async () => root.render(createElement(BetaFeedbackForm)));
    await type(container.querySelector("textarea")!, "Please make the lesson preview easier to find.");
    await act(async () => container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(feedback).toHaveBeenCalledWith(expect.objectContaining({ message: "Please make the lesson preview easier to find.", category: "problem" }));
    expect(container.textContent).toContain("Saved to the WKE support inbox");
    expect(container.querySelector('a[href="/teacher/messages?conversation=support-thread"]')).not.toBeNull();
  });
});
