import { Reveal } from "@/components/shared/reveal";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { processSection } from "@/data/process";

export function Process() {
  return (
    <Section id="process">
      <Reveal>
        <SectionHeading className="mb-14 max-w-3xl">
          {processSection.title}
        </SectionHeading>
      </Reveal>
      <div className="relative">
        {/* The connecting line draws itself when the steps scroll into view. */}
        <Reveal
          aria-hidden="true"
          className="absolute top-5 right-[16.7%] left-[16.7%] hidden md:block"
        >
          <span className="block h-0.5 origin-left scale-x-0 bg-primary/40 transition-transform duration-[1400ms] ease-out group-data-[shown=true]/reveal:scale-x-100 motion-reduce:scale-x-100 motion-reduce:transition-none" />
        </Reveal>
        <ol className="m-0 grid list-none gap-10 p-0 md:grid-cols-3 md:gap-8">
          {processSection.steps.map((s, i) => (
            <li key={s.title}>
              <Reveal
                delay={i * 180}
                className="flex gap-5 md:block md:text-center"
              >
                <span className="relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-base font-semibold text-primary-foreground ring-8 ring-background md:mx-auto">
                  {i + 1}
                </span>
                <div className="md:mt-5">
                  <h3 className="mb-2 text-xl font-medium tracking-tight">
                    {s.title}
                  </h3>
                  <p className="text-body">{s.description}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
