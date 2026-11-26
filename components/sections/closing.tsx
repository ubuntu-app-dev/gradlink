import { ActionButton } from "@/components/shared/action-button";
import { Reveal } from "@/components/shared/reveal";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { closing } from "@/data/closing";

export function Closing() {
  return (
    <Section
      id="get-started"
      aria-labelledby="closing-title"
      data-tone="dark"
      spacing="none"
      className="bg-closing text-ink-foreground motion-safe:animate-shimmer"
      containerClassName="py-20 md:py-28"
    >
      <Reveal className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="mb-4 text-sm font-medium tracking-[0.2em] text-ink-foreground/70 uppercase">
            {closing.motto}
          </p>
          <SectionHeading
            id="closing-title"
            className="max-w-2xl text-3xl md:text-5xl"
          >
            {closing.title}
          </SectionHeading>
        </div>
        <div className="flex flex-wrap gap-3">
          <ActionButton href={closing.primaryCta.href} tone="dark" arrow>
            {closing.primaryCta.label}
          </ActionButton>
          <ActionButton
            href={closing.secondaryCta.href}
            tone="dark"
            variant="outline"
          >
            {closing.secondaryCta.label}
          </ActionButton>
        </div>
      </Reveal>
    </Section>
  );
}
