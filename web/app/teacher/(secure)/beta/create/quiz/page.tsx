import { BetaQuickQuizEditor } from "@/components/teacher/beta/BetaQuickQuizEditor";

export default function BetaQuickQuizPage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 py-6">
      <header>
        <p className="text-sm font-semibold text-teal-800">Teacher beta · Create</p>
        <h1 className="mt-2 text-2xl font-bold">Make a quick quiz</h1>
        <p className="mt-2 text-sm">Check one learning objective with a short activity. Preview the questions before assigning them.</p>
      </header>
      <BetaQuickQuizEditor />
    </main>
  );
}
