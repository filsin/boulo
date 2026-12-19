import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { ReactNode } from "react";
import { createElement } from "react";
import { render } from "takumi-pdf";
import type { PageMargin, PageSize, PdfMetadata } from "takumi-pdf";
import { buildCV } from "./cv.ts";
import { mergeLabels } from "./i18n.ts";
import type { LabelOverrides, Labels } from "./i18n.ts";
import { loadApplication, loadLetter, loadProfile, UserError } from "./load.ts";
import type { CV, Letter, Locale } from "./schema.ts";

export type CVTemplate = (props: { cv: CV; labels: Labels }) => ReactNode;
export type LetterTemplate = (props: { letter: Letter; labels: Labels }) => ReactNode;

type CommonOptions = {
  /** Chemin du profil. `profile.en.yaml` est préféré à `profile.yaml` en anglais, s'il existe. */
  profile: string;
  /** Chemin du PDF à écrire. Les dossiers manquants sont créés. */
  output: string;
  locale?: Locale;
  /** Remplace des libellés : { sections: { skills: "Savoir-faire" } }. */
  labels?: LabelOverrides;
  /** Par défaut : A4. */
  size?: PageSize;
  /** En pixels CSS (96 par pouce). */
  margin?: PageMargin;
  /** Chemins de polices. Par défaut : toutes celles du dossier assets. */
  fonts?: string[];
  /** Complète ou remplace le titre et l'auteur, déduits du contenu. */
  metadata?: PdfMetadata;
};

export type GenerateCVOptions = CommonOptions & {
  template: CVTemplate;
  /** Chemin d'un fichier de ciblage (sections, tags, résumé…). */
  variant?: string;
};

export type GenerateLetterOptions = CommonOptions & {
  template: LetterTemplate;
  /** Chemin de la lettre en Markdown, avec en-tête YAML. */
  letter: string;
};

/** Génère un CV en PDF et renvoie son chemin. */
export async function generateCV({ template, variant, ...options }: GenerateCVOptions) {
  const application = variant ? await loadApplication(variant) : undefined;
  const locale = options.locale ?? application?.locale ?? "fr";
  const cv = buildCV(await loadProfile(options.profile, locale), locale, application);
  const { name, photo } = cv.basics;
  const node = createElement(template, { cv, labels: mergeLabels(locale, options.labels) });
  return writePdf(node, options, { locale, title: `CV ${name}`, author: name, photo });
}

/** Génère une lettre de motivation en PDF et renvoie son chemin. */
export async function generateLetter({ template, letter, ...options }: GenerateLetterOptions) {
  const { meta, body } = await loadLetter(letter);
  const locale = options.locale ?? meta.locale ?? "fr";
  const { basics: sender } = await loadProfile(options.profile, locale);
  const node = createElement(template, {
    letter: { ...meta, locale, sender, body },
    labels: mergeLabels(locale, options.labels),
  });
  const { name: author, photo } = sender;
  return writePdf(node, options, { locale, title: meta.subject, author, photo });
}

const ASSETS = join(import.meta.dir, "../assets");
const FONT_FILES = new Bun.Glob("**/*.{woff2,woff,ttf,otf}");

/** Le dossier assets est facultatif : il n'existe pas dans un clone. */
const installedFonts = async () =>
  existsSync(ASSETS)
    ? (await Array.fromAsync(FONT_FILES.scan({ cwd: ASSETS, absolute: true }))).sort()
    : [];

async function loadFonts(paths?: string[]) {
  const files = paths ?? (await installedFonts());
  return Promise.all(
    files.map(async (path) => {
      const file = Bun.file(path);
      if (!(await file.exists())) throw new UserError(`Police introuvable : ${path}`);
      return file.bytes();
    }),
  );
}

async function writePdf(
  node: ReactNode,
  { output, size, margin, fonts, metadata }: CommonOptions,
  content: { locale: Locale; title: string; author: string; photo?: string },
) {
  const { locale, title, author, photo } = content;
  const pdf = await render(node, {
    size: size ?? "a4",
    margin: margin ?? { top: 40, bottom: 40, left: 56, right: 56 },
    lang: locale,
    metadata: { title, authors: [author], ...metadata },
    images: photo ? [{ src: photo, data: await Bun.file(photo).bytes() }] : [],
    fonts: await loadFonts(fonts),
  });
  await mkdir(dirname(output), { recursive: true });
  await Bun.write(output, pdf);
  return output;
}
