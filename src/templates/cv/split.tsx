import type { ReactNode } from "react";
import type { CVTemplate } from "../../generate.ts";
import { formatDate, formatPeriod } from "../../i18n.ts";
import type { SectionName } from "../../schema.ts";
import { BODY, HEADING, nameOf, shortUrl, telHref } from "../shared.tsx";
import { sectionBreak, UNBREAKABLE } from "./parts.tsx";

const LABEL = `text-[12px] font-bold uppercase text-black ${HEADING}`;
const CELL = "flex flex-col w-[164px]";
const CEFR = ["A1", "A2", "B1", "B2", "C1", "C2"];

/** Photo et titres ferrés à droite dans la marge, contenu sur un seul axe, filets entre sections. */
export const SplitCV: CVTemplate = ({ cv, labels }) => {
  const { basics, locale } = cv;
  const period = (e: { start: string; end: string | null }) =>
    formatPeriod(e.start, e.end, locale, labels.present);

  const sections: Record<SectionName, () => ReactNode> = {
    experience: () => cv.experience.map((e) => <Entry key={e.id} {...e} title={e.role} period={period(e)} />),
    volunteering: () =>
      cv.volunteering.map((e) => <Entry key={e.id} {...e} title={e.role} period={period(e)} />),
    education: () => cv.education.map((e) => <Entry key={e.id} {...e} title={e.degree} period={period(e)} />),
    projects: () =>
      cv.projects.map((p) => (
        <div key={p.id} tw="flex flex-col" style={UNBREAKABLE}>
          <div tw="flex justify-between items-baseline gap-6">
            <span tw={LABEL}>{p.name}</span>
            {p.url && <a href={p.url}>{shortUrl(p.url)}</a>}
          </div>
          {p.description && <span>{p.description}</span>}
          <Bullets items={p.highlights} />
          {p.stack.length > 0 && <span tw="text-neutral-500">{p.stack.join(", ")}</span>}
        </div>
      )),
    skills: () => (
      <div tw="flex flex-wrap gap-x-5 gap-y-2.5">
        {cv.skills.map((s) => {
          const rated = s.items.filter((i) => typeof i !== "string");
          const plain = s.items.filter((i) => typeof i === "string");
          return (
            <>
              {rated.map((i) => (
                <div key={i.name} tw={CELL}>
                  <span tw={LABEL}>{i.name}</span>
                  <Bar ratio={i.level / 5} />
                </div>
              ))}
              {plain.length > 0 && (
                <div key={s.category} tw="flex flex-col w-[256px]">
                  <span tw={LABEL}>{s.category}</span>
                  <span>{plain.join(", ")}</span>
                </div>
              )}
            </>
          );
        })}
      </div>
    ),
    languages: () => (
      <div tw="flex flex-wrap gap-x-5 gap-y-2.5">
        {cv.languages.map((l) => (
          <div key={l.name} tw={CELL}>
            <span tw={LABEL}>{l.name}</span>
            <Bar ratio={l.level === "native" ? 1 : (CEFR.indexOf(l.level) + 1) / CEFR.length} />
            <span tw="mt-1 text-[11px] text-neutral-600">
              {[l.level === "native" ? labels.native : l.level, l.note].filter(Boolean).join(", ")}
            </span>
          </div>
        ))}
      </div>
    ),
    certifications: () =>
      cv.certifications.map((c) => (
        <div key={c.name} tw="flex justify-between gap-6">
          {c.url ? <a href={c.url}>{c.name}</a> : <span>{c.name}</span>}
          <span>{[c.issuer, c.date && formatDate(c.date, locale)].filter(Boolean).join(", ")}</span>
        </div>
      )),
    interests: () => (
      <div tw="flex flex-wrap gap-x-5 gap-y-1.5">
        {cv.interests.map((i) => (
          <div key={nameOf(i)} tw="flex gap-1.5 w-[256px]">
            <Icon path="M20 6 9 17l-5-5" />
            <div tw="flex flex-col flex-1">
              <span>{nameOf(i)}</span>
              {typeof i !== "string" && (
                <span tw="text-[11px] text-neutral-600">{i.details}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    ),
  };

  return (
    <main tw={`flex flex-col w-full text-[12px] leading-[1.35] text-neutral-900 ${BODY}`}>
      <header tw="flex gap-6">
        <div tw="flex justify-end w-[120px] shrink-0">
          {basics.photo && <img src={basics.photo} tw="w-[96px] h-[96px] rounded-full" />}
        </div>
        <div tw="flex flex-col flex-1 min-w-0">
          <div tw="flex flex-wrap gap-x-4 gap-y-0.5">
            <Contact icon={MAIL} href={`mailto:${basics.email}`} text={basics.email} />
            {basics.phone && (
              <Contact icon={PHONE} href={telHref(basics.phone)} text={basics.phone} />
            )}
            {basics.location && <Contact icon={HOUSE} text={basics.location} />}
            {basics.links.map((l) => (
              <Contact key={l.url} icon={LINK} href={l.url} text={shortUrl(l.url)} />
            ))}
          </div>
          <h1 tw={`m-0 mt-2.5 text-[26px] leading-none font-black uppercase text-black ${HEADING}`}>
            {basics.name}
          </h1>
          <span tw="mt-2 text-[14px]">{basics.headline}</span>
          {basics.details.length > 0 && (
            <div tw="flex flex-col mt-2">
              {basics.details.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
          )}
        </div>
      </header>
      {basics.summary && (
        <Section title={labels.about} rule={false}>
          <p tw="m-0">{basics.summary}</p>
        </Section>
      )}
      {cv.sections.map((name, i) => (
        <Section
          key={name}
          title={labels.sections[name]}
          rule={i > 0 || Boolean(basics.summary)}
          style={sectionBreak(name)}
        >
          {sections[name]()}
        </Section>
      ))}
    </main>
  );
};

type SectionProps = {
  title: string;
  /** Filet au-dessus du contenu seulement, pas du titre. */
  rule: boolean;
  style?: typeof UNBREAKABLE;
  children: ReactNode;
};

function Section({ title, rule, style, children }: SectionProps) {
  return (
    <section tw="flex gap-6 mt-2.5" style={style}>
      <h2 tw={`m-0 pt-[11px] w-[120px] shrink-0 text-right ${LABEL}`}>{title}</h2>
      <div
        tw={`flex flex-col flex-1 min-w-0 gap-2 pt-2.5 border-t ${rule ? "border-neutral-300" : "border-transparent"}`}
      >
        {children}
      </div>
    </section>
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
      <div tw="flex justify-between items-start gap-6">
        <h3 tw={`m-0 flex-1 ${LABEL}`}>{title}</h3>
        <span tw={`shrink-0 ${LABEL}`}>{period}</span>
      </div>
      <div tw="block mb-0.5">
        <span tw="font-medium text-black">{organization}</span>
        {location && <span tw="text-neutral-500">{`, ${location}`}</span>}
      </div>
      <Bullets items={highlights} />
      {stack && stack.length > 0 && <span tw="text-neutral-500">{stack.join(", ")}</span>}
    </div>
  );
}

const Bullets = ({ items }: { items: { text: string }[] }) =>
  items.map((item) => (
    <div key={item.text} tw="flex" style={UNBREAKABLE}>
      <span tw="w-4 shrink-0 pl-1">•</span>
      <span tw="flex-1">{item.text}</span>
    </div>
  ));

const Bar = ({ ratio }: { ratio: number }) => (
  <div tw="flex w-full h-[5px] mt-1 rounded-full bg-neutral-300">
    <div tw="h-[5px] rounded-full bg-black" style={{ width: `${ratio * 100}%` }} />
  </div>
);

// Tracés Lucide (licence ISC).
const MAIL = "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 7l-10 6L2 7";
const PHONE =
  "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z";
const HOUSE = "M3 10l9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10";
const LINK =
  "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71";

const Icon = ({ path }: { path: string }) => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#000"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flexShrink: 0, marginTop: 0.5 }}
  >
    <path d={path} />
  </svg>
);

function Contact({ icon, text, href }: { icon: string; text: string; href?: string }) {
  return (
    <div tw="flex gap-1">
      <Icon path={icon} />
      {href ? <a href={href}>{text}</a> : <span>{text}</span>}
    </div>
  );
}
