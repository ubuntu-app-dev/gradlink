import { DashboardPreview } from "@/components/previous";
import { ActionButton } from "@/components/shared/action-button";
import { CountUp } from "@/components/shared/count-up";
import { Section } from "@/components/shared/section";
import { hero, heroStats } from "@/data/hero";

/** Two thin burgundy-glow lines drawing themselves across the ground: a graduate's path. Decorative. */
function HeroPaths() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 720"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute top-0 left-1/2 h-full w-screen -translate-x-1/2"
    >
      <path
        d="M-20 600 C 260 680, 460 380, 760 470 S 1200 300, 1470 110"
        pathLength={1}
        fill="none"
        strokeWidth={1.5}
        className="stroke-white/25 [stroke-dasharray:1] motion-safe:animate-draw [animation-delay:200ms]"
      />
      <path
        d="M-20 660 C 300 700, 520 470, 820 540 S 1220 400, 1470 250"
        pathLength={1}
        fill="none"
        strokeWidth={1}
        className="stroke-white/15 [stroke-dasharray:1.02] motion-safe:animate-draw [animation-delay:600ms]"
      />
    </svg>
  );
}

export function Hero() {
  const words = hero.title.split(" ");
  return (
    <Section
      id="hero"
      aria-labelledby="hero-title"
      data-tone="dark"
      spacing="none"
      className="relative overflow-hidden bg-hero pt-28 pb-20 text-ink-foreground lg:pt-36 lg:pb-28"
      containerClassName="relative grid items-center gap-16 lg:grid-cols-[5fr_7fr] lg:gap-14"
    >
      <HeroPaths />
      <div className="relative">
        <p className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-white/20 px-3.5 py-1.5 text-sm text-ink-foreground/80 motion-safe:animate-rise">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-white/60 motion-reduce:hidden" />
            <span className="relative size-2 rounded-full bg-white" />
          </span>
          {hero.eyebrow}
        </p>
        <h1
          id="hero-title"
          className="mb-5 text-4xl leading-[1.08] font-medium tracking-[-0.025em] md:text-5xl"
        >
          {words.map((w, i) => (
            <span
              key={i}
              className="mr-[0.25em] inline-block motion-safe:animate-rise"
              style={{ animationDelay: `${120 + i * 90}ms` }}
            >
              {w}
            </span>
          ))}
        </h1>
        <p className="mb-8 max-w-[34em] text-lg text-ink-foreground/80 motion-safe:animate-rise [animation-delay:700ms]">
          {hero.description}
        </p>
        <div className="flex flex-wrap gap-3 motion-safe:animate-rise [animation-delay:850ms]">
          <ActionButton
            href={hero.primaryCta.href}
            tone="dark"
            arrow
            className="flex-1 sm:flex-none"
          >
            {hero.primaryCta.label}
          </ActionButton>
          <ActionButton
            href={hero.secondaryCta.href}
            tone="dark"
            variant="outline"
            className="flex-1 sm:flex-none"
          >
            {hero.secondaryCta.label}
          </ActionButton>
        </div>
        <p className="mt-4 text-sm text-ink-foreground/70 motion-safe:animate-rise [animation-delay:950ms]">
          {hero.caption}
        </p>
        <dl className="mt-11 grid grid-cols-3 gap-x-4 gap-y-2 sm:grid-cols-[repeat(3,auto)] sm:justify-start sm:gap-x-10">
          {heroStats.map((s) => (
            <div key={s.label} className="flex flex-col">
              <dd className="order-1 text-[26px] leading-tight font-medium tracking-tight tabular-nums sm:text-[32px]">
                <CountUp to={s.value} suffix={s.suffix} />
              </dd>
              <dt className="order-2 max-w-[11em] text-sm leading-snug text-ink-foreground/70">
                {s.label}
              </dt>
            </div>
          ))}
        </dl>
      </div>
      <div className="relative">
        <DashboardPreview />
        <p className="mt-8 text-xs text-ink-foreground/60">
          {hero.previewNote}
        </p>
      </div>
    </Section>
  );
}
