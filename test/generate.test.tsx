import { afterAll, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cvTemplates, generateCV, generateLetter, letterTemplates } from "boulo";
import type { CVTemplate } from "boulo";

const dir = await mkdtemp(join(tmpdir(), "boulo-"));
afterAll(() => rm(dir, { recursive: true }));

const profile = "example/profile.yaml";
const isPdf = async (path: string) => (await Bun.file(path).text()).startsWith("%PDF-");

async function boulo(...args: string[]) {
  const cli = Bun.spawn(["bun", "src/cli.ts", ...args], { stdout: "pipe", stderr: "pipe" });
  const [out, err, code] = await Promise.all([
    new Response(cli.stdout).text(),
    new Response(cli.stderr).text(),
    cli.exited,
  ]);
  return { out, err, code };
}

test.each(Object.keys(cvTemplates))("template de CV %s", async (name) => {
  const output = join(dir, "sous/dossier", `${name}.pdf`);
  const variant = "example/applications/acme.yaml";
  await generateCV({ profile, variant, output, template: cvTemplates[name]! });
  expect(await isPdf(output)).toBe(true);
});

test.each(Object.keys(letterTemplates))("template de lettre %s", async (name) => {
  const output = join(dir, `letter-${name}.pdf`);
  const letter = "example/applications/acme.md";
  await generateLetter({ profile, letter, output, template: letterTemplates[name]! });
  expect(await isPdf(output)).toBe(true);
});

test("le template reçoit les données et les libellés remplacés, sans police installée", async () => {
  let seen: Parameters<CVTemplate>[0] | undefined;
  const template: CVTemplate = (props) => {
    seen = props;
    return <p>{props.cv.basics.name}</p>;
  };
  const output = join(dir, "custom.pdf");
  await generateCV({
    profile,
    output,
    template,
    fonts: [],
    size: "a5",
    margin: 10,
    labels: { sections: { skills: "Savoir-faire" } },
  });
  expect(await isPdf(output)).toBe(true);
  expect(seen?.cv.basics.name).toBe("Camille Martin");
  expect(seen?.labels.sections.skills).toBe("Savoir-faire");
  expect(seen?.labels.sections.languages).toBe("Langues");
});

test("CLI : init, puis CV avec un template personnel, sans jamais écraser", async () => {
  const data = join(dir, "data");
  await Bun.write(join(data, ".gitkeep"), ""); // data/ existe déjà dans un clone
  expect((await boulo("init", "-d", data)).code).toBe(0);
  const output = join(dir, "cli.pdf");
  const cv = await boulo("cv", "-d", data, "-t", "example/template.tsx", "-o", output);
  expect(cv.err).toBe("");
  expect(await isPdf(output)).toBe(true);

  await Bun.write(join(data, "profile.yaml"), "à moi");
  expect((await boulo("init", "-d", data)).code).toBe(1);
  expect(await Bun.file(join(data, "profile.yaml")).text()).toBe("à moi");
});

test.each([
  [["cv", "--for", "absent"], "introuvable"],
  [["cv", "-t", "absent"], "Template inconnu"],
  [["cv", "-t", "./absent.tsx"], "Template introuvable"],
  [["cv", "--zzz"], "zzz"],
  [["letter"], "Génère la lettre"],
  [["nope"], "nope"],
  [[], "Précise une commande"],
])("CLI : %p échoue avec un message clair", async (args, message) => {
  const { err, code } = await boulo(...args, ...(args.length ? ["-d", "example"] : []));
  expect(code).toBe(1);
  expect(err).toContain(message);
  expect(err).not.toContain("    at ");
});
