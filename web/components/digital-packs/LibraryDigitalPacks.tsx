import Link from "next/link";
import { WKE_DIGITAL_LIBRARY_PACKS } from "@/lib/digital-packs/library-catalog";

export function LibraryDigitalPacks() {
  return (
    <section aria-label="Ready-to-teach digital kits" className="mx-auto max-w-6xl px-3 pt-4 sm:px-6">
      <details className="rounded-2xl border border-violet-200 bg-white px-3 py-1 sm:px-5">
        <summary className="min-h-11 cursor-pointer py-3 font-semibold text-violet-950">
          Ready-to-teach digital kits ({WKE_DIGITAL_LIBRARY_PACKS.length})
        </summary>
        <p className="mb-3 text-sm text-slate-700">
          Preview activities, or choose a full pack or individual lesson to save for your class.
        </p>
        {(["A1","A2"] as const).map((level) => (
          <div key={level} className="pb-4">
            <h3 className="mb-2 text-sm font-bold text-slate-900">{level === "A1" ? "A1 · Beginner" : "A2 · Elementary"}</h3>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {WKE_DIGITAL_LIBRARY_PACKS.filter((entry) => entry.cefr === level).map((entry) => (
                <li key={entry.packId} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <h4 className="font-semibold text-slate-900">{entry.name}</h4>
                  <p className="mt-1 text-sm text-slate-700">{entry.summary}</p>
                  <div className="mt-1 flex flex-wrap gap-x-4 text-sm font-semibold text-violet-900">
                    <Link className="inline-flex min-h-11 items-center underline underline-offset-4" prefetch={false} href={entry.teacherPath} aria-label={`Open ${entry.name} teacher options`}>Teacher options</Link>
                    <Link className="inline-flex min-h-11 items-center underline underline-offset-4" prefetch={false} href={entry.practicePath} aria-label={`Preview ${entry.name}`}>Preview</Link>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </details>
    </section>
  );
}
