// Sans ces polices, le texte passe en Geist, intégrée à Takumi.
export const BODY = "font-[Cabinet_Grotesk]";
export const HEADING = "font-[Satoshi]";

/** "https://www.github.com/x/" → "github.com/x" */
export const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/** Nom d'un élément écrit "nom" ou { name: "nom", … }. */
export const nameOf = (item: string | { name: string }) =>
  typeof item === "string" ? item : item.name;

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
