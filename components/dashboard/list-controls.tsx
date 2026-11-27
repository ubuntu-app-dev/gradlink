"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";

/**
 * The URL is the state for every server-paginated table: filters and the page number live in ?query params, the
 * server renders that one page, and Back/Forward just work. `pending` is true while the next page is loading.
 */
export function useListParams() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();

  /**
   * Change some params. Any filter change goes back to page 1; pass `page` explicitly to move between pages.
   * Each change is a history entry (so Back undoes it), except `replace` ones such as search-as-you-type.
   */
  function update(changes: Record<string, string | number | null | undefined>, { replace = false } = {}) {
    const next = new URLSearchParams(params.toString());
    if (!("page" in changes)) next.delete("page");
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === undefined || value === "" || (key === "page" && Number(value) === 1)) next.delete(key);
      else next.set(key, String(value));
    }
    const qs = next.toString();
    const href = qs ? `${pathname}?${qs}` : pathname;
    start(() => (replace ? router.replace(href, { scroll: false }) : router.push(href, { scroll: false })));
  }

  return { params, update, pending, get: (key: string) => params.get(key) ?? "" };
}

/** Search box that updates ?q= after the user pauses typing, instead of on every keystroke. */
export function SearchBox({
  value,
  onSearch,
  placeholder,
  label,
}: {
  value: string;
  onSearch: (q: string) => void;
  placeholder: string;
  label: string;
}) {
  const [text, setText] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef(onSearch);
  useEffect(() => {
    latest.current = onSearch;
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  function change(next: string) {
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => latest.current(next.trim()), 350);
  }

  return (
    <div className="relative min-w-56 flex-1 sm:max-w-xs">
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input
        type="search"
        value={text}
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            clearTimeout(timer.current);
            latest.current(text.trim());
          }
        }}
        placeholder={placeholder}
        aria-label={label}
        className="pr-9 pl-10 [&::-webkit-search-cancel-button]:hidden"
      />
      {text && (
        <button
          type="button"
          onClick={() => {
            clearTimeout(timer.current);
            setText("");
            latest.current("");
          }}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label="Clear search"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}
