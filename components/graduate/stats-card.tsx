import { Reveal } from "@/components/shared/reveal";

export function StatsCard({
  label,
  value,
  description,
  delay = 0,
}: {
  label: string;
  value: string | number;
  description: string;
  delay?: number;
}) {
  return (
    <Reveal delay={delay}>
      <div className="rounded-2xl border bg-white p-6">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <p className="mt-1 text-3xl font-medium tracking-tight md:text-4xl">
          {value}
        </p>
        <p className="mt-2 text-sm text-body">{description}</p>
      </div>
    </Reveal>
  );
}