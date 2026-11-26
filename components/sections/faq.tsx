import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Reveal } from "@/components/shared/reveal";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { faqSection } from "@/data/faq";

export function Faq() {
  return (
    <Section
      id="faq"
      containerClassName="grid gap-10 lg:grid-cols-[4fr_8fr] lg:gap-16"
    >
      <Reveal>
        <SectionHeading>{faqSection.title}</SectionHeading>
      </Reveal>
      <Reveal delay={120}>
        <Accordion className="w-full">
          {faqSection.items.map((item, i) => (
            <AccordionItem key={item.question} value={`faq-${i}`}>
              <AccordionTrigger className="py-5 text-lg font-medium hover:text-primary hover:no-underline">
                {item.question}
              </AccordionTrigger>
              <AccordionContent className="max-w-[40em] pb-5 text-base text-body">
                {item.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Reveal>
    </Section>
  );
}
