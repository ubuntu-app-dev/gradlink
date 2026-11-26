import { previewPanels } from "@/components/previous";
import { BrowserFrame } from "@/components/shared/browser-frame";
import { Reveal } from "@/components/shared/reveal";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { featuresSection } from "@/data/features";
import { cn } from "@/lib/utils";

export function Features() {
  return (
    <Section id="features">
      <Reveal>
        <SectionHeading className="mb-14 max-w-3xl">
          {featuresSection.title}
        </SectionHeading>
      </Reveal>
      <div className="space-y-16 md:space-y-28">
        {featuresSection.items.map((f, i) => {
          const Preview = previewPanels[f.preview];
          return (
            <div
              key={f.title}
              className="grid items-center gap-8 md:grid-cols-2 md:gap-16"
            >
              <Reveal className={cn(i % 2 === 1 && "md:order-2")}>
                <p className="mb-3 text-sm font-semibold tracking-wide text-primary uppercase">
                  0{i + 1}
                </p>
                <h3 className="mb-3 text-2xl font-medium tracking-tight text-balance md:text-3xl">
                  {f.title}
                </h3>
                <p className="max-w-[32em] text-lg text-body">
                  {f.description}
                </p>
              </Reveal>
              <Reveal delay={150}>
                <BrowserFrame url={f.url} label={f.label}>
                  <Preview />
                </BrowserFrame>
              </Reveal>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
