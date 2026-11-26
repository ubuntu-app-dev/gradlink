import { Section } from "@/components/shared/section";
import { logoCloud } from "@/data/logos";

export function LogoCloud() {
  return (
    <Section aria-label="Who GradLink is for" spacing="none" className="py-10">
      <p className="mb-6 text-center text-sm text-muted-foreground">
        {logoCloud.caption}
      </p>
      <ul className="m-0 grid list-none grid-cols-2 items-center gap-x-6 gap-y-5 p-0 text-center sm:grid-cols-3 lg:grid-cols-6">
        {logoCloud.logos.map((name) => (
          <li
            key={name}
            className="text-base font-semibold tracking-tight text-muted-foreground"
          >
            {name}
          </li>
        ))}
      </ul>
    </Section>
  );
}
