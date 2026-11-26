import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/shared/container";
import { CurrentYear } from "@/components/shared/current-year";
import { siteConfig } from "@/config/site";
import { footerColumns, socialLinks } from "@/data/navigation";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <Container className="py-14">
        <div className="grid gap-10 md:grid-cols-[5fr_7fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm text-muted-foreground">
              {siteConfig.tagline}
            </p>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              Built for {siteConfig.institution}.
            </p>
            <div className="mt-5 flex gap-2">
              {socialLinks.map(({ label, href, icon: Icon }) => (
                <Link
                  key={label}
                  href={href}
                  aria-label={label}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "icon" }),
                    "rounded-full",
                  )}
                >
                  <Icon />
                </Link>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {footerColumns.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h3 className="mb-3 text-sm font-semibold">{col.title}</h3>
                <ul className="m-0 list-none space-y-2 p-0">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link
                        href={l.href}
                        className="text-sm text-body underline-offset-4 hover:text-primary hover:underline"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:justify-between">
          <p>
            © <CurrentYear /> {siteConfig.institution}. All rights reserved.
          </p>
          <p>{siteConfig.motto}</p>
        </div>
      </Container>
    </footer>
  );
}
