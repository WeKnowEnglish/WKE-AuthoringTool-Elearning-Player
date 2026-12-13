/** Fictional design copy must never be shipped as customer evidence. */
export function canShowTestimonialSamples(input: { nodeEnv?: string; deploymentEnv?: string; appOrigin?: string }): boolean {
  let host = "";
  try { host = new URL(input.appOrigin || "").hostname.toLowerCase(); } catch { /* Unknown deployments hide samples. */ }
  if (host === "weknowenglish.online" || host === "www.weknowenglish.online" || input.deploymentEnv === "production") return false;
  return input.nodeEnv === "development" || input.deploymentEnv === "preview" || host === "preview.weknowenglish.online";
}
export const TESTIMONIAL_SAMPLES = [
  { role: "Primary teacher", quote: "I want to find a useful activity and spend my preparation time adapting it to my class." },
  { role: "Online tutor", quote: "Having live lessons and follow-up practice together would make my teaching day simpler." },
  { role: "Small-group teacher", quote: "I want one place to manage my classes and see what students need to practise next." },
] as const;
