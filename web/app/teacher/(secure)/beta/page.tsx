import { redirect } from "next/navigation";
// Old onboarding links keep working and land at the unified teaching desk.
export default function TeacherBetaPage() { redirect("/teacher"); }
