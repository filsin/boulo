# boulo

Generate your resume and cover letters as PDFs.

Your information lives in a YAML file, and the layout in a JSX component styled with Tailwind. You can change the design without retyping your career, or tailor your resume to a job without touching the design.

- **One validated profile**: a typo in a field name is reported, not silently ignored.
- **Tailored resumes**: choose which sections, jobs and highlights to show for each application.
- **Your own templates**, in JSX and Tailwind. No browser needed: rendering is done by [Takumi](https://takumi.kane.tw).
- **PDFs with selectable text**, in French or English.

The command-line messages are in French.

## Prerequisites

- [Bun](https://bun.sh) 1.3.8 or later
- Git

## Installation

```bash
git clone https://github.com/filsin/boulo.git
cd boulo
bun install
bun boulo init
```

`init` creates `data/` with a fictional profile, and never overwrites an existing file.

## Usage

1. Fill in `data/profile.yaml`. Every accepted field is listed in [`src/schema.ts`](src/schema.ts).
2. Generate your resume:

```bash
bun boulo cv
```

The PDF is written to `out/cv.pdf`.

| Command | What it does |
|---|---|
| `bun boulo cv -t split` | Uses another built-in template |
| `bun boulo cv -t data/template.tsx` | Uses your own template |
| `bun boulo cv --for acme` | Tailors the resume with `data/applications/acme.yaml` |
| `bun boulo cv --locale en` | Switches section titles and dates to English (the default is French) |
| `bun boulo letter acme` | Generates the cover letter `data/applications/acme.md` |
| `bun boulo templates` | Lists the built-in templates |
| `bun boulo --help` | Shows help, also available for each command |

### Data files

| File | Contents |
|---|---|
| `data/profile.yaml` | Your whole career |
| `data/profile.en.yaml` | Optional: your translated profile, used with `--locale en` |
| `data/applications/<name>.yaml` | What to show for one application |
| `data/applications/<name>.md` | The cover letter, with a YAML header |

To show your photo, put a square image in `data/` and add `photo: photo.jpg` under `basics`. Only the `split` template displays it.

### Tailoring a resume

Every field is optional:

```yaml
template: split
headline: Frontend developer
sections: [experience, education, skills]
include:
  experience: [acme-dev] # ids from your profile
  tags: [frontend] # keeps these highlights, and the untagged ones
maxHighlights:
  education: 1
```

### Creating a template

Start from [`example/template.tsx`](example/template.tsx), which `init` copies into `data/`. It is a default-exported component that receives the resume (`cv`) and the translated titles (`labels`).

To keep a block on a single page, use `style={{ breakInside: "avoid" }}`: takumi-pdf sometimes ignores the equivalent Tailwind class.

### From code

In a file inside the project:

```tsx
import { generateCV } from "boulo";
import MyTemplate from "./my-template.tsx";

await generateCV({
  profile: "data/profile.yaml",
  output: "out/cv.pdf",
  template: MyTemplate,
  // Optional
  variant: "data/applications/acme.yaml",
  locale: "en",
  labels: { sections: { skills: "Core skills" } },
  size: "a4",
  margin: { top: 40, bottom: 40, left: 56, right: 56 },
  fonts: ["assets/my-font.woff2"],
  metadata: { keywords: ["communication"] },
});
```

`generateLetter` takes the same options, with `letter` (the path to the `.md` file) instead of `variant`.

## Fonts

To add fonts, create an `assets/` folder at the root of the project. Every font placed in it (`.woff2`, `.woff`, `.ttf`, `.otf`) is loaded automatically.

The built-in templates are designed for [Satoshi](https://www.fontshare.com/fonts/satoshi) and [Cabinet Grotesk](https://www.fontshare.com/fonts/cabinet-grotesk). Their license does not allow redistributing them here, so download them and copy these files from the `Fonts/WEB/fonts` folder of each zip into `assets/`:

- `Satoshi-Bold.woff2`, `Satoshi-Black.woff2`
- `CabinetGrotesk-Regular.woff2`, `CabinetGrotesk-Medium.woff2`, `CabinetGrotesk-Bold.woff2`

Without them, text falls back to Geist, which is built into Takumi.

## Your data stays on your machine

Git ignores `data/`, `out/` and `assets/`. That also means they are not backed up, so keep a copy of `data/`.

## Development

```bash
bun test
bun run typecheck
```

## License

[MIT](LICENSE). Fonts keep their own license.

## Acknowledgments

Thanks to [Takumi](https://takumi.kane.tw) and its [contributors](https://github.com/kane50613/takumi), whose rendering engine turns JSX and Tailwind into PDFs without a browser. This project would not exist without it.
