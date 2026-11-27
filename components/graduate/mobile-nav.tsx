"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { graduateNav } from "@/data/graduate-nav";
import type { GraduateNavItem } from "@/types/graduate";
import { SidebarNav } from "./sidebar-nav";

/** Controlled sheet with its own button (no asChild), so it behaves the same on every shadcn/ui version. */
export function MobileNav({
  items = graduateNav,
  label = "Main",
  badges,
  footer,
}: {
  items?: GraduateNavItem[];
  label?: string;
  badges?: Record<string, number>;
  /** Shown under the links (who is signed in, sign out). */
  footer?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const waiting = Object.values(badges ?? {}).reduce((a, b) => a + b, 0);
  return (
    <>
      <Button
        variant="outline"
        size="icon"
        aria-label={waiting ? `Open menu, ${waiting} waiting` : "Open menu"}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="relative size-10 rounded-full lg:hidden"
      >
        <Menu aria-hidden="true" />
        {waiting > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary ring-2 ring-white" aria-hidden="true" />}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-80 gap-0 p-4">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="mt-2 mb-6">
            <Logo />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <SidebarNav items={items} label={label} badges={badges} onNavigate={() => setOpen(false)} />
          </div>
          {footer && <div className="mt-4 border-t pt-4">{footer}</div>}
        </SheetContent>
      </Sheet>
    </>
  );
}
