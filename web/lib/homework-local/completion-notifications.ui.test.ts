// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
const io = vi.hoisted(() => ({ profile: vi.fn(), levelUp: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => { throw Error("No network is permitted in this test"); } }));
vi.mock("@/lib/progress/rewards", () => ({ replaceRewardsFromPrimaryProfile: io.profile, getRewards: vi.fn() }));
vi.mock("@/lib/progress/level-up-events", () => ({ dispatchLevelUp: io.levelUp }));
import { acceptPrimaryRewardReceipt, PRIMARY_REWARD_RECEIPT_EVENT } from "@/lib/primary-player/client";
afterEach(() => vi.clearAllMocks());
it("updates progress on a duplicate server receipt without replaying notifications or level-up", () => {
  const seen: unknown[] = [], handler = (event: Event) => seen.push((event as CustomEvent).detail);
  window.addEventListener(PRIMARY_REWARD_RECEIPT_EVENT, handler);
  try {
    const receipt = { eventId: "synthetic-a", rewardKind: "homework_completion", duplicate: false, levelsGained: [2], levelAfter: 2, profile: { studentId: "synthetic-learner", totalXp: 60, goldBalance: 5, level: 2 } };
    acceptPrimaryRewardReceipt(receipt); acceptPrimaryRewardReceipt({ ...receipt, duplicate: true });
    expect(seen).toHaveLength(1); expect(io.levelUp).toHaveBeenCalledTimes(1); expect(io.profile).toHaveBeenCalledTimes(2);
    acceptPrimaryRewardReceipt({ ...receipt, eventId: "synthetic-b", levelsGained: [] });
    expect(seen).toHaveLength(2);
  } finally { window.removeEventListener(PRIMARY_REWARD_RECEIPT_EVENT, handler); }
});
