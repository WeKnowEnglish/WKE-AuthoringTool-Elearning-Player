import type { Edition } from "./model";

export function PublicationContent({ edition, mediaBase, draft = false }: {
  edition: Edition; mediaBase: string; draft?: boolean;
}) {
  const suffix = draft ? "?draft=1" : "";
  return (
    <article className="mx-auto max-w-3xl space-y-5">
      <p className="text-sm font-semibold uppercase tracking-wide">Article</p>
      <h1 className="text-4xl font-bold">{edition.title}</h1>
      <p className="text-lg">{edition.description}</p>
      {edition.image && (
        // Media is gated by the published snapshot (or the authenticated preview).
        // eslint-disable-next-line @next/next/no-img-element
        <img className="max-h-[32rem] w-full rounded-xl object-contain" src={edition.image.startsWith("blob:") ? edition.image : mediaBase + "/" + edition.image + suffix} alt={edition.alt} />
      )}
      {edition.body.split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => (
        <p key={index} className="whitespace-pre-line break-words">{paragraph}</p>
      ))}
    </article>
  );
}
