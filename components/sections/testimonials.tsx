import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Section } from "@/components/shared/section";
import { testimonials, testimonialsNote } from "@/data/testimonials";

export function Testimonials() {
  const [featured, ...others] = testimonials;
  return (
    <Section aria-label="Testimonials">
      <figure className="m-0 mb-12 max-w-4xl">
        <blockquote className="m-0 text-3xl leading-[1.2] font-medium tracking-tight text-balance md:text-4xl">
          “{featured.quote}”
        </blockquote>
        <figcaption className="mt-6 flex items-center gap-3">
          <Avatar className="size-12">
            <AvatarFallback className="bg-primary text-primary-foreground">
              {featured.initials}
            </AvatarFallback>
          </Avatar>
          <span>
            <b className="block font-semibold">{featured.name}</b>
            <span className="text-sm text-muted-foreground">
              {featured.role}
            </span>
          </span>
        </figcaption>
      </figure>
      <div className="grid gap-4 md:grid-cols-2">
        {others.map((t) => (
          <figure key={t.name} className="m-0 rounded-lg bg-muted p-6">
            <blockquote className="m-0 mb-5 text-lg">“{t.quote}”</blockquote>
            <figcaption className="flex items-center gap-3">
              <Avatar>
                <AvatarFallback className="bg-white">
                  {t.initials}
                </AvatarFallback>
              </Avatar>
              <span>
                <b className="block text-sm font-semibold">{t.name}</b>
                <span className="text-sm text-muted-foreground">{t.role}</span>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-4 text-xs text-muted-foreground">{testimonialsNote}</p>
    </Section>
  );
}
