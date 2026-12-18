import { UserError } from "./load.ts";
import { SectionName } from "./schema.ts";
import type { Application, CV, Locale, Profile } from "./schema.ts";

type Section = keyof Application["maxHighlights"];
type Selectable = { id: string; highlights: { tags: string[] }[] };

/** Applique le ciblage d'une candidature au profil complet. */
export function buildCV(profile: Profile, locale: Locale, application?: Application): CV {
  const include = application?.include ?? {};

  function select<T extends Selectable>(section: Section, items: T[], ids?: string[]): T[] {
    const chosen = ids
      ? ids.map((id) => {
          const item = items.find((candidate) => candidate.id === id);
          if (!item) throw new UserError(`include.${section} : id inconnu « ${id} »`);
          return item;
        })
      : items;
    const { tags } = include;
    return chosen.map((item) => ({
      ...item,
      highlights: item.highlights
        .filter((h) => !tags || h.tags.length === 0 || h.tags.some((tag) => tags.includes(tag)))
        .slice(0, application?.maxHighlights[section]),
    }));
  }

  return {
    ...profile,
    basics: {
      ...profile.basics,
      headline: application?.headline ?? profile.basics.headline,
      summary: application?.summary ?? profile.basics.summary,
    },
    experience: select("experience", profile.experience, include.experience),
    education: select("education", profile.education, include.education),
    volunteering: select("volunteering", profile.volunteering, include.volunteering),
    projects: select("projects", profile.projects, include.projects),
    interests: application?.interests ?? profile.interests,
    locale,
    // Une section vide n'a pas de titre à afficher.
    sections: (application?.sections ?? SectionName.options).filter((s) => profile[s].length > 0),
  };
}
