import { z } from "zod";

// Les objets sont stricts : une faute de frappe dans un champ doit échouer, pas disparaître du CV.

/** YAML lit `2022` comme un nombre : on accepte les deux écritures. */
const yamlDate = (pattern: RegExp, message: string) =>
  z.preprocess((v) => (typeof v === "number" ? String(v) : v), z.string().regex(pattern, message));

const PartialDate = yamlDate(
  /^\d{4}(-(0[1-9]|1[0-2]))?$/,
  'date attendue au format "2022" ou "2022-03"',
);
const FullDate = z.iso.date('date attendue au format "2026-12-18"');

const Url = z.url({ protocol: /^https?$/, message: "URL http(s) attendue" });

export const Locale = z.enum(["fr", "en"]);

export const SectionName = z.enum([
  "experience",
  "education",
  "volunteering",
  "projects",
  "skills",
  "languages",
  "certifications",
  "interests",
]);

const Highlight = z.strictObject({
  text: z.string(),
  tags: z.array(z.string()).default([]),
});

const Entry = {
  id: z.string(),
  organization: z.string(),
  location: z.string().optional(),
  start: PartialDate,
  /** `null` : en cours. */
  end: PartialDate.nullable(),
  highlights: z.array(Highlight).default([]),
};

const Experience = z.strictObject({
  ...Entry,
  role: z.string(),
  stack: z.array(z.string()).default([]),
});

const Education = z.strictObject({ ...Entry, degree: z.string() });

const Project = z.strictObject({
  id: z.string(),
  name: z.string(),
  url: Url.optional(),
  description: z.string().optional(),
  highlights: z.array(Highlight).default([]),
  stack: z.array(z.string()).default([]),
});

/** Un simple nom, ou un nom avec un niveau de 1 à 5. */
const SkillItem = z.union([
  z.string(),
  z.strictObject({ name: z.string(), level: z.int().min(1).max(5) }),
]);

/** Un simple nom, ou un nom avec des précisions. */
const Interest = z.union([z.string(), z.strictObject({ name: z.string(), details: z.string() })]);

export const ProfileSchema = z.strictObject({
  basics: z.strictObject({
    name: z.string(),
    headline: z.string(),
    email: z.email(),
    phone: z.string().optional(),
    location: z.string().optional(),
    /** Chemin relatif au profil. Une image carrée, JPEG ou PNG. */
    photo: z.string().optional(),
    /** Infos libres sous le titre : "Permis B", "23 ans"… */
    details: z.array(z.string()).default([]),
    links: z.array(z.strictObject({ label: z.string(), url: Url })).default([]),
    summary: z.string().optional(),
  }),
  experience: z.array(Experience).default([]),
  education: z.array(Education).default([]),
  volunteering: z.array(Experience).default([]),
  projects: z.array(Project).default([]),
  skills: z
    .array(z.strictObject({ category: z.string(), items: z.array(SkillItem) }))
    .default([]),
  languages: z
    .array(
      z.strictObject({
        name: z.string(),
        level: z.enum(["native", "A1", "A2", "B1", "B2", "C1", "C2"]),
        /** Par exemple un score : "TOEIC 900". */
        note: z.string().optional(),
      }),
    )
    .default([]),
  certifications: z
    .array(
      z.strictObject({
        name: z.string(),
        issuer: z.string().optional(),
        date: PartialDate.optional(),
        url: Url.optional(),
      }),
    )
    .default([]),
  interests: z.array(Interest).default([]),
});

export const ApplicationSchema = z.strictObject({
  template: z.string().optional(),
  locale: Locale.optional(),
  headline: z.string().optional(),
  summary: z.string().optional(),
  interests: z.array(Interest).optional(),
  /** Sections affichées ; leur ordre est respecté au sein de chaque colonne du template. */
  sections: z.array(SectionName).optional(),
  include: z
    .strictObject({
      experience: z.array(z.string()).optional(),
      education: z.array(z.string()).optional(),
      volunteering: z.array(z.string()).optional(),
      projects: z.array(z.string()).optional(),
      /** Garde les réalisations portant un de ces tags, et celles sans tag. */
      tags: z.array(z.string()).optional(),
    })
    .default({}),
  /** Nombre de réalisations gardées par entrée (les premières), par section. */
  maxHighlights: z
    .partialRecord(
      z.enum(["experience", "education", "volunteering", "projects"]),
      z.int().nonnegative(),
    )
    .default({}),
});

export const LetterMetaSchema = z.strictObject({
  template: z.string().optional(),
  locale: Locale.optional(),
  company: z.string(),
  recipient: z.string().optional(),
  address: z.string().optional(),
  subject: z.string(),
  date: FullDate,
});

export type Locale = z.infer<typeof Locale>;
export type SectionName = z.infer<typeof SectionName>;
export type Profile = z.infer<typeof ProfileSchema>;
export type Application = z.infer<typeof ApplicationSchema>;
export type LetterMeta = z.infer<typeof LetterMetaSchema>;

/** Ce que reçoit un template de CV : un profil déjà ciblé. */
export type CV = Profile & { locale: Locale; sections: SectionName[] };

/** Ce que reçoit un template de lettre. `body` est du Markdown. */
export type Letter = LetterMeta & { locale: Locale; sender: Profile["basics"]; body: string };
