#!/usr/bin/env bun
import { dirname, join, resolve } from "node:path";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";
import { generateCV, generateLetter } from "./generate.ts";
import { loadApplication, loadLetter, UserError } from "./load.ts";
import { Locale } from "./schema.ts";
import { cvTemplates, letterTemplates } from "./templates/index.ts";

const EXAMPLE = join(import.meta.dir, "../example");

/** `ref` est le nom d'un template fourni, ou le chemin d'un .tsx relatif à `from`. */
async function resolveTemplate<T>(builtins: Record<string, T>, ref: string, from: string) {
  if (!/[\\/]|\.[jt]sx?$/.test(ref)) {
    if (Object.hasOwn(builtins, ref)) return builtins[ref]!;
    const names = Object.keys(builtins).join(", ");
    throw new UserError(`Template inconnu « ${ref} ». Donne un chemin .tsx, ou : ${names}`);
  }
  const path = resolve(from, ref);
  if (!(await Bun.file(path).exists())) throw new UserError(`Template introuvable : ${path}`);
  const { default: template } = await import(path);
  if (typeof template !== "function") {
    throw new UserError(`${path} doit exporter son composant par défaut (export default)`);
  }
  return template as T;
}

/** Le template en option est relatif au dossier courant, celui d'un fichier à ce fichier. */
const pickTemplate = <T>(
  builtins: Record<string, T>,
  option: string | undefined,
  file?: { path: string; template?: string },
) =>
  option || !file?.template
    ? resolveTemplate(builtins, option ?? "classic", process.cwd())
    : resolveTemplate(builtins, file.template, dirname(file.path));

function applicationPath(data: string, name: string, extension: string) {
  if (!/^[\w-]+$/.test(name)) throw new UserError(`Nom de candidature invalide : ${name}`);
  return join(data, "applications", `${name}.${extension}`);
}

await yargs(hideBin(process.argv))
  .scriptName("boulo")
  .locale("fr")
  .usage("$0 <commande>\n\nGénère CV et lettres de motivation en PDF.")
  .option("data", { alias: "d", type: "string", default: "data", describe: "Dossier de données" })
  .command(
    "cv",
    "Génère le CV",
    (y) =>
      y
        .option("for", { type: "string", describe: "Candidature à cibler (applications/<nom>.yaml)" })
        .option("template", { alias: "t", type: "string", describe: "Nom, ou chemin d'un .tsx" })
        .option("locale", { alias: "l", choices: Locale.options, describe: "Langue" })
        .option("out", { alias: "o", type: "string", describe: "PDF à écrire" }),
    async (args) => {
      const path = args.for && applicationPath(args.data, args.for, "yaml");
      const file = path ? { path, template: (await loadApplication(path)).template } : undefined;
      console.log(
        await generateCV({
          profile: join(args.data, "profile.yaml"),
          variant: file?.path,
          template: await pickTemplate(cvTemplates, args.template, file),
          locale: args.locale,
          output: args.out ?? join("out", `cv${args.for ? `-${args.for}` : ""}.pdf`),
        }),
      );
    },
  )
  .command(
    "letter <nom>",
    "Génère la lettre de motivation applications/<nom>.md",
    (y) =>
      y
        .positional("nom", { type: "string", demandOption: true, describe: "Candidature" })
        .option("template", { alias: "t", type: "string", describe: "Nom, ou chemin d'un .tsx" })
        .option("locale", { alias: "l", choices: Locale.options, describe: "Langue" })
        .option("out", { alias: "o", type: "string", describe: "PDF à écrire" }),
    async (args) => {
      const path = applicationPath(args.data, args.nom, "md");
      const { meta } = await loadLetter(path);
      console.log(
        await generateLetter({
          profile: join(args.data, "profile.yaml"),
          letter: path,
          template: await pickTemplate(letterTemplates, args.template, { path, ...meta }),
          locale: args.locale,
          output: args.out ?? join("out", `letter-${args.nom}.pdf`),
        }),
      );
    },
  )
  .command(
    "init",
    "Crée un dossier de données à partir de l'exemple",
    (y) => y,
    async ({ data }) => {
      const files = await Array.fromAsync(new Bun.Glob("**/*").scan(EXAMPLE));
      for (const file of files) {
        if (await Bun.file(join(data, file)).exists()) {
          throw new UserError(`${join(data, file)} existe déjà : rien n'a été copié`);
        }
      }
      // Bun.write crée les dossiers manquants.
      await Promise.all(
        files.map((file) => Bun.write(join(data, file), Bun.file(join(EXAMPLE, file)))),
      );
      console.log(`${data} est prêt. Remplis ${join(data, "profile.yaml")}, puis lance : boulo cv`);
    },
  )
  .command("templates", "Liste les templates fournis", (y) => y, () => {
    console.log(`cv      ${Object.keys(cvTemplates).join(", ")}`);
    console.log(`letter  ${Object.keys(letterTemplates).join(", ")}`);
  })
  .demandCommand(1, "Précise une commande.")
  .strict()
  .fail((message, error, y) => {
    // Seules les erreurs inattendues gardent leur pile d'appels.
    if (error && !(error instanceof UserError)) throw error;
    if (!error) y.showHelp();
    console.error(error ? error.message : `\n${message}`);
    process.exit(1);
  })
  .parseAsync();
