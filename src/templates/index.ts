import type { CVTemplate, LetterTemplate } from "../generate.ts";
import { ClassicCV } from "./cv/classic.tsx";
import { SplitCV } from "./cv/split.tsx";
import { ClassicLetter } from "./letter/classic.tsx";

// Templates fournis. Un template personnel se donne par son chemin, sans passer par ici.
export const cvTemplates: Record<string, CVTemplate> = {
  classic: ClassicCV,
  split: SplitCV,
};

export const letterTemplates: Record<string, LetterTemplate> = {
  classic: ClassicLetter,
};
