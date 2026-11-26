import { Reveal } from "@/components/shared/reveal";
import { Section } from "@/components/shared/section";
import { principlesSection as p } from "@/data/principles";

export function Principles() {
  return (
    <Section aria-label={p.eyebrow}>
      <Reveal className="mb-12 max-w-4xl">
        <p className="mb-4 text-sm font-semibold tracking-wide text-primary uppercase">
          {p.eyebrow}
        </p>
        <p className="mb-5 text-4xl leading-[1.1] font-medium tracking-tight text-balance md:text-6xl">
          {/* The highlight sweeps under the phrase when it scrolls into view. */}
          <span className="bg-[linear-gradient(var(--primary-faint),var(--primary-faint))] bg-bottom bg-no-repeat [background-size:0%_0.38em] transition-[background-size] delay-300 duration-1000 ease-out group-data-[shown=true]/reveal:[background-size:100%_0.38em] motion-reduce:[background-size:100%_0.38em] motion-reduce:transition-none">
            {p.featured.lead}
          </span>
        </p>
        <p className="max-w-[40em] text-lg text-body">{p.featured.body}</p>
      </Reveal>
      <div className="grid gap-4 md:grid-cols-2">
        {p.others.map((o, i) => (
          <Reveal
            key={o.title}
            delay={i * 150}
            className="rounded-xl bg-muted p-7 transition-colors hover:bg-primary-soft"
          >
            <h3 className="mb-2 text-xl font-medium tracking-tight">
              {o.title}
            </h3>
            <p className="text-body">{o.body}</p>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
