import type { Locale } from "./schema.ts";

const fr = {
  about: "À propos",
  present: "aujourd'hui",
  native: "Langue maternelle",
  subject: "Objet",
  sections: {
    experience: "Expérience",
    education: "Formation",
    volunteering: "Engagement associatif",
    projects: "Projets",
    skills: "Compétences",
    languages: "Langues",
    certifications: "Certifications",
    interests: "Centres d'intérêt",
  },
};

export type Labels = typeof fr;

const en: Labels = {
  about: "About",
  present: "present",
  native: "Native",
  subject: "Subject",
  sections: {
    experience: "Experience",
    education: "Education",
    volunteering: "Volunteering",
    projects: "Projects",
    skills: "Skills",
    languages: "Languages",
    certifications: "Certifications",
    interests: "Interests",
  },
};

const strings: Record<Locale, Labels> = { fr, en };

export type LabelOverrides = Partial<Omit<Labels, "sections">> & {
  sections?: Partial<Labels["sections"]>;
};

export function mergeLabels(locale: Locale, overrides: LabelOverrides = {}): Labels {
  const labels = strings[locale];
  return { ...labels, ...overrides, sections: { ...labels.sections, ...overrides.sections } };
}

/** "2022-03" → "mars 2022" ; "2022" → "2022". */
export function formatDate(date: string, locale: Locale): string {
  if (date.length === 4) return date;
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}-01T00:00:00Z`));
}

export function formatPeriod(
  start: string,
  end: string | null,
  locale: Locale,
  present = strings[locale].present,
): string {
  if (start === end) return formatDate(start, locale);
  return `${formatDate(start, locale)} – ${end ? formatDate(end, locale) : present}`;
}

export function formatFullDate(date: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}
