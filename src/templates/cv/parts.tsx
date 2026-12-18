import type { ReactNode } from "react";
import { formatDate, formatPeriod } from "../../i18n.ts";
import type { Labels } from "../../i18n.ts";
import type { CV, SectionName } from "../../schema.ts";
import { HEADING, nameOf, shortUrl, telHref } from "../shared.tsx";

// Contenu du template classic, et règles de saut de page communes.

export function Header({ basics }: { basics: CV["basics"] }) {
  return (
    <header tw="flex flex-col">
      <h1 tw={`m-0 text-[32px] leading-none font-black text-black ${HEADING}`}>{basics.name}</h1>
      <span tw="mt-1.5 text-[16px] text-neutral-600">{basics.headline}</span>
      <div tw="flex flex-wrap gap-x-4 mt-2.5 text-neutral-600">
        <a href={`mailto:${basics.email}`}>{basics.email}</a>
        {basics.phone && <a href={telHref(basics.phone)}>{basics.phone}</a>}
        {basics.location && <span>{basics.location}</span>}
        {basics.links.map((link) => (
          <a key={link.url} href={link.url}>
            {shortUrl(link.url)}
          </a>
        ))}
      </div>
      {basics.summary && <p tw="m-0 mt-4">{basics.summary}</p>}
    </header>
  );
}

const LONG: SectionName[] = ["experience", "education", "volunteering", "projects"];

// En style inline : avec takumi-pdf 0.22, la classe `break-inside-avoid` est ignorée dans certains cas.
export const UNBREAKABLE = { breakInside: "avoid" } as const;

/** Une section courte passe entière à la page suivante, plutôt que d'être séparée de son titre. */
export const sectionBreak = (name: SectionName) => (LONG.includes(name) ? undefined : UNBREAKABLE);

type SectionContentProps = { cv: CV; labels: Labels; name: SectionName };

/** Le contenu d'une section, sans son titre. */
export function SectionContent({ cv, labels, name }: SectionContentProps) {
  const { locale } = cv;
  const period = (e: { start: string; end: string | null }) =>
    formatPeriod(e.start, e.end, locale, labels.present);

  const sections: Record<SectionName, () => ReactNode> = {
    experience: () =>
      cv.experience.map((e) => <Entry key={e.id} {...e} title={e.role} period={period(e)} />),
    volunteering: () =>
      cv.volunteering.map((e) => <Entry key={e.id} {...e} title={e.role} period={period(e)} />),
    education: () =>
      cv.education.map((e) => <Entry key={e.id} {...e} title={e.degree} period={period(e)} />),
    projects: () =>
      cv.projects.map((p) => (
        <div key={p.id} tw="flex flex-col" style={UNBREAKABLE}>
          <div tw="flex justify-between items-baseline">
            <Title>{p.name}</Title>
            {p.url && (
              <a href={p.url} tw="text-neutral-500">
                {shortUrl(p.url)}
              </a>
            )}
          </div>
          {p.description && <span>{p.description}</span>}
          <Details highlights={p.highlights} stack={p.stack} />
        </div>
      )),
    skills: () => (
      <div tw="flex flex-col gap-1">
        {cv.skills.map((s) => (
          <div key={s.category} tw="flex">
            <span tw="w-32 shrink-0 font-bold text-black">{s.category}</span>
            <span tw="flex-1">{s.items.map(nameOf).join(", ")}</span>
          </div>
        ))}
      </div>
    ),
    languages: () => (
      <span>
        {cv.languages
          .map((l) => {
            const level = l.level === "native" ? labels.native : l.level;
            return `${l.name} (${[level, l.note].filter(Boolean).join(", ")})`;
          })
          .join(", ")}
      </span>
    ),
    certifications: () => (
      <div tw="flex flex-col gap-1">
        {cv.certifications.map((c) => (
          <div key={c.name} tw="flex justify-between">
            {c.url ? <a href={c.url}>{c.name}</a> : <span>{c.name}</span>}
            <span tw="text-neutral-500">
              {[c.issuer, c.date && formatDate(c.date, locale)].filter(Boolean).join(", ")}
            </span>
          </div>
        ))}
      </div>
    ),
    interests: () => {
      const simple = cv.interests.filter((i) => typeof i === "string");
      const detailed = cv.interests.filter((i) => typeof i !== "string");
      return (
        <div tw="flex flex-col gap-1">
          {detailed.map((i) => (
            <div key={i.name} tw="block">
              <span tw="font-bold text-black">{i.name}</span>
              {`${locale === "fr" ? "\u00a0" : ""}: ${i.details}`}
            </div>
          ))}
          {simple.length > 0 && <span>{simple.join(", ")}</span>}
        </div>
      );
    },
  };

  return <div tw="flex flex-col gap-3">{sections[name]()}</div>;
}

const Title = ({ children }: { children: ReactNode }) => (
  <h3 tw={`m-0 text-[13px] font-bold text-black ${HEADING}`}>{children}</h3>
);

function Details({ highlights, stack }: { highlights: { text: string }[]; stack?: string[] }) {
  return (
    <>
      {highlights.length > 0 && (
        <div tw="flex flex-col gap-0.5 mt-1">
          {highlights.map((item) => (
            <div key={item.text} tw="flex" style={UNBREAKABLE}>
              <span tw="w-3 shrink-0 text-neutral-500">•</span>
              <span tw="flex-1">{item.text}</span>
            </div>
          ))}
        </div>
      )}
      {stack && stack.length > 0 && <span tw="mt-1 text-neutral-500">{stack.join(", ")}</span>}
    </>
  );
}

type EntryProps = {
  title: string;
  organization: string;
  location?: string;
  period: string;
  highlights: { text: string }[];
  stack?: string[];
};

function Entry({ title, organization, location, period, highlights, stack }: EntryProps) {
  return (
    <div tw="flex flex-col" style={UNBREAKABLE}>
      <div tw="flex justify-between items-baseline">
        <Title>{title}</Title>
        <span tw="shrink-0 text-neutral-500">{period}</span>
      </div>
      <span tw="text-neutral-600">{[organization, location].filter(Boolean).join(", ")}</span>
      <Details highlights={highlights} stack={stack} />
    </div>
  );
}
