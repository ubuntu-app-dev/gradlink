import { Check } from "lucide-react";
import { NavPanel } from "@/components/previous";
import { ActionButton } from "@/components/shared/action-button";
import { BrowserFrame } from "@/components/shared/browser-frame";
import { Reveal } from "@/components/shared/reveal";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { rolesSection } from "@/data/roles";

export function Roles() {
  const { roles } = rolesSection;
  return (
    <Section id="roles">
      <Reveal>
        <SectionHeading className="mb-10 max-w-3xl">
          {rolesSection.title}
        </SectionHeading>
      </Reveal>
      <Reveal delay={100}>
        <Tabs defaultValue={roles[0].id} className="gap-10">
          <TabsList className="h-auto w-full flex-wrap justify-start gap-1.5 rounded-full bg-muted p-1.5 sm:w-fit">
            {roles.map((r) => (
              <TabsTrigger
                key={r.id}
                value={r.id}
                className="rounded-full px-5 py-2.5 text-base data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none data-active:bg-primary data-active:text-primary-foreground data-active:shadow-none"
              >
                {r.name}
              </TabsTrigger>
            ))}
          </TabsList>
          {roles.map((r) => (
            <TabsContent
              key={r.id}
              value={r.id}
              className="grid items-center gap-10 md:grid-cols-[5fr_6fr] md:gap-16"
            >
              <div>
                <p className="mb-6 max-w-[30em] text-xl text-body">
                  {r.description}
                </p>
                <ul className="m-0 mb-8 list-none space-y-3 p-0">
                  {r.features.map((f, i) => (
                    <li
                      key={f}
                      className="flex gap-3 motion-safe:animate-rise"
                      style={{ animationDelay: `${i * 90}ms` }}
                    >
                      <Check
                        className="mt-1 size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <ActionButton href={r.href} arrow>
                  {r.cta}
                </ActionButton>
              </div>
              <BrowserFrame url={r.url} label={r.label}>
                <NavPanel items={r.navigation} />
              </BrowserFrame>
            </TabsContent>
          ))}
        </Tabs>
      </Reveal>
      <p className="mt-8 text-sm text-muted-foreground">{rolesSection.note}</p>
    </Section>
  );
}
