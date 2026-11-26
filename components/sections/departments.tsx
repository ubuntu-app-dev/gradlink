import { Section } from "@/components/shared/section";
import { departmentsSection } from "@/data/departments";

/** A slow marquee of colleges. Pauses on hover; reduced-motion visitors get a static wrapped list. */
export function Departments() {
  const items = departmentsSection.items;
  const list = (hidden?: boolean) => (
    <ul
      aria-hidden={hidden || undefined}
      className={`m-0 flex shrink-0 list-none items-center gap-4 pr-4 p-0 motion-reduce:flex-wrap motion-reduce:justify-center ${hidden ? "motion-reduce:hidden" : ""}`}
    >
      {items.map((name) => (
        <li
          key={name}
          className="flex items-center gap-2.5 rounded-full border bg-white px-5 py-2.5 text-base font-medium whitespace-nowrap text-body"
        >
          <span
            className="size-1.5 rounded-full bg-primary"
            aria-hidden="true"
          />
          {name}
        </li>
      ))}
    </ul>
  );
  return (
    <Section
      aria-label={departmentsSection.caption}
      spacing="none"
      className="py-12"
    >
      <p className="mb-6 text-center text-sm text-muted-foreground">
        {departmentsSection.caption}
      </p>
      <div className="group overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
        <div className="flex w-max motion-safe:animate-marquee group-hover:[animation-play-state:paused] motion-reduce:w-full">
          {list()}
          {list(true)}
        </div>
      </div>
    </Section>
  );
}
