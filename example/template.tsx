import { formatPeriod } from "boulo";
import type { CVTemplate } from "boulo";

// Un template reçoit le CV déjà ciblé (`cv`) et les libellés traduits (`labels`).
// Essaie-le avec : bun boulo cv -t data/template.tsx
const Minimal: CVTemplate = ({ cv, labels }) => (
  <main tw="flex flex-col w-full text-[12px] text-neutral-800">
    <h1 tw="m-0 text-[28px] font-bold text-indigo-700">{cv.basics.name}</h1>
    <span tw="text-[15px]">{cv.basics.headline}</span>
    <span tw="text-neutral-500">{cv.basics.email}</span>

    <h2 tw="m-0 mt-6 text-[16px] font-bold">{labels.sections.experience}</h2>
    {cv.experience.map((job) => (
      <div key={job.id} tw="flex flex-col mt-3" style={{ breakInside: "avoid" }}>
        <span tw="font-bold">{job.role}</span>
        <span tw="text-neutral-500">
          {`${job.organization}, ${formatPeriod(job.start, job.end, cv.locale, labels.present)}`}
        </span>
        {job.highlights.map((h) => (
          <span key={h.text}>{`• ${h.text}`}</span>
        ))}
      </div>
    ))}
  </main>
);

export default Minimal;
