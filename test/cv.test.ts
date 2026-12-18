import { expect, test } from "bun:test";
import { buildCV } from "../src/cv.ts";
import { formatPeriod } from "../src/i18n.ts";
import { ApplicationSchema, ProfileSchema } from "../src/schema.ts";

const profile = ProfileSchema.parse({
  basics: { name: "A", headline: "B", email: "a@example.com" },
  experience: [
    {
      id: "one",
      organization: "O",
      role: "R",
      start: 2020,
      end: null,
      highlights: [{ text: "front", tags: ["frontend"] }, { text: "ops", tags: ["devops"] }, { text: "libre" }],
    },
    { id: "two", organization: "P", role: "S", start: "2018-01", end: "2019-12" },
  ],
});

test("sans candidature : tout le contenu, sans les sections vides", () => {
  const cv = buildCV(profile, "fr");
  expect(cv.experience).toHaveLength(2);
  expect(cv.sections).toEqual(["experience"]);
});

test("ids et tags filtrent le profil", () => {
  const application = ApplicationSchema.parse({
    headline: "C",
    include: { experience: ["one"], tags: ["frontend"] },
  });
  const cv = buildCV(profile, "fr", application);
  expect(cv.basics.headline).toBe("C");
  expect(cv.experience.map((e) => e.id)).toEqual(["one"]);
  expect(cv.experience[0]!.highlights.map((h) => h.text)).toEqual(["front", "libre"]);
});

test("maxHighlights garde les premières réalisations de la section", () => {
  const cv = buildCV(profile, "fr", ApplicationSchema.parse({ maxHighlights: { experience: 1 } }));
  expect(cv.experience[0]!.highlights.map((h) => h.text)).toEqual(["front"]);
});

test("un id inconnu est une erreur", () => {
  const application = ApplicationSchema.parse({ include: { experience: ["nope"] } });
  expect(() => buildCV(profile, "fr", application)).toThrow("nope");
});

test("un champ inconnu est refusé", () => {
  expect(ProfileSchema.safeParse({ ...profile, experiences: [] }).success).toBe(false);
});

test("un niveau de compétence va de 1 à 5", () => {
  const skills = (level: number) => [{ category: "C", items: ["a", { name: "b", level }] }];
  expect(ProfileSchema.safeParse({ ...profile, skills: skills(5) }).success).toBe(true);
  expect(ProfileSchema.safeParse({ ...profile, skills: skills(6) }).success).toBe(false);
});

test("périodes", () => {
  expect(formatPeriod("2022-03", null, "fr")).toBe("mars 2022 – aujourd'hui");
  expect(formatPeriod("2017", "2019", "en")).toBe("2017 – 2019");
});
