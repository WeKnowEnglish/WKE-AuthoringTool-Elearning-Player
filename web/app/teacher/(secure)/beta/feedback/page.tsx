import { BetaFeedbackForm } from "@/components/teacher/beta/BetaFeedbackForm";
export default function BetaFeedbackPage() {
  return <main className="mx-auto max-w-2xl space-y-5 py-6">
    <header><h1 className="text-2xl font-bold">Help us improve the teacher beta</h1><p className="mt-2 text-sm">Tell us where teaching felt easy, what slowed you down, and what you need next.</p></header>
    <BetaFeedbackForm />
  </main>;
}
