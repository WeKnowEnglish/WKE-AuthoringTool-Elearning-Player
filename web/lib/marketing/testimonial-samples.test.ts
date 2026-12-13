import { describe, it, expect } from "vitest";
import { canShowTestimonialSamples } from "./testimonial-samples";
describe("fictional testimonial publication boundary", () => {
  it("hides samples for unknown deployments and public production", () => {
    expect(canShowTestimonialSamples({})).toBe(false);
    expect(canShowTestimonialSamples({ nodeEnv: "production" })).toBe(false);
    expect(canShowTestimonialSamples({ deploymentEnv: "production", appOrigin: "https://preview.weknowenglish.online" })).toBe(false);
    for (const host of ["weknowenglish.online", "www.weknowenglish.online"]) expect(canShowTestimonialSamples({ deploymentEnv: "preview", appOrigin: "https://" + host })).toBe(false);
  });
  it("shows clearly labelled layout samples only in development or preview", () => {
    expect(canShowTestimonialSamples({ nodeEnv: "development" })).toBe(true);
    expect(canShowTestimonialSamples({ deploymentEnv: "preview" })).toBe(true);
    expect(canShowTestimonialSamples({ nodeEnv: "production", appOrigin: "https://preview.weknowenglish.online" })).toBe(true);
    expect(canShowTestimonialSamples({ appOrigin: "https://preview.weknowenglish.online.evil.test" })).toBe(false);
  });
});
