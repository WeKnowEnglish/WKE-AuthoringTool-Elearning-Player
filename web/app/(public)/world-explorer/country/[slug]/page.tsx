import { notFound } from "next/navigation";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
import { COUNTRIES, countryPath, getCountry } from "@/lib/world-explorer/catalog";
import { WorldExplorerShell } from "../../WorldExplorerShell";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() { return COUNTRIES.map(country => ({ slug: country.slug })); }
export async function generateMetadata({ params }: Props) {
  const country = getCountry((await params).slug);
  if (!country?.content) notFound();
  return buildPublicMetadata({
    title: country.name + " Country Profile for Students | Geography in English",
    description: country.content.chapters[0].reading.basic + " Explore landscapes, culture, data and heritage in eight interactive chapters.",
    pathname: countryPath(country.slug),
  });
}
export default async function CountryPage({ params }: Props) {
  const country = getCountry((await params).slug);
  if (!country?.content) notFound();
  return <WorldExplorerShell title={"Explore " + country.name} countryId={country.id} summary={country.content.chapters[0].reading.explore}>
    <section className="mb-7 rounded-xl border border-[#bfd0cb] bg-[#eaf1ee] p-4" aria-labelledby="local-language">
      <h2 id="local-language" className="font-serif text-xl font-bold">Local language spotlight: {country.culture.language}</h2>
      <p className="mt-2 text-[#526876]">{country.culture.context}</p>
      <dl className="mt-3 grid gap-2 sm:grid-cols-2">
        {country.culture.phrases.map(phrase => <div key={phrase.text} className="rounded-lg bg-white p-3">
          <dt lang={country.culture.lang} dir="auto" className="text-lg font-bold text-[#226784]">{phrase.text}</dt>
          <dd className="mt-1 text-sm text-[#526876]">{phrase.meaning}</dd>
        </div>)}
      </dl>
      <ul className="mt-2 flex flex-wrap gap-3 text-sm">
        {country.culture.sources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer" className="text-[#226784] underline">{source.title}</a></li>)}
      </ul>
    </section>
    <section className="mb-8" aria-labelledby="country-reading">
      <h2 id="country-reading" className="mb-3 font-serif text-2xl font-bold">{country.name}: reading guide</h2>
      <p className="mb-3 text-sm text-[#526876]">Read the chapter summaries and sources below, even without the interactive player.</p>
      <div className="space-y-2">
        {country.content.chapters.map((chapter, i) => <details key={chapter.id} className="rounded-xl border border-[#dcded8] bg-white px-4 py-3">
          <summary className="cursor-pointer font-bold text-[#226784]">{i + 1}. {chapter.title}</summary>
          <p className="mt-3 leading-relaxed">{chapter.reading.explore}</p>
          <ul className="mt-2 flex flex-wrap gap-3 text-sm">
            {chapter.sources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer" className="text-[#226784] underline">{source.title}</a></li>)}
          </ul>
        </details>)}
      </div>
    </section>
  </WorldExplorerShell>;
}
