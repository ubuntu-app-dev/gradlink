"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { graduateNav } from "@/data/graduate-nav";
import { SidebarNav } from "./sidebar-nav";

/** Controlled sheet with its own button (no asChild), so it behaves the same on every shadcn/ui version. */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="outline"
        size="icon"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="rounded-full lg:hidden"
      >
        <Menu aria-hidden="true" />
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 gap-0 p-4">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="mt-2 mb-6">
            <Logo />
          </div>
          <SidebarNav items={graduateNav} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
}
