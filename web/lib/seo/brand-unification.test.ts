import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BrandLockup, BrandMark } from "@/components/landing/BrandMark";

describe("canonical WKE brand", () => {
  it("retains identical badge geometry and lettering in inverse mode", () => {
    for (const tone of ["default", "inverse"] as const) {
      const mark = renderToStaticMarkup(createElement(BrandMark, { tone }));
      expect(mark).toContain('data-wke-brand="canonical"');
      expect(mark).toContain('viewBox="0 0 64 44"');
      expect(mark).toContain('rx="11"');
      expect(mark).toContain(">WKE</text>");
      expect(mark).toContain('aria-hidden="true"');
      expect(mark).toContain(tone === "inverse" ? 'rx="11" fill="#ffffff"' : 'rx="11" fill="#226784"');
    }
  });
  it("exposes the identity once for full and compact lockups", () => {
    const full = renderToStaticMarkup(createElement(BrandLockup));
    const compact = renderToStaticMarkup(createElement(BrandLockup,{ compact:true }));
    expect(full.match(/WeKnow English/g)).toHaveLength(1);
    expect(compact.match(/WeKnow English/g)).toHaveLength(1);
    expect(compact).toContain('role="img"');
    expect(full).toContain('aria-hidden="true"');
  });
  it("keeps the icon artwork and all live chrome consumers on the same identity", () => {
    const icon = readFileSync("app/icon.svg","utf8");
    expect(icon).toContain('fill="#226784"');
    expect(icon).toContain(">WKE</text>");
    for (const path of [
      "landing/LandingHeader", "landing/SiteFooter", "marketing/MarketingHeader",
      "marketing/FamilyLanding", "auth/AuthShell", "auth/PortalLoginModal",
      "teacher/workspace/TeacherWorkspaceUI", "student-hub/StudentHome",
      "kid-ui/StudentShell", "secondary/SecondaryPortalShell", "parent/ParentPortalShell",
      "virtual-classroom/ClassroomRoom", "beta-live/BetaLiveClassroom"
    ]) {
      expect(readFileSync(`components/${path}.tsx`,"utf8"), path).toMatch(/<Brand(?:Mark|Lockup)\b/);
    }
  });
});
