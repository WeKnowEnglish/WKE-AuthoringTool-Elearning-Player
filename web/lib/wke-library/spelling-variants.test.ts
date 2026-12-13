import { describe, expect, it } from "vitest";
import {
  canonicalSpelling,
  matchesWithSpellingVariants,
  normalizeSpelling,
} from "./spelling-variants";

const PAIRS: Array<[string, string]> = [
  ["color", "colour"],
  ["colors", "colours"],
  ["colorful", "colourful"],
  ["favorite", "favourite"],
  ["neighbor", "neighbour"],
  ["neighborhood", "neighbourhood"],
  ["center", "centre"],
  ["theater", "theatre"],
  ["practice", "practise"],
  ["practicing", "practising"],
  ["traveling", "travelling"],
  ["traveled", "travelled"],
  ["organize", "organise"],
  ["organization", "organisation"],
  ["catalog", "catalogue"],
  ["program", "programme"],
  ["programs", "programmes"],
  ["gray", "grey"],
  ["mom", "mum"],
  ["math", "maths"],
  ["behavior", "behaviour"],
  ["analyze", "analyse"],
  ["pajamas", "pyjamas"],
  ["airplane", "aeroplane"],
];

describe("canonicalSpelling", () => {
  it.each(PAIRS)("folds %s and %s to the same spelling", (us, uk) => {
    expect(canonicalSpelling(uk)).toBe(canonicalSpelling(us));
  });

  it("leaves ordinary words alone", () => {
    expect(canonicalSpelling("mumble")).toBe("mumble");
    expect(canonicalSpelling("four")).toBe("four");
    expect(canonicalSpelling("filled")).toBe("filled");
    expect(canonicalSpelling("rise")).toBe("rise");
  });
});

describe("matchesWithSpellingVariants", () => {
  it("finds UK titles with US queries and vice versa", () => {
    expect(matchesWithSpellingVariants("Colours · Learn the words", "colors")).toBe(true);
    expect(matchesWithSpellingVariants("Colors quick check", "colours")).toBe(true);
    expect(matchesWithSpellingVariants("My favourite food", "Favorite FOOD")).toBe(true);
    expect(matchesWithSpellingVariants("Around the neighborhood", "neighbourhood")).toBe(true);
    expect(matchesWithSpellingVariants("Maths around us", "math")).toBe(true);
    expect(matchesWithSpellingVariants("Travelling by plane", "traveling")).toBe(true);
  });

  it("keeps plain substring matches for partially typed words", () => {
    expect(matchesWithSpellingVariants("Colours", "colou")).toBe(true);
    expect(matchesWithSpellingVariants("Colours", "col")).toBe(true);
  });

  it("still rejects unrelated text", () => {
    expect(matchesWithSpellingVariants("Animals", "colors")).toBe(false);
    expect(matchesWithSpellingVariants("Hobbies", "no matching material")).toBe(false);
  });

  it("normalizes whole phrases", () => {
    expect(normalizeSpelling("Grey Colours at the Theatre Centre")).toBe(
      "gray colors at the theater center",
    );
  });
});
