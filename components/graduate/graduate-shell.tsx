import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { graduateNav } from "@/data/graduate-nav";
import { cn } from "@/lib/utils";
import { BellLink, NotificationBell } from "./notification-bell";
import { MobileNav } from "./mobile-nav";
import { SidebarNav } from "./sidebar-nav";
import { SignOutButton } from "./settings-forms";

/** Sidebar on desktop, a menu button on phones. Static, so it renders instantly while the page data loads. */
export function GraduateShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r bg-white p-5 lg:flex">
        <Logo className="mt-1 mb-8" />
        <Suspense fallback={<nav className="space-y-1" aria-label="Graduate" />}>
          <SidebarNav items={graduateNav} />
        </Suspense>
        <div className="mt-auto space-y-4">
          <SignOutButton className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border text-sm font-medium transition-colors hover:bg-muted" />
          <p className="text-xs text-muted-foreground">
            {siteConfig.institution}
          </p>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-white/85 px-4 backdrop-blur sm:px-8">
          <MobileNav />
          <div className="lg:hidden">
            <Logo className="text-lg" />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Suspense fallback={<BellLink count={0} />}>
              <NotificationBell />
            </Suspense>
            <Link
              href="/graduate/settings"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "rounded-full px-4",
              )}
            >
              Account
            </Link>
          </div>
        </header>
        <main id="main" className="px-4 py-8 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
