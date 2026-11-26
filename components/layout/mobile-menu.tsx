"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ActionButton } from "@/components/shared/action-button";
import { hero } from "@/data/hero";
import { navLinks } from "@/data/navigation";

/**
 * Controlled sheet with its own trigger button. It avoids SheetTrigger/SheetClose `asChild`,
 * which differs between the Radix and Base UI versions of shadcn/ui, and closes itself when a link is chosen.
 */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Button
        variant="outline"
        size="lg"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="ml-auto rounded-full border-white/40 bg-transparent text-ink-foreground hover:bg-white/10 hover:text-ink-foreground lg:hidden"
      >
        <Menu aria-hidden="true" /> Menu
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="top" className="gap-2 px-6 pb-8">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <nav aria-label="Mobile" className="mt-8 flex flex-col">
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={close}
                className="py-3 text-lg font-medium"
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <ActionButton
            href={hero.primaryCta.href}
            onClick={close}
            className="mt-2"
          >
            {hero.primaryCta.label}
          </ActionButton>
        </SheetContent>
      </Sheet>
    </>
  );
}
