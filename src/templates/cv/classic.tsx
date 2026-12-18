import type { CVTemplate } from "../../generate.ts";
import { BODY, HEADING } from "../shared.tsx";
import { Header, SectionContent, sectionBreak } from "./parts.tsx";

/** Une colonne : titre de section, filet, puis contenu. */
export const ClassicCV: CVTemplate = ({ cv, labels }) => {
  return (
    <main tw={`flex flex-col w-full text-[12px] leading-[1.35] text-neutral-800 ${BODY}`}>
      <Header basics={cv.basics} />
      {cv.sections.map((name) => (
        <section key={name} tw="flex flex-col mt-[23px]" style={sectionBreak(name)}>
          <h2
            tw={`m-0 mb-2 pb-1 text-[15px] leading-tight font-bold text-black border-b border-neutral-300 ${HEADING}`}
          >
            {labels.sections[name]}
          </h2>
          <SectionContent cv={cv} labels={labels} name={name} />
        </section>
      ))}
    </main>
  );
};
