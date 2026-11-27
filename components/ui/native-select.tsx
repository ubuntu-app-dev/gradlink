import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** A styled native <select>: keeps the platform picker (best on phones) with the same look as Input. */
export function NativeSelect({
  className,
  children,
  compact = false,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { compact?: boolean }) {
  return (
    <div className={cn("relative", className)}>
      <select
        className={cn(compact ? "h-9 rounded-full pl-3 text-sm" : "h-11 rounded-xl pl-3.5 text-[15px]", "w-full appearance-none border border-input bg-white pr-10 transition-[border-color,box-shadow] hover:border-foreground/25 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50")}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
    </div>
  );
}
