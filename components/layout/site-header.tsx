import Link from "next/link";
import { ActionButton } from "@/components/shared/action-button";
import { Container } from "@/components/shared/container";
import { hero } from "@/data/hero";
import { navLinks } from "@/data/navigation";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";

/** Sits transparently on top of the burgundy hero, so it is styled for a dark ground. */
export function SiteHeader() {
  return (
    <header
      data-tone="dark"
      className="absolute inset-x-0 top-0 z-30 text-ink-foreground"
    >
      <Container className="flex h-20 items-center gap-8">
        <Logo tone="dark" />
        <nav aria-label="Main" className="ml-auto hidden gap-7 lg:flex">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="font-medium text-ink-foreground/80 decoration-2 underline-offset-8 transition-colors hover:text-ink-foreground hover:underline"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <ActionButton
          href={hero.primaryCta.href}
          tone="dark"
          className="hidden h-11 lg:inline-flex"
        >
          {hero.primaryCta.label}
        </ActionButton>
        <MobileMenu />
      </Container>
    </header>
  );
}
