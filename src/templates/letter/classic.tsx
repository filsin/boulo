import type { ReactNode } from "react";
import type { LetterTemplate } from "../../generate.ts";
import { formatFullDate } from "../../i18n.ts";
import { BODY, HEADING, shortUrl, telHref } from "../shared.tsx";

export const ClassicLetter: LetterTemplate = ({ letter, labels }) => {
  const { sender, locale } = letter;
  const body = Bun.markdown.react(letter.body, {
    p: ({ children }) => <p tw="m-0 mb-3.5">{children}</p>,
    a: ({ href, children }) => (
      <a href={href} tw="underline">
        {children}
      </a>
    ),
  });

  return (
    <main tw={`flex flex-col w-full text-[14px] leading-[1.5] text-neutral-800 ${BODY}`}>
      {/* Deux colonnes égales, alignées en haut : même style de bloc des deux côtés. */}
      <header tw="flex gap-8">
        <Party name={sender.name}>
          <a href={`mailto:${sender.email}`}>{sender.email}</a>
          {sender.phone && <a href={telHref(sender.phone)}>{sender.phone}</a>}
          {sender.location && <span>{sender.location}</span>}
          {sender.links.map((link) => (
            <a key={link.url} href={link.url}>
              {shortUrl(link.url)}
            </a>
          ))}
        </Party>
        <Party name={letter.company}>
          {letter.recipient && <span>{letter.recipient}</span>}
          {letter.address && <span tw="whitespace-pre-line">{letter.address.trim()}</span>}
        </Party>
      </header>
      <span tw="mt-12 text-neutral-600">{formatFullDate(letter.date, locale)}</span>
      <h1 tw={`m-0 mt-2 mb-8 text-[16px] leading-snug font-bold text-black ${HEADING}`}>
        {`${labels.subject}${locale === "fr" ? "\u00a0" : ""}: ${letter.subject}`}
      </h1>
      <div tw="block">{body}</div>
      <span tw={`mt-6 font-bold text-black ${HEADING}`}>{sender.name}</span>
    </main>
  );
};

function Party({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div tw="flex flex-col flex-1 min-w-0 text-neutral-600">
      <span tw={`mb-1 text-[16px] leading-snug font-bold text-black ${HEADING}`}>{name}</span>
      {children}
    </div>
  );
}
