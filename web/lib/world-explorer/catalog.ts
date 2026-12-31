import profiles from "./profiles.json";
import countryChapters from "./country-chapters.json";
import vietnam from "./vietnam-reading.json";

export const WORLD_EXPLORER_PATH = "/world-explorer";
type Reading = { basic: string; explore: string; investigate: string };
export type Chapter = { id: string; title: string; reading: Reading; sources: { title: string; url: string }[] };
type CountryContent = { iso2: string; name: string; region: string; chapters: Chapter[] };
const cards = [vietnam, ...countryChapters] as CountryContent[];
const byCode = new Map(cards.map(card => [card.iso2.toLowerCase(), card]));
export const COUNTRIES = profiles.map(([id, name, region, capital, population, heritageOne, heritageTwo, code]) => ({
  id, name, region, capital, population, heritageOne, heritageTwo, code,
  slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  content: byCode.get(code),
}));
export const countryPath = (slug: string) => WORLD_EXPLORER_PATH + "/country/" + slug;
export const getCountry = (slug: string) => COUNTRIES.find(country => country.slug === slug);
