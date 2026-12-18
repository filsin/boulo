import { dirname, extname, join } from "node:path";
import { z } from "zod";
import { ApplicationSchema, LetterMetaSchema, ProfileSchema } from "./schema.ts";
import type { Application, Locale, Profile } from "./schema.ts";

/** Erreur due aux données ou aux arguments : affichée sans pile d'appels. */
export class UserError extends Error {}

function parse<T extends z.ZodType>(schema: T, yaml: string, path: string): z.infer<T> {
  let raw: unknown;
  try {
    raw = Bun.YAML.parse(yaml);
  } catch (error) {
    throw new UserError(`${path} : YAML invalide (${(error as Error).message})`);
  }
  const result = schema.safeParse(raw ?? {});
  if (!result.success) throw new UserError(`${path} :\n${z.prettifyError(result.error)}`);
  return result.data;
}

async function read(path: string): Promise<string> {
  const file = Bun.file(path);
  if (!(await file.exists())) throw new UserError(`Fichier introuvable : ${path}`);
  return file.text();
}

/** Préfère `profile.<locale>.yaml` à `profile.yaml`. Le chemin de la photo devient utilisable tel quel. */
export async function loadProfile(profilePath: string, locale: Locale): Promise<Profile> {
  const extension = extname(profilePath);
  const localized = `${profilePath.slice(0, -extension.length || undefined)}.${locale}${extension}`;
  const path = (await Bun.file(localized).exists()) ? localized : profilePath;
  const profile = parse(ProfileSchema, await read(path), path);
  if (!profile.basics.photo) return profile;
  const photo = join(dirname(path), profile.basics.photo);
  if (!(await Bun.file(photo).exists())) throw new UserError(`Photo introuvable : ${photo}`);
  return { ...profile, basics: { ...profile.basics, photo } };
}

export async function loadApplication(path: string): Promise<Application> {
  return parse(ApplicationSchema, await read(path), path);
}

export async function loadLetter(path: string) {
  const match = (await read(path)).match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
  if (!match) throw new UserError(`${path} : en-tête YAML manquant (entre deux lignes ---)`);
  return { meta: parse(LetterMetaSchema, match[1]!, path), body: match[2]!.trim() };
}
