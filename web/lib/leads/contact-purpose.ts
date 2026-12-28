export const ADULT_CONTACT_CONSENT_VERSION = "one_time_adult_contact_v1";
export const CONTACT_PURPOSES = ["teacher_beta", "parent_classes", "free_resources", "connect_students", "learn_english"] as const;
export const CONTACT_PLACEMENTS = ["homepage", "resources", "resource_unlock", "families"] as const;
export type ContactPurpose = typeof CONTACT_PURPOSES[number];
export type ContactPlacement = typeof CONTACT_PLACEMENTS[number];
export const contactLabels: Record<ContactPurpose, { title: string; summary: string; consent: string }> = {
  teacher_beta: {
    title: "Ask about Teacher Beta",
    summary: "Not ready to create an account? Request a one-time reply about Teacher Beta.",
    consent: "I am 18 or older and agree to receive a reply about Teacher Beta at this email.",
  },
  free_resources: { title: "Receive free resources", summary: "Ask for a reply about relevant free resources.", consent: "I am 18 or older and agree to receive a reply about free resources." },
  connect_students: { title: "Connect with students", summary: "Ask about teaching opportunities; not a guaranteed match.", consent: "I am 18 or older and agree to receive a reply about teaching opportunities." },
  learn_english: { title: "Learn English", summary: "An adult or parent may ask about learning options.", consent: "I am 18 or older and agree to receive a reply about English learning options." },
  parent_classes: {
    title: "Ask about English classes",
    summary: "An adult parent or guardian can request a one-time reply about classes.",
    consent: "I am 18 or older and agree to receive a reply about English classes at this email.",
  },
};
