"use client";

import { Menu } from "@base-ui/react/menu";
import { MoreHorizontal, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type RowAction = {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  danger?: boolean;
  hidden?: boolean;
};

/** The "⋯" menu at the end of a list row: one labelled place for secondary actions instead of a row of icons. */
export function RowMenu({ actions, label }: { actions: RowAction[]; label: string }) {
  const visible = actions.filter((a) => !a.hidden);
  if (visible.length === 0) return null;
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={label}
        className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-popup-open:bg-muted data-popup-open:text-foreground"
      >
        <MoreHorizontal className="size-5" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={6} className="z-50">
          <Menu.Popup className="min-w-48 origin-[var(--transform-origin)] rounded-2xl border bg-white p-1.5 shadow-[0_18px_40px_-20px_rgb(43_9_20/0.45)] transition duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            {visible.map(({ label, icon: Icon, onSelect, danger }) => (
              <Menu.Item
                key={label}
                onClick={onSelect}
                className={cn(
                  "flex cursor-default items-center gap-2.5 rounded-xl px-3 py-2 text-sm outline-none select-none data-highlighted:bg-muted",
                  danger ? "text-danger data-highlighted:bg-danger-soft" : "text-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/** Pill-shaped segmented filter (All / Live / In review…). */
export function SegmentedFilter<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
  label: string;
}) {
  return (
    <div className="inline-flex max-w-full overflow-x-auto rounded-full border bg-white p-1 text-sm" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground"
        >
          {o.label}
          {o.count !== undefined && <span className="tabular-nums opacity-70">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}
