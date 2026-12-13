import { describe, expect, it } from "vitest";
import { historyActionLabel, historyDetails } from "./history-display";
describe("history display",()=>{
  it("distinguishes accepted email from delivered email",()=>{
    expect(historyActionLabel("teacher.invitation_resent")).toBe("Setup email accepted for sending");
    expect(historyActionLabel("teacher.invitation_failed")).toBe("Setup email failed");
  });
  it("excludes arbitrary metadata and marks historical records",()=>{
    expect(historyDetails({source:"account_backfill",tier:"light",token:"secret",invitation_url:"secret"})).toEqual(["Earlier account record","light"]);
  });
});
